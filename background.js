// RateHover — Daily Local FX Rate Cache & Tab Backfill
const FALLBACK_RATES = {
  USD: 1, INR: 84.5, EUR: 0.92, GBP: 0.79, JPY: 154.0, CAD: 1.39, AUD: 1.53,
  CHF: 0.88, CNY: 7.24, KRW: 1395, SGD: 1.34, NZD: 1.68, HKD: 7.78, MXN: 20.1,
  BRL: 5.78, AED: 3.67, SEK: 10.75, NOK: 11.05, PLN: 4.04, ZAR: 18.05
};

async function refreshFx() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    const json = await res.json();
    if (json?.rates) {
      await chrome.storage.local.set({ rhFx: { rates: json.rates, updatedAt: Date.now(), isFallback: false } });
      return true;
    }
  } catch {}
  const { rhFx } = await chrome.storage.local.get("rhFx");
  if (!rhFx?.rates) {
    await chrome.storage.local.set({ rhFx: { rates: FALLBACK_RATES, updatedAt: Date.now(), isFallback: true } });
  }
  return false;
}

async function backfillTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
    for (const tab of tabs) {
      if (!tab.id) continue;
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content/rate_tooltip.js"]
        });
      } catch {}
    }
  } catch {}
}

function ensureAlarm() {
  chrome.alarms.create("rh_fx", { periodInMinutes: 1440 });
}

chrome.runtime.onInstalled.addListener(() => {
  ensureAlarm();
  refreshFx();
  backfillTabs();
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  refreshFx();
  backfillTabs();
});

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === "rh_fx") refreshFx();
});

chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
  if (msg.type === "REFRESH_FX") {
    refreshFx().then((live) => sendResponse({ ok: true, live }));
    return true;
  }
});
