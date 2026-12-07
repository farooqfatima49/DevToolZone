using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Text.Json;
using Services.Email;

namespace DevToolsWeb.Security;

/// <summary>A user's report about an AI answer (sent by the Noor e Tasbeeh app).</summary>
public sealed class AnswerReportRequest
{
    public static readonly string[] AllowedReasons =
    [
        "Wrong or misleading religious information",
        "Offensive or inappropriate",
        "Doesn't answer my question",
        "Something else"
    ];

    [Required, StringLength(1000, MinimumLength = 1)]
    public string Question { get; set; } = "";

    [Required, StringLength(8000, MinimumLength = 1)]
    public string Answer { get; set; } = "";

    [Required, StringLength(100)]
    public string Reason { get; set; } = "";

    [StringLength(500)]
    public string? Comment { get; set; }

    [StringLength(40)]
    public string? AppVersion { get; set; }

    public DateTimeOffset? ReportedAt { get; set; }
}

/// <summary>
/// Saves answer reports as JSON lines in App_Data/assistant-reports/reports-YYYY-MM.jsonl
/// and emails each one to the site's address. No IP address or device id is stored.
/// Files older than <see cref="KeepMonths"/> months are deleted automatically
/// (this is the retention promised in the app's privacy policy).
/// </summary>
public sealed class AnswerReportStore
{
    public const int KeepMonths = 12;

    private static readonly SemaphoreSlim FileLock = new(1, 1);

    private readonly string _folder;
    private readonly IEmailService _email;
    private readonly ILogger<AnswerReportStore> _logger;

    public AnswerReportStore(
        IWebHostEnvironment environment,
        IEmailService email,
        ILogger<AnswerReportStore> logger)
    {
        _folder = Path.Combine(environment.ContentRootPath, "App_Data", "assistant-reports");
        _email = email;
        _logger = logger;
    }

    /// <summary>Returns true when the report was kept (file and/or email).</summary>
    public async Task<bool> SaveAsync(AnswerReportRequest report, CancellationToken cancellationToken)
    {
        var receivedAt = DateTimeOffset.UtcNow;
        var savedToFile = await TryWriteFileAsync(report, receivedAt, cancellationToken);
        var emailed = await TryEmailAsync(report, receivedAt);

        return savedToFile || emailed;
    }

    private async Task<bool> TryWriteFileAsync(
        AnswerReportRequest report, DateTimeOffset receivedAt, CancellationToken cancellationToken)
    {
        try
        {
            var line = JsonSerializer.Serialize(new
            {
                receivedAt,
                report.ReportedAt,
                report.AppVersion,
                report.Reason,
                report.Comment,
                report.Question,
                report.Answer
            });

            await FileLock.WaitAsync(cancellationToken);
            try
            {
                Directory.CreateDirectory(_folder);

                var file = Path.Combine(_folder,
                    $"reports-{receivedAt:yyyy-MM}.jsonl");
                await File.AppendAllTextAsync(file, line + Environment.NewLine, cancellationToken);

                DeleteOldFiles(receivedAt);
            }
            finally
            {
                FileLock.Release();
            }

            return true;
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogError(ex, "Could not save an answer report to disk.");
            return false;
        }
    }

    private void DeleteOldFiles(DateTimeOffset now)
    {
        var oldest = new DateTime(now.Year, now.Month, 1).AddMonths(-KeepMonths);

        foreach (var file in Directory.EnumerateFiles(_folder, "reports-*.jsonl"))
        {
            var name = Path.GetFileNameWithoutExtension(file); // reports-2026-11
            if (DateTime.TryParseExact(name["reports-".Length..], "yyyy-MM",
                    CultureInfo.InvariantCulture, DateTimeStyles.None, out var month) &&
                month < oldest)
            {
                File.Delete(file);
            }
        }
    }

    private async Task<bool> TryEmailAsync(AnswerReportRequest report, DateTimeOffset receivedAt)
    {
        try
        {
            var body =
                $"Reason: {report.Reason}\n" +
                $"Comment: {(string.IsNullOrWhiteSpace(report.Comment) ? "(none)" : report.Comment)}\n" +
                $"App version: {report.AppVersion ?? "?"}\n" +
                $"Received (UTC): {receivedAt:yyyy-MM-dd HH:mm}\n\n" +
                $"QUESTION\n{report.Question}\n\n" +
                $"AI ANSWER\n{report.Answer}\n";

            await _email.SendEmailAsync($"[Noor e Tasbeeh] Answer reported: {report.Reason}", body);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not email an answer report.");
            return false;
        }
    }
}
