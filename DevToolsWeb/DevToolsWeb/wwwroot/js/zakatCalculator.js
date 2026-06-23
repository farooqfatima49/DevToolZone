// ========================
// CONFIG
// ========================

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS = 612.36;
const TOLA_TO_GRAM = 11.66;
const USD_TO_PKR = 278; // TODO: replace with live FX API later
const FX_CACHE_KEY = "fx_rate_usd_pkr";
const FX_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

const CACHE_KEY = "metal_prices";
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

// ========================
// HELPERS
// ========================

function getVal(id) {
    const el = document.getElementById(id);
    return el ? (parseFloat(el.value) || 0) : 0;
}
function convertGramToTola(pricePerGram) {
    return pricePerGram * TOLA_TO_GRAM;
}
function convertToPKRPerGram(usdPerOunce) {
    return (usdPerOunce / 31.1035) * USD_TO_PKR;
}
async function updateFXRate() {
    USD_TO_PKR = await getUSDPKRRate();
}
function debounce(fn, delay = 400) {
    let t;
    return (...args) => {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), delay);
    };
}

// ========================
// LOAD CACHE TIME
// ========================

(function loadCacheTime() {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cache) {
        const el = document.getElementById("priceTime");
        if (el) {
            el.innerText = new Date(cache.timestamp).toLocaleString();
        }
    }
})();

// ========================
// FETCH METAL PRICES
// ========================
async function getUSDPKRRate() {

    const cached = localStorage.getItem(FX_CACHE_KEY);
    if (cached) {
        const parsed = JSON.parse(cached);

        // ✅ only use cache if < 1 hour old
        if (Date.now() - parsed.timestamp < FX_CACHE_DURATION) {
            return parsed.rate;
        }
    }

    try {
        const res = await fetch("https://open.er-api.com/v6/latest/USD");
        const data = await res.json();

        const rate = data.rates.PKR;

        localStorage.setItem(FX_CACHE_KEY, JSON.stringify({
            rate,
            timestamp: Date.now()
        }));

        return rate;

    } catch (err) {
        console.warn("FX API failed, using cache/fallback");

        if (cached) return JSON.parse(cached).rate;

        return 280; // fallback
    }
}
async function getMetalPrices() {

    const cached = localStorage.getItem(CACHE_KEY);

    if (cached) {
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.timestamp < CACHE_DURATION) {
            return parsed.data;
        }
    }

    try {
        const [goldRes, silverRes] = await Promise.all([
            fetch("https://api.gold-api.com/price/XAU"),
            fetch("https://api.gold-api.com/price/XAG")
        ]);

        const goldData = await goldRes.json();
        const silverData = await silverRes.json();

        const prices = {
            gold: goldData.price,     // USD per ounce
            silver: silverData.price
        };

        localStorage.setItem(CACHE_KEY, JSON.stringify({
            data: prices,
            timestamp: Date.now()
        }));

        return prices;

    } catch (err) {
        console.warn("API failed, using cache");

        if (cached) return JSON.parse(cached).data;

        return { gold: 2000, silver: 25 }; // fallback
    }
}

// ========================
// MAIN CALCULATION
// ========================

async function calculateZakat() {
    await updateFXRate();
    const prices = await getMetalPrices();
    updateMetalPreview(prices);
    updatePriceDisplay(prices);
    const goldRate = convertToPKRPerGram(prices.gold);
    const silverRate = convertToPKRPerGram(prices.silver);

    const isSilver = document.getElementById("silverNisab").checked;
    const isDetailed = document.getElementById("modeToggle").checked;

    let netWealth = 0;

    if (!isDetailed) {
        // SIMPLE MODE
        netWealth = getVal("totalSavings");
    } else {
        // DETAILED MODE

        const goldVal = getVal("gold");
        const goldUnit = document.getElementById("goldUnit").value;
        const goldKarat = parseFloat(document.getElementById("goldKarat").value);

        const goldGrams = getWeightInGrams(goldVal, goldUnit);
        const goldValue = goldGrams * goldRate * goldKarat;

        const silverVal = getVal("silver");
        const silverUnit = document.getElementById("silverUnit").value;

        const silverGrams = getWeightInGrams(silverVal, silverUnit);
        const silverValue = silverGrams * silverRate;

        const gold = getWeightInGrams(goldVal, goldUnit);
        const silver = getWeightInGrams(silverVal, silverUnit);
        const cash = getVal("cash");
        const bank = getVal("bank");
        const investments = getVal("investments");
        const business = getVal("business");

        const loans = getVal("loans");
        const bills = getVal("bills");

        const totalAssets =
            goldValue +
            silverValue +
            cash + bank + investments + business;

        const totalLiabilities = loans + bills;

        netWealth = totalAssets - totalLiabilities;
    }

    // Nisab
    const nisabValue = isSilver
        ? SILVER_NISAB_GRAMS * silverRate
        : GOLD_NISAB_GRAMS * goldRate;

    // Zakat
    const zakat = netWealth * 0.025;

    // ========================
    // UI UPDATE
    // ========================

    document.getElementById("nisabValue").innerText =
        "PKR " + Math.round(nisabValue).toLocaleString();

    document.getElementById("netWealth").innerText =
        "PKR " + Math.round(netWealth).toLocaleString();

    const statusEl = document.getElementById("zakatStatus");
    const zakatEl = document.getElementById("zakatAmount");
    const box = document.getElementById("resultBox");

    if (netWealth >= nisabValue) {
        statusEl.innerText = "Eligible";
        statusEl.className = "text-success fw-bold";
        zakatEl.innerText = "PKR " + Math.round(zakat).toLocaleString();
        box.classList.remove("border-danger");
        box.classList.add("border", "border-success");
    } else {
        statusEl.innerText = "Not Eligible";
        statusEl.className = "text-danger fw-bold";
        zakatEl.innerText = "PKR 0";
        box.classList.remove("border-success");
        box.classList.add("border", "border-danger");
    }
}

