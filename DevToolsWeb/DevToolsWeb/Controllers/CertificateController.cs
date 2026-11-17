using Microsoft.AspNetCore.Mvc;

namespace DevToolsWeb.Controllers
{
    public class CertificateController : Controller
    {
        [Route("certificate")]
        public IActionResult Index()
        {
            return View();
        }
    }
}
