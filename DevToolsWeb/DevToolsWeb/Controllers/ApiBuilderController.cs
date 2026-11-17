using Microsoft.AspNetCore.Mvc;
using System.Net.Http;

namespace DevToolsWeb.Controllers
{
    public class ApiBuilderController : Controller
    {
        [Route("api-builder")]
        public IActionResult Index()
        {
            return View();
        }
        //[HttpPost]
        //public async Task<IActionResult> Proxy([FromBody] ProxyRequest request)
        //{
        //    var client = _httpClientFactory.CreateClient();

        //    // forward request

        //    return Content(response);
        //}
    }
}
