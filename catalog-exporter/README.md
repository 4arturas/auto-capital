# Catalog & Price Exporter (Chrome, Microsoft Edge & Firefox Extension)

```bash
### Supakuoti `catalog-exporter.zip` (Chrome Web Store / Edge Add-ons)
cd "$( [ -d "catalog-exporter" ] && echo "catalog-exporter" || echo "." )" && \
rm -f ../catalog-exporter.zip catalog-exporter.zip && \
powershell.exe -NoProfile -Command "Compress-Archive -Path manifest.json,popup.html,popup.js,catalog-engine.js,icon16.png,icon48.png,icon128.png -DestinationPath catalog-exporter.zip -Force" && \
echo "Sekmingai sukurtas: $(pwd)/catalog-exporter.zip"
```

Regression tests (from the repo root, Edge, no network):

```bash
node --test tests/e2e/catalog-exporter.test.cjs
```

---

## 0. Publikavimo būsena ir ID (2026-12)

| Kanalas | Reikšmė |
|---|---|
| **Chrome Web Store ID** | `anmljpcfflphldcbjclohajmmpgbiimm` |
| **Chrome Web Store būsena** | `Pending review` (versija `1.0.0`, pateikta 2026-12-11) |
| **Edge Product ID (Partner Center)** | `56a939d6-8462-4c87-b200-439397bacb17` |
| **Edge Store ID / CRX ID** | `0RDCKD93Z0WN` / `jheniolgmdfhlopjojihmnamonameaib` |
| **Edge būsena** | `v1.0.0 Live` (reikia pridėti 1-ą raktažodį `product catalog exporter`, žr. `STORE_FIXES.md`) |
| **Gumroad permalink** | `catalog-exporter-pro` |
| **Gumroad internal product ID** | `d4TaZvW7ywyhpoOoCJ-rJg==` (įrašytas į `popup.js`) |
| **Firefox Add-ons (AMO) ID** | `catalog-exporter@silentsoftware.dev` (paketas `catalog-exporter/catalog-exporter-firefox.zip`, generuojamas per `node scripts/release-prep.mjs catalog-exporter`) |
| **Firefox AMO puslapis** | `https://addons.mozilla.org/firefox/addon/catalog-exporter-pro/` — `Awaiting Review` (pateikta 2026-12-12) |
| **Privacy Policy Gist** | `https://gist.github.com/4arturas/dd28ff0063282594af857beedbb3ecad` |

---

## 1. `manifest.json` Description (`<= 132` chars - 108 chars)

```text
Export e-commerce product catalogs, prices, discounts, stock status, and SKUs to CSV or Excel in one click.
```

---

## 2. Store SEO Title (Chrome Web Store & Microsoft Edge Add-ons)

```text
Catalog & Price Exporter - Store Products & SKUs to CSV
```

---

## 3. Chrome & Edge Store Full Description

> **CWS Compliance Note:** Zero third-party storefront or marketplace brand names are listed to strictly comply with Chrome Web Store *Spam and placement* keyword rules.

```text
Catalog & Price Exporter is a fast, lightweight, and privacy-first browser extension that extracts online store product catalogs, selling prices, regular compare-at prices, discount percentages, stock availability, SKUs, variant details, and image URLs into clean CSV files or Excel-ready clipboard tables in one click.

Built for e-commerce store owners, catalog managers, wholesale buyers, pricing analysts, and merchandising teams, Catalog & Price Exporter turns any online collection or product page into a structured pricing and inventory spreadsheet in seconds.

KEY FEATURES:
- Complete Product & Pricing Capture: Automatically extracts Product Title, Brand/Vendor, Selling Price, Regular Price, calculated Discount %, Currency, Availability (In Stock / Out of Stock / Pre-Order), SKU / Variants, Image URL, and Product URL.
- Instant Merchandising Filters: Filter detected catalog items by All, On Sale (% discounted), In Stock, or Out of Stock with automatic duplicate removal.
- 1-Click CSV & Copy to Excel: Download UTF-8 BOM CSV files that open cleanly in Microsoft Excel with international characters intact, or copy in TSV format and paste (Ctrl+V) straight into Excel or Google Sheets.
- Minimalist Icon-First Dark UI: Clean, distraction-free interface with built-in localization in English, Lithuanian, German, Spanish, French, and Polish.
- 100% Local & Private: Runs locally inside your browser only when you click the extension icon. Zero external scraping servers, zero tracking, zero analytics, and no account required.
- Generous Free Tier & Optional Lifetime PRO: Scan collection or product pages and export up to 15 products per click for free forever, or unlock full-page catalog exports (with a built-in 2,000-row per-page browser memory safety cap) and the Multi-Page Catalog accumulator anytime with a one-time Lifetime PRO license key.

HOW TO USE:
1. Open any online store category, collection, search result, or product page.
2. Click the Catalog & Price Exporter icon in your browser toolbar to scan products and filter by All, % On Sale, In Stock, or Out of Stock.
3. Click "CSV" to download a spreadsheet file, "COPY" to paste into Excel/Sheets, or "+ Save Items" (PRO) to merge products across multiple catalog pages.
```

