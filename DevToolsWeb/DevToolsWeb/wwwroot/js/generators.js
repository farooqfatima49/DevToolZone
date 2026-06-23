function generateFetch() {

    const headers = {};

    requestModel.headers.forEach(h => {
        headers[h.key] = h.value;
    });

    let bodyPart = "";

    if (
        requestModel.body &&
        requestModel.body.trim()
    ) {

        bodyPart = `,
    body: ${JSON.stringify(
            requestModel.body
        )}`;
    }

    return `fetch("${requestModel.url}", {
    method: "${requestModel.method}",
    headers: ${JSON.stringify(headers, null, 4)}${bodyPart}
})
.then(response => response.json())
.then(data => console.log(data))
.catch(error => console.error(error));`;
}
function generateAxios() {

    const headers = {};

    requestModel.headers.forEach(h => {

        headers[h.key] = h.value;

    });

    return `axios({
    method: "${requestModel.method.toLowerCase()}",
    url: "${requestModel.url}",
    headers: ${JSON.stringify(headers, null, 4)},
    data: ${requestModel.body || "{}"}
})
.then(response => {
    console.log(response.data);
})
.catch(error => {
    console.error(error);
});`;
}
function generateCurl() {

    let code =
        `curl -X ${requestModel.method} "${requestModel.url}"`;

    requestModel.headers.forEach(h => {

        code += ` \\
-H "${h.key}: ${h.value}"`;
    });

    if (requestModel.body?.trim()) {

        code += ` \\
-d '${requestModel.body}'`;
    }

    return code;
}
function generatePython() {

    const headers = {};

    requestModel.headers.forEach(h => {

        headers[h.key] = h.value;
    });

    return `import requests

url = "${requestModel.url}"

payload = ${requestModel.body || "{}"}

headers = ${JSON.stringify(headers, null, 4)}

response = requests.request(
    "${requestModel.method}",
    url,
    headers=headers,
    json=payload
)

print(response.text)`;
}

function generateCSharp() {

    return `using System.Net.Http;
using System.Text;

var client = new HttpClient();

var request = new HttpRequestMessage(
    HttpMethod.${requestModel.method},
    "${requestModel.url}");

var content =
new StringContent(
    @"${requestModel.body || ""}",
    Encoding.UTF8,
    "application/json");

request.Content = content;

var response =
await client.SendAsync(request);

var result =
await response.Content.ReadAsStringAsync();

Console.WriteLine(result);`;
}
function generatePhp() {

    return `<?php

$curl = curl_init();

curl_setopt_array($curl, [
    CURLOPT_URL => "${requestModel.url}",
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => "${requestModel.method}",
    CURLOPT_POSTFIELDS => '${requestModel.body || ""}'
]);

$response = curl_exec($curl);

curl_close($curl);

echo $response;
`;
}
function generateGo() {

    return `package main

import (
"bytes"
"fmt"
"io"
"net/http"
)

func main() {

payload := bytes.NewBuffer([]byte(
\`${requestModel.body || ""}\`
))

req, _ := http.NewRequest(
"${requestModel.method}",
"${requestModel.url}",
payload)

client := &http.Client{}

res, _ := client.Do(req)

defer res.Body.Close()

body, _ := io.ReadAll(res.Body)

fmt.Println(string(body))
}`;
}