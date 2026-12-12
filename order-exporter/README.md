# Order & Invoice Exporter (Chrome, Microsoft Edge & Firefox Extension)

```bash
### Supakuoti `order-exporter.zip` (Chrome Web Store / Edge Add-ons)
cd "$( [ -d "order-exporter" ] && echo "order-exporter" || echo "." )" && \
rm -f ../order-exporter.zip order-exporter.zip && \
powershell.exe -NoProfile -Command "Compress-Archive -Path manifest.json,popup.html,popup.js,order-engine.js,icon16.png,icon48.png,icon128.png -DestinationPath order-exporter.zip -Force" && \
echo "Sekmingai sukurtas: $(pwd)/order-exporter.zip"
```

---

## Local regression checks

From the repository root, with the Playwright dependency installed in `tests/e2e` and Microsoft Edge available:

```bash
node --test --test-force-exit tests/e2e/order-exporter.test.cjs
node tests/e2e/order-exporter.e2e.mjs
```

The Paid filter includes only Paid or Delivered orders. Partial payments are Pending. A generic completion status such as "Order complete" does not confirm payment and remains in All as Unknown. If a ledger save or clear fails, the previously saved ledger stays unchanged.

Monetary columns share the order currency. Components explicitly denominated in another currency are left blank, not converted. Set the internal `GUMROAD_PRODUCT_ID` before release to enable checkout and Gumroad license validation.

---

## 0. Publikavimo būsena ir ID (2026-12)

| Kanalas | Reikšmė |
|---|---|
| **Chrome Web Store ID** | *(laukia prisijungimo prie CWS DevConsole)* |
| **Edge Product ID (Partner Center)** | `de81ceee-4da8-482f-8477-b13c2d2f91fe` |
| **Edge Store ID / CRX ID** | `0RDCKBVVQJ01` / `geomfndbkgkefapbfohbfbjblohcjkpa` |
| **Edge būsena** | `In review` (versija `1.0.0`) |
| **Gumroad permalink** | `order-exporter-pro` |
| **Gumroad internal product ID** | `7CFbGQB_lHEadDKx9zBZyQ==` (įrašytas į `popup.js`) |
| **Firefox Add-ons (AMO) ID** | `order-exporter@silentsoftware.dev` (paketas `order-exporter/order-exporter-firefox.zip`, generuojamas per `node scripts/release-prep.mjs order-exporter`) |
| **Firefox AMO puslapis** | `https://addons.mozilla.org/firefox/addon/order-exporter-silent-software/` — `Awaiting Review` (pateikta 2026-12-12) |
| **Privacy Policy Gist** | `https://gist.github.com/4arturas/372a9dbfdaca4aca3bcfd0165bd0386a` |

---

## 1. `manifest.json` Description (`<= 132` chars - 117 chars)

```text
Export online order history, billing tables, totals, VAT/tax, and invoice links to CSV or Excel locally in one click.
```

---

## 2. Store SEO Title (Chrome Web Store & Microsoft Edge Add-ons)

```text
Order & Invoice Exporter - Purchase History & VAT to CSV
```

---

## 3. Chrome & Edge Store Full Description

> **CWS Compliance Note:** Zero third-party marketplace or software brand names are listed to strictly comply with Chrome Web Store *Spam and placement* keyword rules.

```text
Order & Invoice Exporter is a fast, lightweight, and 100% local browser extension that extracts online purchase history cards, SaaS billing tables, order IDs, dates, item descriptions, subtotals, VAT/tax amounts, shipping fees, totals, payment statuses, and direct PDF invoice links into clean CSV files or Excel-ready clipboard rows in one click.

Built for small business owners, freelancers, bookkeepers, finance teams, and procurement managers, Order & Invoice Exporter eliminates hours of manual copy-pasting during monthly expense reconciliation and tax preparation without ever connecting your email or uploading sensitive financial data to external cloud servers.

KEY FEATURES:
- Complete Accounting & Order Fields: Automatically captures Order Date, Order / Invoice ID, Merchant, Items / Description, Subtotal, Tax / VAT, Shipping, Total Amount, Currency, Payment Status, and direct Invoice / Receipt PDF URLs.
- Instant Bookkeeping Filters: Filter detected records by All, Paid / Delivered, Refunded / Cancelled, or Has PDF Invoice Link in a single click.
- 1-Click CSV & Copy to Excel: Download UTF-8 BOM CSV files formatted for Microsoft Excel and accounting tools, or copy in TSV format and paste (Ctrl+V) directly into Excel or Google Sheets.
- Minimalist Icon-First Dark UI: Clean, distraction-free interface with built-in localization in English, Lithuanian, German, Spanish, French, and Polish.
- 100% Local & Private Financial Processing: Runs entirely inside your browser only when you click the extension icon. Your order totals, invoices, and billing records never leave your computer.
- Generous Free Tier & Optional Lifetime PRO: Export up to 15 orders per click for free forever, or unlock unlimited order exports and the Multi-Page Tax & Expense Ledger across multiple pages and vendors with a one-time Lifetime PRO license key.

HOW TO USE:
1. Open any online store order history page or SaaS account billing / invoices section.
2. Click the Order & Invoice Exporter icon in your browser toolbar to detect orders and filter by All, Paid, Refunded, or PDF Invoice.
3. Click "CSV" to download an accounting spreadsheet, "COPY" to paste into Excel/Sheets, or "+ Save Orders" (PRO) to merge purchases across pages and suppliers.
```

