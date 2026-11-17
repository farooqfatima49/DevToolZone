namespace DevToolsZone.Controllers
{
    using Microsoft.AspNetCore.Mvc;
    using Services.Email;
    using System.Threading.Tasks;

    public class ContactController : Controller
    {
        private readonly IEmailService _emailService;
        private readonly ILogger<ContactController> _logger;
        private readonly IWebHostEnvironment _env;

        public ContactController(IEmailService emailService, ILogger<ContactController> logger, IWebHostEnvironment env)
        {
            _emailService = emailService;
            _logger = logger;
            _env = env;
        }

        [Route("contact")]
        public IActionResult Index()
        {
            return View();
        }

        [HttpPost]
        [Route("contact/send")]
        public async Task<IActionResult> Send([FromBody] ContactViewModel? model)
        {
            if (model == null || !ModelState.IsValid)
            {
                var errors = ModelState
                    .Where(x => x.Value?.Errors.Count > 0)
                    .ToDictionary(
                        x => x.Key,
                        x => x.Value!.Errors.Select(e => e.ErrorMessage).ToArray());

                return BadRequest(new
                {
                    success = false,
                    code = "VALIDATION_FAILED",
                    message = errors.Count > 0
                        ? "Please check the form: " + string.Join(" ", errors.SelectMany(e => e.Value))
                        : "The request was empty or not valid JSON.",
                    errors
                });
            }

            var body = $"Name: {model.Name}\nEmail: {model.Email}\n\nMessage:\n{model.Message}";

            try
            {
                // Newlines in a subject are invalid in a mail header (and a header-injection vector).
                var subject = model.Subject.Replace("\r", " ").Replace("\n", " ");
                await _emailService.SendEmailAsync($"[Contact] {subject}", body, model.Email);
            }
            catch (EmailSendException ex)
            {
                _logger.LogError(ex, "Contact email failed ({Reason}): {Detail}", ex.Reason, ex.Message);

                var (status, code, message) = ex.Reason switch
                {
                    EmailFailureReason.RateLimited => (StatusCodes.Status429TooManyRequests, "EMAIL_RATE_LIMITED",
                        "Our mail server is receiving too many messages right now. Please try again in a few minutes."),
                    EmailFailureReason.AuthenticationFailed => (StatusCodes.Status503ServiceUnavailable, "EMAIL_AUTH_FAILED",
                        "Our email service is misconfigured, so your message could not be delivered. Please try again later."),
                    EmailFailureReason.NotConfigured => (StatusCodes.Status503ServiceUnavailable, "EMAIL_NOT_CONFIGURED",
                        "Our email service is not set up yet, so your message could not be delivered. Please try again later."),
                    _ => (StatusCodes.Status503ServiceUnavailable, "EMAIL_UNAVAILABLE",
                        "We couldn't reach our mail server, so your message was not sent. Please try again in a few minutes.")
                };

                return StatusCode(status, new
                {
                    success = false,
                    code,
                    message,
                    // Technical detail only outside production, to avoid leaking server info.
                    detail = _env.IsDevelopment() ? ex.Message : null
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unexpected error while sending contact email");

                return StatusCode(StatusCodes.Status500InternalServerError, new
                {
                    success = false,
                    code = "UNEXPECTED_ERROR",
                    message = "Something went wrong while sending your message. Please try again later.",
                    detail = _env.IsDevelopment() ? ex.Message : null
                });
            }

            return Ok(new { success = true, message = "Thanks! Your message has been sent. We'll reply to your email address." });
        }
    }
}
