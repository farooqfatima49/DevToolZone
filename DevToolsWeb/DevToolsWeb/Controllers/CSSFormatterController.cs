using Microsoft.AspNetCore.Mvc;

namespace DevToolsWeb.Controllers
{
    public class CSSFormatterController : Controller
    {
        [Route("css-formatter")]
        public IActionResult Index()
        {
            return View();
        }
        [Route("box-shadow-generator")]
        public IActionResult BoxShadow()
        {
            return View();
        }
    }
}
