

/* =========================================================
   1. PRACTICE DATA
   ========================================================= */

var webTitle= 'My Magical Website'
   
const htmlChallenges = {

    html: {
        tag: "<html>",
        title: "Website Tree",

        challenge:
            "Create the main container for your webpage.",

        hint:
            "Use the <html> tag.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>

        </body>
    </html>`,

        validate: validateHtmlTag
    },


    head: {
        tag: "<head>",
        title: "Page Information",

        challenge:
            "Add the information section of your webpage.",

        hint:
            "Use the <head> tag.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>

        </body>
    </html>`,

        validate: validateHeadTag
    },


    title: {
        tag: "<title>",
        title: "Page Name",

        challenge:
            "Give your webpage a name.",

        hint:
            "Use the <title> tag inside the <head>.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>

        </body>
    </html>`,

        validate: validateTitleTag
    },


    body: {
        tag: "<body>",
        title: "Page Content",

        challenge:
            "Create the section where your webpage content goes.",

        hint:
            "Use the <body> tag.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>

        </body>
    </html>`,

        validate: validateBodyTag
    },


    h1: {
        tag: "<h1>",
        title: "Main Heading",

        challenge:
            "Create a main heading for your webpage.",

        hint:
            "Use the <h1> tag.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>
            <h1>My Magical Website</h1>
        </body>
    </html>`,

        validate: validateH1Tag
    },


    p: {
        tag: "<p>",
        title: "Paragraph",

        challenge:
            "Add some text to your webpage.",

        hint:
            "Use the <p> tag.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>
            <p>Welcome to my magical webpage!</p>
        </body>
    </html>`,

        validate: validatePTag
    },


    img: {
        tag: "<img>",
        title: "Add a Picture",

        challenge:
            "Add an image to your webpage.",

        hint:
            "Use the <img> tag with a src attribute.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>
            <img src="https://devtoolsworld.com/images/cat.jpeg"
                alt="My magical picture">
        </body>
    </html>`,

        validate: validateImgTag
    },


    a: {
        tag: "<a>",
        title: "Create a Link",

        challenge:
            "Create a link that visitors can click.",

        hint:
            "Use the <a> tag with an href attribute.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>
            <a href="https://devtoolsworld.com/">
                Visit My Website
            </a>
        </body>
    </html>`,

        validate: validateATag
    },


    button: {
        tag: "<button>",
        title: "Add a Button",

        challenge:
            "Create a button for your webpage.",

        hint:
            "Use the <button> tag.",

        starter:
`<!DOCTYPE html>
    <html>
        <head>
            <title>My Magical Website</title>
        </head>

        <body>
            <button>
                Click Me
            </button>
        </body>
    </html>`,

        validate: validateButtonTag
    }

};




const tagDefinitions = {

    html:
        "The <html> tag is the main container of your webpage. It is a structural tag that does not add visible elements to the preview, but contains all the elements of your webpage. This tag is already added for you. Press Run Code to check your results.",

    head:
        "The <head> tag contains information about your webpage that is not normally displayed on the page. It is a structural tag that helps the browser understand your webpage. This tag is already added for you. Press Run Code to check your results.",

    title:
        "The <title> tag gives your webpage a name. It is placed inside the <head> section and appears in the browser tab, not as visible content on the webpage. This tag is already added for you. Press Run Code to check your results.",

    body:
        "The <body> tag is the main container for everything visitors can see on your webpage. Headings, paragraphs, images, links, and buttons are placed inside the <body>. This tag is already added for you. Press Run Code to check your results."
};
/* =========================================================
   HTML TAG VALIDATION
   ========================================================= */

/*
 * Safely normalize editor HTML before validation.
 */
let resumeModal;
let continuePracticeBtn;
let startFreshBtn;
function normalizeHtml(code) {
    return code
        .replace(/\r\n/g, "\n")
        .trim();
}


/*
 * Check whether a specific opening tag exists.
 */
function hasOpeningTag(code, tagName) {

    const pattern = new RegExp(
        "<" + tagName + "\\b[^>]*>",
        "i"
    );

    return pattern.test(code);
}

function hasClosingTag(code, tagName) {

    const pattern = new RegExp(
        "</" + tagName + "\\s*>",
        "i"
    );

    return pattern.test(code);
}


/*
 * Check opening + closing tag.
 */
function hasOpeningAndClosingTag(code, tagName) {

    return (
        hasOpeningTag(code, tagName) &&
        hasClosingTag(code, tagName)
    );
}


