# Property Exporter (Chrome, Microsoft Edge & Firefox Extension)

```bash
### Supakuoti `property-exporter.zip` (Chrome Web Store / Edge Add-ons)
cd "$( [ -d "property-exporter" ] && echo "property-exporter" || echo "." )" && \
rm -f ../property-exporter.zip property-exporter.zip && \
powershell.exe -NoProfile -Command "Compress-Archive -Path manifest.json,popup.html,popup.js,property-engine.js,icon16.png,icon48.png,icon128.png -DestinationPath property-exporter.zip -Force" && \
echo "Sekmingai sukurtas: $(pwd)/property-exporter.zip"
```

---

## Local checks and release notes

- Run `node tests/e2e/property-exporter.test.cjs` from the repository root with Playwright and Microsoft Edge installed. The tests use local fixtures and do not contact listing sites or Gumroad.
- Each scan extracts up to 500 listings. PRO removes the 15-row export limit and can combine scans across pages.
- Checkout stays hidden until `GUMROAD_PRODUCT_ID` is set in `popup.js`. The development keys work only before Gumroad is configured. A configured build requires a successful Gumroad verification for a new activation; it never accepts keys by format alone. Previously verified activations are stored locally for the configured product.

---

## 0. Publikavimo būsena ir ID (2026-12)

| Kanalas | Reikšmė |
|---|---|
| **Chrome Web Store ID** | `kkmcmbbfgppkfnjhaejdammfagijfdog` |
| **Chrome Web Store būsena** | `Draft` — listing (aprašymas, kategorija, 6 kalbos, 5 paveikslai) ir privacy forma užpildyti; `Submit for review` blokuoja 3 plėtinių limitas |
| **Edge Product ID (Partner Center)** | `4b0f7c37-0c84-4bcb-9f35-32a3be8cfb71` |
| **Edge Store ID / CRX ID** | `0RDCKF2SS9LM` / `aoomejnmlpkhgdmlpejlngdbnlkconog` |
| **Edge būsena** | `v1.0.0 Live` (reikia pridėti 1-ą raktažodį `real estate exporter` ir `Large promo`, žr. `STORE_FIXES.md`) |
| **Gumroad permalink** | `property-exporter-pro` |
| **Gumroad internal product ID** | `I1j5QviaVHPxCXEbuA0kqw==` (įrašytas į `popup.js`) |
| **Firefox Add-ons (AMO) ID** | `property-exporter@silentsoftware.dev` (paketas `property-exporter/property-exporter-firefox.zip`, generuojamas per `node scripts/release-prep.mjs property-exporter`) |
| **Firefox AMO puslapis** | `https://addons.mozilla.org/firefox/addon/property-exporter-pro/` — `Awaiting Review` (pateikta 2026-12-12) |
| **Privacy Policy Gist** | `https://gist.github.com/4arturas/943d87a52c2c349cbc2b89a4b3f8b8be` |

---

## 1. `manifest.json` Description (`<= 132` chars - 104 chars)

```text
Export real estate listings, rental comps, prices, beds, baths, and area to CSV or Excel with one click.
```

---

## 2. Store SEO Title (Chrome Web Store & Microsoft Edge Add-ons)

```text
Property Exporter - Real Estate & Rental Comps to CSV
```

---

## 3. Chrome & Edge Store Full Description

> **CWS Compliance Note:** Zero third-party portal brand names are listed to strictly comply with Chrome Web Store *Spam and placement* keyword rules.

