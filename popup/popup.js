const $ = (id) => document.getElementById(id);

const CURRENCIES = [
  ["USD", "$"], ["INR", "₹"], ["EUR", "€"], ["GBP", "£"], ["JPY", "¥"],
  ["CAD", "CA$"], ["AUD", "A$"], ["CHF", "CHF"], ["CNY", "¥"], ["KRW", "₩"],
  ["SGD", "S$"], ["NZD", "NZ$"], ["HKD", "HK$"], ["MXN", "MX$"], ["BRL", "R$"],
  ["AED", "AED"], ["SEK", "kr"], ["NOK", "kr"], ["PLN", "zł"], ["ZAR", "R"]
];

const FALLBACK_RATES = {
  USD: 1, INR: 84.5, EUR: 0.92, GBP: 0.79, JPY: 154, CAD: 1.39, AUD: 1.53,
  CHF: 0.88, CNY: 7.24, KRW: 1395, SGD: 1.34, NZD: 1.68, HKD: 7.78, MXN: 20.1,
  BRL: 5.78, AED: 3.67, SEK: 10.75, NOK: 11.05, PLN: 4.04, ZAR: 18.05
};

let rates = { ...FALLBACK_RATES };

function populateCurrencySelects() {
  const homeSel = $("homeCur");
  const fromSel = $("fromCur");
  homeSel.textContent = "";
  fromSel.textContent = "";
  for (const [code, sym] of CURRENCIES) {
    const o1 = document.createElement("option");
    o1.value = code;
    o1.textContent = `${code} ${sym}`;
    homeSel.appendChild(o1);

    const o2 = document.createElement("option");
    o2.value = code;
    o2.textContent = code;
    fromSel.appendChild(o2);
  }
  homeSel.value = "INR";
  fromSel.value = "USD";
}

function updateFxMeta(rhFx) {
  const el = $("fxMeta");
  if (!rhFx?.updatedAt) {
    el.textContent = "Offline fallback";
    return;
  }
  const d = new Date(rhFx.updatedAt);
  const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  el.textContent = rhFx.isFallback ? `Fallback · ${timeStr}` : `Live · ${timeStr}`;
}

function calcQuick() {
  const amt = parseFloat($("amtInp").value);
  if (!Number.isFinite(amt)) {
    $("convOut").textContent = "--";
    return;
  }
  const f = $("fromCur").value;
  const t = $("homeCur").value;
  if (!rates[f] || !rates[t]) {
    $("convOut").textContent = "--";
    return;
  }
  const val = (amt / rates[f]) * rates[t];
  $("convOut").textContent = `${val.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${t}`;
}

function calcPacks() {
  const p1 = parseFloat($("p1").value);
  const q1 = parseFloat($("q1").value);
  const p2 = parseFloat($("p2").value);
  const q2 = parseFloat($("q2").value);
  const verdict = $("packVerdict");
  if (!(p1 > 0 && q1 > 0 && p2 > 0 && q2 > 0)) {
    verdict.className = "pill muted";
    verdict.textContent = "Enter both packs to compare value";
    return;
  }
  const u1 = p1 / q1;
  const u2 = p2 / q2;
  if (Math.abs(u1 - u2) < 1e-6) {
    verdict.className = "pill muted";
    verdict.textContent = "Exact same unit price!";
    return;
  }
  const cheaper = u1 < u2 ? "Pack A" : "Pack B";
  const savePct = Math.round((1 - Math.min(u1, u2) / Math.max(u1, u2)) * 100);
  verdict.className = "pill accent";
  verdict.textContent = `${cheaper} is ${savePct}% cheaper per unit!`;
}

