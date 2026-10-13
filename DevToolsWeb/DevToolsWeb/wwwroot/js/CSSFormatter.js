//let inputEditor, outputEditor;

//require.config({
//    paths: {
//        vs: 'https://unpkg.com/monaco-editor@0.45.0/min/vs'
//    }
//});
//window.MonacoEnvironment = {
//    getWorkerUrl: function () {
//        return `data:text/javascript;charset=utf-8,${encodeURIComponent(`
//                    self.MonacoEnvironment = { baseUrl: 'https://unpkg.com/monaco-editor@0.45.0/min/' };
//                    importScripts('https://unpkg.com/monaco-editor@0.45.0/min/vs/base/worker/workerMain.js');
//                `)}`;
//    }
//};
//require(["vs/editor/editor.main"], function () {

//    inputEditor = monaco.editor.create(document.getElementById("inputEditor"), {
//        value: "",
//        language: "css",
//        theme: "vs",
//        automaticLayout: true,
//        formatOnPaste: true,
//        formatOnType: true
//    });

//    outputEditor = monaco.editor.create(document.getElementById("outputEditor"), {
//        value: "",
//        language: "css",
//        theme: "vs",
//        readOnly: true,
//        automaticLayout: true
//    });
//    inputEditor.onDidChangeModelContent(() => {
//        toggleButtons();
//    });
//    outputEditor.onDidChangeModelContent(() => {
//        toggleOutputButtons();
//    });

//}, function (err) {
//    console.error("Monaco failed to load:", err);
//});
function getInput() {
    return inputEditor.getValue();
}

const btnFormat = document.getElementById("btnFormat");
const btnValidate = document.getElementById("btnValidate");
const btnMinify = document.getElementById("btnMinify");
const btnBeautify = document.getElementById("btnBeautify");
const btnPrefix = document.getElementById("btnPrefix");

const textareaButtons = [btnFormat, btnValidate, btnBeautify, btnMinify, btnPrefix];

const btnCopy = document.getElementById("btnCopy");
const btnDownload = document.getElementById("btnDownload");
const btnClear = document.getElementById("btnClear");
const OutputButtons = [btnCopy, btnDownload, btnClear];
function setOutput(val) {
    outputEditor.setValue(val);
}
function toggleButtons() {
    if (!inputEditor) return;

    const css = inputEditor.getValue().trim();
    const hasText = css.length > 0;
    toggleMainButtons(hasText, textareaButtons);
}
function toggleOutputButtons() {
    if (!outputEditor) return;

    const css = outputEditor.getValue().trim();
    const hasText = css.length > 0;
    toggleMainButtons(hasText, OutputButtons);
}
function formatCSS() {

    if (!inputEditor) return;

    // format input editor
    inputEditor.getAction('editor.action.formatDocument').run();

    // sync to output after formatting
    setTimeout(() => {
        if (outputEditor) {
            outputEditor.setValue(inputEditor.getValue());
        }
    }, 200);
    showMessage("Formatted + synced to output", "success", "cssformatter");   
}
function downloadCSS() {

    let css = outputEditor.getValue() || inputEditor.getValue();   
    downloadOutput("text/css", css);   
}


    // ✅ MINIFY
function minifyCSS() {
    let css = getInput();

    let result = css
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\s+/g, " ")
        .replace(/\s*{\s*/g, "{")
        .replace(/\s*}\s*/g, "}")
        .replace(/\s*;\s*/g, ";")
        .replace(/\s*:\s*/g, ":")
        .trim();

    setOutput(result);
    showMessage("Minified", "success", "cssformatter");
}

    // ✅ BEAUTIFY
function beautifyCSS() {
    let css = getInput();

    let formatted = css
        .replace(/}/g, "}\n")
        .replace(/{/g, "{\n  ")
        .replace(/;/g, ";\n  ")
        .replace(/\n\s*\n/g, "\n");

    setOutput(formatted);
    showMessage("Beautified", "success", "cssformatter");
}
    // ✅ VALIDATE (basic)
function validateCSS() {

    let css = inputEditor.getValue();

    if (!css || !css.trim()) {
        showMessage("No CSS provided ❌", "err", "cssformatter");
        return;
    }

    let open = (css.match(/{/g) || []).length;
    let close = (css.match(/}/g) || []).length;

    if (open === 0 && close === 0) {
        showMessage("Validation Failed ❌ - No CSS blocks found", "err", "cssformatter");
        return;
    }

    if (open !== close) {
        showMessage("Validation Failed ❌ - Unmatched braces", "err", "cssformatter");
        return;
    }

    showMessage("CSS looks valid", "success", "cssformatter");
}

    // ✅ AUTO PREFIX (basic demo)

function autoPrefix() {

    let css = inputEditor.getValue();

    if (!css.trim()) {
        showMessage("No CSS provided ❌", "err", "cssformatter");
        return;
    }

    const prefixMap = {
        "transform": ["-webkit-", "-ms-"],
        "transition": ["-webkit-"],
        "box-shadow": ["-webkit-"],
        "user-select": ["-webkit-", "-moz-", "-ms-"],
        "animation": ["-webkit-"],
        "flex": ["-webkit-", "-ms-"],
        "flex-direction": ["-webkit-", "-ms-"],
        "justify-content": ["-webkit-", "-ms-"],
        "align-items": ["-webkit-", "-ms-"],
        "appearance": ["-webkit-", "-moz-"],
        "backdrop-filter": ["-webkit-"]
    };

    let lines = css.split("\n");
    let outputLines = [];

    let insideBlock = false;

    for (let line of lines) {

        let trimmed = line.trim();

        // Track blocks safely
        if (trimmed.includes("{")) insideBlock = true;
        if (trimmed.includes("}")) insideBlock = false;

        // Always keep structure lines
        if (!insideBlock || !trimmed.includes(":")) {
            outputLines.push(line);
            continue;
        }

        let prop = trimmed.split(":")[0].trim();
        let value = trimmed.split(":")[1]?.replace(";", "").trim();

        // skip already prefixed
        if (prop.startsWith("-")) {
            outputLines.push(line);
            continue;
        }

        // add prefixes FIRST
        if (prefixMap[prop]) {
            prefixMap[prop].forEach(prefix => {
                outputLines.push(`    ${prefix}${prop}: ${value};`);
            });
        }

        // original line
        outputLines.push(line);
    }

    // 🔥 OUTPUT goes to output editor (NOT input)
    outputEditor.setValue(outputLines.join("\n"));

    showMessage("Auto Prefix Applied → Output Ready", "success", "cssformatter");
}


  
    // ✅ COPY
function copyOutput() {
    navigator.clipboard.writeText(outputEditor.getValue());
}

    // ✅ CLEAR
function clearAll() {
    inputEditor.setValue("");
    outputEditor.setValue("");
    document.getElementById("cssformatter").innerText = "";
}