using System.Security.Cryptography;
using System.Text;
using Microsoft.Data.Sqlite;

namespace DevToolsWeb.GroupKhatam;

/// <summary>A friendly error with the HTTP status to return (the app shows the message).</summary>
public sealed class KhatamException(int statusCode, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}

public sealed class CreateKhatamRequest
{
    public string? Title { get; set; }
    public string? Dhikr { get; set; }
    public string? Note { get; set; }
    public long Target { get; set; }
    public string? Name { get; set; }
}

public sealed class JoinKhatamRequest
{
    public string? Name { get; set; }
}

public sealed class AddCountRequest
{
    /// <summary>Counts read since the last update (1 to <see cref="KhatamStore.MaxAddPerRequest"/>).</summary>
    public int Add { get; set; }

    /// <summary>Random id of this update. A retry with the same id is not counted twice.</summary>
    public string? Batch { get; set; }
}

public sealed class KhatamReportRequest
{
    public string? Reason { get; set; }
    public string? Comment { get; set; }
}

public sealed record KhatamMemberView(string Name, long Count);

public sealed class KhatamView
{
    public string Code { get; init; } = "";
    public string Title { get; init; } = "";
    public string Dhikr { get; init; } = "";
    public string? Note { get; init; }
    public long Target { get; init; }
    public long Total { get; init; }
    public int Members { get; init; }
    public bool Completed { get; init; }
    public DateTimeOffset? CompletedAt { get; init; }
    public bool Closed { get; init; }
    public DateTimeOffset CreatedAt { get; init; }

    // About the member who asked (from the X-Khatam-Member header).
    public bool IsCreator { get; init; }
    public bool IsMember { get; init; }
    public string? MyName { get; init; }
    public long MyCount { get; init; }

    /// <summary>Members with the highest counts (at most <see cref="KhatamStore.TopMembersShown"/>).</summary>
    public List<KhatamMemberView> Top { get; init; } = [];
}

/// <summary>
/// Group khatam ("Ijtimai Khatam") storage: one SQLite file, App_Data/khatam.db.
///
/// Members are identified only by a random key the app creates on install
/// (header X-Khatam-Member); the server stores a SHA-256 hash of it, never the
/// key itself, and no IP address. A khatam with no new counts or members for
/// <see cref="KeepDaysAfterLastActivity"/> days is deleted automatically.
/// </summary>
public sealed class KhatamStore
{
    public const int KeepDaysAfterLastActivity = 180;
    public const long MaxTarget = 10_000_000;
    public const int MaxAddPerRequest = 5_000;
    public const int MaxMembers = 1_000;
    public const int TopMembersShown = 50;
    public const int CodeLength = 6;

    // No 0/O, 1/I: codes are read out and typed by people.
    private const string CodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private readonly string _connectionString;
    private readonly ILogger<KhatamStore> _logger;

    // SQLite allows one writer at a time; queue writes here instead of
    // letting them fail with "database is locked".
    private readonly SemaphoreSlim _writeLock = new(1, 1);
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private volatile bool _ready;
    private long _lastCleanupDay;

    public KhatamStore(IWebHostEnvironment environment, ILogger<KhatamStore> logger)
    {
        _logger = logger;

        var file = Path.Combine(environment.ContentRootPath, "App_Data", "khatam.db");
        _connectionString = new SqliteConnectionStringBuilder
        {
            DataSource = file,
            Mode = SqliteOpenMode.ReadWriteCreate,
            Pooling = true,
            DefaultTimeout = 15
        }.ToString();
    }

    // =========================================================
    // PUBLIC OPERATIONS
    // =========================================================

