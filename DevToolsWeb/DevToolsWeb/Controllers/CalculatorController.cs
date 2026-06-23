using Microsoft.AspNetCore.Mvc;

namespace DevToolsWeb.Controllers
{
    public class CalculatorController : Controller
    {
        [Route("zakat-calculator")]
        public IActionResult Index()
        {
            return View();
        }
    }
}