```text
Property Exporter is a fast, lightweight, and privacy-first browser extension that extracts real estate listings, rental properties, and sold comparables from property search pages into clean CSV files or Excel-ready clipboard rows with a single click.

Built for real estate investors, agents, appraisers, property managers, and home buyers, Property Exporter turns property search results and listing directories into structured spreadsheet comps with automatically calculated Price per Sqft / Sq Meter for instant ROI and cash-flow analysis.

KEY FEATURES:
- Complete Property Comps Extraction: Automatically detects listing status (Sale, Rent, Sold), street address, asking or sold price, bedrooms, bathrooms, floor area (sqft or m2), direct listing URLs, and auto-calculated Price per Unit.
- Instant Status Filtering & Deduplication: Filter detected properties by All, For Sale, For Rent, or Sold comps, with automatic removal of duplicate listing cards.
- 1-Click CSV & Copy to Excel: Download UTF-8 BOM CSV files ready for Microsoft Excel, investment calculators, and databases, or copy in TSV format and paste (Ctrl+V) straight into Excel or Google Sheets.
- Minimalist Icon-First Dark UI: Clean, distraction-free interface with built-in localization in English, Lithuanian, German, Spanish, French, and Polish.
- 100% Local & Private: Runs locally inside your browser only when you click the extension icon. Zero external scraping servers, zero tracking, zero analytics, and no account required.
- Generous Free Tier & Optional Lifetime PRO: View all detected listings and export up to 15 property comps per click for free forever, or unlock unlimited exports and the Multi-Page Comps List accumulator anytime with a one-time Lifetime PRO license key.

HOW TO USE:
1. Open any real estate search page, rental directory, or property listing portal.
2. Click the Property Exporter icon in your browser toolbar to scan and filter For Sale, For Rent, and Sold listings.
3. Click "CSV" to download a spreadsheet file, "COPY" to paste into Excel/Sheets, or "+ Save to Comps" (PRO) to merge listings across multiple search pages.
```

---

## 4. Chrome Web Store - Privacy Practices Answers

- **Single purpose description:**
  ```text
  Extracts publicly visible real estate and rental listing details (address, price, bedrooms, bathrooms, floor area, and listing URL) from the active webpage into a downloadable CSV file or clipboard table when clicked by the user.
  ```
- **Permission justifications:**
  - **`activeTab`:**
    ```text
    Used solely to access the currently open tab when the user explicitly clicks the Property Exporter toolbar icon so property listings on that page can be scanned locally.
    ```
  - **`scripting`:**
    ```text
    Used solely to execute the bundled local property listing parser (property-engine.js) on the active tab when initiated by the user.
    ```
  - **`storage`:**
    ```text
    Used solely to store the user's optional multi-page saved property comps list and local PRO license activation state inside chrome.storage.local on the user's device.
    ```
- **Are you using remote code?:** `No, I am not using remote code`
- **Data usage:** Use the store's current definitions and account for optional license verification described below.

---

## 5. Microsoft Edge Add-ons - Search Terms (`<= 7` phrases, `<= 30` chars each, `20 <= 21` words total)

1. `real estate exporter` (20 chars, 3 words)
2. `property comps csv` (18 chars, 3 words)
3. `rental listing scraper` (22 chars, 3 words)
4. `listings to excel` (17 chars, 3 words)
5. `property scraper` (16 chars, 2 words)
6. `housing price csv` (17 chars, 3 words)
7. `home comps tool` (15 chars, 3 words)

*(Total: 7 phrases, max 22 chars/phrase, 20 words total - strictly within Microsoft Partner Center limits.)*

---

## 6. Privacy Policy (`PRIVACY_POLICY.md` for public GitHub Gist)

```markdown
# Privacy Policy for Property Exporter

**Last updated:** December 2026

Property Exporter ("the Extension") is developed by Silent Software.

## 1. Data Collection and Usage
Property Exporter extracts and exports listings locally. It does not send extracted listings, browsing history, or website content to any server.

## 2. Permissions
- **activeTab**: Used solely to access the currently open tab when you explicitly click the Extension icon.
- **scripting**: Used solely to run the local property listing detection script on the active page upon your click.
- **storage**: Used solely to save your optional multi-page property comps list and local PRO activation status inside your browser's local storage.

## 3. Optional PRO License Verification
When you verify a PRO license, the extension sends the entered key and product ID to Gumroad's license verification API (`api.gumroad.com`) solely to validate your purchase. Firefox asks for permission before the extension sends this data.

## 4. Third-Party Sharing
Except for optional verification by Gumroad, the extension does not send user data to third parties. We do not sell user data.
```