---

## 4. Chrome Web Store - Privacy Practices Answers

- **Single purpose description:**
  ```text
  Extracts order history rows, billing amounts, tax/VAT figures, dates, and invoice links visible on the active webpage into a local CSV file or clipboard table when clicked by the user.
  ```
- **Permission justifications:**
  - **`activeTab`:**
    ```text
    Used solely to access the currently open tab when the user explicitly clicks the Order & Invoice Exporter toolbar icon so order and billing records visible on that page can be parsed locally.
    ```
  - **`scripting`:**
    ```text
    Used solely to execute the bundled local order and billing table parser script (order-engine.js) on the active tab when initiated by the user.
    ```
  - **`storage`:**
    ```text
    Used solely to store the user's optional multi-page saved order ledger and local PRO license activation state inside chrome.storage.local on the user's device.
    ```
- **Are you using remote code?:** `No, I am not using remote code`
- **Data usage:** Use the store's current definitions and account for optional license verification described below.

---

## 5. Microsoft Edge Add-ons - Search Terms (`<= 7` phrases, `<= 30` chars each, `20 <= 21` words total)

1. `order history exporter` (22 chars, 3 words)
2. `invoices to csv` (15 chars, 3 words)
3. `billing history excel` (21 chars, 3 words)
4. `receipt table scraper` (21 chars, 3 words)
5. `purchase export tool` (20 chars, 3 words)
6. `accounting order csv` (20 chars, 3 words)
7. `expense ledger` (14 chars, 2 words)

*(Total: 7 phrases, max 22 chars/phrase, 20 words total - strictly within Microsoft Partner Center limits.)*

---

## 6. Privacy Policy (`PRIVACY_POLICY.md` for public GitHub Gist)

```markdown
# Privacy Policy for Order & Invoice Exporter

**Last updated:** December 2026

Order & Invoice Exporter ("the Extension") is developed by Silent Software.

## 1. Data Collection and Usage
Order & Invoice Exporter extracts and exports orders locally. It does not send order data, billing data, browsing history, or website content to any server.

## 2. Permissions
- **activeTab**: Used solely to access the currently open tab when you explicitly click the Extension icon.
- **scripting**: Used solely to run the local order and invoice table detection script on the active page upon your click.
- **storage**: Used solely to save your optional multi-page order ledger and local PRO activation status inside your browser's local storage.

## 3. Optional PRO License Verification
When you verify a PRO license, the extension sends the entered key and product ID to Gumroad's license verification API (`api.gumroad.com`) solely to validate your purchase. Firefox asks for permission before the extension sends this data.

## 4. Third-Party Sharing
Except for optional verification by Gumroad, the extension does not send user data to third parties. We do not sell user data.
```

---

## 7. Gumroad Listing Copy (`€9.99` One-Time Lifetime License)

- **Product Name:** `Order & Invoice Exporter PRO - Lifetime License Key`
- **Product Type:** `Digital product`
- **Price:** `€9.99` (*Allow customers to pay what they want*: **OFF**)
- **Call to action:** `I want this!`
- **Gumroad Summary:**
  ```text
  Instant Lifetime PRO License Key for Order & Invoice Exporter (Chrome & Edge). Unlocks unlimited order & invoice exports and multi-page expense ledger merging.
  ```
- **Additional details (3 rows):**
  1. `License` -> `Lifetime (One-time payment)`
  2. `Order Limit` -> `Unlimited Orders, Invoices & VAT Rows`
  3. `Delivery` -> `Instant License Key`
- **Gumroad Description:**
  ```text
  Unlock UNLIMITED order & invoice exports and the Multi-Page Expense Ledger in Order & Invoice Exporter (Chrome & Edge Extension) with a one-time Lifetime PRO License Key.

  WHAT YOU GET:
  - Instant PRO License Key delivered right after checkout.
  - Unlimited orders & billing rows per export (removes the 15-order free limit).
  - Multi-Page Expense & Tax Ledger: accumulate and auto-deduplicate orders, VAT amounts, and invoice PDF links across multiple pages and suppliers into one clean bookkeeping CSV.
  - 1-Click accounting filters for Paid orders, Refunds/Returns, and rows with downloadable PDF Invoices.
  - 100% local browser execution - sensitive billing records never touch external servers.
  - Lifetime updates included - pay once, use forever (no monthly subscriptions).

  HOW TO ACTIVATE:
  1. Open the Order & Invoice Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste your License Key and click "✓".
  ```
- **Gumroad Content Note (placed directly below the `Insert -> License key` block):**
  ```text
  Thank you for upgrading to Order & Invoice Exporter PRO!

  How to activate your Lifetime License Key:
  1. Open the Order & Invoice Exporter extension in your Chrome or Edge browser.
  2. Click the Key icon in the top-right corner of the popup.
  3. Paste the License Key shown above and click "✓".
  ```
- **Gumroad Discover (`Share` tab - REQUIRED for search visibility):**
  - **Category:** `Software Development -> Software & Plugins`
  - **Tags (5):** `chrome extension, invoice exporter, order history, bookkeeping, expense tracking`

---

## 8. Visual Assets Inventory (`order-exporter/` & `order-exporter/img/`)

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
