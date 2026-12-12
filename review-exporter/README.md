# Review Exporter (Chrome, Microsoft Edge & Firefox Extension)

```bash
### Supakuoti `review-exporter.zip` (Chrome Web Store / Edge Add-ons)
cd "$( [ -d "review-exporter" ] && echo "review-exporter" || echo "." )" && \
rm -f ../review-exporter.zip review-exporter.zip && \
powershell.exe -NoProfile -Command "Compress-Archive -Path manifest.json,popup.html,popup.js,review-engine.js,icon16.png,icon48.png,icon128.png -DestinationPath review-exporter.zip -Force" && \
echo "Sekmingai sukurtas: $(pwd)/review-exporter.zip"
```

---

## Local checks and PRO configuration

From the repository root, run `node --test tests/e2e/review-exporter.test.cjs` with Playwright and Microsoft Edge installed. The fixtures do not use live storefronts or Gumroad.

Set `GUMROAD_PRODUCT_ID` to the product's internal ID before offering PRO purchases. While it is empty, the checkout button stays hidden and development activation is local only. Once configured, PRO activation requires a confirmed Gumroad purchase; a network failure does not unlock it. Development activation does not carry over to the configured product.

The exporter reads reviews on the current page and accepts ratings on a 1-to-5 scale. PRO users can save reviews across pages; a failed write leaves the previously saved list intact.

---

## 0. Publikavimo būsena ir ID (2026-12)

| Kanalas | Reikšmė |
|---|---|
| **Chrome Web Store ID** | *(laukia prisijungimo prie CWS DevConsole)* |
| **Edge Product ID (Partner Center)** | `7e333806-8077-4cc7-b268-c0233f2e6a76` |
| **Edge Store ID / CRX ID** | `0RDCK9WMDVTS` / `ahfokfkdepolgampponklecnndljjplm` |
| **Edge būsena** | `v1.0.0 Live` (reikia pridėti 1-ą raktažodį `product review exporter` ir `Large promo`, žr. `STORE_FIXES.md`) |
| **Gumroad permalink** | `review-exporter-pro` |
| **Gumroad internal product ID** | `P0doLp32ffr9BLihwozizw==` (įrašytas į `popup.js`) |
| **Firefox Add-ons (AMO) ID** | `review-exporter@silentsoftware.dev` (paketas `review-exporter/review-exporter-firefox.zip`, generuojamas per `node scripts/release-prep.mjs review-exporter`) |
| **Firefox AMO puslapis** | `https://addons.mozilla.org/firefox/addon/review-exporter-pro/` — `Awaiting Review` (pateikta 2026-12-12) |
| **Privacy Policy Gist** | `https://gist.github.com/4arturas/8670d5c0932f8f1b08a50baa62505d1e` |

---

## 1. `manifest.json` Description (`<= 132` chars - 118 chars)

```text
Export product reviews, star ratings, dates, and verified feedback from e-commerce pages to CSV or Excel in one click.
```

---

## 2. Store SEO Title (Chrome Web Store & Microsoft Edge Add-ons)

```text
Review Exporter - Product Reviews & Ratings to CSV
```

---

## 3. Chrome & Edge Store Full Description

> **CWS Compliance Note:** Zero third-party marketplace brand names are listed to strictly comply with Chrome Web Store *Spam and placement* keyword rules.

```text
Review Exporter is a fast, lightweight, and privacy-first browser extension that extracts customer product reviews, star ratings, review titles, dates, verified purchase badges, and product variants from online store pages into clean CSV files or Excel-ready clipboard rows with a single click.

Built for e-commerce sellers, product researchers, brand managers, marketers, and UX analysts, Review Exporter turns customer feedback pages into structured spreadsheets ready for sentiment analysis, defect discovery, and AI prompt workflows in seconds.

KEY FEATURES:
- Complete Review Extraction: Automatically captures star ratings (1 to 5 stars), review headlines, full review text, author names, publication dates, verified purchase status, and product variant labels from structured data and review cards.
- Instant Sentiment Filtering: Isolate 1-2 Star buyer complaints, 3 Star neutral feedback, or 4-5 Star positive testimonials in one click with automatic duplicate removal.
- 1-Click CSV & Copy for Excel or AI: Download UTF-8 BOM CSV files ready for Microsoft Excel and BI tools, or copy in TSV format and paste (Ctrl+V) straight into Excel, Google Sheets, or AI research prompts.
- Minimalist Icon-First Dark UI: Clean, distraction-free interface with built-in localization in English, Lithuanian, German, Spanish, French, and Polish.
- 100% Local & Private: Runs locally inside your browser only when you click the extension icon. Zero external scraping servers, zero tracking, zero analytics, and no account required.
- Generous Free Tier & Optional Lifetime PRO: View all detected feedback and export up to 15 reviews per click for free forever, or unlock unlimited exports and the Multi-Page Review List accumulator anytime with a one-time Lifetime PRO license key.

HOW TO USE:
1. Open any online store product page or customer review listing.
2. Click the Review Exporter icon in your browser toolbar to scan reviews and filter by All, 1-2 Star, 3 Star, or 4-5 Star ratings.
3. Click "CSV" to download a spreadsheet file, "COPY" to paste into Excel/Sheets, or "+ Save Reviews" (PRO) to merge feedback across multiple pages.
```

