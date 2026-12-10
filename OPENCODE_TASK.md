# Užduotis `opencode` konsoliniam agentui — Dviejų naujų plėtinių (`Property Exporter v1.0.0` ir `Review Exporter v1.0.0`) pilnas publikavimas (Gumroad + GitHub Gist + Chrome Web Store + Microsoft Edge Add-ons)

Šis failas skirtas **`opencode` CLI** agentui. Prieš pradedant darbą, būtinai perskaityk [`AGENTS.md`](./AGENTS.md) — ypač **9.1–9.9 skiltis** (CDP sesija `--remote-debugging-port=9222` su `~/.opencode-browser-profile`, Gumroad vidinis base64 `product.id`, CWS `Workflow and planning` kategorijos paspaudimas pelės koordinatėmis, CWS *Spam and placement* taisyklė nenaudoti svetimų prekės ženklų sąrašų ir Edge Partner Center `filechooser` bei `v6_he-checkbox` niuansai).

Abu nauji B2B plėtiniai yra **100 % paruošti repozitorijoje** (MV3 kodas, 6 kalbos, Freemium + Gumroad PRO raktų patikra, po 10 patikrintų PNG paveikslėlių `RGBA` / `24-bit RGB no-alpha` ir visi 7 CWS-saugūs aprašų blokai be jokių trečiųjų šalių prekės ženklų):
1. **`property-exporter/`** (`Property Exporter v1.0.0` — NT ir nuomos skelbimų palyginamųjų duomenų eksportas į CSV/Excel su automatiniu `Price / Sqft` ir `Price / m2` skaičiavimu, Sale/Rent/Sold filtrais bei Multi-Page Comps List).
2. **`review-exporter/`** (`Review Exporter v1.0.0` — el. parduotuvių prekių atsiliepimų ir įvertinimų eksportas į CSV/Excel su 1-2★ / 3★ / 4-5★ filtrais bei Multi-Page Review List).

---

## 0. Pasiruošimas ir esamų plėtinių greita patikra

1. Terminale atsinaujink repozitoriją:
   ```bash
   git pull
   ```
2. Patikrink, kad matai abu naujus aplankus `property-exporter/` ir `review-exporter/` su visais 7 produkciniais failais šaknyje bei 7 paveikslėliais `img/` poaplankiuose.
3. Paleisk dedikuotą Chrome profilį su CDP (`~/.opencode-browser-profile`, port `9222`, žr. `AGENTS.md` 9.1). Jei kuriame nors portale (GitHub, Gumroad, Google CWS, Microsoft Partner Center) sesija pasibaigusi ar prašo 2FA/MFA, pakelk naršyklės langą ir paprašyk vartotojo prisijungti.
4. *(Greita patikra)* Žvilgtelėk į `Lead Extractor` būseną CWS ir Edge pultuose — jei jau `Published` / `Live`, įrašyk tai galutinėje ataskaitoje.

---

## A DALIS — `Property Exporter v1.0.0` publikavimas (`property-exporter/`)

Visi tekstai ir failų sąrašas yra [`property-exporter/README.md`](./property-exporter/README.md).

### A1. Viešas Privacy Policy GitHub Gist
1. Atsidaryk `https://gist.github.com/` ir sukurk **Public** Gist:
   - **Filename:** `PRIVACY_POLICY.md`
   - **Content:** tikslus tekstas iš `property-exporter/README.md` **6 skilties** (`# Privacy Policy for Property Exporter ...`).
2. Išsisaugok gautą viešą Gist URL (`https://gist.github.com/4arturas/<property_gist_id>`).

### A2. Gumroad produktas ir `GUMROAD_PRODUCT_ID` įrašymas (PRIEŠ pakuojant `.zip`!)
1. Eik į `https://gumroad.com/products` -> **New product**:
   - **Name:** `Property Exporter PRO - Lifetime License Key`
   - **Type:** `Digital product`
   - **Price:** `€9.99` (vienkartinis mokestis)