// ========================
// EVENT BINDINGS
// ========================

// Mode toggle
document.getElementById("modeToggle").addEventListener("change", function () {
    document.getElementById("simpleMode").classList.toggle("d-none", this.checked);
    document.getElementById("detailedMode").classList.toggle("d-none", !this.checked);
    calculateZakat();
});

// Auto calculate
document.querySelectorAll("input, select").forEach(el => {
    el.addEventListener("input", debounce(calculateZakat, 300));
    el.addEventListener("change", debounce(calculateZakat, 300));
});
function getWeightInGrams(value, unit) {
    if (!value) return 0;

    return unit === "tola"
        ? value * TOLA_TO_GRAM
        : value;
}
function handleUnitChange(inputId, unitId) {
    const input = document.getElementById(inputId);
    const unit = document.getElementById(unitId);

    unit.addEventListener("change", () => {
        const value = parseFloat(input.value);
        if (!value) return;

        if (unit.value === "tola") {
            input.value = (value / 11.66).toFixed(2);
        } else {
            input.value = (value * 11.66).toFixed(2);
        }
    });
}
function updateMetalPreview(prices) {

    const goldVal = getVal("gold");
    const goldUnit = document.getElementById("goldUnit")?.value || "gram";

    const silverVal = getVal("silver");
    const silverUnit = document.getElementById("silverUnit")?.value || "gram";

    const goldGrams = getWeightInGrams(goldVal, goldUnit);
    const silverGrams = getWeightInGrams(silverVal, silverUnit);

    const goldRate = convertToPKRPerGram(prices.gold);
    const silverRate = convertToPKRPerGram(prices.silver);

    const goldValue = goldGrams * goldRate;
    const silverValue = silverGrams * silverRate;

    const goldEl = document.getElementById("goldValuePKR");
    const silverEl = document.getElementById("silverValuePKR");

    if (goldEl) {
        goldEl.innerText = "≈ PKR " + Math.round(goldValue).toLocaleString();
    }

    if (silverEl) {
        silverEl.innerText = "≈ PKR " + Math.round(silverValue).toLocaleString();
    }
}
function updatePriceDisplay(prices) {

    const goldPerGram = convertToPKRPerGram(prices.gold);
    const silverPerGram = convertToPKRPerGram(prices.silver);

    const goldPerTola = convertGramToTola(goldPerGram);
    const silverPerTola = convertGramToTola(silverPerGram);

    const el = document.getElementById("metalPrices");

    if (!el) return;

    el.innerHTML = `
    <span class="text-warning fw-semibold">Gold</span>:
    ${Math.round(goldPerGram).toLocaleString()}/g 
    <span class="text-muted">(${Math.round(goldPerTola).toLocaleString()}/tola)</span>
    
    &nbsp; | &nbsp;
    
    <span class="text-secondary fw-semibold">Silver</span>:
    ${Math.round(silverPerGram).toLocaleString()}/g 
    <span class="text-muted">(${Math.round(silverPerTola).toLocaleString()}/tola)</span>
`;
}
//function bindAutoRecalc() {

//    const inputs = document.querySelectorAll("input, select");

//    inputs.forEach(el => {
//        el.addEventListener("input", calculateZakat);
//        el.addEventListener("change", calculateZakat);
//    });

//}
handleUnitChange("gold", "goldUnit");
handleUnitChange("silver", "silverUnit");
// Initial run
calculateZakat();
//bindAutoRecalc();