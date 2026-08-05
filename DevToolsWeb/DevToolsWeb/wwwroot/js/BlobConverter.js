
let fileUrl = null;
    debugger
function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}
function convertBlob() {
        const input = document.getElementById("inputData").value.trim();

    let byteArray;

    try {
            // Detect Base64 (most common case)
            if (/^[A-Za-z0-9+/=\s]+$/.test(input)) {
                const clean = input.replace(/\s/g, "");
    const binary = atob(clean);

    byteArray = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        byteArray[i] = binary.charCodeAt(i);
                }
            }
    else {
                // Hex fallback
                const hex = input.replace(/0x|\s/g, "");
    byteArray = new Uint8Array(hex.length / 2);

    for (let i = 0; i < hex.length; i += 2) {
        byteArray[i / 2] = parseInt(hex.substr(i, 2), 16);
                }
            }

    const blob = new Blob([byteArray], {
        type: "application/octet-stream"
            });

    if (fileUrl) {
        URL.revokeObjectURL(fileUrl);
            }

    fileUrl = URL.createObjectURL(blob);
        const bytes = base64ToBytes(dbValue); // STEP 1
        let fileName = detectFileType(bytes); // STEP 2
   // let fileName = detectFileType(byteArray);

    const link = document.getElementById("downloadLink");
    link.href = fileUrl;
    link.download = fileName;
    link.style.display = "inline-block";
        }
    catch (e) {
        showError("Invalid input. Please paste valid Base64 or Hex.")
       // alert("Invalid input. Please paste valid Base64 or Hex.");
        }
    }

function detectFileType(bytes) {
    // PDF
    if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)
        return "output.pdf";

    // ZIP (DOCX, XLSX, PPTX)
    if (bytes[0] === 0x50 && bytes[1] === 0x4B && bytes[2] === 0x03 && bytes[3] === 0x04)
        return "output.docx";

    // PNG
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47)
        return "output.png";

    // JPG
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF)
        return "output.jpg";

    return "output.bin";
}
