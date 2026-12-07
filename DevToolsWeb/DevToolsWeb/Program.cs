using CounterApp.AI.Api.Services;
using DevToolsWeb.Security;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.OpenApi.Models;
using Services;
using Services.Email;
using System.IO.Compression;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllersWithViews();

// ---- Swagger / OpenAPI ----
// Only JSON API endpoints (routes under /api) are documented. The MVC page controllers
// have no HTTP-verb attributes and would otherwise make Swashbuckle fail.
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "DevToolsWorld API",
        Version = "v1",
        Description = "Public JSON APIs used by DevToolsWorld tools."
    });

    options.DocInclusionPredicate((_, apiDescription) =>
        apiDescription.RelativePath?.StartsWith("api/", StringComparison.OrdinalIgnoreCase) == true);

    var xmlFile = Path.Combine(AppContext.BaseDirectory, $"{typeof(Program).Assembly.GetName().Name}.xml");
    if (File.Exists(xmlFile))
    {
        options.IncludeXmlComments(xmlFile);
    }
});
builder.Services.AddHttpClient<GeminiService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(240);
});

// Islamic Assistant API (used by the Noor e Tasbeeh app): rate limits per client
// and in total, an app key, and answer reports. Settings: "IslamicAssistant".
builder.Services.AddIslamicAssistantProtection(builder.Configuration);
builder.Services.AddSingleton<AnswerReportStore>();

// Group khatam for the same app: SQLite file App_Data/khatam.db (same protection).
builder.Services.AddSingleton<DevToolsWeb.GroupKhatam.KhatamStore>();

builder.Services.Configure<EmailSettings>(
    builder.Configuration.GetSection("EmailSettings"));
builder.Services.Configure<GeminiSettings>(
    builder.Configuration.GetSection("Gemini"));

builder.Services.AddTransient<IEmailService, EmailService>();
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true; // Important
    options.Providers.Add<GzipCompressionProvider>();
});

// Set compression level
builder.Services.Configure<GzipCompressionProviderOptions>(options =>
{
    options.Level = CompressionLevel.Fastest; // or Optimal
});
var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

// Send http:// and www. requests to the canonical https://devtoolsworld.com in a single
// permanent (301) hop. The default UseHttpsRedirection uses a temporary 307 and never
// strips "www", so http://www.… took two hops, which Search Console reports as redirect issues.
const string canonicalHost = "devtoolsworld.com";
app.Use(async (context, next) =>
{
    var host = context.Request.Host.Host;
    var isOurDomain = host.Equals(canonicalHost, StringComparison.OrdinalIgnoreCase)
                      || host.Equals("www." + canonicalHost, StringComparison.OrdinalIgnoreCase);
    if (isOurDomain && (!context.Request.IsHttps || !host.Equals(canonicalHost, StringComparison.OrdinalIgnoreCase)))
    {
        var target = $"https://{canonicalHost}{context.Request.PathBase}{context.Request.Path}{context.Request.QueryString}";
        context.Response.Redirect(target, permanent: true);
        return;
    }
    await next();
});

// Fallback for any other host (e.g. localhost in development).
app.UseHttpsRedirection();

app.UseResponseCompression();

// Permanently redirect legacy / duplicate URLs (e.g. /Home/About) to the single
// canonical URL of each page so search engines don't index duplicate content.
var legacyRedirects = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
{
    ["/home"] = "/",
    ["/home/index"] = "/",
    ["/home/about"] = "/about",
    ["/home/faq"] = "/faq",
    ["/home/alltools"] = "/tools",
    ["/home/privacy"] = "/privacy-policy",
    ["/home/terms"] = "/terms-and-conditions",
    ["/jsonformatter"] = "/json-formatter",
    ["/jsonformatter/index"] = "/json-formatter",
    ["/jsonformatter/converter"] = "/json-converter",
    ["/jsonformatter/comparer"] = "/json-comparer",
    ["/baseconverter"] = "/base64-encoder-decoder",
    ["/baseconverter/index"] = "/base64-encoder-decoder",
    ["/javascriptformatter"] = "/javascript-obfuscator",
    ["/javascriptformatter/index"] = "/javascript-obfuscator",
    ["/cssformatter"] = "/css-formatter",
    ["/cssformatter/index"] = "/css-formatter",
    ["/cssformatter/boxshadow"] = "/box-shadow-generator",
    ["/apibuilder"] = "/api-builder",
    ["/apibuilder/index"] = "/api-builder",
    ["/htmlpractice"] = "/html-practice",
    ["/htmlpractice/index"] = "/html-practice",
    ["/calculator"] = "/zakat-calculator",
    ["/calculator/index"] = "/zakat-calculator",
    ["/contact/index"] = "/contact",
    ["/sitemap"] = "/sitemap.xml",
};
app.Use(async (context, next) =>
{
    var path = context.Request.Path.Value ?? "/";
    var trimmed = path.Length > 1 ? path.TrimEnd('/') : path;
    if (legacyRedirects.TryGetValue(trimmed, out var target))
    {
        context.Response.Redirect(target + context.Request.QueryString, permanent: true);
        return;
    }
    await next();
});

app.UseStaticFiles();

// Reject Islamic Assistant calls that don't come from the app (when keys are configured).
app.UseIslamicAssistantAppKey();

// Swagger UI at /swagger. On by default in Development only; set "Swagger:Enabled": true
// to expose it elsewhere (the /api/islamic-assistant/ask endpoint uses paid AI quota).
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "DevToolsWorld API v1");
        options.DocumentTitle = "DevToolsWorld API";
    });
}

// Friendly, non-indexed error pages for browser requests (404 etc.).
// API endpoints keep their own JSON/plain status responses.
app.UseWhen(
    context => !context.Request.Path.StartsWithSegments("/api")
               && !context.Request.Path.StartsWithSegments("/swagger")
               && !context.Request.Path.StartsWithSegments("/contact/send"),
    branch => branch.UseStatusCodePagesWithReExecute("/error/{0}"));

app.UseRouting();

app.UseRateLimiter();

app.UseAuthorization();

// Every page has a single attribute route on its controller action
// (e.g. [Route("json-formatter")]). The conventional route only remains
// as a fallback for actions without an attribute route.
app.MapControllers();

// Page behind shared khatam links: /khatam/{code}
DevToolsWeb.GroupKhatam.KhatamSharePage.MapKhatamSharePage(app);

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
