using CounterApp.AI.Api.Services;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.ResponseCompression;
using Services;
using Services.Email;
using System.IO.Compression;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllersWithViews();
builder.Services.AddHttpClient<GeminiService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(240);
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode =
        StatusCodes.Status429TooManyRequests;

    options.AddFixedWindowLimiter("ai", limiter =>
    {
        limiter.PermitLimit = 10;
        limiter.Window = TimeSpan.FromMinutes(1);
        limiter.QueueLimit = 0;
        limiter.AutoReplenishment = true;
    });
});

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

// Friendly, non-indexed error pages for browser requests (404 etc.).
// API endpoints keep their own JSON/plain status responses.
app.UseWhen(
    context => !context.Request.Path.StartsWithSegments("/api")
               && !context.Request.Path.StartsWithSegments("/contact/send"),
    branch => branch.UseStatusCodePagesWithReExecute("/error/{0}"));

app.UseRouting();

app.UseRateLimiter();

app.UseAuthorization();

// Every page has a single attribute route on its controller action
// (e.g. [Route("json-formatter")]). The conventional route only remains
// as a fallback for actions without an attribute route.
app.MapControllers();
app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