/* =========================================================
   <html>
   ========================================================= */

/* =========================================================
   <html> VALIDATION
   ========================================================= */

function validateHtmlTag(code) {

    const normalizedCode = normalizeHtml(code);

    if (!/<html\b[^>]*>/i.test(normalizedCode)) {
        return {
            success: false,
            message: "Try adding the <html> tag."
        };
    }

    if (!/<\/html\s*>/i.test(normalizedCode)) {
        return {
            success: false,
            message: "Don't forget to close the <html> tag."
        };
    }

    return {
        success: true,
        message:
            "Fantastic! You created the main HTML container!"
    };
}


/* =========================================================
   <head> VALIDATION
   ========================================================= */

function validateHeadTag(code) {

    const normalizedCode = normalizeHtml(code);

    if (!/<head\b[^>]*>/i.test(normalizedCode)) {
        return {
            success: false,
            message: "Try adding the <head> tag."
        };
    }

    if (!/<\/head\s*>/i.test(normalizedCode)) {
        return {
            success: false,
            message: "Don't forget to close the <head> tag."
        };
    }

    return {
        success: true,
        message:
            "Great job! You added the <head> section!"
    };
}



/* =========================================================
   <title> VALIDATION
   ========================================================= */

function validateTitleTag(code) {

    const normalizedCode = normalizeHtml(code);

    const titleMatch = normalizedCode.match(
        /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i
    );

    if (!titleMatch) {
        return {
            success: false,
            message:
                "Try adding a <title> tag inside the <head>."
        };
    }

    const titleText = titleMatch[1]
        .replace(/\s+/g, " ")
        .trim();

    if (!titleText) {
        return {
            success: false,
            message:
                "Your <title> needs a name for your webpage."
        };
    }

    const headMatch = normalizedCode.match(
        /<head\b[^>]*>([\s\S]*?)<\/head\s*>/i
    );

    if (!headMatch) {
        return {
            success: false,
            message:
                "The <title> tag should be inside the <head>."
        };
    }

    if (!/<title\b[^>]*>[\s\S]*?<\/title\s*>/i.test(headMatch[1])) {
        return {
            success: false,
            message:
                "The <title> tag should be inside the <head>."
        };
    }

    return {
        success: true,
        message:
            "Excellent! You gave your webpage a title!"
    };
}


/* =========================================================
   <body> VALIDATION
   ========================================================= */

function validateBodyTag(code) {

    const normalizedCode = normalizeHtml(code);

    if (!/<body\b[^>]*>/i.test(normalizedCode)) {
        return {
            success: false,
            message: "Try adding the <body> tag."
        };
    }

    if (!/<\/body\s*>/i.test(normalizedCode)) {
        return {
            success: false,
            message: "Don't forget to close the <body> tag."
        };
    }

    return {
        success: true,
        message:
            "Awesome! You created the visible webpage area!"
    };
}


const totalTags =
    Object.keys(htmlChallenges).length;


/* =========================================================
   2. APPLICATION STATE
   ========================================================= */

const STORAGE_KEY = "pixelPandaHtmlMagicLab";

let completedTags = [];
let currentTag = null;


/* =========================================================
   3. DOM ELEMENTS
   ========================================================= */

let workspace;
let htmlEditor;
let previewWindow;
let htmlWindow;
let currentTagElement;
let challengeTitle;
let challengeTag;
let completionMessage;
let completedTag;
let tagDefinition;
let tagDefinitionText;
let progressText;
let progressFill;
let progressDots;

let certificateSection;
let certificateUnlocked;
let certificateButton;
let certificateNav;


/* =========================================================
   4. INITIALIZATION
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    initializeElements();

    loadProgress();

    updateProgressUI();

    markCompletedCards();

    setupEditorEvents();

    /*
       If the user refreshes the page while practicing,
       reopen the last selected tag.
    */
    const savedCurrentTag =
        localStorage.getItem("pixelPandaCurrentTag");

    if (
        savedCurrentTag &&
        htmlChallenges[savedCurrentTag]
    ) {
        openPractice(savedCurrentTag);
    }

});


/* =========================================================
   5. GET DOM ELEMENTS
   ========================================================= */