---

## 4. Chrome Web Store - Privacy Practices Answers

- **Single purpose description:**
  ```text
  Extracts publicly visible e-commerce product titles, prices, discounts, stock availability, SKUs, and product URLs from the active webpage into a downloadable CSV file or clipboard table when clicked by the user.
  ```
- **Permission justifications:**
  - **`activeTab`:**
    ```text
    Used solely to access the currently open tab when the user explicitly clicks the Catalog & Price Exporter toolbar icon so product catalog data on that page can be scanned locally.
    ```
  - **`scripting`:**
    ```text
    Used solely to execute the bundled local catalog parser script (catalog-engine.js) on the active tab when initiated by the user.
    ```
  - **`storage`:**
    ```text
    Used solely to store the user's optional multi-page saved product catalog list and local PRO license activation state inside chrome.storage.local on the user's device.
    ```
- **Are you using remote code?:** `No, I am not using remote code`
- **Data usage:** Use the store's current definitions and account for optional license verification described below.

---

## 5. Microsoft Edge Add-ons - Search Terms (`<= 7` phrases, `<= 30` chars each, `19 <= 21` words total)

1. `product catalog exporter` (24 chars, 3 words)
2. `price scraper csv` (17 chars, 3 words)
3. `ecommerce products excel` (24 chars, 3 words)
4. `store catalog to csv` (20 chars, 4 words)
5. `sku price extractor` (19 chars, 3 words)
6. `competitor price tool` (21 chars, 3 words)
7. `inventory export` (16 chars, 2 words)

*(Total: 7 phrases, max 24 chars/phrase, 21 words total - strictly within Microsoft Partner Center limits.)*

---

## 6. Privacy Policy (`PRIVACY_POLICY.md` for public GitHub Gist)

```markdown
# Privacy Policy for Catalog & Price Exporter

**Last updated:** December 2026

Catalog & Price Exporter ("the Extension") is developed by Silent Software.

## 1. Data Collection and Usage
Catalog & Price Exporter extracts and exports catalog data locally. It does not send extracted product data, browsing history, or website content to any server.

## 2. Permissions
- **activeTab**: Used solely to access the currently open tab when you explicitly click the Extension icon.
- **scripting**: Used solely to run the local product catalog and price detection script on the active page upon your click.
- **storage**: Used solely to save your optional multi-page catalog list and local PRO activation status inside your browser's local storage.

## 3. Optional PRO License Verification
When you verify a PRO license, the extension sends the entered key and product ID to Gumroad's license verification API (`api.gumroad.com`) solely to validate your purchase. Firefox asks for permission before the extension sends this data.

## 4. Third-Party Sharing
Except for optional verification by Gumroad, the extension does not send user data to third parties. We do not sell user data.
```

---

## 7. Gumroad Listing Copy (`€9.99` One-Time Lifetime License)

- **Product Name:** `Catalog & Price Exporter PRO - Lifetime License Key`
- **Product Type:** `Digital product`
- **Price:** `€9.99` (*Allow customers to pay what they want*: **OFF**)
- **Call to action:** `I want this!`
- **Gumroad Summary:**
  ```text
  Instant Lifetime PRO License Key for Catalog & Price Exporter (Chrome & Edge). Unlocks unlimited product & SKU exports and multi-page catalog merging.
  ```
- **Additional details (3 rows):**
  1. `License` -> `Lifetime (One-time payment)`
  2. `Catalog Limit` -> `No 15-Item Export Cap + Multi-Page Catalog`
  3. `Delivery` -> `Instant License Key`
- **Gumroad Description:**
  ```text
  Unlock UNLIMITED product catalog & price exports and Multi-Page Catalog Lists in Catalog & Price Exporter (Chrome & Edge Extension) with a one-time Lifetime PRO License Key.

  WHAT YOU GET:
  - Instant PRO License Key delivered right after checkout.
  - Removes the 15-product free limit for full-page product & variant exports (up to 2,000 rows per single page scan for browser stability, with unlimited multi-page accumulation within local browser storage).
  - Multi-Page Catalog List: accumulate and auto-deduplicate products, SKUs, and prices across paginated store categories into a single CSV.
  - Automatic Discount % calculation plus 1-Click filters for On Sale, In Stock, and Out of Stock items.
  - Lifetime updates included - pay once, use forever (no monthly subscriptions).

  HOW TO ACTIVATE:
  1. Open the Catalog & Price Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste your License Key and click "✓".
  ```
- **Gumroad Content Note (placed directly below the `Insert -> License key` block):**
  ```text
  Thank you for upgrading to Catalog & Price Exporter PRO!

  How to activate your Lifetime License Key:
  1. Open the Catalog & Price Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste the License Key shown above and click "✓".
  ```
- **Gumroad Discover (`Share` tab - REQUIRED for search visibility):**
  - **Category:** `Software Development -> Software & Plugins`
  - **Tags (5):** `chrome extension, price scraper, ecommerce tools, product catalog, competitor research`

---

## 8. Visual Assets Inventory (`catalog-exporter/` & `catalog-exporter/img/`)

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
