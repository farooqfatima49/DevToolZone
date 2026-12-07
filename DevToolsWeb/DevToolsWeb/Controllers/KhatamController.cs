using DevToolsWeb.GroupKhatam;
using DevToolsWeb.Security;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;

/// <summary>
/// Group khatam ("Ijtimai Khatam") for the Noor e Tasbeeh app: many people read
/// one dhikr towards a shared target. Requires the app key; every call that
/// concerns "me" also needs the app's random member key in the X-Khatam-Member header.
/// Rate limited per client (see Security/IslamicAssistantProtection.cs).
/// </summary>
[ApiController]
[Route("api/khatam")]
[RequestSizeLimit(IslamicAssistantProtection.MaxBodyBytes)]
[Produces("application/json")]
[Tags("Group Khatam")]
public sealed class KhatamController : ControllerBase
{
    public const string MemberHeader = "X-Khatam-Member";

    private readonly KhatamStore _store;
    private readonly ILogger<KhatamController> _logger;

    public KhatamController(KhatamStore store, ILogger<KhatamController> logger)
    {
        _store = store;
        _logger = logger;
    }

    /// <summary>Creates a khatam. The creator joins it automatically.</summary>
    /// <response code="200">The new khatam, including its 6-character code.</response>
    /// <response code="400">Missing or invalid fields.</response>
    /// <response code="429">Too many khatams created today.</response>
    [HttpPost]
    [Consumes("application/json")]
    [ProducesResponseType(typeof(KhatamView), StatusCodes.Status200OK)]
    public Task<IActionResult> Create([FromBody] CreateKhatamRequest request, CancellationToken ct) =>
        Run(member => _store.CreateAsync(request, member!, ct), memberRequired: true);

    /// <summary>Returns a khatam's progress and top members.</summary>
    /// <response code="200">The khatam.</response>
    /// <response code="404">No khatam with this code.</response>
    [HttpGet("{code}")]
    [ProducesResponseType(typeof(KhatamView), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public Task<IActionResult> Get(string code, CancellationToken ct) =>
        Run(async member => await _store.GetAsync(code, member, ct)
                            ?? throw new KhatamException(404, "No khatam found with this code. It may have ended long ago."),
            memberRequired: false);

    /// <summary>Joins a khatam (or changes your name in it).</summary>
    [HttpPost("{code}/join")]
    [Consumes("application/json")]
    [ProducesResponseType(typeof(KhatamView), StatusCodes.Status200OK)]
    public Task<IActionResult> Join(string code, [FromBody] JoinKhatamRequest request, CancellationToken ct) =>
        Run(member => _store.JoinAsync(code, member!, request, ct), memberRequired: true);

    /// <summary>Adds counts you have read. Retrying with the same "batch" id is not counted twice.</summary>
    [HttpPost("{code}/count")]
    [Consumes("application/json")]
    [ProducesResponseType(typeof(KhatamView), StatusCodes.Status200OK)]
    public Task<IActionResult> Count(string code, [FromBody] AddCountRequest request, CancellationToken ct) =>
        Run(member => _store.AddCountAsync(code, member!, request, ct), memberRequired: true);

    /// <summary>Closes the khatam (creator only): no new counts or members.</summary>
    [HttpPost("{code}/close")]
    [ProducesResponseType(typeof(KhatamView), StatusCodes.Status200OK)]
    public Task<IActionResult> Close(string code, CancellationToken ct) =>
        Run(member => _store.CloseAsync(code, member!, ct), memberRequired: true);

    /// <summary>Leaves the khatam: your name is removed; your counts stay in the total.</summary>
    [HttpDelete("{code}/me")]
    public Task<IActionResult> Leave(string code, CancellationToken ct) =>
        Run(async member =>
        {
            await _store.LeaveAsync(code, member!, ct);
            return (object)new { status = "left" };
        }, memberRequired: true);

    /// <summary>
    /// Reports offensive or inappropriate content in a khatam (title, note or a
    /// name). Required by the Google Play user-generated content policy. The
    /// report is emailed to the site owner, who can close or delete the khatam.
    /// </summary>
    [HttpPost("{code}/report")]
    [Consumes("application/json")]
    public async Task<IActionResult> Report(
        string code,
        [FromBody] KhatamReportRequest report,
        [FromServices] Services.Email.IEmailService email,
        CancellationToken ct)
    {
        var reason = report.Reason?.Trim() ?? "";
        if (reason.Length is 0 or > 100)
            return BadRequest(new { error = "Please choose a reason." });

        var comment = report.Comment?.Trim();
        if (comment?.Length > 500)
            comment = comment[..500];

        KhatamView? khatam;
        try
        {
            khatam = await _store.GetAsync(code, null, ct);
        }
        catch (Exception ex) when (ex is SqliteException or IOException or UnauthorizedAccessException)
        {
            _logger.LogError(ex, "Group khatam storage failed.");
            return StatusCode(503, new { error = "Group khatam is temporarily unavailable. Please try again later." });
        }

        if (khatam is null)
            return NotFound(new { error = "No khatam found with this code." });

        var body =
            $"Khatam code: {khatam.Code}\n" +
            $"Reason: {reason}\n" +
            $"Comment: {(string.IsNullOrWhiteSpace(comment) ? "(none)" : comment)}\n\n" +
            $"Title: {khatam.Title}\n" +
            $"Dhikr: {khatam.Dhikr}\n" +
            $"Note: {khatam.Note ?? "(none)"}\n" +
            $"Members ({khatam.Members}): {string.Join(", ", khatam.Top.Select(m => m.Name))}\n\n" +
            "To remove it, delete the row from App_Data/khatam.db (table Khatams, and its Members rows).";

        try
        {
            await email.SendEmailAsync($"[Noor e Tasbeeh] Khatam reported: {reason}", body);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Could not email a khatam report for {Code}. {Body}", khatam.Code, body);
            return StatusCode(503, new { error = "The report could not be sent. Please try again later." });
        }

        return Ok(new { status = "received" });
    }

    private async Task<IActionResult> Run<T>(Func<string?, Task<T>> action, bool memberRequired)
    {
        var member = KhatamStore.HashMemberKey(Request.Headers[MemberHeader].ToString());

        if (memberRequired && member is null)
            return BadRequest(new { error = "This app version can't use group khatam. Please update Noor e Tasbeeh." });

        try
        {
            return Ok(await action(member));
        }
        catch (KhatamException ex)
        {
            return StatusCode(ex.StatusCode, new { error = ex.Message });
        }
        catch (OperationCanceledException) when (HttpContext.RequestAborted.IsCancellationRequested)
        {
            return new EmptyResult();
        }
        catch (Exception ex) when (ex is SqliteException or IOException or UnauthorizedAccessException or InvalidOperationException)
        {
            _logger.LogError(ex, "Group khatam storage failed.");
            return StatusCode(503, new { error = "Group khatam is temporarily unavailable. Please try again later." });
        }
    }
}
