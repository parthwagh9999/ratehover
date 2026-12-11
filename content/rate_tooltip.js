// RateHover — Selection Currency, Recipe & Unit Tooltip
(() => {
  if (window.__rateHoverInjected) return;
  window.__rateHoverInjected = true;

  const PREFIX_SYM = [
    ["CA$", "CAD"], ["C$", "CAD"], ["A$", "AUD"], ["AU$", "AUD"], ["S$", "SGD"],
    ["NZ$", "NZD"], ["HK$", "HKD"], ["MX$", "MXN"], ["R$", "BRL"],
    ["US$", "USD"], ["CHF", "CHF"], ["AED", "AED"], ["PLN", "PLN"], ["ZAR", "ZAR"],
    ["$", "USD"], ["€", "EUR"], ["£", "GBP"], ["₹", "INR"], ["¥", "JPY"], ["₩", "KRW"], ["zł", "PLN"]
  ];
  const SUFFIX_CODES = new Set([
    "USD", "EUR", "GBP", "INR", "JPY", "CAD", "AUD", "CHF", "CNY", "RMB", "KRW",
    "SGD", "NZD", "HKD", "MXN", "BRL", "AED", "SEK", "NOK", "PLN", "ZAR"
  ]);
  const TARGET_SYM = {
    USD: "$", EUR: "€", GBP: "£", INR: "₹", JPY: "¥", CNY: "¥", KRW: "₩",
    CAD: "CA$", AUD: "A$", SGD: "S$", NZD: "NZ$", HKD: "HK$", MXN: "MX$",
    BRL: "R$", CHF: "CHF ", AED: "AED ", SEK: "kr ", NOK: "kr ", PLN: "zł ", ZAR: "R "
  };

  let rates = {
    USD: 1, INR: 84.5, EUR: 0.92, GBP: 0.79, JPY: 154, CAD: 1.39, AUD: 1.53,
    CHF: 0.88, CNY: 7.24, KRW: 1395, SGD: 1.34, NZD: 1.68, HKD: 7.78, MXN: 20.1,
    BRL: 5.78, AED: 3.67, SEK: 10.75, NOK: 11.05, PLN: 4.04, ZAR: 18.05
  };
  let home = "INR";
  let hostEl = null;

  chrome.storage.local.get(["rhFx", "rhHome"], (r) => {
    if (r.rhFx?.rates) rates = r.rhFx.rates;
    if (r.rhHome) home = r.rhHome;
  });
  chrome.storage.onChanged.addListener((c) => {
    if (c.rhFx?.newValue?.rates) rates = c.rhFx.newValue.rates;
    if (c.rhHome?.newValue) home = c.rhHome.newValue;
  });

  function clear() {
    hostEl?.remove();
    hostEl = null;
  }

  function parseSmartNumber(raw) {
    if (!raw || typeof raw !== "string") return null;
    let s = raw.replace(/\s+/g, "").trim();
    if (!s) return null;
    if (/^-?\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(s)) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if (/^-?\d+,\d{1,2}$/.test(s)) {
      s = s.replace(",", ".");
    } else if (/^-?\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(s)) {
      s = s.replace(/,/g, "");
    } else {
      if ((s.match(/\./g) || []).length > 1 && !s.includes(",")) {
        s = s.replace(/\./g, "");
      } else {
        s = s.replace(/,/g, "");
      }
    }
    const v = parseFloat(s);
    return Number.isFinite(v) ? v : null;
  }

  function convertCurrency(val, from) {
    const code = from === "RMB" ? "CNY" : from;
    if (!Number.isFinite(val) || val <= 0 || code === home || !rates[code] || !rates[home]) return null;
    const converted = (val / rates[code]) * rates[home];
    const sym = TARGET_SYM[home] || `${home} `;
    const out = `${sym}${converted.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    return { from: `${val.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${code}`, out };
  }

  function parseAndConvert(raw) {
    const s = raw.trim();
    if (s.length < 2 || s.length > 56) return null;

    // 1. Prefix currency symbol: CA$49.99, €49,99, $1,299.00, S$20
    for (const [sym, code] of PREFIX_SYM) {
      if (s.toUpperCase().startsWith(sym.toUpperCase())) {
        const rest = s.slice(sym.length).trim();
        if (/^[\d.,]+$/.test(rest)) {
          const val = parseSmartNumber(rest);
          if (val !== null) return convertCurrency(val, code);
        }
      }
    }

    // 2. Suffix currency code or symbol: 1.299,00 EUR, 49,99€, 100 USD
    const sufCode = s.match(/^([\d.,\s]+)\s*([A-Za-z]{3}|€|£|₹|¥|₩|zł)$/i);
    if (sufCode) {
      const val = parseSmartNumber(sufCode[1]);
      const tok = sufCode[2];
      const symMap = { "€": "EUR", "£": "GBP", "₹": "INR", "¥": "JPY", "₩": "KRW", "zł": "PLN" };
      const code = symMap[tok] || tok.toUpperCase();
      if (val !== null && SUFFIX_CODES.has(code)) return convertCurrency(val, code);
    }

    // 3. Units & Recipe volumes
    const um = s.match(/^(-?[\d.,]+)\s*(°?\s*[FC]|lbs?|kg|mi|miles?|km|in|inch|inches|cm|ft|feet|foot|m|meters?|metres?|oz|g|grams?|fl\s*oz|ml|l|liters?|litres?|cups?|tbsp|tablespoons?|tsp|teaspoons?)$/i);
    if (um) {
      const v = parseSmartNumber(um[1]);
      if (v === null) return null;
      const u = um[2].toLowerCase().replace(/[°\s]/g, "");
      if (u === "f") return { from: s, out: `${((v - 32) * 5 / 9).toFixed(1)} °C` };
      if (u === "c") return { from: s, out: `${(v * 9 / 5 + 32).toFixed(1)} °F` };
      if (u === "lb" || u === "lbs") return { from: s, out: `${(v * 0.453592).toFixed(2)} kg` };
      if (u === "kg") return { from: s, out: `${(v * 2.20462).toFixed(2)} lb` };
      if (u === "mi" || u === "mile" || u === "miles") return { from: s, out: `${(v * 1.60934).toFixed(2)} km` };
      if (u === "km") return { from: s, out: `${(v * 0.621371).toFixed(2)} mi` };
      if (u === "in" || u === "inch" || u === "inches") return { from: s, out: `${(v * 2.54).toFixed(1)} cm` };
      if (u === "cm") return { from: s, out: `${(v / 2.54).toFixed(2)} in` };
      if (u === "ft" || u === "foot" || u === "feet") return { from: s, out: `${(v * 0.3048).toFixed(2)} m` };
      if (u === "m" || u === "meter" || u === "meters" || u === "metre" || u === "metres") {
        return { from: s, out: `${(v * 3.28084).toFixed(2)} ft` };
      }
      if (u === "floz") return { from: s, out: `${(v * 29.5735).toFixed(1)} ml` };
      if (u === "oz") return { from: s, out: `${(v * 28.3495).toFixed(1)} g` };
      if (u === "g" || u === "gram" || u === "grams") return { from: s, out: `${(v / 28.3495).toFixed(2)} oz` };
      if (u === "ml") return { from: s, out: `${(v / 236.588).toFixed(2)} cup (${(v / 29.5735).toFixed(1)} fl oz)` };
      if (u === "l" || u === "liter" || u === "liters" || u === "litre" || u === "litres") {
        return { from: s, out: `${(v * 33.814).toFixed(1)} fl oz (${(v * 4.22675).toFixed(2)} cup)` };
      }
      if (u === "cup" || u === "cups") return { from: s, out: `${Math.round(v * 236.588)} ml` };
      if (u === "tbsp" || u === "tablespoon" || u === "tablespoons") return { from: s, out: `${(v * 14.7868).toFixed(1)} ml` };
      if (u === "tsp" || u === "teaspoon" || u === "teaspoons") return { from: s, out: `${(v * 4.92892).toFixed(1)} ml` };
    }
    return null;
  }

  document.addEventListener("mouseup", (e) => {
    if (e.target.closest?.("#ratehover-host")) return;
    const sel = window.getSelection()?.toString() || "";
    const conv = parseAndConvert(sel);
    if (!conv) { clear(); return; }
    clear();

    hostEl = document.createElement("div");
    hostEl.id = "ratehover-host";
    const sh = hostEl.attachShadow({ mode: "open" });
    const left = Math.max(12, Math.min(e.clientX - 70, window.innerWidth - 280));
    const top = Math.max(12, e.clientY - 48);

    const style = document.createElement("style");
    style.textContent = `.tip{position:fixed;left:${left}px;top:${top}px;z-index:2147483647;background:#0F172A;color:#F8FAFC;` +
      `font:700 12.5px -apple-system,BlinkMacSystemFont,sans-serif;padding:6px 10px 6px 12px;border-radius:9999px;` +
      `box-shadow:0 12px 28px rgba(0,0,0,0.32);display:flex;align-items:center;gap:8px;border:1px solid rgba(255,255,255,0.12);}` +
      `.copy{display:flex;align-items:center;gap:6px;cursor:pointer;}` +
      `.val{color:#34D399;}` +
      `.close{background:transparent;border:none;color:#94A3B8;font-size:15px;line-height:1;cursor:pointer;padding:0 2px;border-radius:9999px;}` +
      `.close:hover{color:#F8FAFC;}`;

    const tip = document.createElement("div");
    tip.className = "tip";

    const copyArea = document.createElement("div");
    copyArea.className = "copy";
    copyArea.title = "Click to copy";

    const fromSpan = document.createElement("span");
    fromSpan.textContent = `${conv.from} →`;
    const toSpan = document.createElement("span");
    toSpan.className = "val";
    toSpan.textContent = conv.out;
    copyArea.append(fromSpan, toSpan);

    copyArea.addEventListener("click", () => {
      navigator.clipboard?.writeText(conv.out).catch(() => {});
      fromSpan.textContent = "Copied";
      toSpan.textContent = `${conv.out} ✓`;
      setTimeout(clear, 900);
    });

    const closeBtn = document.createElement("button");
    closeBtn.className = "close";
    closeBtn.type = "button";
    closeBtn.title = "Close";
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      clear();
    });

    tip.append(copyArea, closeBtn);
    sh.append(style, tip);
    document.documentElement.appendChild(hostEl);
  });

  document.addEventListener("mousedown", (e) => {
    if (hostEl && !e.target.closest?.("#ratehover-host")) clear();
  });
})();
