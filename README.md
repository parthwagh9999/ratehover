# RateHover — Instant Currency, Recipe & Unit Converter

> Highlight any price, recipe volume, temperature, weight, or distance on any webpage for instant conversions beside your cursor—plus Quick Calculators & Pack-Price Comparator.

**Manifest V3 (`v1.1.0`)** · Local-First · Zero Login · Zero Tracking

![RateHover Preview](docs/preview.png)

## Overview
Highlight prices, recipes, or measurements on any webpage for instant currency and unit conversions. Built using `Toolbar Action Popup, Content Script Page Integration, Background Service Worker` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- Instant Shadow DOM tooltip on highlighting prices across 20+ currencies (`USD`, `EUR`, `GBP`, `INR`, `JPY`, `CAD`, `AUD`, `CHF`, `CNY`, `KRW`, `SGD`, `NZD`, `HKD`, `MXN`, `BRL`, `AED`, `SEK`, `NOK`, `PLN`, `ZAR`) with European comma-decimal support (`€49,99`, `1.299,00 EUR`)
- Converts units & recipe measurements: `°F/°C`, `lb/kg`, `oz/g`, `mi/km`, `in/cm`, `ft/m`, `ml/L/fl oz/cup/tbsp/tsp`
- Free daily cached FX rates with 20+ currency offline baseline fallback + live FX timestamp
- Click-to-copy and close (`×`) button on the hover tooltip, plus automatic open-tab injection on install/startup
- Popup includes Currency Swap (`⇄`), bidirectional Unit & Recipe Converter, Pack-Price Comparator, and Reset All / Reset Packs / Restore Default Currency controls

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Default`
- `Reset Packs`
- `Reset All`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `storage, alarms, scripting`

- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`alarms`**: Schedules periodic background timers and non-blocking reminders cleanly under Manifest V3.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.

- **Host access (`https://open.er-api.com/*, http://*/*, https://*/*`)**: Used solely for local DOM integration without sending page data off-device.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/ratehover.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `ratehover` folder.

## Project Structure
```text
ratehover/
.gitignore
LICENSE.md
PRIVACY.md
README.md
background.js
manifest.json
content/
  rate_tooltip.js
docs/
  preview.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
