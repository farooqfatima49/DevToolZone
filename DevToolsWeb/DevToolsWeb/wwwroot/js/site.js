
"use strict";

// =========================================================
// DEVTOOLSWORLD - SITE.JS
// Theme, navigation, FAQ, and shared developer-tool helpers
// =========================================================

document.addEventListener("DOMContentLoaded", function () {

    // =====================================================
    // Theme Toggle
    // =====================================================

    const toggle = document.getElementById("themeToggle");

    function applyTheme(theme, savePreference = false) {
        const isDark = theme === "dark";

        document.body.classList.toggle("dark-mode", isDark);

        if (toggle) {
            toggle.checked = isDark;
            toggle.setAttribute("aria-checked", String(isDark));
        }

        if (savePreference) {
            try {
                localStorage.setItem("theme", isDark ? "dark" : "light");
            } catch (error) {
                console.warn("Could not save the theme preference.", error);
            }
        }
    }

    let savedTheme = "light";

    try {
        savedTheme = localStorage.getItem("theme") || "light";
    } catch (error) {
        console.warn("Could not read the saved theme preference.", error);
    }

    applyTheme(savedTheme === "dark" ? "dark" : "light");

    if (toggle) {
        toggle.addEventListener("change", function () {
            applyTheme(this.checked ? "dark" : "light", true);
        });
    }


    // =====================================================
    // Tools Mega Menu
    // Supports both the new and old layout markup
    // =====================================================

    const toolsTrigger = document.getElementById("toolsMenuTrigger");
    const modernMenu = document.getElementById("toolsMegaMenu");

    // Old layout used .mega-menu as the wrapper and
    // .mega-menu-content as the actual dropdown.
    const oldMenuWrapper = toolsTrigger?.closest(".mega-menu");
    const oldMenuContent = oldMenuWrapper?.querySelector(".mega-menu-content");

    const modernMenuWrapper = toolsTrigger?.closest(".dw-tools-nav");

    const isModernMenu = Boolean(toolsTrigger && modernMenu);

    function isMenuOpen() {
        if (!toolsTrigger) {
            return false;
        }

        if (isModernMenu) {
            return !modernMenu.hidden;
        }

        return Boolean(oldMenuWrapper?.classList.contains("show"));
    }

    function setMenuOpen(open) {
        if (!toolsTrigger) {
            return;
        }

        if (isModernMenu) {
            modernMenu.hidden = !open;
            toolsTrigger.setAttribute("aria-expanded", String(open));

            modernMenuWrapper?.classList.toggle("is-open", open);
        } else if (oldMenuWrapper) {
            oldMenuWrapper.classList.toggle("show", open);
            toolsTrigger.setAttribute("aria-expanded", String(open));

            if (oldMenuContent) {
                oldMenuContent.setAttribute("aria-hidden", String(!open));
            }
        }
    }

    if (toolsTrigger) {

        // Modern layout: toggle the menu on click at every screen size.
        // Legacy layout: preserve its desktop hover behavior and toggle
        // it by click on mobile/tablet.
        toolsTrigger.addEventListener("click", function (event) {
            const isMobile = window.innerWidth <= 991.98;

            if (isModernMenu || isMobile) {
                event.preventDefault();
                event.stopPropagation();

                setMenuOpen(!isMenuOpen());
            }
        });

        // Close when clicking outside the menu.
        document.addEventListener("click", function (event) {
            const clickedInside = isModernMenu
                ? modernMenuWrapper?.contains(event.target)
                : oldMenuWrapper?.contains(event.target);

            if (!clickedInside && isMenuOpen()) {
                setMenuOpen(false);
            }
        });

        // Keyboard accessibility.
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && isMenuOpen()) {
                setMenuOpen(false);
                toolsTrigger.focus();
            }
        });

        // Close after choosing a destination.
        const menuForLinks = isModernMenu ? modernMenu : oldMenuContent;

        menuForLinks?.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                setMenuOpen(false);
            });
        });

        // Close when Bootstrap collapses the mobile navigation.
        const navbar = document.getElementById("mainNavbar");

        if (navbar) {
            navbar.addEventListener("hidden.bs.collapse", function () {
                setMenuOpen(false);
            });
        }

        // Avoid leaving the legacy mobile menu in its clicked-open state
        // when the viewport changes to desktop.
        window.addEventListener("resize", function () {
            if (!isModernMenu && window.innerWidth > 991.98) {
                setMenuOpen(false);
            }
        });
    }


    // =====================================================
    // FAQ Accordion
    // Preserves the existing .faq-question / .faq-answer markup
    // =====================================================

    const faqButtons = document.querySelectorAll(".faq-question");

    function collapseFaq(button, answer) {
        answer.style.maxHeight = null;
        answer.style.paddingTop = "0";
        answer.style.paddingBottom = "0";

        button.setAttribute("aria-expanded", "false");
    }

    faqButtons.forEach(function (button) {

        const answer = button.nextElementSibling;

        if (!answer || !answer.classList.contains("faq-answer")) {
            return;
        }

        // Establish an accessible initial state.
        if (!button.hasAttribute("aria-expanded")) {
            button.setAttribute("aria-expanded", "false");
        }

        button.addEventListener("click", function () {

            const isExpanded = button.getAttribute("aria-expanded") === "true";

            // Collapse every other FAQ answer.
            document.querySelectorAll(".faq-question").forEach(function (otherButton) {
                const otherAnswer = otherButton.nextElementSibling;

                if (
                    otherButton !== button &&
                    otherAnswer &&
                    otherAnswer.classList.contains("faq-answer")
                ) {
                    collapseFaq(otherButton, otherAnswer);
                }
            });

            if (isExpanded) {
                collapseFaq(button, answer);
            } else {
                answer.style.maxHeight = answer.scrollHeight + "px";
                answer.style.paddingTop = "10px";
                answer.style.paddingBottom = "10px";

                button.setAttribute("aria-expanded", "true");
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
// Intended for use with a FileReader onload event
// =========================================================

function uploadJsonFile(event, jsonEditor, input) {

    try {
        const json = JSON.parse(event.target.result);
        const updatedJson = JSON.stringify(json, null, 4);

        if (!jsonEditor || typeof jsonEditor.updateText !== "function") {
            showError("The JSON editor is not available.");
            return;
        }

        jsonEditor.updateText(updatedJson);

        if (input) {
            input.value = "";
        }

        showSuccess("JSON file loaded successfully.");

    } catch (error) {
        showError("The uploaded file does not contain valid JSON.");
        console.error("JSON file parsing failed:", error);

        if (input) {
            input.value = "";
        }
    }
}


// =========================================================
// File Validation
// =========================================================

function validateFileInput(file, msgId) {

    if (!file) {
        return false;
    }

    if (!file.name.toLowerCase().endsWith(".json")) {

        showMessage(
            "Please upload a valid JSON file.",
            "err",
            msgId
        );

        return false;
    }

    if (file.size > 2 * 1024 * 1024) {

        showMessage(
            "File too large. Max 2MB allowed.",
            "err",
            msgId
        );

        return false;
    }

    return true;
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
            data = JSON.stringify(JSON.parse(output), null, 2);
            mimeType = "application/json";
            fileName += ".json";

        } catch (error) {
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
        mimeType = "application/javascript";
        fileName += ".js";
    }

    if (type === "text/css") {
        mimeType = "text/css";
        fileName += ".css";
    }

    const blob = new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = fileName;

    document.body.appendChild(a);
    a.click();
    a.remove();

    // Allow the browser to begin the download before releasing the URL.
    window.setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1000);
}


// =========================================================
// Copy Output
// Supports textareas, inputs, and text-based output elements
// =========================================================

async function CopyOutput(output) {

    if (!output) {
        return;
    }

    const text = typeof output.value === "string"
        ? output.value
        : output.textContent || "";

    if (!text) {
        showInfo("Nothing to copy");
        return;
    }

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {
            // Fallback for older browsers or insecure local contexts.
            const textArea = document.createElement("textarea");

            textArea.value = text;
            textArea.setAttribute("readonly", "");
            textArea.style.position = "fixed";
            textArea.style.opacity = "0";
            textArea.style.pointerEvents = "none";

            document.body.appendChild(textArea);

            textArea.select();
            textArea.setSelectionRange(0, textArea.value.length);

            const copied = document.execCommand("copy");
            textArea.remove();

            if (!copied) {
                throw new Error("The browser could not copy the text.");
            }
        }

        showSuccess("Copied to clipboard");

    } catch (error) {
        console.error("Copy failed:", error);
        showError("Unable to copy. Please select and copy the text manually.");
    }
}


// =========================================================
// Toggle Main Buttons
// =========================================================

function toggleMainButtons(hasText, inputButtons) {

    if (!inputButtons) {
        return;
    }

    inputButtons.forEach(function (btn) {

        btn.disabled = !hasText;

        btn.style.opacity = hasText ? "1" : "0.5";

        btn.style.cursor = hasText ? "pointer" : "not-allowed";

    });
}


// =========================================================
// Toastr Helpers
// =========================================================

function showWarning(msg) {

    if (typeof toastr !== "undefined") {
        toastr.warning(msg);
    } else {
        console.warn(msg);
    }
}

function showError(msg) {

    if (typeof toastr !== "undefined") {
        toastr.error(msg);
    } else {
        console.error(msg);
    }
}

function showInfo(msg) {

    if (typeof toastr !== "undefined") {
        toastr.info(msg);
    } else {
        console.info(msg);
    }
}

function showSuccess(msg) {

    if (typeof toastr !== "undefined") {
        toastr.success(msg);
    } else {
        console.info(msg);
    }
}