function initializeElements() {

    workspace =
        document.getElementById("workspace");

    htmlEditor =
        document.getElementById("htmlEditor");

    previewWindow =
        document.getElementById("previewWindow");
    //htmlWindow =
    //    document.getElementById("htmlWindow");
    currentTagElement =
        document.getElementById("currentTag");

    tagDefinition = document.getElementById("tagDefinition");
    tagDefinitionText = document.getElementById("tagDefinitionText");

    challengeTitle =
        document.getElementById("challengeTitle");

    challengeTag =
        document.getElementById("challengeTag");

    completionMessage =
        document.getElementById("completionMessage");

    completedTag =
        document.getElementById("completedTag");

    progressText =
        document.getElementById("progressText");

    progressFill =
        document.getElementById("progressFill");

    progressDots =
        document.getElementById("progressDots");

    certificateSection =
        document.getElementById("certificateSection");

    certificateUnlocked =
        document.getElementById("certificateUnlocked");

    certificateButton =
        document.getElementById("certificateButton");

    certificateNav =
        document.getElementById("certificateNav");
    resumeModal = document.getElementById("resumeModal");
    continuePracticeBtn = document.getElementById("continuePracticeBtn");
    startFreshBtn = document.getElementById("startFreshBtn");
}


/* =========================================================
   6. LOAD SAVED PROGRESS
   ========================================================= */

function loadProgress() {

    try {

        const saved =
            localStorage.getItem(STORAGE_KEY);

        if (saved) {

            const parsed =
                JSON.parse(saved);

            if (
                parsed &&
                Array.isArray(parsed.completedTags)
            ) {

                completedTags =
                    parsed.completedTags.filter(function (tag) {

                        return htmlChallenges[tag];

                    });

            }

        }

    }
    catch (error) {

        console.warn(
            "Could not load HTML Magic Lab progress.",
            error
        );

        completedTags = [];
    }
}


/* =========================================================
   7. SAVE PROGRESS
   ========================================================= */

function saveProgress() {

    const progress = {

        completedTags: completedTags,

        completedCount:
            completedTags.length,

        updatedAt:
            new Date().toISOString()

    };

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(progress)
    );
}


/* =========================================================
   8. OPEN PRACTICE WORKSPACE
   ========================================================= */

function openPractice(tagName) {

    if (!htmlChallenges[tagName]) {
        return;
    }

    currentTag = tagName;
    updatePracticeNextButton();
    const challenge =
        htmlChallenges[tagName];
    if (tagDefinitionText) {
        tagDefinitionText.textContent =
            tagDefinitions[tagName] || "";
    }

    if (tagDefinition) {
        tagDefinition.style.display =
            tagDefinitions[tagName] ? "flex" : "none";
    }

    localStorage.setItem(
        "pixelPandaCurrentTag",
        tagName
    );


    /* Update workspace heading */

    if (currentTagElement) {

        currentTagElement.innerHTML =
            escapeHtml(challenge.tag);

    }


    /* Update challenge */

    if (challengeTitle) {

        challengeTitle.textContent =
            challenge.challenge;

    }


    if (challengeTag) {

        challengeTag.innerHTML =
            escapeHtml(challenge.tag);

    }


    /* Load starter code */

    if (htmlEditor) {

        htmlEditor.value =
            challenge.starter;

    }
   

    /* Reset completion message */

    hideCompletionMessage();


    /* Show workspace */

    if (workspace) {

        workspace.classList.add("active");

    }
    //if (htmlWindow) {

    //    htmlWindow.classList.add("active");

    //}
    if (previewWindow) {
        previewWindow.innerHTML = `
            <div class="preview-empty-state">
                <div class="preview-empty-icon">▶</div>
                <h3>Ready to Preview</h3>
                <p>
                    Write your HTML and click
                    <strong>Run Code</strong>
                    to see your webpage.
                </p>
            </div>
        `;
    }
     setTimeout(function () {

        workspace.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }, 50);
       

    //runCode(false);
}


/* =========================================================
   9. CLOSE PRACTICE
   ========================================================= */

function closePractice() {

    currentTag = null;

    localStorage.removeItem(
        "pixelPandaCurrentTag"
    );


    if (workspace) {

        workspace.classList.remove("active");

    }
    //if (htmlWindow) {

    //    htmlWindow.classList.remove("active");

    //}

    hideCompletionMessage();


    /*
       Return to tag section
    */

    const tagsSection =
        document.querySelector(".tags-section");

    if (tagsSection) {

        setTimeout(function () {

            tagsSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }, 50);

    }
}


function runCode(validate = true) {

    const editor =
        document.getElementById("htmlEditor");

    const previewWindow =
        document.getElementById("previewWindow");

    if (!editor || !previewWindow) {
        return;
    }


    /*
       Get exactly what the child typed.
    */

    const code =
        editor.value;

    updateCompleteHtml(code);
    /*
       Show the HTML inside an isolated iframe.
    */

    renderLivePreview(
        code,
        previewWindow
    );


    /*
       Run validation.
    */

    if (validate) {

        validateCurrentChallenge(
            code
        );

    }
}