---

## 4. Chrome Web Store - Privacy Practices Answers

- **Single purpose description:**
  ```text
  Extracts publicly visible customer product reviews, star ratings, dates, and verified status from the active webpage into a downloadable CSV file or clipboard table when clicked by the user.
  ```
- **Permission justifications:**
  - **`activeTab`:**
    ```text
    Used solely to access the currently open tab when the user explicitly clicks the Review Exporter toolbar icon so product reviews on that page can be scanned locally.
    ```
  - **`scripting`:**
    ```text
    Used solely to execute the bundled local review parser script (review-engine.js) on the active tab when initiated by the user.
    ```
  - **`storage`:**
    ```text
    Used solely to store the user's optional multi-page saved review list and local PRO license activation state inside chrome.storage.local on the user's device.
    ```
- **Are you using remote code?:** `No, I am not using remote code`
- **Data usage:** Use the store's current definitions and account for optional license verification described below.

---

## 5. Microsoft Edge Add-ons - Search Terms (`<= 7` phrases, `<= 30` chars each, `19 <= 21` words total)

1. `product review exporter` (23 chars, 3 words)
2. `reviews to csv` (14 chars, 3 words)
3. `customer feedback csv` (21 chars, 3 words)
4. `review scraper` (14 chars, 2 words)
5. `star rating export` (18 chars, 3 words)
6. `reviews to excel` (16 chars, 3 words)
7. `seller research` (15 chars, 2 words)

*(Total: 7 phrases, max 23 chars/phrase, 19 words total - strictly within Microsoft Partner Center limits.)*

---

## 6. Privacy Policy (`PRIVACY_POLICY.md` for public GitHub Gist)

```markdown
# Privacy Policy for Review Exporter

**Last updated:** December 2026

Review Exporter ("the Extension") is developed by Silent Software.

## 1. Data Collection and Usage
Review Exporter extracts and exports reviews locally. It does not send extracted reviews, browsing history, or website content to any server.

## 2. Permissions
- **activeTab**: Used solely to access the currently open tab when you explicitly click the Extension icon.
- **scripting**: Used solely to run the local product review detection script on the active page upon your click.
- **storage**: Used solely to save your optional multi-page review list and local PRO activation status inside your browser's local storage.

## 3. Optional PRO License Verification
When you verify a PRO license, the extension sends the entered key and product ID to Gumroad's license verification API (`api.gumroad.com`) solely to validate your purchase. Firefox asks for permission before the extension sends this data.

## 4. Third-Party Sharing
Except for optional verification by Gumroad, the extension does not send user data to third parties. We do not sell user data.
```

---

## 7. Gumroad Listing Copy (`€9.99` One-Time Lifetime License)

- **Product Name:** `Review Exporter PRO - Lifetime License Key`
- **Product Type:** `Digital product`
- **Price:** `€9.99` (*Allow customers to pay what they want*: **OFF**)
- **Call to action:** `I want this!`
- **Gumroad Summary:**
  ```text
  Instant Lifetime PRO License Key for Review Exporter (Chrome & Edge). Unlocks unlimited review exports and multi-page review merging.
  ```
- **Additional details (3 rows):**
  1. `License` -> `Lifetime (One-time payment)`
  2. `Review Limit` -> `Unlimited Product Reviews & Ratings`
  3. `Delivery` -> `Instant License Key`
- **Gumroad Description:**
  ```text
  Unlock UNLIMITED product review exports and Multi-Page Review Lists in Review Exporter (Chrome & Edge Extension) with a one-time Lifetime PRO License Key.

  WHAT YOU GET:
  - Instant PRO License Key delivered right after checkout.
  - Unlimited reviews per export (removes the 15-review free limit).
  - Multi-Page Review List: accumulate and auto-deduplicate customer reviews across paginated store listings into a single CSV.
  - 1-Click sentiment filters (1-2 Star complaints, 3 Star neutral, 4-5 Star praise) for fast product & competitor research.
  - Lifetime updates included - pay once, use forever (no monthly subscriptions).

  HOW TO ACTIVATE:
  1. Open the Review Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste your License Key and click "✓".
  ```
- **Gumroad Content Note (placed directly below the `Insert -> License key` block):**
  ```text
  Thank you for upgrading to Review Exporter PRO!

  How to activate your Lifetime License Key:
  1. Open the Review Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste the License Key shown above and click "✓".
  ```
- **Gumroad Discover (`Share` tab - REQUIRED for search visibility):**
  - **Category:** `Software Development -> Software & Plugins`
  - **Tags (5):** `chrome extension, review scraper, product research, customer feedback, sentiment analysis`

---

## 8. Visual Assets Inventory (`review-exporter/` & `review-exporter/img/`)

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
