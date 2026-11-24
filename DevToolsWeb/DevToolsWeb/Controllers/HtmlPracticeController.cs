using Microsoft.AspNetCore.Mvc;

namespace DevToolsWeb.Controllers
{
    public class HtmlPracticeController : Controller
    {
        [Route("html-practice")]
        public IActionResult Index()
        {
            return View();
        }

        // Companion book page for the HTML Magic Lab (Pixel Panda's HTML Adventures).
        [Route("html-practice-book")]
        public IActionResult Book()
        {
            return View();
        }
    }
}
