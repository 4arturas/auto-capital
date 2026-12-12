https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53/oejpnpkomjknngkoppafigbbnkhiclah/edit/privacy

```bash
### 📦 Supakuoti `easy-scraper.zip` (Chrome Web Store / Edge Add-ons)
cd "$( [ -d "easy-scraper" ] && echo "easy-scraper" || echo "." )" && \
rm -f ../easy-scraper.zip easy-scraper.zip && \
powershell.exe -NoProfile -Command "Compress-Archive -Path manifest.json,popup.html,popup.js,scraper-engine.js,icon16.png,icon48.png,icon128.png -DestinationPath easy-scraper.zip -Force" && \
echo "✅ Sėkmingai sukurtas: $(pwd)/easy-scraper.zip"
```

---

## 0. Publikavimo būsena ir ID (2026-12)

| Kanalas | Reikšmė |
|---|---|
| **Chrome Web Store ID** | `oejpnpkomjknngkoppafigbbnkhiclah` |
| **Edge Product ID (Partner Center)** | `113c6a7b-1968-4d32-8b1a-64e3e7203862` |
| **Edge Store ID / CRX ID** | `0RDCKF5GM20F` / `hdilpjcejfdghgdnlpaknefhgfmikdpk` |
| **Chrome Web Store būsena** | `v1.1.1 Published - public` (2026-12-11) |
| **Edge būsena** | `v1.1.1 Live` (patikrinta 2026-12-12) |
| **Gumroad permalink** | `unptmq` |
| **Gumroad internal product ID** | `oonvDqnDc_DQeaC7upUTBw==` (įrašytas į `popup.js`) |
| **Firefox Add-ons (AMO) ID** | `easy-scraper@silentsoftware.dev` (paketas `easy-scraper/easy-scraper-firefox.zip`, generuojamas per `node scripts/release-prep.mjs easy-scraper`) |
| **Firefox AMO puslapis** | `https://addons.mozilla.org/firefox/addon/easy-scraper-silent-software/` — `Awaiting Review` (pateikta 2026-12-12) |
| **Privacy Policy Gist** | `https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01` |

---

## Manifest description

Extract tables, search results, and lists to CSV with one click.

## Store SEO title

Easy Scraper — Export Tables & Search Results

## Store description
````
Easy Scraper is a fast, lightweight, and privacy-first browser extension that extracts HTML tables, Google Search organic results, and repeating web lists into clean CSV files or Excel-ready clipboard data with a single click.

Whether you are researching competitors, collecting leads from search results, or exporting financial and Wikipedia tables into spreadsheets, Easy Scraper detects structured data on the active page automatically.

KEY FEATURES:
• Automatic Data Detection: Instantly recognizes standard HTML tables (<table>), Google Search organic results (Title, URL, Description), and repeating product or article cards.
• 1-Click CSV Download: Export extracted rows directly to a UTF-8 CSV file compatible with Microsoft Excel, Google Sheets, LibreOffice, and databases.
• 1-Click Copy to Clipboard: Copy structured data in TSV format and paste (Ctrl+V) straight into Excel, Google Sheets, or Notion without downloading files.
• Minimalist Icon-First Dark UI: Distraction-free interface with an optional built-in legend supporting English, Lithuanian, German, Spanish, French, and Polish.
• Local and private: Page data stays in your browser. No tracking or analytics. Optional PRO activation sends your license key to Gumroad.
• Free and PRO exports: Export up to 15 data rows per click. Table headers don't count toward that limit. A one-time Lifetime PRO license unlocks unlimited rows.

HOW TO USE:
1. Open any webpage containing a table, search results, or a list of items.
2. Click the Easy Scraper icon in your browser toolbar to see the number of detected rows.
3. Click "CSV" to download the file or the Copy icon to copy the table to your clipboard.

````

## Chrome privacy practices

Single purpose: Export tables, search results, and lists from the current page to CSV or the clipboard.

- `activeTab`: Allows access to the active tab only when you open the extension.
- `scripting`: Runs the bundled scraper locally on the active page.

## Microsoft Edge search terms

- table to csv
- export web table
- scrape search results
- copy page data
- list to csv
- csv exporter
- web data scraper

## Gumroad description
````
Unlock UNLIMITED row exports in Easy Scraper (Chrome & Edge Extension) with a one-time Lifetime PRO License Key.

WHAT YOU GET:
• Instant PRO License Key delivered right after checkout.
• Unlimited rows per export (removes the 15-row free limit).
• 1-Click CSV file download & 1-Click Copy to Excel / Google Sheets (Ctrl+V).
• Works on HTML tables, Google Search organic results, and repeating lists.
• Lifetime updates included — pay once, use forever.

HOW TO ACTIVATE:
1. Open the Easy Scraper extension in your browser.
2. Click the Key icon (🔑) in the top right corner.
3. Paste your License Key and click "✓".
````

## Gumroad summary

A one-time Lifetime PRO key removes the 15-data-row export limit in Easy Scraper for Chrome and Edge.

## Gumroad content note

```text
Thank you for upgrading to Easy Scraper PRO!
1. Open Easy Scraper in Chrome or Edge.
2. Click the key icon in the top-right corner.
3. Paste your license key and click "Verify license".
```

## Privacy policy

GitHub Gist: https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01
````markdown
# Privacy Policy for Easy Scraper

**Last updated:** December 2026

Easy Scraper ("the Extension") is developed by Silent Software.

## 1. Data Collection and Usage
Easy Scraper reads and exports page content locally in your browser. It does not send page content or browsing history to any server. The only external service the extension contacts is Gumroad when you ask it to verify a PRO license key.

## 2. Permissions
- **activeTab**: Used solely to access the currently open tab when you explicitly click the Extension icon.
- **scripting**: Used solely to run the local table and list detection script on the active page upon your click.

## 3. Optional PRO License Verification
When you verify a PRO license, the extension sends the entered key and product ID to Gumroad's license verification API (`api.gumroad.com`) solely to validate your purchase. Firefox asks for permission before the extension sends this data. No browsing or page data is transmitted.

## 4. Third-Party Sharing
We do not sell user data or share page content or browsing history. Gumroad receives your license key and the product ID only for the optional verification described above.
````

## Extraction and regression tests

When table mode finds more than one eligible table, it exports the one with the most visible data rows. Ties go to the first table on the page. It skips nested tables and leaves blank slots for the covered parts of merged cells.

With Node.js, Playwright, and Microsoft Edge available, run from the repository root:

```powershell
node --test tests\e2e\easy-scraper.test.cjs
node tests\e2e\easy-scraper.e2e.mjs
```

The tests use synthetic pages and mock the Gumroad API. Increase the manifest version before uploading an updated ZIP to a store.

Microsoft:
https://partner.microsoft.com/en-us/dashboard/microsoftedge/113c6a7b-1968-4d32-8b1a-64e3e7203862/packages

---

## Gumroad Discover (`Share` skirtukas)

- **Category:** `Software Development -> Software & Plugins`
- **Tags (5):** `chrome extension, web scraper, table to csv, data extraction, excel export`