2. **Product** skirtuke (`property-exporter/README.md` **7 skiltis**):
   - **Description:** įklijuok `Gumroad Description` (**NEDĖK** viršelio paveikslėlio į aprašymo redaktorių!).
   - **Cover:** per `Add cover` -> `Computer files` (`filechooser`) įkelk `property-exporter/img/gumroad_cover_1280x720.png`.
   - **Thumbnail:** įkelk `property-exporter/img/gumroad_thumbnail_800x800.png`.
   - **Call to action:** `I want this!`
   - **Summary:** `Instant Lifetime PRO License Key for Property Exporter (Chrome & Edge). Unlocks unlimited property comps exports and multi-page list merging.`
   - **Additional details (3 eilutės):**
     - `License` -> `Lifetime (One-time payment)`
     - `Listing Limit` -> `Unlimited Real Estate & Rental Comps`
     - `Delivery` -> `Instant License Key`
   - **URL / Permalink:** nustatyk `property-exporter-pro` (arba nusikopijuok sugeneruotą).
   - **Pricing:** išjunk `Allow customers to pay what they want`. Kitus jungiklius palik išjungtus -> **Save and continue**.
3. **Content** skirtuke:
   - Spausk **`Insert ⌄`** -> **`License key`**.
   - Po juo įklijuok 4 eilučių instrukciją iš `property-exporter/README.md` (`Thank you for upgrading to Property Exporter PRO! ...`) -> **Publish and continue**.
4. Per `curl -sL https://arturian534.gumroad.com/l/<permalink>` iš `data-page` JSON ištrauk tikrą **vidinį base64 `product.id`** (`props.product.id`, pvz. `'...=='`) ir įrašyk abi konstantas į `property-exporter/popup.js`:
   ```javascript
   const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/<permalink>?wanted=true';
   const GUMROAD_PRODUCT_ID = '<internal_base64_product_id>';
   ```
5. Supakuok švarų `property-exporter/property-exporter.zip` (tik 7 failai šaknyje, be tėvinio aplanko):
   ```bash
   python3 -c "import zipfile; z=zipfile.ZipFile('property-exporter/property-exporter.zip','w',zipfile.ZIP_DEFLATED); [z.write(f'property-exporter/{f}', f) for f in ['manifest.json','popup.html','popup.js','property-engine.js','icon16.png','icon48.png','icon128.png']]; z.close()" && unzip -l property-exporter/property-exporter.zip
   ```

### A3. Google Chrome Web Store (`Property Exporter`)
1. DevConsole (`https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53`) -> **+ New item** -> įkelk `property-exporter/property-exporter.zip`.
2. **Store listing** (`property-exporter/README.md` **3 skiltis**):
   - **Description\*:** įklijuok pilną CWS-saugų aprašą (be svetimų prekės ženklų).
   - **Category\*:** `Productivity` -> **`Workflow and planning`** (pasirink tikru pelės paspaudimu `page.mouse.click(x, y)`).
   - **Language\*:** `English`.
   - **Store icon\*:** `property-exporter/img/store_icon_128x128.png`.
   - **Screenshots\*:** `store_screenshot_1_1280x800.png` ir `store_screenshot_2_1280x800.png`.
   - **Small promo tile:** `small_promo_440x280.png`.
   - **Marquee promo tile:** `marquee_promo_1400x560.png`.
3. **Privacy practices** (`property-exporter/README.md` **4 skiltis**):
   - Užpildyk `Single purpose` + 3 leidimų paaiškinimus (`activeTab`, `scripting`, `storage`).
   - **Privacy policy URL\*:** `A1` žingsnio Gist URL.
   - 12 checkbox: pirmi 9 = `false` (nepažymėti), paskutiniai 3 = `true` (pažymėti).
   - Jei matomas Remote code klausimas: `No, I am not using remote code`.
4. **Save draft** -> **Submit for review** (palik varnelę *Publish automatically after it has passed review*). Išsisaugok 32 simbolių CWS ID.