---

## 7. Gumroad Listing Copy (`€9.99` One-Time Lifetime License)

- **Product Name:** `Property Exporter PRO - Lifetime License Key`
- **Product Type:** `Digital product`
- **Price:** `€9.99` (*Allow customers to pay what they want*: **OFF**)
- **Call to action:** `I want this!`
- **Gumroad Summary:**
  ```text
  Instant Lifetime PRO License Key for Property Exporter (Chrome & Edge). Unlocks unlimited property comps exports and multi-page list merging.
  ```
- **Additional details (3 rows):**
  1. `License` -> `Lifetime (One-time payment)`
  2. `Listing Limit` -> `Unlimited Real Estate & Rental Comps`
  3. `Delivery` -> `Instant License Key`
- **Gumroad Description:**
  ```text
  Unlock UNLIMITED property comps exports and Multi-Page Comps Lists in Property Exporter (Chrome & Edge Extension) with a one-time Lifetime PRO License Key.

  WHAT YOU GET:
  - Instant PRO License Key delivered right after checkout.
  - Unlimited listings per export (removes the 15-listing free limit).
  - Multi-Page Comps List: save and auto-deduplicate properties across multiple search pages into a single CSV.
  - Extracts Status (Sale/Rent/Sold), Address, Price, Beds, Baths, Area, Listing URL, and auto-calculated Price per Sqft / m2.
  - Lifetime updates included - pay once, use forever (no monthly subscriptions).

  HOW TO ACTIVATE:
  1. Open the Property Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste your License Key and click "✓".
  ```
- **Gumroad Content Note (placed directly below the `Insert -> License key` block):**
  ```text
  Thank you for upgrading to Property Exporter PRO!

  How to activate your Lifetime License Key:
  1. Open the Property Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste the License Key shown above and click "✓".
  ```
- **Gumroad Discover (`Share` tab - REQUIRED for search visibility):**
  - **Category:** `Software Development -> Software & Plugins`
  - **Tags (5):** `chrome extension, real estate, property comps, rental analysis, csv exporter`

---

## 8. Visual Assets Inventory (`property-exporter/` & `property-exporter/img/`)

| File | Dimensions | Color Mode | Target Platform Field |
|:---|:---|:---|:---|
| `icon16.png` | `16x16` | RGBA | Extension package (`manifest.json`) |
| `icon48.png` | `48x48` | RGBA | Extension package (`manifest.json`) |
| `icon128.png` | `128x128` | RGBA | Extension package (`manifest.json`) |
| `img/store_icon_128x128.png` | `128x128` | RGBA (`96x96` + `16px` pad) | Chrome Store Icon & Edge Extension Logo |
| `img/store_screenshot_1_1280x800.png` | `1280x800` | 24-bit RGB (no alpha) | Chrome & Edge -> Screenshot 1 |
| `img/store_screenshot_2_1280x800.png` | `1280x800` | 24-bit RGB (no alpha) | Chrome & Edge -> Screenshot 2 |
| `img/small_promo_440x280.png` | `440x280` | 24-bit RGB (no alpha) | Chrome Small Promo & Edge Promo Tile |
| `img/marquee_promo_1400x560.png` | `1400x560` | 24-bit RGB (no alpha) | Chrome Marquee Promo & Edge Large Promo Tile |
| `img/gumroad_thumbnail_800x800.png` | `800x800` | 24-bit RGB | Gumroad -> Thumbnail |
| `img/gumroad_cover_1280x720.png` | `1280x720` | 24-bit RGB | Gumroad -> Cover |
