
using Microsoft.Extensions.Options;
using Services;
using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CounterApp.AI.Api.Services;

public sealed class GeminiService
{
    private readonly HttpClient _httpClient;
    private readonly GeminiSettings _settings;

    private const string SystemInstruction = """
        You are an Islamic information assistant for a Tasbeeh app.

        Answer questions about dhikr, duas, prayer-related remembrance,
        meanings, and general Islamic knowledge respectfully and clearly.

        Rules:
        1. Prefer the Quran and authentic hadith.
        2. Never invent a Quran verse, Arabic supplication, hadith,
           source reference, or religiously prescribed repetition count.
        3. Clearly distinguish an established Sunnah count from a
           suggested personal routine.
        4. If you cannot verify a reference, say so.
        5. Do not promise that a particular dhikr guarantees an outcome.
        6. Do not issue definitive fatwas. Refer complex rulings to a
           qualified Islamic scholar.
        7. Answer in the language used by the user when possible.
        8. Keep answers concise and suitable for a mobile screen.
        9. Include Arabic, transliteration, translation, source,
           repetition guidance, and estimated time when relevant.
        10. Never pretend to be a human scholar.
        """;

    public GeminiService(
        HttpClient httpClient,
        IOptions<GeminiSettings> settings)
    {
        _httpClient = httpClient;
        _settings = settings.Value;
    }

    public async Task<string> AskAsync(
        string question,
        CancellationToken cancellationToken)
    {
        string apiKey = _settings.ApiKey;
        string model = _settings.Model;
        string baseUrl = _settings.BaseUrl;

        if (string.IsNullOrEmpty(apiKey))
        {
            throw new InvalidOperationException(
                "Gemini API key is not configured.");
        }

        var maxTokens = _settings.MaxOutputTokens;

        var endpoint =
            $"{baseUrl.TrimEnd('/')}/v1beta/models/" +
            $"{Uri.EscapeDataString(model)}:generateContent";

        using var request = new HttpRequestMessage(
            HttpMethod.Post, endpoint);

        request.Headers.Add("x-goog-api-key", apiKey);

        request.Content = JsonContent.Create(new
        {
            systemInstruction = new
            {
                parts = new[]
                {
                    new { text = SystemInstruction }
                }
            },
            contents = new[]
            {
                new
                {
                    role = "user",
                    parts = new[]
                    {
                        new { text = question }
                    }
                }
            },
            generationConfig = new
            {
                maxOutputTokens = maxTokens,
                temperature = 0.2
            }
        });

        using var response = await _httpClient.SendAsync(
            request,
            HttpCompletionOption.ResponseHeadersRead,
            cancellationToken);

        if (response.StatusCode == HttpStatusCode.TooManyRequests)
        {
            throw new GeminiQuotaException();
        }

        if (!response.IsSuccessStatusCode)
        {
            // Do not expose the provider's raw error or API key
            // to the mobile client.
            throw new GeminiProviderException(
                (int)response.StatusCode);
        }

        await using var stream =
            await response.Content.ReadAsStreamAsync(
                cancellationToken);

        using var document = await JsonDocument.ParseAsync(
            stream, cancellationToken: cancellationToken);

        var root = document.RootElement;

        if (!root.TryGetProperty("candidates", out var candidates) ||
            candidates.GetArrayLength() == 0)
        {
            throw new GeminiEmptyResponseException();
        }

        var candidate = candidates[0];

        if (!candidate.TryGetProperty("content", out var content) ||
            !content.TryGetProperty("parts", out var parts))
        {
            throw new GeminiEmptyResponseException();
        }

        var answer = string.Join(
            "\n",
            parts.EnumerateArray()
                .Where(part => part.TryGetProperty("text", out _))
                .Select(part => part.GetProperty("text").GetString())
                .Where(text => !string.IsNullOrWhiteSpace(text)));

        if (string.IsNullOrWhiteSpace(answer))
        {
            throw new GeminiEmptyResponseException();
        }

        return answer.Trim();
    }
}

public sealed class GeminiQuotaException : Exception;

public sealed class GeminiEmptyResponseException : Exception;

public sealed class GeminiProviderException : Exception
{
    public int StatusCode { get; }

    public GeminiProviderException(int statusCode)
        : base("The AI provider returned an unsuccessful response.")
    {
        StatusCode = statusCode;
    }
}
public sealed class AskRequest
{
    [Required]
    [StringLength(1000, MinimumLength = 2)]
    public string Question { get; set; } = "";
}
public sealed class AskResponse
{
    public string Answer { get; set; } = "";
    public string Disclaimer { get; set; } =
        "Verify religious rulings and references with a qualified scholar.";
}
