using CounterApp.AI.Api.Services;
using Microsoft.AspNetCore.Mvc;
using DevToolsWeb.Security;
using System.ComponentModel.DataAnnotations;




/// <summary>
/// Islamic Assistant: answers questions using the Gemini AI model.
/// Rate limited per client and in total (see Security/IslamicAssistantProtection.cs).
/// </summary>
[ApiController]
[Route("api/islamic-assistant")]
[RequestSizeLimit(IslamicAssistantProtection.MaxBodyBytes)] // questions and reports are small
[Produces("application/json")]
[Tags("Islamic Assistant")]
public sealed class IslamicAssistantController : ControllerBase
{
    private readonly GeminiService _geminiService;
    private readonly ILogger<IslamicAssistantController> _logger;

    public IslamicAssistantController(
        GeminiService geminiService,
        ILogger<IslamicAssistantController> logger)
    {
        _geminiService = geminiService;
        _logger = logger;
    }

    /// <summary>Checks that the Islamic Assistant API is running.</summary>
    /// <response code="200">The API is running.</response>
    [HttpGet("health")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult Health()
    {
        return Ok(new
        {
            status = "API is running",
            service = "Islamic Assistant"
        });
    }

    /// <summary>Asks the assistant a question and returns the AI-generated answer.</summary>
    /// <remarks>
    /// Example request:
    ///
    ///     POST /api/islamic-assistant/ask
    ///     { "question": "What are the five pillars of Islam?" }
    ///
    /// Each call uses AI quota.
    /// </remarks>
    /// <param name="request">The question, 2 to 1000 characters.</param>
    /// <param name="cancellationToken">Cancels the request if the client disconnects.</param>
    /// <response code="200">The answer, with a disclaimer.</response>
    /// <response code="400">The question is missing, too short or too long.</response>
    /// <response code="429">Too many requests, or the AI quota is exhausted.</response>
    /// <response code="502">The AI provider failed or returned no usable answer.</response>
    /// <response code="503">The AI service is not configured.</response>
    /// <response code="504">The AI request timed out.</response>
    [HttpPost("ask")]
    [Consumes("application/json")]
    [ProducesResponseType(typeof(AskResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    [ProducesResponseType(StatusCodes.Status504GatewayTimeout)]
    public async Task<ActionResult<AskResponse>> Ask(
        [FromBody] AskRequest request,
        CancellationToken cancellationToken)
    {
        var question = request.Question.Trim();

        if (question.Length < 2)
        {
            return BadRequest(new
            {
                error = "Please enter a longer question."
            });
        }

        try
        {
            var answer = await _geminiService.AskAsync(
                question, cancellationToken);

            return Ok(new AskResponse
            {
                Answer = answer
            });
        }
        catch (GeminiQuotaException)
        {
            return StatusCode(429, new
            {
                error = "The AI quota is temporarily exhausted. " +
                        "Please try again later."
            });
        }
        catch (GeminiProviderException ex)
        {
            _logger.LogWarning(
                "AI provider returned HTTP status {StatusCode}.",
                ex.StatusCode);

            return StatusCode(502, new
            {
                error = "The AI service is temporarily unavailable."
            });
        }
        catch (GeminiEmptyResponseException)
        {
            return StatusCode(502, new
            {
                error = "The AI returned no usable answer."
            });
        }
        catch (InvalidOperationException ex)
            when (ex.Message.Contains(
                "not configured",
                StringComparison.OrdinalIgnoreCase))
        {
            _logger.LogError("Gemini API key is not configured.");

            return StatusCode(503, new
            {
                error = "The AI service is not configured yet."
            });
        }
        catch (OperationCanceledException)
            when (!cancellationToken.IsCancellationRequested)
        {
            return StatusCode(504, new
            {
                error = "The AI request timed out. Please try again."
            });
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(
                ex, "Unable to reach the AI provider.");

            return StatusCode(502, new
            {
                error = "Unable to reach the AI service."
            });
        }
    }

    /// <summary>Reports a wrong or inappropriate AI answer (from the Noor e Tasbeeh app).</summary>
    /// <remarks>
    /// Required by the Google Play AI-generated content policy. Each report is saved
    /// on the server (kept 12 months) and emailed to the site owner for review.
    /// Limited to 10 reports per client per day.
    /// </remarks>
    /// <response code="200">The report was received.</response>
    /// <response code="400">Missing fields or an unknown reason.</response>
    /// <response code="429">Too many reports today.</response>
    /// <response code="500">The report could not be stored (the app retries later).</response>
    [HttpPost("report")]
    [Consumes("application/json")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> Report(
        [FromBody] AnswerReportRequest report,
        [FromServices] AnswerReportStore store,
        CancellationToken cancellationToken)
    {
        if (!AnswerReportRequest.AllowedReasons.Contains(report.Reason))
        {
            return BadRequest(new { error = "Unknown report reason." });
        }

        if (!await store.SaveAsync(report, cancellationToken))
        {
            return StatusCode(500, new
            {
                error = "The report could not be saved. It will be sent again later."
            });
        }

        return Ok(new { status = "received" });
    }
}

