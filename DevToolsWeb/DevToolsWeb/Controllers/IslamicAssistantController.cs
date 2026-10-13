using CounterApp.AI.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System.ComponentModel.DataAnnotations;




[ApiController]
[Route("api/islamic-assistant")]
[EnableRateLimiting("ai")]
public sealed class IslamicAssistantController : ControllerBase
{
    private readonly GeminiService _geminiService;
    private readonly ILogger<IslamicAssistantController> _logger;

    public IslamicAssistantController(
        GeminiService geminiService,
        ILogger<IslamicAssistantController> logger)
    {
        _geminiService = geminiService;
        _logger = logger;
    }

    [HttpGet("health")]
    public IActionResult Health()
    {
        return Ok(new
        {
            status = "API is running",
            service = "Islamic Assistant"
        });
    }

    [HttpPost("ask")]
    public async Task<ActionResult<AskResponse>> Ask(
        [FromBody] AskRequest request,
        CancellationToken cancellationToken)
    {
        var question = request.Question.Trim();

        if (question.Length < 2)
        {
            return BadRequest(new
            {
                error = "Please enter a longer question."
            });
        }

        try
        {
            var answer = await _geminiService.AskAsync(
                question, cancellationToken);

            return Ok(new AskResponse
            {
                Answer = answer
            });
        }
        catch (GeminiQuotaException)
        {
            return StatusCode(429, new
            {
                error = "The AI quota is temporarily exhausted. " +
                        "Please try again later."
            });
        }
        catch (GeminiProviderException ex)
        {
            _logger.LogWarning(
                "AI provider returned HTTP status {StatusCode}.",
                ex.StatusCode);

            return StatusCode(502, new
            {
                error = "The AI service is temporarily unavailable."
            });
        }
        catch (GeminiEmptyResponseException)
        {
            return StatusCode(502, new
            {
                error = "The AI returned no usable answer."
            });
        }
        catch (InvalidOperationException ex)
            when (ex.Message.Contains(
                "not configured",
                StringComparison.OrdinalIgnoreCase))
        {
            _logger.LogError("Gemini API key is not configured.");

            return StatusCode(503, new
            {
                error = "The AI service is not configured yet."
            });
        }
        catch (OperationCanceledException)
            when (!cancellationToken.IsCancellationRequested)
        {
            return StatusCode(504, new
            {
                error = "The AI request timed out. Please try again."
            });
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(
                ex, "Unable to reach the AI provider.");

            return StatusCode(502, new
            {
                error = "Unable to reach the AI service."
            });
        }
    }
}

