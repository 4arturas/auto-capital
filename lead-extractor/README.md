# Lead Extractor (Chrome, Microsoft Edge & Firefox Extension)

```bash
### Supakuoti `lead-extractor.zip` (Chrome Web Store / Edge Add-ons)
cd "$( [ -d "lead-extractor" ] && echo "lead-extractor" || echo "." )" && \
rm -f ../lead-extractor.zip lead-extractor.zip && \
powershell.exe -NoProfile -Command "Compress-Archive -Path manifest.json,popup.html,popup.js,lead-engine.js,icon16.png,icon48.png,icon128.png -DestinationPath lead-extractor.zip -Force" && \
echo "Sekmingai sukurtas: $(pwd)/lead-extractor.zip"
```

---

## Local regression tests

From the repository root, with Microsoft Edge installed:

```powershell
npm install --prefix .\tests\e2e --no-package-lock
node --test --test-force-exit .\tests\e2e\lead-extractor.test.cjs
node .\tests\e2e\lead-extractor.e2e.mjs
```

The tests use local fixtures and simulated Gumroad responses. A new customer activation requires a successful Gumroad verification; a connection error does not unlock PRO. Existing local activations still work offline. Development keys are accepted only in unpacked developer installations.

The scan ignores hidden contact data and code samples. CSV and clipboard exports prefix formula-like cells (including international numbers beginning with `+`) with an apostrophe to keep them as text in spreadsheets. A plain-text CSV reader may show the prefix.

---

## 0. Publikavimo būsena ir ID (2026-12)

| Kanālas | Reikšmė |
|---|---|
| **Chrome Web Store ID** | `pejfcfdcamfmmgmcmiogklcehbfdfdmc` |
| **Chrome Web Store būsena** | `v1.0.1 Published - public` (2026-12-11) |
| **Edge Product ID (Partner Center)** | `c557144c-7b24-4cd8-aa81-02bb0811c3cc` |
| **Edge Store ID / CRX ID** | `0RDCKF0HBH09` / `ahdcbggnondfjpogamnnhmhbmimhcflf` |
| **Edge būsena** | `v1.0.1 Live` (patikrinta 2026-12-12) |
| **Gumroad permalink** | `lead-extractor-pro` |
| **Gumroad internal product ID** | `v6GdedvLfG2IGyvfyx43NQ==` (įrašytas į `popup.js`) |
| **Firefox Add-ons (AMO) ID** | `lead-extractor@silentsoftware.dev` (paketas `lead-extractor/lead-extractor-firefox.zip`, generuojamas per `node scripts/release-prep.mjs lead-extractor`) |
| **Firefox AMO puslapis** | `https://addons.mozilla.org/firefox/addon/lead-extractor-silent-software/` — `Awaiting Review` (pateikta 2026-12-12) |
| **Privacy Policy Gist** | `https://gist.github.com/4arturas/0c42f3c0fb4ba728bbb128e9df60e8d9` |

---

## 1. `manifest.json` Description (`<= 132` chars — 104 chars)

```text
Extract emails, phone numbers, and social profile links from any webpage to CSV or Excel with one click.
```

---

## 2. Store SEO Title (Chrome Web Store & Microsoft Edge Add-ons)

```text
Lead Extractor - Export Emails, Phones & Socials to CSV
```

---

## 3. Chrome & Edge Store Full Description

```text
Lead Extractor is a fast, lightweight, and privacy-first browser extension that extracts business email addresses, phone numbers, and social media profile links from any webpage into clean CSV files or Excel-ready clipboard data with a single click.

Built for sales teams, recruiters, agencies, founders, and researchers, Lead Extractor turns company contact pages, online directories, conference speaker lists, and search results into structured, deduplicated spreadsheet rows in seconds.

KEY FEATURES:
- Complete Contact Discovery: Automatically detects email addresses (mailto: links, plain text, obfuscated [at]/[dot] patterns, and Cloudflare-protected emails), international and local phone numbers (tel:, WhatsApp, and text), plus professional and social media profile URLs from major networks.
- Instant Type Filtering & Deduplication: Filter detected leads by All, Emails, Phones, or Social links, with automatic removal of duplicate entries and image/asset false positives.
- 1-Click CSV & Copy to Excel: Download UTF-8 BOM CSV files ready for Microsoft Excel, CRM imports, and databases, or copy in TSV format and paste (Ctrl+V) straight into Excel or Google Sheets.
- Minimalist Icon-First Dark UI: Clean, distraction-free interface with built-in localization in English, Lithuanian, German, Spanish, French, and Polish.
- 100% Local & Private: Runs locally inside your browser only when you click the extension icon. Zero external scraping servers, zero tracking, zero analytics, and no account required.
- Generous Free Tier & Optional Lifetime PRO: View all detected contacts and export up to 15 leads per click for free forever, or unlock unlimited exports and the Multi-Page Lead List accumulator anytime with a one-time Lifetime PRO license key.

HOW TO USE:
1. Open any webpage, directory, or Contact/Team page containing business contacts.
2. Click the Lead Extractor icon in your browser toolbar to scan and filter detected emails, phones, and social links.
3. Click "CSV" to download a spreadsheet file, "COPY" to paste into Excel/Sheets, or "+ Save to List" (PRO) to merge leads across multiple pages.
```