### A4. Microsoft Edge Add-ons (`Property Exporter`)
1. Partner Center (`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`) -> **+ Create new extension**.
2. **Packages:** per `Browse your files` (`filechooser`) įkelk `property-exporter/property-exporter.zip`, palauk `Your current package has been verified` -> `Continue`.
3. **Availability:** `Public` (visos rinkos).
4. **Properties:** Category = `Productivity`, Website/Support tušti, Mature = `false` -> `Save & Continue`.
5. **Privacy:** 4 `textarea` iš `property-exporter/README.md` 4 skilties, Privacy URL = `A1` Gist URL, Remote code = `No`, 12 `v6_he-checkbox` (`0-8 = false`, `9-11 = true`) -> `Save & Continue`.
6. **Store listings** (`Edit details`):
   - **Description:** iš `property-exporter/README.md` 3 skilties.
   - **Search terms (7 frazės = 20 žodžių iš 5 skilties, vesti per `input#last-search-item` + `Enter`):**
     `real estate exporter`, `property comps csv`, `rental listing scraper`, `listings to excel`, `property scraper`, `housing price csv`, `realtor comps tool`.
   - **Assets:** Small promo (`small_promo_440x280.png`) + 2 Screenshots (`store_screenshot_1_1280x800.png`, `store_screenshot_2_1280x800.png`).
7. **Submit:** pasirink `#testerInfoNo` ir spausk **Publish** -> patikrink statusą `In review`.

---

## B DALIS — `Review Exporter v1.0.0` publikavimas (`review-exporter/`)

Visi tekstai ir failų sąrašas yra [`review-exporter/README.md`](./review-exporter/README.md).

### B1. Viešas Privacy Policy GitHub Gist
1. Sukurk naują **Public** Gist `PRIVACY_POLICY.md` su tekstu iš `review-exporter/README.md` **6 skilties** (`# Privacy Policy for Review Exporter ...`).
2. Išsisaugok gautą URL (`https://gist.github.com/4arturas/<review_gist_id>`).

### B2. Gumroad produktas ir `GUMROAD_PRODUCT_ID` įrašymas (PRIEŠ pakuojant `.zip`!)
1. `https://gumroad.com/products` -> **New product**:
   - **Name:** `Review Exporter PRO - Lifetime License Key`
   - **Type:** `Digital product`
   - **Price:** `€9.99`
2. **Product** skirtuke (`review-exporter/README.md` **7 skiltis**):
   - **Description:** įklijuok `Gumroad Description` (be inline viršelio paveikslėlio).
   - **Cover:** įkelk `review-exporter/img/gumroad_cover_1280x720.png`.
   - **Thumbnail:** įkelk `review-exporter/img/gumroad_thumbnail_800x800.png`.
   - **Call to action:** `I want this!`
   - **Summary:** `Instant Lifetime PRO License Key for Review Exporter (Chrome & Edge). Unlocks unlimited review exports and multi-page review merging.`
   - **Additional details (3 eilutės):**
     - `License` -> `Lifetime (One-time payment)`
     - `Review Limit` -> `Unlimited Product Reviews & Ratings`
     - `Delivery` -> `Instant License Key`
   - **URL / Permalink:** `review-exporter-pro`.
   - **Pricing:** išjunk `Allow customers to pay what they want` -> **Save and continue**.
3. **Content** skirtuke:
   - Spausk **`Insert ⌄`** -> **`License key`**.
   - Po juo įklijuok 4 eilučių instrukciją iš `review-exporter/README.md` -> **Publish and continue**.
4. Iš viešo produkto HTML `data-page` JSON ištrauk tikrą **vidinį base64 `product.id`** ir įrašyk į `review-exporter/popup.js`:
   ```javascript
   const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/<permalink>?wanted=true';
   const GUMROAD_PRODUCT_ID = '<internal_base64_product_id>';
   ```
5. Supakuok švarų `review-exporter/review-exporter.zip` (tik 7 failai šaknyje):
   ```bash
   python3 -c "import zipfile; z=zipfile.ZipFile('review-exporter/review-exporter.zip','w',zipfile.ZIP_DEFLATED); [z.write(f'review-exporter/{f}', f) for f in ['manifest.json','popup.html','popup.js','review-engine.js','icon16.png','icon48.png','icon128.png']]; z.close()" && unzip -l review-exporter/review-exporter.zip
   ```