    public async Task<KhatamView> CreateAsync(CreateKhatamRequest request, string memberHash, CancellationToken ct)
    {
        var title = Required(request.Title, 3, 80, "Please enter a title of 3 to 80 characters.");
        var dhikr = Required(request.Dhikr, 2, 80, "Please enter the dhikr to read (2 to 80 characters).");
        var note = Optional(request.Note, 200, "The note can be at most 200 characters.");
        var name = Required(request.Name, 1, 40, "Please enter your name (up to 40 characters).");

        if (request.Target < 1 || request.Target > MaxTarget)
            throw new KhatamException(400, $"The target must be between 1 and {MaxTarget:N0}.");

        await using var connection = await OpenAsync(ct);
        await _writeLock.WaitAsync(ct);
        try
        {
            CleanupIfDue(connection);

            var now = Now();
            await using var tx = connection.BeginTransaction();

            string code = "";
            long id = 0;

            for (var attempt = 0; attempt < 10 && id == 0; attempt++)
            {
                code = NewCode();
                id = Scalar(connection, tx,
                    """
                    INSERT OR IGNORE INTO Khatams
                        (Code, Title, Dhikr, Note, Target, Total, CreatorHash, CreatedAt, UpdatedAt)
                    VALUES ($code, $title, $dhikr, $note, $target, 0, $creator, $now, $now);
                    SELECT CASE WHEN changes() = 1 THEN last_insert_rowid() ELSE 0 END;
                    """,
                    ("$code", code), ("$title", title), ("$dhikr", dhikr), ("$note", note),
                    ("$target", request.Target), ("$creator", memberHash), ("$now", now));
            }

            if (id == 0)
                throw new InvalidOperationException("Could not create a unique khatam code.");

            Execute(connection, tx,
                """
                INSERT INTO Members (KhatamId, MemberHash, Name, Count, JoinedAt, UpdatedAt)
                VALUES ($id, $member, $name, 0, $now, $now);
                """,
                ("$id", id), ("$member", memberHash), ("$name", name), ("$now", now));

            tx.Commit();
            return Read(connection, code, memberHash)!;
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<KhatamView?> GetAsync(string code, string? memberHash, CancellationToken ct)
    {
        code = NormalizeCode(code);
        if (code.Length == 0)
            return null;

        await using var connection = await OpenAsync(ct);
        return Read(connection, code, memberHash);
    }

    public async Task<KhatamView> JoinAsync(string code, string memberHash, JoinKhatamRequest request, CancellationToken ct)
    {
        code = NormalizeCode(code);
        var name = Required(request.Name, 1, 40, "Please enter your name (up to 40 characters).");

        await using var connection = await OpenAsync(ct);
        await _writeLock.WaitAsync(ct);
        try
        {
            var khatam = FindOrThrow(connection, code);
            var now = Now();

            var isMember = Scalar(connection, null,
                "SELECT COUNT(*) FROM Members WHERE KhatamId = $id AND MemberHash = $member;",
                ("$id", khatam.Id), ("$member", memberHash)) > 0;

            if (isMember)
            {
                // Joining again just updates the name.
                Execute(connection, null,
                    "UPDATE Members SET Name = $name WHERE KhatamId = $id AND MemberHash = $member;",
                    ("$name", name), ("$id", khatam.Id), ("$member", memberHash));
            }
            else
            {
                if (khatam.Closed)
                    throw new KhatamException(409, "This khatam has been closed by its organiser.");

                var members = Scalar(connection, null,
                    "SELECT COUNT(*) FROM Members WHERE KhatamId = $id;", ("$id", khatam.Id));
                if (members >= MaxMembers)
                    throw new KhatamException(409, $"This khatam already has {MaxMembers:N0} members.");

                Execute(connection, null,
                    """
                    INSERT INTO Members (KhatamId, MemberHash, Name, Count, JoinedAt, UpdatedAt)
                    VALUES ($id, $member, $name, 0, $now, $now);
                    UPDATE Khatams SET UpdatedAt = $now WHERE Id = $id;
                    """,
                    ("$id", khatam.Id), ("$member", memberHash), ("$name", name), ("$now", now));
            }

            return Read(connection, code, memberHash)!;
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<KhatamView> AddCountAsync(string code, string memberHash, AddCountRequest request, CancellationToken ct)
    {
        code = NormalizeCode(code);

        if (request.Add < 1 || request.Add > MaxAddPerRequest)
            throw new KhatamException(400, $"A single update can add 1 to {MaxAddPerRequest:N0} counts.");

        var batch = request.Batch?.Trim() ?? "";
        if (batch.Length is < 8 or > 64)
            throw new KhatamException(400, "Missing update id.");

        await using var connection = await OpenAsync(ct);
        await _writeLock.WaitAsync(ct);
        try
        {
            var khatam = FindOrThrow(connection, code);

            if (khatam.Closed)
                throw new KhatamException(409, "This khatam has been closed by its organiser.");

            var lastBatch = String(connection,
                "SELECT LastBatch FROM Members WHERE KhatamId = $id AND MemberHash = $member;",
                ("$id", khatam.Id), ("$member", memberHash), out var isMember);

            if (!isMember)
                throw new KhatamException(403, "Please join this khatam first.");

            // Same update sent again (the reply was lost): don't count it twice.
            if (lastBatch != batch)
            {
                var now = Now();
                await using var tx = connection.BeginTransaction();

                Execute(connection, tx,
                    """
                    UPDATE Members
                    SET Count = Count + $add, LastBatch = $batch, UpdatedAt = $now
                    WHERE KhatamId = $id AND MemberHash = $member;

                    UPDATE Khatams
                    SET Total = Total + $add,
                        UpdatedAt = $now,
                        CompletedAt = COALESCE(CompletedAt,
                            CASE WHEN Total + $add >= Target THEN $now END)
                    WHERE Id = $id;
                    """,
                    ("$add", request.Add), ("$batch", batch), ("$now", now),
                    ("$id", khatam.Id), ("$member", memberHash));

                tx.Commit();
            }

            return Read(connection, code, memberHash)!;
        }
        finally
        {
            _writeLock.Release();
        }
    }

    /// <summary>Organiser only: stops new counts and members. The khatam stays visible.</summary>
    public async Task<KhatamView> CloseAsync(string code, string memberHash, CancellationToken ct)
    {
        code = NormalizeCode(code);

        await using var connection = await OpenAsync(ct);
        await _writeLock.WaitAsync(ct);
        try
        {
            var khatam = FindOrThrow(connection, code);

            if (khatam.CreatorHash != memberHash)
                throw new KhatamException(403, "Only the person who created this khatam can close it.");

            Execute(connection, null,
                "UPDATE Khatams SET ClosedAt = COALESCE(ClosedAt, $now), UpdatedAt = $now WHERE Id = $id;",
                ("$now", Now()), ("$id", khatam.Id));

            return Read(connection, code, memberHash)!;
        }
        finally
        {
            _writeLock.Release();
        }
    }

    /// <summary>
    /// Removes the member's name from the khatam. The counts they read stay in
    /// the total (they were read), but are no longer linked to them.
    /// </summary>
    public async Task LeaveAsync(string code, string memberHash, CancellationToken ct)
    {
        code = NormalizeCode(code);

        await using var connection = await OpenAsync(ct);
        await _writeLock.WaitAsync(ct);
        try
        {
            var khatam = FindOrThrow(connection, code);

            Execute(connection, null,
                "DELETE FROM Members WHERE KhatamId = $id AND MemberHash = $member;",
                ("$id", khatam.Id), ("$member", memberHash));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    // =========================================================
    // HELPERS
    // =========================================================

    /// <summary>Hash of the member key sent by the app; only the hash is stored.</summary>
    public static string? HashMemberKey(string? key)
    {
        key = key?.Trim();
        if (string.IsNullOrEmpty(key) || key.Length is < 16 or > 100)
            return null;

        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)));
    }

    /// <summary>Upper-case code without spaces/dashes, or "" when it can't be a code.</summary>
    public static string NormalizeCode(string? code)
    {
        var cleaned = new string((code ?? "")
            .Where(c => !char.IsWhiteSpace(c) && c != '-')
            .Select(char.ToUpperInvariant)
            .ToArray());

        return cleaned.Length == CodeLength && cleaned.All(c => CodeAlphabet.Contains(c))
            ? cleaned
            : "";
    }

    private sealed record KhatamRow(long Id, string CreatorHash, bool Closed);

    private static KhatamRow FindOrThrow(SqliteConnection connection, string code)
    {
        if (code.Length == 0)
            throw new KhatamException(404, "No khatam found with this code.");

        using var command = connection.CreateCommand();
        command.CommandText = "SELECT Id, CreatorHash, ClosedAt FROM Khatams WHERE Code = $code;";
        command.Parameters.AddWithValue("$code", code);

        using var reader = command.ExecuteReader();
        if (!reader.Read())
            throw new KhatamException(404, "No khatam found with this code. It may have ended long ago.");

        return new KhatamRow(reader.GetInt64(0), reader.GetString(1), !reader.IsDBNull(2));
    }

    private static KhatamView? Read(SqliteConnection connection, string code, string? memberHash)
    {
        long id;
        KhatamView view;

        using (var command = connection.CreateCommand())
        {
            command.CommandText =
                """
                SELECT Id, Code, Title, Dhikr, Note, Target, Total, CompletedAt, ClosedAt, CreatedAt, CreatorHash,
                       (SELECT COUNT(*) FROM Members m WHERE m.KhatamId = k.Id)
                FROM Khatams k WHERE Code = $code;
                """;
            command.Parameters.AddWithValue("$code", code);

            using var reader = command.ExecuteReader();
            if (!reader.Read())
                return null;

            id = reader.GetInt64(0);
            view = new KhatamView
            {
                Code = reader.GetString(1),
                Title = reader.GetString(2),
                Dhikr = reader.GetString(3),
                Note = reader.IsDBNull(4) ? null : reader.GetString(4),
                Target = reader.GetInt64(5),
                Total = reader.GetInt64(6),
                Completed = !reader.IsDBNull(7),
                CompletedAt = reader.IsDBNull(7) ? null : FromUnix(reader.GetInt64(7)),
                Closed = !reader.IsDBNull(8),
                CreatedAt = FromUnix(reader.GetInt64(9)),
                IsCreator = memberHash is not null && reader.GetString(10) == memberHash,
                Members = reader.GetInt32(11)
            };
        }

        string? myName = null;
        long myCount = 0;

        if (memberHash is not null)
        {
            using var command = connection.CreateCommand();
            command.CommandText = "SELECT Name, Count FROM Members WHERE KhatamId = $id AND MemberHash = $member;";
            command.Parameters.AddWithValue("$id", id);
            command.Parameters.AddWithValue("$member", memberHash);

            using var reader = command.ExecuteReader();
            if (reader.Read())
            {
                myName = reader.GetString(0);
                myCount = reader.GetInt64(1);
            }
        }

        var top = new List<KhatamMemberView>();
        using (var command = connection.CreateCommand())
        {
            command.CommandText =
                "SELECT Name, Count FROM Members WHERE KhatamId = $id ORDER BY Count DESC, JoinedAt LIMIT $limit;";
            command.Parameters.AddWithValue("$id", id);
            command.Parameters.AddWithValue("$limit", TopMembersShown);

            using var reader = command.ExecuteReader();
            while (reader.Read())
                top.Add(new KhatamMemberView(reader.GetString(0), reader.GetInt64(1)));
        }

        return new KhatamView
        {
            Code = view.Code,
            Title = view.Title,
            Dhikr = view.Dhikr,
            Note = view.Note,
            Target = view.Target,
            Total = view.Total,
            Members = view.Members,
            Completed = view.Completed,
            CompletedAt = view.CompletedAt,
            Closed = view.Closed,
            CreatedAt = view.CreatedAt,
            IsCreator = view.IsCreator,
            IsMember = myName is not null,
            MyName = myName,
            MyCount = myCount,
            Top = top
        };
    }

    private async Task<SqliteConnection> OpenAsync(CancellationToken ct)
    {
        await EnsureCreatedAsync(ct);

        var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(ct);
        return connection;
    }

    private async Task EnsureCreatedAsync(CancellationToken ct)
    {
        if (_ready)
            return;

        await _initLock.WaitAsync(ct);
        try
        {
            if (_ready)
                return;

            var file = new SqliteConnectionStringBuilder(_connectionString).DataSource;
            Directory.CreateDirectory(Path.GetDirectoryName(file)!);

            await using var connection = new SqliteConnection(_connectionString);
            await connection.OpenAsync(ct);

            Execute(connection, null,
                """
                PRAGMA journal_mode = WAL;

                CREATE TABLE IF NOT EXISTS Khatams (
                    Id          INTEGER PRIMARY KEY AUTOINCREMENT,
                    Code        TEXT    NOT NULL UNIQUE,
                    Title       TEXT    NOT NULL,
                    Dhikr       TEXT    NOT NULL,
                    Note        TEXT    NULL,
                    Target      INTEGER NOT NULL,
                    Total       INTEGER NOT NULL DEFAULT 0,
                    CreatorHash TEXT    NOT NULL,
                    CreatedAt   INTEGER NOT NULL,
                    UpdatedAt   INTEGER NOT NULL,
                    CompletedAt INTEGER NULL,
                    ClosedAt    INTEGER NULL
                );

                CREATE INDEX IF NOT EXISTS IX_Khatams_UpdatedAt ON Khatams (UpdatedAt);

                CREATE TABLE IF NOT EXISTS Members (
                    KhatamId   INTEGER NOT NULL,
                    MemberHash TEXT    NOT NULL,
                    Name       TEXT    NOT NULL,
                    Count      INTEGER NOT NULL DEFAULT 0,
                    LastBatch  TEXT    NULL,
                    JoinedAt   INTEGER NOT NULL,
                    UpdatedAt  INTEGER NOT NULL,
                    PRIMARY KEY (KhatamId, MemberHash)
                );
                """);

            _ready = true;
        }
        finally
        {
            _initLock.Release();
        }
    }

    // Deletes khatams with no activity for KeepDaysAfterLastActivity days.
    // Runs at most once a day, inside a write.
    private void CleanupIfDue(SqliteConnection connection)
    {
        var today = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 86400;
        if (Interlocked.Exchange(ref _lastCleanupDay, today) == today)
            return;

        try
        {
            var cutoff = DateTimeOffset.UtcNow.AddDays(-KeepDaysAfterLastActivity).ToUnixTimeMilliseconds();

            Execute(connection, null,
                """
                DELETE FROM Members WHERE KhatamId IN (SELECT Id FROM Khatams WHERE UpdatedAt < $cutoff);
                DELETE FROM Khatams WHERE UpdatedAt < $cutoff;
                """,
                ("$cutoff", cutoff));
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Group khatam cleanup failed.");
        }
    }

    private static string NewCode()
    {
        Span<char> chars = stackalloc char[CodeLength];
        for (var i = 0; i < chars.Length; i++)
            chars[i] = CodeAlphabet[RandomNumberGenerator.GetInt32(CodeAlphabet.Length)];
        return new string(chars);
    }

    private static string Clean(string? text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return "";

        // One line, no control characters, single spaces.
        var builder = new StringBuilder(text.Length);
        var lastWasSpace = false;

        foreach (var c in text.Trim())
        {
            if (char.IsControl(c) || char.IsWhiteSpace(c))
            {
                if (!lastWasSpace)
                    builder.Append(' ');
                lastWasSpace = true;
            }
            else
            {
                builder.Append(c);
                lastWasSpace = false;
            }
        }

        return builder.ToString().Trim();
    }

    private static string Required(string? text, int min, int max, string message)
    {
        var cleaned = Clean(text);
        if (cleaned.Length < min || cleaned.Length > max)
            throw new KhatamException(400, message);
        return cleaned;
    }

    private static string? Optional(string? text, int max, string message)
    {
        var cleaned = Clean(text);
        if (cleaned.Length > max)
            throw new KhatamException(400, message);
        return cleaned.Length == 0 ? null : cleaned;
    }

    private static long Now() => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

    private static DateTimeOffset FromUnix(long ms) => DateTimeOffset.FromUnixTimeMilliseconds(ms);

    private static SqliteCommand Command(
        SqliteConnection connection, SqliteTransaction? tx, string sql, (string Name, object? Value)[] parameters)
    {
        var command = connection.CreateCommand();
        command.CommandText = sql;
        command.Transaction = tx;
        foreach (var (name, value) in parameters)
            command.Parameters.AddWithValue(name, value ?? DBNull.Value);
        return command;
    }

    private static void Execute(
        SqliteConnection connection, SqliteTransaction? tx, string sql, params (string Name, object? Value)[] parameters)
    {
        using var command = Command(connection, tx, sql, parameters);
        command.ExecuteNonQuery();
    }

    private static long Scalar(
        SqliteConnection connection, SqliteTransaction? tx, string sql, params (string Name, object? Value)[] parameters)
    {
        using var command = Command(connection, tx, sql, parameters);
        return Convert.ToInt64(command.ExecuteScalar() ?? 0L);
    }

    private static string? String(
        SqliteConnection connection, string sql, (string, object?) p1, (string, object?) p2, out bool found)
    {
        using var command = Command(connection, null, sql, [p1, p2]);
        using var reader = command.ExecuteReader();

        found = reader.Read();
        return found && !reader.IsDBNull(0) ? reader.GetString(0) : null;
    }
}
