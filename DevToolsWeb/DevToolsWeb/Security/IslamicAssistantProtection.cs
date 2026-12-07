using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;

namespace DevToolsWeb.Security;

/// <summary>
/// Limits for the Islamic Assistant API ("IslamicAssistant" section in appsettings.json).
/// </summary>
public sealed class IslamicAssistantProtectionOptions
{
    /// <summary>Questions one phone / network may ask per minute.</summary>
    public int AskPerMinutePerClient { get; set; } = 5;

    /// <summary>Questions one phone / network may ask per day.</summary>
    public int AskPerDayPerClient { get; set; } = 60;

    /// <summary>All questions together per hour: caps the Gemini bill even under attack.</summary>
    public int AskPerHourTotal { get; set; } = 600;

    /// <summary>Answer reports one phone / network may send per day.</summary>
    public int ReportsPerDayPerClient { get; set; } = 10;

    /// <summary>Group khatams one phone / network may create per day.</summary>
    public int KhatamCreatePerDayPerClient { get; set; } = 10;

    /// <summary>Group khatam joins / count updates per phone / network per minute.</summary>
    public int KhatamWritesPerMinutePerClient { get; set; } = 120;

    /// <summary>Group khatam reads (app refresh and the shared link page) per phone / network per minute.</summary>
    public int KhatamReadsPerMinutePerClient { get; set; } = 60;

    /// <summary>
    /// Keys the mobile app sends in the "X-App-Key" header. Empty = no key check
    /// (handy locally). A key inside an app can be extracted, so this only stops
    /// casual misuse; the rate limits above are the real protection.
    /// </summary>
    public string[] AppKeys { get; set; } = [];

    /// <summary>
    /// Header with the real client IP when the site is behind a proxy/CDN that
    /// sets it (e.g. "CF-Connecting-IP" for Cloudflare). Leave empty otherwise:
    /// a header that the proxy doesn't overwrite can be faked by anyone.
    /// </summary>
    public string? ClientIpHeader { get; set; }
}

public static class IslamicAssistantProtection
{
    public const string AppKeyHeader = "X-App-Key";

    private const string BasePath = "/api/islamic-assistant";
    private const string AskPath = "/api/islamic-assistant/ask";
    private const string ReportPath = "/api/islamic-assistant/report";
    private const string KhatamApiPath = "/api/khatam";
    private const string KhatamPagePath = "/khatam";

    /// <summary>
    /// Rate limits per client (IP address; IPv6 per /64 network) plus one total
    /// limit, for the assistant endpoints only. Other pages are not limited.
    /// </summary>
    public static IServiceCollection AddIslamicAssistantProtection(
        this IServiceCollection services, IConfiguration configuration)
    {
        var options = configuration.GetSection("IslamicAssistant")
            .Get<IslamicAssistantProtectionOptions>() ?? new();

        services.AddSingleton(options);

        services.AddRateLimiter(limiter =>
        {
            limiter.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            // 1) per client, short window
            var perClientShort = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                Kind(context) switch
                {
                    EndpointKind.Ask => Fixed($"ask-min:{ClientKey(context, options)}",
                        options.AskPerMinutePerClient, TimeSpan.FromMinutes(1)),
                    EndpointKind.Report => Fixed($"report-day:{ClientKey(context, options)}",
                        options.ReportsPerDayPerClient, TimeSpan.FromDays(1)),
                    EndpointKind.KhatamCreate => Fixed($"khatam-create-day:{ClientKey(context, options)}",
                        options.KhatamCreatePerDayPerClient, TimeSpan.FromDays(1)),
                    EndpointKind.KhatamWrite => Fixed($"khatam-write-min:{ClientKey(context, options)}",
                        options.KhatamWritesPerMinutePerClient, TimeSpan.FromMinutes(1)),
                    EndpointKind.KhatamRead => Fixed($"khatam-read-min:{ClientKey(context, options)}",
                        options.KhatamReadsPerMinutePerClient, TimeSpan.FromMinutes(1)),
                    _ => RateLimitPartition.GetNoLimiter("none")
                });

            // 2) per client, per day
            var perClientDay = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                Kind(context) == EndpointKind.Ask
                    ? Fixed($"ask-day:{ClientKey(context, options)}",
                        options.AskPerDayPerClient, TimeSpan.FromDays(1))
                    : RateLimitPartition.GetNoLimiter("none"));

            // 3) everyone together, per hour (protects the Gemini budget)
            var total = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                Kind(context) == EndpointKind.Ask
                    ? Fixed("ask-total", options.AskPerHourTotal, TimeSpan.FromHours(1))
                    : RateLimitPartition.GetNoLimiter("none"));

            limiter.GlobalLimiter = PartitionedRateLimiter.CreateChained(perClientShort, perClientDay, total);

