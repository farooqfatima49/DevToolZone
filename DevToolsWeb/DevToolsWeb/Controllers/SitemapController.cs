using Microsoft.AspNetCore.Mvc;
using System.Text;
using System.Xml.Linq;

namespace DevToolsWeb.Controllers
{
    public class SitemapController : Controller
    {
        private readonly IConfiguration _configuration;

        public SitemapController(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        // Only indexable, content-rich pages belong in the sitemap.
        // Utility pages (certificate, blob converter, error pages) are intentionally excluded.
        private static readonly (string Path, string ChangeFreq, string Priority)[] Pages =
        {
            ("/", "weekly", "1.0"),
            ("/tools", "weekly", "0.9"),
            ("/json-formatter", "monthly", "0.9"),
            ("/json-comparer", "monthly", "0.8"),
            ("/json-converter", "monthly", "0.8"),
            ("/json-to-csharp", "monthly", "0.8"),
            ("/json-to-typescript", "monthly", "0.8"),
            ("/json-to-sql", "monthly", "0.8"),
            ("/json-to-xml", "monthly", "0.8"),
            ("/api-builder", "monthly", "0.8"),
            ("/css-formatter", "monthly", "0.8"),
            ("/box-shadow-generator", "monthly", "0.8"),
            ("/base64-encoder-decoder", "monthly", "0.8"),
            ("/javascript-obfuscator", "monthly", "0.7"),
            ("/html-practice", "monthly", "0.8"),
            ("/html-practice-book", "weekly", "0.9"),
            ("/about", "yearly", "0.5"),
            ("/faq", "monthly", "0.5"),
            ("/contact", "yearly", "0.4"),
            ("/privacy-policy", "yearly", "0.3"),
            ("/terms-and-conditions", "yearly", "0.3"),
        };

        [Route("sitemap.xml")]
        public IActionResult Index()
        {
            // Use the configured public URL (https://devtoolsworld.com) so the sitemap never
            // advertises http:// or internal host names when running behind a proxy.
            var baseUrl = (_configuration["AppSettings:BaseUrl"] ?? $"{Request.Scheme}://{Request.Host}").TrimEnd('/');

            XNamespace ns = "http://www.sitemaps.org/schemas/sitemap/0.9";
            var sitemap = new XDocument(new XDeclaration("1.0", "utf-8", "yes"),
                new XElement(ns + "urlset",
                    Pages.Select(p =>
                        new XElement(ns + "url",
                            new XElement(ns + "loc", baseUrl + (p.Path == "/" ? "/" : p.Path)),
                            new XElement(ns + "changefreq", p.ChangeFreq),
                            new XElement(ns + "priority", p.Priority)
                        )
                    )
                )
            );

            return Content(sitemap.ToString(), "application/xml", Encoding.UTF8);
        }
    }
}
