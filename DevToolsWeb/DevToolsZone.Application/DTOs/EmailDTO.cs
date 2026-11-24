namespace Services
{
    public class EmailSettings
    {
        public string SmtpServer { get; set; }
        public int Port { get; set; }
        public string SenderName { get; set; }
        public string SenderEmail { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
    }
    public class GeminiSettings
    {
        public string ApiKey { get; set; }
        public string BaseUrl { get; set; }
        public string Model { get; set; }
        public int MaxOutputTokens { get; set; }

        /// <summary>Models tried in order when <see cref="Model"/> is overloaded or unavailable.</summary>
        public List<string> FallbackModels { get; set; } = new();

        /// <summary>Extra attempts per model for temporary errors (overloaded, 5xx, timeouts).</summary>
        public int MaxRetries { get; set; } = 2;

        /// <summary>Time limit for a single call to Gemini, in seconds.</summary>
        public int RequestTimeoutSeconds { get; set; } = 30;
    }
}
