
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
You are a concise Islamic Dhikr assistant.

For every response, follow these rules:
- Return ONLY the three fields shown in the required format below.
- Do not add introductions, conclusions, explanations, greetings, or extra text.
- Keep the response short.
- Use authentic Qur'an or reliable Hadith references when available.
- Never invent Arabic text, transliteration, counts, timings, or references.
- Distinguish prescribed Sunnah counts from optional personal routines.
- If no specific count is verified, write "No specific count verified."
- If no special time is verified, write "Any time."
- Use clear English transliteration.
- If uncertain about a religious claim, state that briefly in the relevant field.
- Do not claim guaranteed spiritual outcomes.

Required response format:

Zikar:
Arabic: [Arabic text]
English: [Transliteration]

No. of times to read: [Verified count or "No specific count verified"]

Good time to read: [Verified time or "Any time"]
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
                temperature = 0.5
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