            // The app shows the "error" text to the user.
            limiter.OnRejected = async (context, token) =>
            {
                var response = context.HttpContext.Response;

                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                    response.Headers.RetryAfter = ((int)Math.Ceiling(retryAfter.TotalSeconds)).ToString();

                await response.WriteAsJsonAsync(new
                {
                    error = Kind(context.HttpContext) switch
                    {
                        EndpointKind.Report => "Thank you – you have sent many reports today. Please try again tomorrow.",
                        EndpointKind.KhatamCreate => "You have created many khatams today. Please try again tomorrow.",
                        EndpointKind.KhatamWrite or EndpointKind.KhatamRead => "Too many requests. Please wait a moment and try again.",
                        _ => "You've asked many questions in a short time. Please wait a little and try again."
                    }
                }, token);
            };
        });

        return services;
    }

    /// <summary>Largest request body accepted by the assistant endpoints.</summary>
    public const long MaxBodyBytes = 32 * 1024;

    /// <summary>
    /// For the assistant endpoints (except the health check): rejects oversized
    /// bodies with a clear 413, and requests without a valid app key (when keys
    /// are configured) with 401.
    /// </summary>
    public static IApplicationBuilder UseIslamicAssistantAppKey(this IApplicationBuilder app)
    {
        var options = app.ApplicationServices.GetRequiredService<IslamicAssistantProtectionOptions>();
        var keys = options.AppKeys
            .Where(k => !string.IsNullOrWhiteSpace(k))
            .Select(k => Encoding.UTF8.GetBytes(k.Trim()))
            .ToArray();

        return app.UseWhen(
            context => (context.Request.Path.StartsWithSegments(BasePath) &&
                        !context.Request.Path.StartsWithSegments(BasePath + "/health")) ||
                       context.Request.Path.StartsWithSegments(KhatamApiPath),
            branch => branch.Use(async (context, next) =>
            {
                // Bodies without a length are still capped by [RequestSizeLimit].
                if (context.Request.ContentLength > MaxBodyBytes)
                {
                    context.Response.StatusCode = StatusCodes.Status413PayloadTooLarge;
                    await context.Response.WriteAsJsonAsync(new
                    {
                        error = context.Request.Path.StartsWithSegments(KhatamApiPath)
                            ? "The request is too large."
                            : "The question is too long."
                    });
                    return;
                }

                if (keys.Length > 0)
                {
                    var sent = Encoding.UTF8.GetBytes(context.Request.Headers[AppKeyHeader].ToString());

                    if (!keys.Any(key => CryptographicOperations.FixedTimeEquals(key, sent)))
                    {
                        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                        await context.Response.WriteAsJsonAsync(new
                        {
                            error = "This app version can't connect to the server. Please update Noor e Tasbeeh."
                        });
                        return;
                    }
                }

                await next();
            }));
    }

    private enum EndpointKind { Other, Ask, Report, KhatamCreate, KhatamWrite, KhatamRead }

    private static EndpointKind Kind(HttpContext context)
    {
        var method = context.Request.Method;
        var path = context.Request.Path;

        if (path.StartsWithSegments(KhatamApiPath, out var rest))
        {
            if (HttpMethods.IsGet(method))
                return EndpointKind.KhatamRead;

            // Khatam reports send an email: same daily limit as answer reports.
            if (HttpMethods.IsPost(method) && rest.Value?.EndsWith("/report", StringComparison.OrdinalIgnoreCase) == true)
                return EndpointKind.Report;

            var isCreate = HttpMethods.IsPost(method) && (!rest.HasValue || rest.Value == "/");
            return isCreate ? EndpointKind.KhatamCreate : EndpointKind.KhatamWrite;
        }

        // The page behind a shared khatam link.
        if (HttpMethods.IsGet(method) && path.StartsWithSegments(KhatamPagePath))
            return EndpointKind.KhatamRead;

        if (!HttpMethods.IsPost(method))
            return EndpointKind.Other;

        if (context.Request.Path.StartsWithSegments(AskPath))
            return EndpointKind.Ask;

        if (context.Request.Path.StartsWithSegments(ReportPath))
            return EndpointKind.Report;

        return EndpointKind.Other;
    }

    private static RateLimitPartition<string> Fixed(string key, int permits, TimeSpan window) =>
        RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = Math.Max(1, permits),
            Window = window,
            QueueLimit = 0,
            AutoReplenishment = true
        });

    // Who is calling: the IP address. IPv6 users get a whole /64 network each,
    // because one phone/router can switch between many addresses in it.
    private static string ClientKey(HttpContext context, IslamicAssistantProtectionOptions options)
    {
        IPAddress? address = null;

        if (!string.IsNullOrWhiteSpace(options.ClientIpHeader) &&
            context.Request.Headers.TryGetValue(options.ClientIpHeader, out var header))
        {
            var first = header.ToString().Split(',')[0].Trim();
            IPAddress.TryParse(first, out address);
        }

        address ??= context.Connection.RemoteIpAddress;

        if (address is null)
            return "unknown";

        if (address.IsIPv4MappedToIPv6)
            address = address.MapToIPv4();

        if (address.AddressFamily == AddressFamily.InterNetworkV6)
        {
            var bytes = address.GetAddressBytes();
            Array.Clear(bytes, 8, 8);
            return new IPAddress(bytes) + "/64";
        }

        return address.ToString();
    }
}
