const STORAGE_KEY = "dtw_api_builder";
const HISTORY_KEY =
    "dtw_api_history";
const FAVORITE_KEY =
    "dtw_api_favorites";
let requestModel = {};
let currentGenerator = "fetch";

document.addEventListener("DOMContentLoaded", () => {

    initTheme();

    initDynamicRows();

    loadSavedState();

    attachEvents();

    buildRequestModel();
    saveHistory()
    initCurlImport();
    initAuthBuilder();
    loadSharedRequest();
    initCurlModal();
   // initRequestSender();
    initTabs();

});

function attachEvents() {

    document.addEventListener("input", () => {

        saveState();

        buildRequestModel();
    });

}
function initDynamicRows() {

    document
        .getElementById("addHeaderBtn")
        .addEventListener("click", addHeaderRow);

    document
        .getElementById("addQueryBtn")
        .addEventListener("click", addQueryRow);

    document.addEventListener("click", function (e) {

        if (e.target.classList.contains("remove-btn")) {

            const row = e.target.closest("tr");

            row.remove();

            saveState();

            buildRequestModel();
        }

    });

}
function addHeaderRow() {

    const tbody =
        document.getElementById("headersBody");

    const row =
        document.createElement("tr");

    row.innerHTML = `
        <td>
            <input class="header-key" />
        </td>
        <td>
            <input class="header-value" />
        </td>
        <td>
            <button class="remove-btn">
                ✕
            </button>
        </td>
    `;

    tbody.appendChild(row);

}
function addQueryRow() {

    const tbody =
        document.getElementById("queryBody");

    const row =
        document.createElement("tr");

    row.innerHTML = `
        <td>
            <input class="query-key" />
        </td>
        <td>
            <input class="query-value" />
        </td>
        <td>
            <button class="remove-btn">
                ✕
            </button>
        </td>
    `;

    tbody.appendChild(row);

}
function saveState() {

    const state = {

        method:
            document.getElementById("httpMethod").value,

        url:
            document.getElementById("requestUrl").value,

        body:
            document.getElementById("requestBody").value,

        headers:
            getHeaders(),

        queryParams:
            getQueryParams()
    };

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state)
    );
}
function loadSavedState() {

    const json =
        localStorage.getItem(STORAGE_KEY);

    if (!json) return;

    const state =
        JSON.parse(json);

    document.getElementById("httpMethod").value =
        state.method || "GET";

    document.getElementById("requestUrl").value =
        state.url || "";

    document.getElementById("requestBody").value =
        state.body || "";

    loadHeaders(state.headers);

    loadQueryParams(state.queryParams);
}
function loadHeaders(headers) {

    if (!headers || headers.length === 0)
        return;

    const tbody =
        document.getElementById("headersBody");

    tbody.innerHTML = "";

    headers.forEach(h => {

        const row =
            document.createElement("tr");

        row.innerHTML = `
            <td>
                <input
                    class="header-key"
                    value="${escapeHtml(h.key)}" />
            </td>

            <td>
                <input
                    class="header-value"
                    value="${escapeHtml(h.value)}" />
            </td>

            <td>
                <button class="remove-btn">
                    ✕
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });
}
function loadQueryParams(params) {

    if (!params || params.length === 0)
        return;

    const tbody =
        document.getElementById("queryBody");

    tbody.innerHTML = "";

    params.forEach(p => {

        const row =
            document.createElement("tr");

        row.innerHTML = `
            <td>
                <input
                    class="query-key"
                    value="${escapeHtml(p.key)}" />
            </td>

            <td>
                <input
                    class="query-value"
                    value="${escapeHtml(p.value)}" />
            </td>

            <td>
                <button class="remove-btn">
                    ✕
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });
}
function getHeaders() {

    const headers = [];

    document
        .querySelectorAll("#headersBody tr")
        .forEach(row => {

            const key =
                row.querySelector(".header-key")
                    ?.value
                    ?.trim();

            const value =
                row.querySelector(".header-value")
                    ?.value
                    ?.trim();

            if (key) {

                headers.push({
                    key,
                    value
                });
            }
        });

    return headers;
}
function getQueryParams() {

    const params = [];

    document
        .querySelectorAll("#queryBody tr")
        .forEach(row => {

            const key =
                row.querySelector(".query-key")
                    ?.value
                    ?.trim();

            const value =
                row.querySelector(".query-value")
                    ?.value
                    ?.trim();

            if (key) {

                params.push({
                    key,
                    value
                });
            }
        });

    return params;
}