function calcUnit() {
  const v = parseFloat($("uVal").value);
  if (!Number.isFinite(v)) {
    $("uOut").textContent = "--";
    return;
  }
  const m = $("uMode").value;
  const formulas = {
    f_c: `${((v - 32) * 5 / 9).toFixed(1)} °C`,
    c_f: `${(v * 9 / 5 + 32).toFixed(1)} °F`,
    lb_kg: `${(v * 0.453592).toFixed(2)} kg`,
    kg_lb: `${(v * 2.20462).toFixed(2)} lb`,
    oz_g: `${(v * 28.3495).toFixed(1)} g`,
    g_oz: `${(v / 28.3495).toFixed(2)} oz`,
    mi_km: `${(v * 1.60934).toFixed(2)} km`,
    km_mi: `${(v * 0.621371).toFixed(2)} mi`,
    in_cm: `${(v * 2.54).toFixed(1)} cm`,
    cm_in: `${(v / 2.54).toFixed(2)} in`,
    ft_m: `${(v * 0.3048).toFixed(2)} m`,
    m_ft: `${(v * 3.28084).toFixed(2)} ft`,
    ml_cup: `${(v / 236.588).toFixed(2)} cup`,
    cup_ml: `${Math.round(v * 236.588)} ml`,
    ml_floz: `${(v / 29.5735).toFixed(2)} fl oz`,
    floz_ml: `${(v * 29.5735).toFixed(1)} ml`,
    l_floz: `${(v * 33.814).toFixed(1)} fl oz`,
    tbsp_ml: `${(v * 14.7868).toFixed(1)} ml`,
    tsp_ml: `${(v * 4.92892).toFixed(1)} ml`
  };
  $("uOut").textContent = formulas[m] || "--";
}

populateCurrencySelects();

chrome.storage.local.get(["rhFx", "rhHome"], (r) => {
  if (r.rhFx?.rates) rates = { ...FALLBACK_RATES, ...r.rhFx.rates };
  if (r.rhHome && [...$("homeCur").options].some((o) => o.value === r.rhHome)) {
    $("homeCur").value = r.rhHome;
  }
  updateFxMeta(r.rhFx);
  calcQuick();
  calcUnit();
  calcPacks();
});

$("fxBtn").addEventListener("click", async () => {
  $("fxBtn").textContent = "Syncing...";
  await chrome.runtime.sendMessage({ type: "REFRESH_FX" }).catch(() => {});
  const { rhFx } = await chrome.storage.local.get("rhFx");
  if (rhFx?.rates) rates = { ...FALLBACK_RATES, ...rhFx.rates };
  updateFxMeta(rhFx);
  calcQuick();
  $("fxBtn").textContent = "Updated ✓";
  setTimeout(() => { $("fxBtn").textContent = "Refresh FX"; }, 1400);
});

$("swapCurBtn").addEventListener("click", () => {
  const f = $("fromCur").value;
  const h = $("homeCur").value;
  $("fromCur").value = h;
  $("homeCur").value = f;
  chrome.storage.local.set({ rhHome: f });
  calcQuick();
});

$("restoreCurBtn").addEventListener("click", () => {
  $("homeCur").value = "INR";
  $("fromCur").value = "USD";
  chrome.storage.local.set({ rhHome: "INR" });
  calcQuick();
});

$("resetPackBtn").addEventListener("click", () => {
  ["p1", "q1", "p2", "q2"].forEach((id) => { $(id).value = ""; });
  calcPacks();
});

$("resetAllBtn").addEventListener("click", () => {
  $("amtInp").value = "100";
  $("fromCur").value = "USD";
  $("homeCur").value = "INR";
  chrome.storage.local.set({ rhHome: "INR" });
  $("uVal").value = "100";
  $("uMode").value = "f_c";
  ["p1", "q1", "p2", "q2"].forEach((id) => { $(id).value = ""; });
  calcQuick();
  calcUnit();
  calcPacks();
});

$("homeCur").addEventListener("change", (e) => {
  chrome.storage.local.set({ rhHome: e.target.value });
  calcQuick();
});
["amtInp", "fromCur"].forEach((id) => $(id).addEventListener("input", calcQuick));
["uVal", "uMode"].forEach((id) => $(id).addEventListener("input", calcUnit));
["p1", "q1", "p2", "q2"].forEach((id) => $(id).addEventListener("input", calcPacks));
