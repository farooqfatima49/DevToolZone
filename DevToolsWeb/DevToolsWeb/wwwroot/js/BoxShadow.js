    function updateShadow() {

        let x = document.getElementById("xOffset").value;
        let y = document.getElementById("yOffset").value;
        let blur = document.getElementById("blur").value;
        let spread = document.getElementById("spread").value;
        let opacity = document.getElementById("opacity").value;
        let color = document.getElementById("color").value;
        let inset = document.getElementById("inset").checked ? "inset" : "";
        let rgba = hexToRgba(color, opacity);

    let shadow = `${inset} ${x}px ${y}px ${blur}px ${spread}px ${rgba}`;

    document.getElementById("previewBox").style.boxShadow = shadow;
        document.getElementById("outputCSS").value = `box-shadow: ${shadow};`;
        updateShadowValueLabels();
}
function updateShadowValueLabels() {
    document.getElementById("xOffsetValue").textContent =
        `${document.getElementById("xOffset").value}px`;

    document.getElementById("yOffsetValue").textContent =
        `${document.getElementById("yOffset").value}px`;

    document.getElementById("blurValue").textContent =
        `${document.getElementById("blur").value}px`;

    document.getElementById("spreadValue").textContent =
        `${document.getElementById("spread").value}px`;

    document.getElementById("opacityValue").textContent =
        `${Math.round(Number(document.getElementById("opacity").value) * 100)}%`;

    document.getElementById("colorValue").textContent =
        document.getElementById("color").value.toUpperCase();
}
    // PRESETS
    function applyPreset(type) {

    const presets = {
        soft: {
        x: 0, y: 4, blur: 12, spread: 0, opacity: 0.15, color: "#000000"
        },
    strong: {
        x: 0, y: 10, blur: 25, spread: 0, opacity: 0.3, color: "#000000"
        },
    floating: {
        x: 0, y: 15, blur: 35, spread: -5, opacity: 0.25, color: "#000000"
        },
    neumorphismLight: {
        x: 10, y: 10, blur: 20, spread: 0, opacity: 0.1, color: "#000000"
        }
    };

    let p = presets[type];
    if (!p) return;

    document.getElementById("xOffset").value = p.x;
    document.getElementById("yOffset").value = p.y;
    document.getElementById("blur").value = p.blur;
    document.getElementById("spread").value = p.spread;
    document.getElementById("opacity").value = p.opacity;
    document.getElementById("color").value = p.color;

    updateShadow();
}

    // COPY CSS
function copyCSS() {    
    let output = document.getElementById("outputCSS");
    CopyOutput(output)
    //output.select();
    //document.execCommand("copy");
}

    // HEX → RGBA
    function hexToRgba(hex, opacity) {
        let r = parseInt(hex.substring(1, 3), 16);
    let g = parseInt(hex.substring(3, 5), 16);
    let b = parseInt(hex.substring(5, 7), 16);

    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

    // INIT
    updateShadow();