function buildRequestModel() {

    requestModel = {

        method:
            document
                .getElementById("httpMethod")
                .value,

        url:
            buildUrl(),

        body:
            document
                .getElementById("requestBody")
                .value,

        headers:
            applyAuthentication(
                getHeaders()
            ),

        queryParams:
            getQueryParams()
    };
   renderCode();
}
function escapeHtml(text) {

    if (!text)
        return "";

    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function buildUrl() {

    let rawUrl =
        document
            .getElementById("requestUrl")
            .value;

    if (!rawUrl)
        return "";

    const url =
        new URL(
            rawUrl,
            window.location.origin
        );

    url.search = "";

    getQueryParams()
        .forEach(p => {

            url.searchParams.append(
                p.key,
                p.value
            );

        });

    return url.toString();
}
function renderCode() {
    let code = "";

    switch (currentGenerator) {

        case "fetch":
            code = generateFetch();
            break;

        case "axios":
            code = generateAxios();
            break;

        case "curl":
            code = generateCurl();
            break;

        case "python":
            code = generatePython();
            break;

        case "csharp":
            code = generateCSharp();
            break;

        case "php":
            code = generatePhp();
            break;

        case "go":
            code = generateGo();
            break;
    }

    document.getElementById(
        "generatedCode"
    ).value = code;
}
function initAuthBuilder() {

    const authType =
        document.getElementById("authType");

    authType.addEventListener(
        "change",
        renderAuthFields
    );

    renderAuthFields();
}

document
    .querySelector(".copy-btn")
    .addEventListener("click", () => {

        navigator.clipboard.writeText(
            document.getElementById(
                "generatedCode"
            ).value
        );

    });
document
    .querySelector(".download-btn")
    .addEventListener("click", () => {

        const blob =
            new Blob(
                [
                    document.getElementById(
                        "generatedCode"
                    ).value
                ],
                {
                    type: "text/plain"
                });

        const a =
            document.createElement("a");

        a.href =
            URL.createObjectURL(blob);

        a.download =
            currentGenerator + ".txt";

        a.click();

    });
function initCurlImport() {

    document
        .getElementById("parseCurlBtn")
        .addEventListener("click", () => {

            const curl =
                document
                    .getElementById("curlInput")
                    .value;

            if (!curl.trim()) {
                showInfo("Paste cURL first")
                return;
            }

            try {

                const parsed =
                    parseCurl(curl);

                populateRequest(parsed);
                resetResponse();
                // close modal after import
                document.getElementById("curlModal")
                    .style.display = "none";

            } catch {
                showError("Invalid cURL")
                //alert("Invalid cURL");
            }

        });

}
function populateRequest(data) {

    document
        .getElementById("httpMethod")
        .value = data.method;

    document
        .getElementById("requestUrl")
        .value = data.url;

    document
        .getElementById("requestBody")
        .value = data.body || "";

    populateHeaders(data.headers);

    populateQueryString(data.url);

    saveState();

    buildRequestModel();
}
function populateHeaders(headers) {

    const tbody =
        document.getElementById(
            "headersBody"
        );

    tbody.innerHTML = "";

    headers.forEach(h => {

        const row =
            document.createElement("tr");

        row.innerHTML = `
            <td>
                <input
                    class="header-key"
                    value="${escapeHtml(h.key)}">
            </td>

            <td>
                <input
                    class="header-value"
                    value="${escapeHtml(h.value)}">
            </td>

            <td>
                <button class="remove-btn">
                    ✕
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });

}
function populateQueryString(url) {

    const tbody =
        document.getElementById(
            "queryBody"
        );

    tbody.innerHTML = "";

    try {

        const uri =
            new URL(url);

        uri.searchParams.forEach(
            (value, key) => {

                const row =
                    document.createElement("tr");

                row.innerHTML = `
                    <td>
                        <input
                            class="query-key"
                            value="${key}">
                    </td>

                    <td>
                        <input
                            class="query-value"
                            value="${value}">
                    </td>

                    <td>
                        <button class="remove-btn">
                            ✕
                        </button>
                    </td>
                `;

                tbody.appendChild(row);

            });

    } catch { }

}
function renderAuthFields() {

    const type =
        document.getElementById("authType")
            .value;

    const container =
        document.getElementById("authContainer");

    switch (type) {

        case "bearer":

            container.innerHTML = `
                <input
                    id="bearerToken"
                    placeholder="Bearer Token">
            `;
            break;

        case "basic":

            container.innerHTML = `
                <input
                    id="basicUser"
                    placeholder="Username">

                <input
                    id="basicPass"
                    placeholder="Password">
            `;
            break;

        case "apikey":

            container.innerHTML = `
                <input
                    id="apiKeyName"
                    placeholder="Header Name">

                <input
                    id="apiKeyValue"
                    placeholder="Key Value">
            `;
            break;

        default:

            container.innerHTML = "";
    }

}
function applyAuthentication(headers) {

    const type =
        document.getElementById("authType")
            .value;

    if (type === "bearer") {

        const token =
            document.getElementById("bearerToken")
                ?.value;

        if (token) {

            headers.push({
                key: "Authorization",
                value: `Bearer ${token}`
            });
        }

    }

    if (type === "basic") {

        const user =
            document.getElementById("basicUser")
                ?.value;

        const pass =
            document.getElementById("basicPass")
                ?.value;

        if (user) {

            headers.push({
                key: "Authorization",
                value: `Basic ${btoa(user + ":" + pass)}`
            });
        }

    }

    if (type === "apikey") {

        const key =
            document.getElementById("apiKeyName")
                ?.value;

        const value =
            document.getElementById("apiKeyValue")
                ?.value;

        if (key) {

            headers.push({
                key: key,
                value: value
            });
        }

    }

    return headers;
}
function initTabs() {
    document
        .querySelectorAll(".tab")
        .forEach(tab => {

            tab.addEventListener("click", () => {

                document
                    .querySelectorAll(".tab")
                    .forEach(t =>
                        t.classList.remove("active"));

                tab.classList.add("active");
                currentGenerator =
                    tab.dataset.type;

                renderCode();
            });

        });

}
function saveHistory() {

    let history =
        JSON.parse(
            localStorage.getItem(HISTORY_KEY)
            || "[]"
        );

    history.unshift({

        date: new Date(),

        request: requestModel
    });

    history =
        history.slice(0, 20);

    localStorage.setItem(
        HISTORY_KEY,
        JSON.stringify(history)
    );

}
document
    .getElementById("clearStorageBtn")
    ?.addEventListener("click", () => {

        localStorage.removeItem(
            STORAGE_KEY
        );

        location.reload();
    });
//document
//    .getElementById("showHistoryBtn")
//    .addEventListener("click", () => {

//        const history =
//            JSON.parse(
//                localStorage.getItem(HISTORY_KEY)
//                || "[]"
//            );

//        console.log(history);

//    });
//document
//    .getElementById("saveFavoriteBtn")
//    .addEventListener("click", () => {

//        let favorites =
//            JSON.parse(
//                localStorage.getItem(
//                    FAVORITE_KEY
//                ) || "[]"
//            );

//        favorites.push(requestModel);

//        localStorage.setItem(
//            FAVORITE_KEY,
//            JSON.stringify(favorites)
//        );

//    });
document
    .getElementById("generateShareBtn")
    .addEventListener("click", () => {

        const encoded =
            btoa(
                encodeURIComponent(
                    JSON.stringify(
                        requestModel
                    )
                )
            );

        const url =
            location.origin +
            location.pathname +
            "?share=" +
            encoded;

        navigator.clipboard
            .writeText(url);
        showSuccess("Link copied")
        //alert("Link copied");

    });
function loadSharedRequest() {

    const params =
        new URLSearchParams(
            location.search
        );

    const share =
        params.get("share");

    if (!share)
        return;

    try {

        const model =
            JSON.parse(
                decodeURIComponent(
                    atob(share)
                )
            );

        populateRequest(model);

    }
    catch { }
}
document
    .getElementById("postmanBtn")
    .addEventListener("click",
        exportPostman);
function exportPostman() {

    const collection = {

        info: {
            name: "DevToolsWorld Export",
            schema:
                "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
        },

        item: [{

            name:
                requestModel.url,

            request: {

                method:
                    requestModel.method,

                header:
                    requestModel.headers,

                body: {
                    mode: "raw",
                    raw:
                        requestModel.body
                },

                url:
                    requestModel.url
            }
        }]
    };

    downloadJson(
        collection,
        "postman-collection.json"
    );

}
document
    .getElementById("swaggerBtn")
    .addEventListener("click",
        exportOpenApi);
function exportOpenApi() {

    const openApi = {

        openapi: "3.0.0",

        info: {
            title: "Generated API",
            version: "1.0"
        },

        paths: {
            [new URL(requestModel.url).pathname]: {

                [requestModel.method.toLowerCase()]: {

                    summary:
                        "Generated Endpoint",

                    responses: {
                        "200": {
                            description: "Success"
                        }
                    }
                }
            }
        }
    };

    downloadJson(
        openApi,
        "openapi.json"
    );

}
function downloadJson(
    object,
    fileName
) {

    const blob =
        new Blob(
            [
                JSON.stringify(
                    object,
                    null,
                    2
                )
            ],
            {
                type:
                    "application/json"
            }
        );

    const a =
        document.createElement("a");

    a.href =
        URL.createObjectURL(blob);

    a.download =
        fileName;

    a.click();
}

document
    .getElementById("sendRequestBtn")
    .addEventListener("click",
        sendRequest);
function resetResponse() {

    hideResponseCard();
}
function showResponseCard() {

    const card =
        document.getElementById("responseCard");

    card.classList.add("show");
}
function hideResponseCard() {

    const card =
        document.getElementById("responseCard");

    const status =
        document.getElementById("responseStatus");

    const output =
        document.getElementById("responseOutput");

    card.classList.remove("show");

    status.innerText = "Ready";
    output.value = "";
}
async function sendRequest() {

    showResponseCard(); // 👈 SHOW ONLY ON SEND

    const status =
        document.getElementById("responseStatus");

    const output =
        document.getElementById("responseOutput");

    status.innerText = "Sending...";
    output.value = "";

    try {

        const headers = {};

        requestModel.headers.forEach(h => {
            headers[h.key] = h.value;
        });

        const options = {
            method: requestModel.method,
            headers: headers
        };

        if (
            requestModel.method !== "GET" &&
            requestModel.body &&
            requestModel.body.trim()
        ) {
            options.body = requestModel.body;
        }

        const start = performance.now();

        const response =
            await fetch(requestModel.url, options);

        const end = performance.now();

        let text = await response.text();

        try {
            text = JSON.stringify(
                JSON.parse(text),
                null,
                4
            );
        } catch { }

        status.innerText =
            `${response.status} ${response.statusText} (${Math.round(end - start)} ms)`;

        output.value = text;

    }
    catch (err) {

        status.innerText = "Failed";
        output.value = err.message;
    }
}

function initCurlModal() {

    const modal =
        document.getElementById("curlModal");

    document
        .getElementById("openCurlModalBtn")
        .addEventListener("click", () => {
            modal.style.display = "block";
        });

    document
        .getElementById("closeCurlModal")
        .addEventListener("click", () => {
            modal.style.display = "none";
        });

    window.addEventListener("click", (e) => {
        if (e.target === modal) {
            modal.style.display = "none";
        }
    });

}
function initTheme() {

    const toggle = document.getElementById("themeToggle");

    const savedTheme =
        localStorage.getItem("apiTheme");

    if (savedTheme) {

        document.documentElement
            .setAttribute("data-theme", savedTheme);

    }

    toggle.addEventListener("click", () => {

        const current =
            document.documentElement
                .getAttribute("data-theme");

        const next =
            current === "dark"
                ? "light"
                : "dark";

        document.documentElement
            .setAttribute("data-theme", next);

        localStorage.setItem(
            "apiTheme",
            next
        );

    });

}