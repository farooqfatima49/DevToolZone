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
    }
}
