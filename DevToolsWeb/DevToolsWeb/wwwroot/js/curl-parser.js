function parseCurl(curl) {

    curl =
        curl
            .replace(/\\\n/g, " ")
            .replace(/\n/g, " ");

    const result = {

        method: "GET",

        url: "",

        headers: [],

        body: ""
    };

    parseMethod(curl, result);

    parseUrl(curl, result);

    parseHeaders(curl, result);

    parseBody(curl, result);

    return result;
}
function parseMethod(curl, result) {

    const match =
        curl.match(/-X\s+([A-Z]+)/i);

    if (match) {

        result.method = match[1].toUpperCase();
        return;
    }

    // fallback logic
    if (curl.includes("--data") || curl.includes("-d") || curl.includes("--data-raw")) {
        result.method = "POST";
        return;
    }
    result.method = "GET";
}
function parseUrl(curl, result) {

    const match =
        curl.match(
            /curl\s+(?:-[^\s]+\s+)*['"]?(https?:\/\/[^\s'"]+)['"]?/i
        );

    if (match) {

        result.url = match[1];
    }
}
function parseHeaders(curl, result) {

    const headerMatches =
        curl.matchAll(/-H\s+(['"])(.*?)\1/g);

    for (const match of headerMatches) {

        const headerText = match[2];

        const colonIndex =
            headerText.indexOf(":");

        // Handle "_action;"
        if (colonIndex === -1) {

            const key =
                headerText.replace(";", "").trim();

            result.headers.push({
                key: key,
                value: ""
            });

            continue;
        }

        const key =
            headerText.substring(
                0,
                colonIndex
            ).trim();

        const value =
            headerText.substring(
                colonIndex + 1
            ).trim();

        result.headers.push({
            key,
            value
        });
    }
}
function parseBody(curl, result) {

    const patterns = [
        "--data-raw",
        "--data-binary",
        "--data",
        "-d"
    ];

    for (const token of patterns) {

        const index =
            curl.indexOf(token);

        if (index === -1)
            continue;

        const start =
            curl.indexOf("'", index);

        if (start === -1)
            continue;

        const end =
            curl.indexOf(
                "'",
                start + 1
            );

        if (end === -1)
            continue;

        result.body =
            curl.substring(
                start + 1,
                end
            );

        if (!result.method ||
            result.method === "GET") {

            result.method = "POST";
        }

        return;
    }
}