/* =========================================================
   RENDER PREVIEW
   ========================================================= */

function renderLivePreview(
    code,
    previewWindow
) {

    /*
       Remove previous preview.
    */

    previewWindow.innerHTML = "";


    /*
       Get the title from student's HTML.
    */

    const titleMatch =
        code.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);

    const pageTitle =
        titleMatch
            ? titleMatch[1].trim()
            : "Untitled Page";


    /*
       Create browser-style tab.
    */

    const browserTab =
        document.createElement("div");

    browserTab.className =
        "preview-browser-tab";

    browserTab.innerHTML = `
        <span class="browser-tab-icon">🌐</span>
        <span class="browser-tab-title">
            ${escapeHtml(pageTitle)}
        </span>
        <span class="browser-tab-status">
            <span></span>
            LIVE
        </span>
    `;

    previewWindow.appendChild(
        browserTab
    );


    /*
       Create iframe.
    */

    const iframe =
        document.createElement("iframe");


    iframe.className =
        "live-preview-frame";


    iframe.title =
        "HTML Live Preview";


    iframe.style.width =
        "100%";

    iframe.style.height =
        "430px";

    iframe.style.border =
        "0";

    iframe.style.display =
        "block";


    /*
       Keep student's HTML isolated.
    */

    iframe.setAttribute(
        "sandbox",
        ""
    );


    /*
       Use srcdoc.
    */

    iframe.srcdoc =
        createPreviewDocument(code);


    previewWindow.appendChild(
        iframe
    );
}


/* =========================================================
   CREATE PREVIEW DOCUMENT
   ========================================================= */

document.getElementById("copyHtmlBtn")?.addEventListener("click", async function () {

    const code = document.querySelector("#completeHtmlCode code")?.textContent;

    if (!code) return;

    try {
        await navigator.clipboard.writeText(code);

        this.textContent = "Copied!";

        setTimeout(() => {
            this.textContent = "Copy HTML";
        }, 1500);

    } catch (error) {
        console.error("Failed to copy HTML:", error);
    }
});


