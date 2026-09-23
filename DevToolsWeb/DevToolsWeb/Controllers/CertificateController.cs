using Microsoft.AspNetCore.Mvc;

namespace DevToolsWeb.Controllers
{
    public class CertificateController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
