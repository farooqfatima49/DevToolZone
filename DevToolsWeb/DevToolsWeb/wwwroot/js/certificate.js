
    document.addEventListener("DOMContentLoaded", function () {

        const childName =
    localStorage.getItem("magicalLabChildName");

    const completionDate =
    localStorage.getItem("magicalLabCompletionDate");


    /*
       If there is no child name,
       don't allow direct access to certificate.
    */

    if (!childName) {

        window.location.href = "/";

    return;
        }


    /*
       Display child's name
    */

    const nameElement =
    document.getElementById("certificateName");

    if (nameElement) {

        nameElement.textContent =
        childName;
        }


    /*
       Display completion date
    */

    const dateElement =
    document.getElementById("certificateDate");

    if (dateElement && completionDate) {

            const date =
    new Date(completionDate);

    dateElement.textContent =
    date.toLocaleDateString("en-US", {
        month: "long",
    day: "numeric",
    year: "numeric"
                });
        }

    });
    /* =========================================================
   DOWNLOAD CERTIFICATE
   ========================================================= */

    function downloadCertificate() {

        const childName =
    localStorage.getItem("magicalLabChildName");

    const completionDate =
    localStorage.getItem("magicalLabCompletionDate");

    if (!childName) {
        alert("Certificate information is missing.");
    return;
        }


    /*
       Certificate image
    */

    const img =
    document.querySelector(".certificate img");

    if (!img) {
        alert("Certificate image could not be found.");
    return;
        }


    /*
       Create canvas using original certificate size
    */

    const canvas =
    document.createElement("canvas");

    const ctx =
    canvas.getContext("2d");


    canvas.width = 1054;
    canvas.height = 1492;


    /*
       Draw certificate background
    */

    const drawCertificate = function () {

        ctx.drawImage(
            img,
            0,
            0,
            canvas.width,
            canvas.height
        );


    /*
       =========================================
       CHILD NAME
       =========================================
    */

    ctx.save();

    ctx.fillStyle = "#08295f";

    ctx.font =
    "bold 38px Georgia, serif";

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    /*
       Same position as HTML certificate
    */

    const nameX =
    canvas.width * 0.50;

    const nameY =
    canvas.height * 0.383;

    ctx.fillText(
    childName,
    nameX,
    nameY
    );

    ctx.restore();


    /*
       =========================================
       COMPLETION DATE
       =========================================
    */

    if (completionDate) {

                const date =
    new Date(completionDate);

    const formattedDate =
    date.toLocaleDateString("en-US", {
        month: "long",
    day: "numeric",
    year: "numeric"
                    });


    ctx.save();

    ctx.fillStyle = "#08295f";

    ctx.font =
    "600 18px Arial, sans-serif";

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";


    const dateX =
    canvas.width * 0.24;

    const dateY =
    canvas.height * 0.91;


    ctx.fillText(
    formattedDate,
    dateX,
    dateY
    );

    ctx.restore();
            }


    /*
       =========================================
       DOWNLOAD
       =========================================
    */

    const link =
    document.createElement("a");

    link.download =
    "Pixel-Panda-HTML-Certificate-" +
    childName.replace(/\s+/g, "-") +
    ".png";

    link.href =
    canvas.toDataURL("image/png");


    link.click();
        };


    /*
       Make sure image is loaded
    */

    if (img.complete) {

        drawCertificate();

        } else {

        img.onload = drawCertificate;
        }
    }
    /* =========================================================
   PRINT CERTIFICATE
   ========================================================= */

    function printCertificate() {

    const certificate =
    document.querySelector(".certificate");

    if (!certificate) {
        return;
    }


    const printWindow =
    window.open(
    "",
    "_blank",
    "width=1100,height=1500"
    );


    if (!printWindow) {

        alert(
            "Please allow pop-ups to print your certificate."
        );

    return;
    }


    printWindow.document.write(`

    <!DOCTYPE html>

    <html>

        <head>

            <title>Pixel Panda HTML Certificate</title>

            <style>

                @@page {
                    size: A4 portrait;
                margin: 0;
                }

                * {
                    box - sizing: border-box;
                }

                html,
                body {
                    margin: 0;
                padding: 0;
                width: 100%;
                height: 100%;
                }

                body {
                    display: flex;
                justify-content: center;
                align-items: flex-start;
                background: white;
                }

                .certificate {
                    position: relative;
                width: 100%;
                max-width: 1054px;
                }

                .certificate img {
                    width: 100%;
                height: auto;
                display: block;
                }

                .certificate-name {
                    position: absolute;

                top: 32.3%;
                left: 50%;

                transform: translateX(-50%);

                width: 70%;

                text-align: center;

                font-family: Georgia, serif;

                font-size: 38px;

                font-weight: bold;

                color: #08295f;

                white-space: nowrap;
                }

                .certificate-date {
                    position: absolute;

                top: 91%;

                left: 24%;

                transform: translateX(-50%);

                width: 25%;

                text-align: center;

                font-family: Arial, sans-serif;

                font-size: 18px;

                font-weight: 600;

                color: #08295f;
                }

            </style>

        </head>

        <body>

            ${certificate.outerHTML}

        </body>

    </html>

    `);


    printWindow.document.close();


    /*
       Wait for certificate image
       before opening print dialog.
    */

    printWindow.onload = function () {

        setTimeout(function () {

            printWindow.focus();

            printWindow.print();

            printWindow.close();

        }, 500);

    };
}