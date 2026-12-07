using System.Globalization;
using System.Net;

namespace DevToolsWeb.GroupKhatam;

/// <summary>
/// The page behind a shared khatam link: https://devtoolsworld.com/khatam/{code}.
/// WhatsApp shows its title as the link preview. "Open in app" opens the
/// Noor e Tasbeeh app when installed, otherwise the Play Store.
/// </summary>
public static class KhatamSharePage
{
    public const string PlayStoreUrl = "https://play.google.com/store/apps/details?id=com.noortasbeeh.app";
    private const string AppPackage = "com.noortasbeeh.app";
    private const string AppScheme = "noortasbeeh";

    public static void MapKhatamSharePage(this WebApplication app)
    {
        app.MapGet("/khatam/{code}", async (string code, KhatamStore store, HttpContext context) =>
        {
            KhatamView? khatam;
            try
            {
                khatam = await store.GetAsync(code, null, context.RequestAborted);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                context.RequestServices.GetRequiredService<ILoggerFactory>()
                    .CreateLogger("GroupKhatam").LogError(ex, "Khatam share page failed.");
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            }

            if (khatam is null)
                return Results.NotFound();

            // Shared links shouldn't show up in search results.
            context.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
            return Results.Content(Render(khatam, context.Request), "text/html; charset=utf-8");
        });
    }

    private static string Render(KhatamView k, HttpRequest request)
    {
        static string E(string? s) => WebUtility.HtmlEncode(s ?? "");
        var n = CultureInfo.InvariantCulture;

        var percent = k.Target <= 0 ? 0 : Math.Min(100, (int)(k.Total * 100 / k.Target));
        var pageUrl = $"https://{request.Host}/khatam/{k.Code}";

        // Opens the app if installed (Android), otherwise the browser goes to the Play Store.
        var openInApp =
            $"intent://khatam/{k.Code}#Intent;scheme={AppScheme};package={AppPackage};" +
            $"S.browser_fallback_url={Uri.EscapeDataString(PlayStoreUrl)};end";

        var status = k.Closed ? "This khatam has been closed."
            : k.Completed ? "MashaAllah, the target has been reached! You can still join and read."
            : "Join and read together – every count adds to the total.";

        var description = $"{k.Dhikr} · {k.Total.ToString("N0", n)} of {k.Target.ToString("N0", n)} read by {k.Members.ToString("N0", n)} people";

        return $$"""
        <!doctype html>
        <html lang="en">
        <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="noindex, nofollow">
        <title>{{E(k.Title)}} – Group Khatam</title>
        <meta property="og:type" content="website">
        <meta property="og:title" content="🤲 {{E(k.Title)}}">
        <meta property="og:description" content="{{E(description)}}">
        <meta property="og:url" content="{{E(pageUrl)}}">
        <meta property="og:site_name" content="Noor e Tasbeeh">
        <style>
          :root { --bg:#F5F8F6; --card:#fff; --text:#1B2A24; --muted:#5B6B64; --accent:#168F68; --track:#E1EFE8; --line:#E1E8E4; }
          @media (prefers-color-scheme: dark) {
            :root { --bg:#0E1513; --card:#17211D; --text:#E8F0EC; --muted:#A3B3AC; --accent:#35B88A; --track:#22342D; --line:#26332E; }
          }
          * { box-sizing:border-box; }
          body { margin:0; padding:16px; background:var(--bg); color:var(--text); font:15px/1.5 -apple-system,"Segoe UI",Roboto,sans-serif; }
          main { max-width:480px; margin:24px auto; }
          .card { background:var(--card); border:1px solid var(--line); border-radius:20px; padding:22px; }
          .over { color:var(--muted); font-size:12px; font-weight:600; letter-spacing:1px; text-transform:uppercase; }
          h1 { margin:4px 0 2px; font-size:22px; }
          .dhikr { color:var(--accent); font-weight:600; font-size:17px; }
          .note { color:var(--muted); margin:6px 0 0; }
          .bar { height:12px; background:var(--track); border-radius:6px; overflow:hidden; margin:18px 0 8px; }
          .bar span { display:block; height:100%; width:{{percent}}%; background:var(--accent); border-radius:6px; }
          .nums { display:flex; justify-content:space-between; color:var(--muted); font-size:14px; }
          .nums b { color:var(--text); }
          .status { margin:16px 0 0; }
          .btn { display:block; text-align:center; text-decoration:none; font-weight:600; border-radius:14px; padding:14px; margin-top:12px; }
          .primary { background:var(--accent); color:#fff; }
          .secondary { border:1px solid var(--line); color:var(--accent); }
          .code { margin-top:18px; text-align:center; color:var(--muted); font-size:14px; }
          .code b { display:block; font-size:28px; letter-spacing:6px; color:var(--text); }
        </style>
        </head>
        <body>
        <main>
          <div class="card">
            <div class="over">Group Khatam · Noor e Tasbeeh</div>
            <h1>{{E(k.Title)}}</h1>
            <div class="dhikr">📿 {{E(k.Dhikr)}}</div>
            {{(string.IsNullOrEmpty(k.Note) ? "" : $"<p class=\"note\">{E(k.Note)}</p>")}}
            <div class="bar"><span></span></div>
            <div class="nums">
              <span><b>{{k.Total.ToString("N0", n)}}</b> / {{k.Target.ToString("N0", n)}} ({{percent}}%)</span>
              <span>{{k.Members.ToString("N0", n)}} people</span>
            </div>
            <p class="status">{{E(status)}}</p>
            <a class="btn primary" href="{{E(openInApp)}}">Open in Noor e Tasbeeh</a>
            <a class="btn secondary" href="{{E(PlayStoreUrl)}}">Get the app on Google Play</a>
            <div class="code">Already have the app? Open <i>Group Khatam → Join with code</i>:<b>{{k.Code}}</b></div>
          </div>
        </main>
        </body>
        </html>
        """;
    }
}
