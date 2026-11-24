using Microsoft.Extensions.Options;
using System.Net;
using System.Net.Mail;
using System.Security.Authentication;

namespace Services.Email
{
    public class EmailService : IEmailService
    {
        private const int TimeoutMs = 15000;

        private readonly EmailSettings _settings;

        public EmailService(IOptions<EmailSettings> settings)
        {
            _settings = settings.Value;
        }

        public async Task SendEmailAsync(string subject, string body, string? replyTo = null)
        {
            ValidateSettings();

            // Gmail shows app passwords as "abcd efgh ijkl mnop"; the spaces are not part of the password.
          //  var password = _settings.Password.Replace(" ", string.Empty);
            var host = string.IsNullOrWhiteSpace(_settings.SmtpServer) ? "smtp.gmail.com" : _settings.SmtpServer;
            var port = _settings.Port > 0 ? _settings.Port : 587;

            using var mail = new MailMessage
            {
                From = new MailAddress(_settings.SenderEmail, _settings.SenderName),
                Subject = subject,
                Body = body,
                IsBodyHtml = false // body contains raw user input; never render it as HTML
            };
            mail.To.Add(_settings.SenderEmail);

            if (!string.IsNullOrWhiteSpace(replyTo))
            {
                mail.ReplyToList.Add(new MailAddress(replyTo));
            }

            using var smtp = new SmtpClient(host, port)
            {
                EnableSsl = true,
                DeliveryMethod = SmtpDeliveryMethod.Network,
                UseDefaultCredentials = false,
                Credentials = new NetworkCredential(_settings.Username, _settings.Password),
                Timeout = TimeoutMs
            };

            // SmtpClient.Timeout only applies to the synchronous Send(); SendMailAsync needs a token.
            using var cts = new CancellationTokenSource(TimeoutMs);
            try
            {
                await smtp.SendMailAsync(mail, cts.Token);
            }
            catch (OperationCanceledException ex) when (cts.IsCancellationRequested)
            {
                throw new EmailSendException(EmailFailureReason.Unavailable,
                    $"Timed out after {TimeoutMs / 1000}s connecting to or sending via {host}:{port}.", ex);
            }
            catch (SmtpException ex)
            {
                throw Classify(ex, host, port);
            }
            catch (Exception ex) when (ex is IOException or AuthenticationException or InvalidOperationException)
            {
                throw new EmailSendException(EmailFailureReason.Unavailable,
                    $"Could not talk to {host}:{port}: {ex.Message}", ex);
            }
        }

        private void ValidateSettings()
        {
            var missing = new List<string>();
            if (string.IsNullOrWhiteSpace(_settings.SenderEmail)) missing.Add(nameof(EmailSettings.SenderEmail));
            if (string.IsNullOrWhiteSpace(_settings.Username)) missing.Add(nameof(EmailSettings.Username));
            if (string.IsNullOrWhiteSpace(_settings.Password)) missing.Add(nameof(EmailSettings.Password));

            if (missing.Count > 0)
            {
                throw new EmailSendException(EmailFailureReason.NotConfigured,
                    "EmailSettings is missing: " + string.Join(", ", missing));
            }
        }

        private static EmailSendException Classify(SmtpException ex, string host, int port)
        {
            var detail = $"{ex.StatusCode}: {ex.Message} {ex.InnerException?.Message}".Trim();

            // Gmail rejects bad credentials with "5.7.0 Authentication Required" / "5.7.8 Username and Password not accepted".
            var text = (ex.Message + " " + ex.InnerException?.Message).ToLowerInvariant();
            if (ex.StatusCode == SmtpStatusCode.MustIssueStartTlsFirst
                || ex.StatusCode == SmtpStatusCode.ClientNotPermitted
                || text.Contains("5.7.0") || text.Contains("5.7.8") || text.Contains("5.7.9")
                || text.Contains("authentication") || text.Contains("not accepted"))
            {
                return new EmailSendException(EmailFailureReason.AuthenticationFailed, detail, ex);
            }

            if (ex.StatusCode == SmtpStatusCode.MailboxBusy
                || ex.StatusCode == SmtpStatusCode.ServiceNotAvailable
                || ex.StatusCode == SmtpStatusCode.InsufficientStorage
                || text.Contains("4.7.0") || text.Contains("rate") || text.Contains("limit"))
            {
                return new EmailSendException(EmailFailureReason.RateLimited, detail, ex);
            }

            // GeneralFailure with an inner socket/IO exception usually means the host cannot reach host:port
            // (many hosting providers block outbound SMTP) or the operation timed out.
            return new EmailSendException(EmailFailureReason.Unavailable,
                $"Could not send via {host}:{port}. {detail}", ex);
        }
    }

    public enum EmailFailureReason
    {
        NotConfigured,
        AuthenticationFailed,
        RateLimited,
        Unavailable
    }

    public class EmailSendException : Exception
    {
        public EmailFailureReason Reason { get; }

        public EmailSendException(EmailFailureReason reason, string message, Exception? inner = null)
            : base(message, inner)
        {
            Reason = reason;
        }
    }
}
