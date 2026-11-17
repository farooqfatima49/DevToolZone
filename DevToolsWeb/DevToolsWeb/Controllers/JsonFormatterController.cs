namespace DevToolsZone.Controllers
{
    public class JsonFormatterController : Controller
    {
        // Only these converter pages exist. Any other /json-to-{type} URL returns 404
        // instead of an unlimited number of duplicate converter pages.
        private static readonly HashSet<string> SupportedTypes =
            new(StringComparer.OrdinalIgnoreCase) { "csharp", "typescript", "sql", "xml" };

        private readonly ILogger<JsonFormatterController> _logger;

        public JsonFormatterController(ILogger<JsonFormatterController> logger)
        {
            _logger = logger;
        }

        [Route("json-formatter")]
        public IActionResult Index()
        {
            return View();
        }

        [Route("json-to-{type}")]
        public IActionResult ModelConverter(string type)
        {
            if (string.IsNullOrWhiteSpace(type) || !SupportedTypes.Contains(type))
            {
                return NotFound();
            }

            ViewBag.Type = type.ToLowerInvariant();
            return View("Converter");
        }

        [Route("json-converter")]
        public IActionResult Converter()
        {
            ViewBag.Type = "all";
            return View();
        }

        [Route("json-comparer")]
        public IActionResult Comparer()
        {
            return View();
        }
    }
}