### B3. Google Chrome Web Store (`Review Exporter`)
1. DevConsole -> **+ New item** -> įkelk `review-exporter/review-exporter.zip`.
2. **Store listing** (`review-exporter/README.md` **3 skiltis**):
   - **Description\*:** įklijuok pilną CWS-saugų aprašą (be svetimų prekės ženklų).
   - **Category\*:** `Productivity` -> **`Workflow and planning`**.
   - **Language\*:** `English`.
   - **Assets:** `store_icon_128x128.png`, `store_screenshot_1_1280x800.png`, `store_screenshot_2_1280x800.png`, `small_promo_440x280.png`, `marquee_promo_1400x560.png`.
3. **Privacy practices** (`review-exporter/README.md` **4 skiltis**):
   - `Single purpose` + 3 leidimų paaiškinimai (`activeTab`, `scripting`, `storage`), Privacy URL = `B1` Gist URL, pirmi 9 checkbox = `false`, paskutiniai 3 = `true`.
4. **Save draft** -> **Submit for review** (auto-publish įjungtas). Išsisaugok 32 simbolių CWS ID.

### B4. Microsoft Edge Add-ons (`Review Exporter`)
1. Partner Center -> **+ Create new extension** -> įkelk `review-exporter/review-exporter.zip` per `filechooser`.
2. **Availability:** `Public`; **Properties:** Category = `Productivity` -> `Save & Continue`.
3. **Privacy:** 4 `textarea` iš `review-exporter/README.md` 4 skilties, Privacy URL = `B1` Gist URL, Remote code = `No`, 12 `v6_he-checkbox` (`0-8 = false`, `9-11 = true`) -> `Save & Continue`.
4. **Store listings** (`Edit details`):
   - **Description:** iš `review-exporter/README.md` 3 skilties.
   - **Search terms (7 frazės = 19 žodžių iš 5 skilties):**
     `product review exporter`, `reviews to csv`, `customer feedback csv`, `review scraper`, `star rating export`, `reviews to excel`, `seller research`.
   - **Assets:** `small_promo_440x280.png`, `store_screenshot_1_1280x800.png`, `store_screenshot_2_1280x800.png`.
5. **Submit:** `#testerInfoNo` -> **Publish** -> patikrink statusą `In review`.

---

## C DALIS — Repozitorijos atnaujinimas ir `git push`

1. Įrašyk visus gautus ID (CWS ID, Edge Product/Store ID, Gumroad permalink + `GUMROAD_PRODUCT_ID`, Gist URL) į `property-exporter/README.md`, `review-exporter/README.md` (kaip `0. Publikavimo būsena ir ID` lenteles) bei į `AGENTS.md` plėtinių matricą.
2. Patikrink `git status --short` (kad `.zip` archyvai nebūtų susekti Git), sukomitink pakeitimus (`property-exporter/popup.js`, `property-exporter/README.md`, `review-exporter/popup.js`, `review-exporter/README.md`, `AGENTS.md`) ir supušink į `origin/master`.

---

## Atsakymo šablonas po atlikimo

```text
OPENCODE ATASKAITA (Property Exporter v1.0.0 + Review Exporter v1.0.0):

[Property Exporter v1.0.0]
1. Privacy Policy Gist: [URL]
2. Gumroad (EUR 9.99): [URL] | product_id: [ID] | popup.js atnaujintas: [TAIP/NE]
3. Chrome Web Store: [Extension ID] - Status: [Pending review / Klaida]
4. Microsoft Edge Add-ons: [Product ID / Store ID] - Status: [In review / Klaida]

[Review Exporter v1.0.0]
1. Privacy Policy Gist: [URL]
2. Gumroad (EUR 9.99): [URL] | product_id: [ID] | popup.js atnaujintas: [TAIP/NE]
3. Chrome Web Store: [Extension ID] - Status: [Pending review / Klaida]
4. Microsoft Edge Add-ons: [Product ID / Store ID] - Status: [In review / Klaida]

[GitHub]
- Commit & push į master: [commit SHA]
```