function createPreviewDocument(code) {

    code = code
        .replace(/^```html\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

    /*
     * Complete HTML document
     */
    if (
        /<!doctype\s+html/i.test(code) ||
        /<html\b/i.test(code)
    ) {
        return code;
    }

    /*
     * Structural tags
     */
    if (currentTag === "head") {

        return `<!DOCTYPE html>
<html>
<head>
    ${code}
</head>
<body>
    <h2>Page Preview</h2>
    <p>Your &lt;head&gt; content belongs here.</p>
</body>
</html>`;
    }

    if (currentTag === "title") {

        return `<!DOCTYPE html>
<html>
<head>
    ${code}
</head>
<body>
    <h2>My Magical Website</h2>
    <p>Look at the browser tab to see your title.</p>
</body>
</html>`;
    }

    if (currentTag === "body") {

        return `<!DOCTYPE html>
<html>
<head>
    <title>${webTitle}</title>
</head>
${code}
</html>`;
    }

    /*
     * Individual visible elements
     */
    return `<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport"
          content="width=device-width, initial-scale=1.0">

    <title>${webTitle}</title>

    <style>
        * {
            box-sizing: border-box;
        }

        html,
        body {
            margin: 0;
            padding: 0;
        }

        body {
            padding: 28px;
            font-family: Arial, Helvetica, sans-serif;
            background: #ffffff;
            color: #172033;
            line-height: 1.6;
        }

        h1 {
            margin: 0;
            font-size: 30px;
            font-weight: 700;
            color: #022296;
        }

        p {
            margin: 0;
            font-size: 16px;
            color: #4d5869;
        }
    </style>
</head>

<body>

${code}

</body>
</html>`;
}

    


function validateCurrentChallenge(code) {

    if (!currentTag) {
        return;
    }

    const challenge = htmlChallenges[currentTag];

    if (!challenge) {
        return;
    }

    const result = challenge.validate(code);

    const isCorrect =
        typeof result === "boolean"
            ? result
            : result.success;

    if (isCorrect) {
        completeTag(currentTag);
    }
    else {
        showValidationHint(
            typeof result === "object"
                ? result.message
                : null
        );
    }
}


function completeTag(tagName) {

    /*
       Avoid duplicate completion.
    */

    if (
        completedTags.includes(tagName)
    ) {

        showCompletionMessage();

        return;
    }


    completedTags.push(tagName);


    saveProgress();


    markCompletedCard(tagName);


    updateProgressUI();


    showCompletionMessage();


    /*
       If all six are complete,
       unlock the certificate.
    */

    if (
        completedTags.length === totalTags
    ) {

        unlockCertificate();

    }
}


/* =========================================================
   16. SHOW COMPLETION MESSAGE
   ========================================================= */

function showCompletionMessage() {

    if (!completionMessage) {
        return;
    }


    if (completedTag && currentTag) {

        const challenge =
            htmlChallenges[currentTag];

        completedTag.innerHTML =
            escapeHtml(challenge.tag);

    }


    completionMessage.classList.add("show");


    /*
       Small delay so the completion message
       appears smoothly.
    */

    setTimeout(function () {

        completionMessage.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    }, 100);
}


/* =========================================================
   17. HIDE COMPLETION MESSAGE
   ========================================================= */

function hideCompletionMessage() {

    if (completionMessage) {

        completionMessage.classList.remove(
            "show"
        );

    }
}


/* =========================================================
   18. VALIDATION HINT
   ========================================================= */

function showValidationHint(message) {

    if (!challengeTitle || !currentTag) {
        return;
    }

    const challenge =
        htmlChallenges[currentTag];

    const originalText =
        challenge.challenge;

    challengeTitle.textContent =
        message ||
        "Almost there! Check your HTML and try again.";

    challengeTitle.style.color =
        "#E53935";

    setTimeout(function () {

        challengeTitle.textContent =
            originalText;

        challengeTitle.style.color =
            "";

    }, 4500);
    hideCompletionMessage();
}


/* =========================================================
   19. UPDATE PROGRESS UI
   ========================================================= */

function updateProgressUI() {

    const completedCount =
        completedTags.length;


   

    if (progressText) {

        progressText.textContent =
            `${completedCount} / ${ totalTags } `;

    }


    /*
       Progress bar
    */

    if (progressFill) {

        const percentage =
            (completedCount / totalTags) * 100;

        progressFill.style.width =
            `${percentage}%`;

    }


    /*
       Progress dots
    */

    updateProgressDots();


    /*
       Certificate
    */

    if (
        completedCount === totalTags 
    ) {

        unlockCertificate();

    }
}


/* =========================================================
   20. UPDATE PROGRESS DOTS
   ========================================================= */

function updateProgressDots() {

    if (!progressDots) {
        return;
    }

    progressDots.innerHTML = "";

    for (let i = 0; i < totalTags; i++) {

        const dot =
            document.createElement("span");

        if (i < completedTags.length) {
            dot.textContent = "●";
            dot.style.color = "#022296";
        }
        else {
            dot.textContent = "○";
            dot.style.color = "#b6bdc9";
        }

        progressDots.appendChild(dot);
    }
}


/* =========================================================
   21. MARK ALL COMPLETED CARDS
   ========================================================= */

function markCompletedCards() {

    completedTags.forEach(function (tagName) {

        markCompletedCard(tagName);

    });
}


/* =========================================================
   22. MARK ONE CARD COMPLETED
   ========================================================= */

function markCompletedCard(tagName) {

    const card =
        document.querySelector(
            `.tag-card[data-tag="${tagName}"]`
        );


    if (!card) {
        return;
    }


    card.classList.add(
        "completed"
    );


    const button =
        card.querySelector(
            ".practice-button"
        );


    if (button) {

        button.innerHTML = `
            <span>✓ Completed</span>
            <span>✓</span>
        `;

    }
}


/* =========================================================
   23. CERTIFICATE UNLOCK
   ========================================================= */

/* =========================================================
   23. CERTIFICATE UNLOCK
   ========================================================= */

function unlockCertificate() {

    /*
       Hide locked certificate section
    */
    if (certificateSection) {

        certificateSection.style.display =
            "none";
    }


    /*
       Show unlocked certificate section
    */
    if (certificateUnlocked) {

        certificateUnlocked.classList.add(
            "show"
        );
    }


    /*
       Update certificate navigation
    */
    if (certificateNav) {

        certificateNav.classList.remove(
            "locked"
        );

        certificateNav.innerHTML =
            "🏆 Certificate";
    }


    /*
       Enable certificate button
    */
    if (certificateButton) {

        certificateButton.disabled =
            false;

        certificateButton.innerHTML =
            "🏆 View Certificate";

        certificateButton.style.cursor =
            "pointer";


        /*
           IMPORTANT:
           Do NOT go directly to /Certificate.

           First open the certificate celebration.
        */

        certificateButton.onclick =
            function () {

                openCertificatePopup();

            };
    }


    /*
       Show celebration only once
       for this lab completion.
    */

    const celebrationShown =
        localStorage.getItem(
            "magicalLabCelebrationShown"
        );


    if (celebrationShown !== "true") {

        localStorage.setItem(
            "magicalLabCelebrationShown",
            "true"
        );


        /*
           Small delay so the user can see
           the 6/6 completion first.
        */

        setTimeout(function () {

            showCertificateCelebration();

        }, 600);
    }
}


/* =========================================================
   24. EDITOR EVENTS
   ========================================================= */

function updateCompleteHtml(code) {

    const completeHtmlCode =
        document.querySelector("#completeHtmlCode code");

    if (!completeHtmlCode) {
        return;
    }

    completeHtmlCode.textContent =
        code.trim();
}







function setupEditorEvents() {

    if (!htmlEditor) {
        return;
    }


    /*
       Ctrl + Enter
       = Run Code
    */

    htmlEditor.addEventListener(
        "keydown",
        function (event) {

            if (
                event.ctrlKey &&
                event.key === "Enter"
            ) {

                event.preventDefault();

                runCode();

            }

        }
    );


    /*
       Tab key inside textarea
    */

    htmlEditor.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Tab") {

                event.preventDefault();


                const start =
                    htmlEditor.selectionStart;

                const end =
                    htmlEditor.selectionEnd;


                htmlEditor.value =
                    htmlEditor.value.substring(
                        0,
                        start
                    ) +
                    "    " +
                    htmlEditor.value.substring(
                        end
                    );


                htmlEditor.selectionStart =
                    htmlEditor.selectionEnd =
                    start + 4;

            }

        }
    );

}


/* =========================================================
   25. RESET PROGRESS
   ========================================================= */

function resetProgress() {

    const confirmed =
        window.confirm(
            "Are you sure you want to reset your HTML Magic Lab progress?"
        );


    if (!confirmed) {
        return;
    }


    completedTags = [];


    localStorage.removeItem(
        STORAGE_KEY
    );

    localStorage.removeItem(
        "pixelPandaCurrentTag"
    );
    /*
   Reset certificate information
*/

    localStorage.removeItem(
        "magicalLabChildName"
    );

    localStorage.removeItem(
        "magicalLabCompletionDate"
    );

    localStorage.removeItem(
        "magicalLabCelebrationShown"
    );

    /*
       Reset all cards
    */

    const cards =
        document.querySelectorAll(
            ".tag-card"
        );


    cards.forEach(function (card) {

        card.classList.remove(
            "completed"
        );


        const button =
            card.querySelector(
                ".practice-button"
            );


        if (button) {

            button.innerHTML = `
                <span>Practice</span>
                <span>→</span>
            `;

        }

    });


    /*
       Reset certificate
    */

    if (certificateSection) {

        certificateSection.style.display =
            "";

    }


    if (certificateUnlocked) {

        certificateUnlocked.classList.remove(
            "show"
        );

    }


    if (certificateNav) {

        certificateNav.classList.add(
            "locked"
        );

        certificateNav.innerHTML =
            "🔒 Certificate";

    }


    if (certificateButton) {

        certificateButton.disabled =
            true;

        certificateButton.innerHTML =
            "🔒 Certificate Locked";

        certificateButton.style.cursor =
            "";

        certificateButton.onclick =
            null;

    }


    updateProgressUI();


    closePractice();

}

/* =========================================================
   <img> VALIDATION
   ========================================================= */

function validateImgTag(code) {

    const documentObject =
        parseStudentHTML(code);

    const images =
        documentObject.querySelectorAll("img");


    if (images.length === 0) {

        return {
            success: false,
            message:
                "Try adding an <img> tag."
        };

    }


    /*
       Require a source.

       Example:

       <img src="image.jpg">
    */

    const validImage =
        Array.from(images).some(function (img) {

            const src =
                img.getAttribute("src");

            return src &&
                   src.trim().length > 0;

        });


    if (!validImage) {

        return {
            success: false,
            message:
                "Your <img> needs a src attribute."
        };

    }


    /*
       Encourage accessible HTML.
    */

    const accessibleImage =
        Array.from(images).some(function (img) {

            const src =
                img.getAttribute("src");

            const alt =
                img.getAttribute("alt");

            return src &&
                   src.trim() !== "" &&
                   alt &&
                   alt.trim() !== "";

        });


    if (!accessibleImage) {

        return {
            success: false,
            message:
                "Great! Now add an alt description to your image."
        };

    }


    return {
        success: true,
        message:
            "Fantastic! You added an image to your webpage!"
    };
}


/* =========================================================
   <a> VALIDATION
   ========================================================= */

function validateATag(code) {

    const documentObject =
        parseStudentHTML(code);

    const links =
        documentObject.querySelectorAll("a");


    if (links.length === 0) {

        return {
            success: false,
            message:
                "Try adding an <a> tag."
        };

    }


    /*
       The link should contain visible text.
    */

    const validLink =
        Array.from(links).some(function (link) {

            const text =
                link.textContent
                    .replace(/\s+/g, " ")
                    .trim();

            const href =
                link.getAttribute("href");

            return (
                text.length > 0 &&
                href &&
                href.trim().length > 0
            );

        });


    if (!validLink) {

        return {
            success: false,
            message:
                "Your <a> needs some link text and an href."
        };

    }


    return {
        success: true,
        message:
            "Great job! You created a clickable link!"
    };
}


/* =========================================================
   <button> VALIDATION
   ========================================================= */

function validateButtonTag(code) {

    const documentObject =
        parseStudentHTML(code);

    const buttons =
        documentObject.querySelectorAll(
            "button"
        );


    if (buttons.length === 0) {

        return {
            success: false,
            message:
                "Try adding a <button> tag."
        };

    }


    /*
       Button should contain meaningful text.
    */

    const validButton =
        Array.from(buttons).some(function (button) {

            return hasMeaningfulText(
                button
            );

        });


    if (!validButton) {

        return {
            success: false,
            message:
                "Your <button> needs some text."
        };

    }


    return {
        success: true,
        message:
            "Awesome! You created a button!"
    };
}

/* =========================================================
   <h1> VALIDATION
   ========================================================= */

function validateH1Tag(code) {

    const documentObject =
        parseStudentHTML(code);

    const headings =
        documentObject.querySelectorAll("h1");

    /* No <h1> found */
    if (headings.length === 0) {

        return {
            success: false,
            message: "Try adding an <h1> tag."
        };
    }

    /*
     * Require meaningful text inside <h1>
     *
     * Example:
     * <h1>My Magical Website</h1>
     */
    const validHeading =
        Array.from(headings).some(function (heading) {

            return hasMeaningfulText(heading);

        });

    if (!validHeading) {

        return {
            success: false,
            message: "Your <h1> needs some text."
        };
    }

    return {
        success: true,
        message:
            "Fantastic! You created a main heading!"
    };
}


/* =========================================================
   <p> VALIDATION
   ========================================================= */

function validatePTag(code) {

    const documentObject =
        parseStudentHTML(code);

    const paragraphs =
        documentObject.querySelectorAll("p");

    /* No <p> found */
    if (paragraphs.length === 0) {

        return {
            success: false,
            message: "Try adding a <p> tag."
        };
    }

    /*
     * Require meaningful text inside <p>
     *
     * Example:
     * <p>Welcome to my magical webpage!</p>
     */
    const validParagraph =
        Array.from(paragraphs).some(function (paragraph) {

            return hasMeaningfulText(paragraph);

        });

    if (!validParagraph) {

        return {
            success: false,
            message: "Your <p> needs some text."
        };
    }

    return {
        success: true,
        message:
            "Great job! You added a paragraph!"
    };
}
function parseStudentHTML(code) {

    const parser =
        new DOMParser();

    return parser.parseFromString(
        code,
        "text/html"
    );
}


/* =========================================================
   MEANINGFUL TEXT CHECK
   ========================================================= */

function hasMeaningfulText(element) {

    if (!element) {
        return false;
    }

    return element.textContent
        .replace(/\s+/g, " ")
        .trim()
        .length > 0;
}
/* =========================================================
   26. ESCAPE HTML
   ========================================================= */
function practiceNextTag() {

    if (!currentTag) {
        return;
    }

    const tagNames = Object.keys(htmlChallenges);

    const currentIndex = tagNames.indexOf(currentTag);

    if (currentIndex === -1) {
        return;
    }

    const nextIndex = currentIndex + 1;

    // No more tags
    if (nextIndex >= tagNames.length) {
        return;
    }

    const nextTag = tagNames[nextIndex];

    openPractice(nextTag);
}
function updatePracticeNextButton() {

    const button = document.getElementById("practiceNextBtn");
    const text = document.getElementById("practiceNextText");

    if (!button || !text || !currentTag) {
        return;
    }

    const tagNames = Object.keys(htmlChallenges);
    const currentIndex = tagNames.indexOf(currentTag);

    if (
        currentIndex === -1 ||
        currentIndex >= tagNames.length - 1
    ) {
        button.style.display = "none";
        return;
    }

    const nextTag = tagNames[currentIndex + 1];

    const nextChallenge = htmlChallenges[nextTag];

    text.textContent =
        `Practice ${nextChallenge.tag}`;

    button.style.display = "inline-flex";
}
function escapeHtml(value) {

    const div =
        document.createElement("div");

    div.textContent =
        value;

    return div.innerHTML;
}
/* =========================================================
   CERTIFICATE POPUP
   ========================================================= */

/* =========================================================
   CERTIFICATE POPUP
   ========================================================= */

function openCertificatePopup() {

    const modal =
        document.getElementById(
            "certificateModal"
        );


    if (!modal) {
        return;
    }


    /*
       Show popup
    */

    modal.style.display =
        "flex";


    /*
       Prevent background scrolling
    */

    document.body.style.overflow =
        "hidden";


    /*
       Get name input
    */

    const input =
        document.getElementById(
            "certificateChildName"
        );


    const error =
        document.getElementById(
            "certificateNameError"
        );


    /*
       Clear previous error
    */

    if (error) {

        error.style.display =
            "none";
    }


    /*
       Focus input
    */

    if (input) {

        setTimeout(function () {

            input.focus();

        }, 100);
    }
}


/* =========================================================
   CLOSE CERTIFICATE POPUP
   ========================================================= */

function closeCertificatePopup() {

    const modal =
        document.getElementById(
            "certificateModal"
        );


    if (!modal) {
        return;
    }


    modal.style.display =
        "none";


    /*
       Restore scrolling
    */

    document.body.style.overflow =
        "";
}

/* =========================================================
   CERTIFICATE CELEBRATION
   ========================================================= */

function showCertificateCelebration() {

    const celebration =
        document.getElementById(
            "certificateCelebration"
        );


    if (!celebration) {
        return;
    }


    celebration.style.display =
        "flex";


    /*
       Prevent background scrolling
    */

    document.body.style.overflow =
        "hidden";
}


/* =========================================================
   CLOSE CELEBRATION
   ========================================================= */

function closeCertificateCelebration() {

    const celebration =
        document.getElementById(
            "certificateCelebration"
        );


    if (!celebration) {
        return;
    }


    celebration.style.display =
        "none";


    /*
       Restore page scrolling
    */

    document.body.style.overflow =
        "";
}


/* =========================================================
   VIEW CERTIFICATE FROM CELEBRATION
   ========================================================= */

function openCertificateFromCelebration() {

    /*
       Close celebration
    */

    closeCertificateCelebration();


    /*
       Open name popup
    */

    openCertificatePopup();
}

/* =========================================================
   GET CERTIFICATE
   ========================================================= */

function getCertificate() {

    const input =
        document.getElementById(
            "certificateChildName"
        );


    const error =
        document.getElementById(
            "certificateNameError"
        );


    if (!input) {
        return;
    }


    /*
       Get child name
    */

    const childName =
        input.value.trim();


    /*
       Validate
    */

    if (!childName) {

        if (error) {

            error.style.display =
                "block";
        }

        input.focus();

        return;
    }


    /*
       Hide error
    */

    if (error) {

        error.style.display =
            "none";
    }


    /*
       Save child name
    */

    localStorage.setItem(
        "magicalLabChildName",
        childName
    );


    /*
       Save completion date

       IMPORTANT:
       Only create the date if one doesn't
       already exist.

       This prevents the certificate date
       from changing if the child opens
       the certificate again.
    */

    let completionDate =
        localStorage.getItem(
            "magicalLabCompletionDate"
        );


    if (!completionDate) {

        completionDate =
            new Date().toISOString();


        localStorage.setItem(
            "magicalLabCompletionDate",
            completionDate
        );
    }


    /*
       Go to certificate page
    */

    window.location.href =
        "/Certificate";
}
/* =========================================================
   27. MAKE FUNCTIONS AVAILABLE TO HTML
   ========================================================= */

window.openPractice =
    openPractice;

window.closePractice =
    closePractice;

window.runCode =
    runCode;

window.resetProgress =
    resetProgress;

window.practiceNextTag = practiceNextTag;