---

## 4. Chrome Web Store — Privacy Practices Answers

- **Single purpose description:**
  ```text
  Extracts publicly visible email addresses, phone numbers, and social media profile links from the active webpage into a downloadable CSV file or clipboard table when clicked by the user.
  ```
- **Permission justifications:**
  - **`activeTab`:**
    ```text
    Used solely to access the currently open tab when the user explicitly clicks the Lead Extractor toolbar icon so contact details on that page can be scanned locally.
    ```
  - **`scripting`:**
    ```text
    Used solely to execute the bundled local contact detection script (lead-engine.js) on the active tab when initiated by the user.
    ```
  - **`storage`:**
    ```text
    Used solely to store the user's optional multi-page saved lead list and local PRO license activation state inside chrome.storage.local on the user's device.
    ```
- **Are you using remote code?:** `No, I am not using remote code`
- **Data usage:** Use the store's current definitions and account for optional license verification described below.

---

## 5. Microsoft Edge Add-ons — Search Terms (`<= 7` phrases, `<= 30` chars each, `19 <= 21` words total)

1. `email extractor` (15 chars, 2 words)
2. `phone number extractor` (22 chars, 3 words)
3. `lead extractor csv` (18 chars, 3 words)
4. `contact scraper` (15 chars, 2 words)
5. `emails to excel` (15 chars, 3 words)
6. `b2b lead generation` (19 chars, 3 words)
7. `social link extractor` (21 chars, 3 words)

*(Total: 7 phrases, max 22 chars/phrase, 19 words total — strictly within Microsoft Partner Center limits.)*

---

## 6. Privacy Policy (`PRIVACY_POLICY.md` for public GitHub Gist)

```markdown
# Privacy Policy for Lead Extractor

**Last updated:** December 2026

Lead Extractor ("the Extension") is developed by Silent Software.

## 1. Data Collection and Usage
Lead Extractor extracts and exports contacts locally. It does not send extracted contacts, browsing history, or website content to any server.

## 2. Permissions
- **activeTab**: Used solely to access the currently open tab when you explicitly click the Extension icon.
- **scripting**: Used solely to run the local email, phone, and social link detection script on the active page upon your click.
- **storage**: Used solely to save your optional multi-page lead list and local PRO activation status inside your browser's local storage.

## 3. Optional PRO License Verification
When you verify a PRO license, the extension sends the entered key and product ID to Gumroad's license verification API (`api.gumroad.com`) solely to validate your purchase. Firefox asks for permission before the extension sends this data.

## 4. Third-Party Sharing
Except for optional verification by Gumroad, the extension does not send user data to third parties. We do not sell user data.
```

---

## 7. Gumroad Listing Copy (`€9.99` One-Time Lifetime License)

- **Product Name:** `Lead Extractor PRO - Lifetime License Key`
- **Product Type:** `Digital product`
- **Price:** `€9.99` (*Allow customers to pay what they want*: **OFF**)
- **Call to action:** `I want this!`
- **Gumroad Summary:**
  ```text
  Instant Lifetime PRO License Key for Lead Extractor (Chrome & Edge). Unlocks unlimited lead exports and multi-page list merging.
  ```
- **Additional details (3 rows):**
  1. `License` -> `Lifetime (One-time payment)`
  2. `Lead Limit` -> `Unlimited Emails, Phones & Socials`
  3. `Delivery` -> `Instant License Key`
- **Gumroad Description:**
  ```text
  Unlock UNLIMITED contact exports and Multi-Page Lead Lists in Lead Extractor (Chrome & Edge Extension) with a one-time Lifetime PRO License Key.

  WHAT YOU GET:
  - Instant PRO License Key delivered right after checkout.
  - Unlimited leads per export (removes the 15-lead free limit).
  - Multi-Page Lead List: save and auto-deduplicate contacts across multiple directory or search pages into a single CSV.
  - Extracts Emails (including [at] and obfuscated addresses), Phone Numbers, and Professional/Social Profile URLs.
  - Lifetime updates included - pay once, use forever (no monthly subscriptions).

  HOW TO ACTIVATE:
  1. Open the Lead Extractor extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste your License Key and click "✓".
  ```
- **Gumroad Content Note (placed directly below the `Insert -> License key` block):**
  ```text
  Thank you for upgrading to Lead Extractor PRO!

  How to activate your Lifetime License Key:
  1. Open the Lead Extractor extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste the License Key shown above and click "✓".
  ```
- **Gumroad Discover (`Share` tab - REQUIRED for search visibility):**
  - **Category:** `Software Development -> Software & Plugins`
  - **Tags (5):** `chrome extension, lead generation, email extractor, contact scraper, b2b sales`

---

## 8. Visual Assets Inventory (`lead-extractor/` & `lead-extractor/img/`)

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
