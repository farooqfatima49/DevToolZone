using Microsoft.AspNetCore.Mvc;

namespace DevToolsWeb.Controllers
{
    public class HtmlPracticeController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
