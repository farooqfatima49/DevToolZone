
// =========================================================
// DEVTOOLSWORLD - SITE.JS
// =========================================================


// -------------------- Theme Toggle --------------------

document.addEventListener("DOMContentLoaded", function () {
    const toggle = document.getElementById("themeToggle");

    // Load saved theme
    const savedTheme = localStorage.getItem("theme") || "light";

    if (savedTheme === "dark") {
        document.body.classList.add("dark-mode");

        if (toggle) {
            toggle.checked = true;
        }
    } else {
        document.body.classList.remove("dark-mode");

        if (toggle) {
            toggle.checked = false;
        }
    }

    // Theme change
    if (toggle) {
        toggle.addEventListener("change", function () {

            if (this.checked) {
                document.body.classList.add("dark-mode");
                localStorage.setItem("theme", "dark");
            } else {
                document.body.classList.remove("dark-mode");
                localStorage.setItem("theme", "light");
            }

        });
    }


    // =====================================================
    // Tools Mega Menu
    // =====================================================

    const toolsTrigger = document.getElementById("toolsMenuTrigger");
    const megaMenu = document.querySelector(".mega-menu");
    //debugger
    if (toolsTrigger && megaMenu) {

        toolsTrigger.addEventListener("click", function (e) {

            // Only handle Tools menu on mobile/tablet
            if (window.innerWidth <= 991.98) {

                e.preventDefault();

                megaMenu.classList.toggle("show");

            }

        });

    }


    // =====================================================
    // FAQ
    // =====================================================
    const faqBtns = document.querySelectorAll(".faq-question");

    faqBtns.forEach(button => {

        button.addEventListener("click", () => {

            const answer = button.nextElementSibling;

            if (!answer) {
                return;
            }

            if (answer.style.maxHeight) {

                // Collapse
                answer.style.maxHeight = null;
                answer.style.paddingTop = "0";
                answer.style.paddingBottom = "0";

            } else {

                // Collapse all other answers
                document.querySelectorAll(".faq-answer").forEach(a => {

                    a.style.maxHeight = null;
                    a.style.paddingTop = "0";
                    a.style.paddingBottom = "0";

                });

                // Expand selected answer
                answer.style.maxHeight = answer.scrollHeight + "px";
                answer.style.paddingTop = "10px";
                answer.style.paddingBottom = "10px";

            }

        });
    });

    

   
});


// =========================================================
// Messages
// =========================================================

function showMessage(text, type, id) {

    const msg = document.getElementById(id);

    if (!msg) {
        return;
    }

    if (text === "" || text == null) {
        msg.innerText = "";
        return;
    }

    msg.innerText = type === "err"
        ? text
        : text + " ✅";

    msg.style.color = type === "err"
        ? "red"
        : "green";
}


// =========================================================
// JSON File Upload
// =========================================================

function uploadJsonFile(event, jsonEditor, input) {

    const json = JSON.parse(event.target.result);

    const updatedJson = JSON.stringify(json, null, 4);

    jsonEditor.updateText(updatedJson);

    input.value = "";
}


// =========================================================
// File Validation
// =========================================================

function validateFileInput(file, msgId) {

    if (!file) {
        return;
    }

    if (!file.name.toLowerCase().endsWith(".json")) {

        showMessage(
            "Please upload a valid JSON file.",
            "err",
            msgId
        );

        return;
    }

    if (file.size > 2 * 1024 * 1024) {

        showMessage(
            "File too large. Max 2MB allowed.",
            "err",
            msgId
        );

        return;
    }
}


// =========================================================
// Download Output
// =========================================================

function downloadOutput(type, output) {

    if (!output) {

        showInfo("Nothing to download");

        return;
    }

    let fileName = "output";
    let mimeType = "text/plain";
    let data = output;

    if (type === "json") {

        try {

            data = JSON.stringify(
                JSON.parse(output),
                null,
                2
            );

            mimeType = "application/json";
            fileName += ".json";

        } catch {

            showError("Invalid JSON");

            return;
        }
    }

    if (type === "xml") {

        mimeType = "application/xml";
        fileName += ".xml";

    }

    if (type === "txt") {

        fileName += ".txt";

    }

    if (type === "application/javascript") {

        fileName += ".js";

    }

    if (type === "text/css") {

        fileName += ".css";

    }

    const blob = new Blob(
        [data],
        { type: mimeType }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;
    a.download = fileName;

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}


// =========================================================
// Copy Output
// =========================================================

function CopyOutput(output) {

    if (!output) {
        return;
    }

    output.focus();

    output.select();

    output.setSelectionRange(
        0,
        output.value.length
    );

    const success = document.execCommand("copy");

    console.log(
        success
            ? "Copied"
            : "Copy failed"
    );
}


// =========================================================
// Toggle Main Buttons
// =========================================================

function toggleMainButtons(hasText, inputButtons) {

    if (!inputButtons) {
        return;
    }

    inputButtons.forEach(btn => {

        btn.disabled = !hasText;

        btn.style.opacity = hasText
            ? 1
            : 0.5;

        btn.style.cursor = hasText
            ? "pointer"
            : "not-allowed";

    });
}


// =========================================================
// Toastr Helpers
// =========================================================

function showWarning(msg) {

    if (typeof toastr !== "undefined") {
        toastr.warning(msg);
    }

}

function showError(msg) {

    if (typeof toastr !== "undefined") {
        toastr.error(msg);
    }

}

function showInfo(msg) {

    if (typeof toastr !== "undefined") {
        toastr.info(msg);
    }

}

function showSuccess(msg) {

    if (typeof toastr !== "undefined") {
        toastr.success(msg);
    }

}

