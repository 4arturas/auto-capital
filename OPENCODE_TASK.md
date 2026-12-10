# Užduotis `opencode` konsoliniam agentui — TIK `catalog-exporter` publikavimas

Šis failas skirtas **`opencode` CLI** agentui plėtinio publikavimui. *(Jei vartotojas prašo atlikti automatinį Playwright MV3 PRO testavimą, vadovaukis [`OPENCODE_TEST.md`](./OPENCODE_TEST.md)!)* Prieš pradedant publikavimą, būtinai perskaityk [`AGENTS.md`](./AGENTS.md) — ypač **9.1–9.9 skiltis** (CDP sesija `--remote-debugging-port=9222` su `~/.opencode-browser-profile`, tikras vidinis base64 Gumroad `product.id`, CWS `Workflow and planning` kategorijos paspaudimas pelės koordinatėmis, CWS *Spam and placement* taisyklė ir Microsoft Edge Partner Center `filechooser` bei `v6_he-checkbox` niuansai).

> **GRIEŽTA APIMTIES TAISYKLĖ — PUBLIKUOK TIK `catalog-exporter`!**
> Šiuo metu patvirtintas ir po code review pilnai paruoštas publikavimui yra **TIK VIENAS plėtinys: `catalog-exporter/` (`Catalog & Price Exporter v1.0.0`)**.
> **GRIEŽTAI DRAUDŽIAMA** registruoti, kurti Gumroad produktus ar kelti į Chrome Web Store / Microsoft Edge Add-ons kitus dar nepublikuotus plėtinius (`property-exporter/`, `review-exporter/`, `order-exporter/`), nes jiems prieš publikavimą dar bus atliekamas papildomas testavimas ir peržiūra!
> Jei `catalog-exporter/` jau yra užregistruotas (jo `popup.js` jau turi užpildytą `GUMROAD_PRODUCT_ID`), **nieko daugiau nepublikuok** — tiesiog pranešk apie būseną ir **SUSTOK**.

---

## 0. Pasiruošimas ir taikinio patikra (`catalog-exporter`)

1. Terminale atsinaujink repozitoriją:
   ```bash
   git pull
   ```
2. Vienintelis leidžiamas šios užduoties taikinys:

| Aplankas | Plėtinio pavadinimas | Variklio failas | Gumroad Permalink | Edge Search Terms (tikslus sąrašas iš `catalog-exporter/README.md` 5 sk.) |
|:---|:---|:---|:---|:---|
| `catalog-exporter` | `Catalog & Price Exporter` | `catalog-engine.js` | `catalog-exporter-pro` | `product catalog exporter`, `price scraper csv`, `ecommerce products excel`, `store catalog to csv`, `sku price extractor`, `competitor price tool`, `inventory export` |

   *(Sustabdyti iki papildomo testavimo — **NELIESTI IR NEPUBLIKUOTI**: `property-exporter`, `review-exporter`, `order-exporter`.)*

3. Patikrink `catalog-exporter/popup.js`: įsitikink, kad `GUMROAD_PRODUCT_ID` dar yra tuščias (`''`).
4. Paleisk dedikuotą Chrome profilį su CDP (`~/.opencode-browser-profile`, port `9222`, žr. `AGENTS.md` 9.1). Jei kuriame nors portale (GitHub, Gumroad, Google CWS, Microsoft Partner Center) sesija pasibaigusi ar prašo 2FA/MFA, pakelk naršyklės langą ir paprašyk vartotojo prisijungti.
5. Prieš kurdamas įrašus dar kartą žvilgtelėk į CWS DevConsole ir Edge Partner Center — įsitikink, kad `catalog-exporter` ten dar nebuvo įkeltas anksčiau.

---

## `catalog-exporter` registravimo žingsniai

Visi paruošti tekstai be jokių trečiųjų šalių prekės ženklų guli faile **`catalog-exporter/README.md`** (1–8 skiltyse), o visi 10 patikrintų PNG paveikslėlių — `catalog-exporter/` ir `catalog-exporter/img/`.

### 1 žingsnis. Viešas Privacy Policy GitHub Gist
1. Atsidaryk `https://gist.github.com/` ir sukurk **Public** Gist:
   - **Filename:** `PRIVACY_POLICY.md`
   - **Content:** tikslus tekstas iš `catalog-exporter/README.md` **6 skilties** (`# Privacy Policy for Catalog & Price Exporter ...`).
2. Išsisaugok gautą viešą Gist URL (`https://gist.github.com/4arturas/<gist_id>`).

### 2 žingsnis. Gumroad produktas ir `GUMROAD_PRODUCT_ID` įrašymas (PRIEŠ pakuojant `.zip`!)
1. Eik į `https://gumroad.com/products` -> **New product**:
   - **Name:** `Catalog & Price Exporter PRO - Lifetime License Key` (iš `catalog-exporter/README.md` **7 skilties**)
   - **Type:** `Digital product`
   - **Price:** `€9.99` (vienkartinis mokestis)
2. **Product** skirtuke (`catalog-exporter/README.md` **7 skiltis**):
   - **Description:** įklijuok `Gumroad Description` (**NEDĖK** viršelio paveikslėlio į teksto redaktorių!).
   - **Cover:** per `Add cover` -> `Computer files` (`filechooser`) įkelk `catalog-exporter/img/gumroad_cover_1280x720.png`.
   - **Thumbnail:** įkelk `catalog-exporter/img/gumroad_thumbnail_800x800.png`.
   - **Call to action:** `I want this!`
   - **Summary:** iš `catalog-exporter/README.md` 7 skilties.
   - **Additional details (3 eilutės):** iš `catalog-exporter/README.md` 7 skilties.
   - **URL / Permalink:** `catalog-exporter-pro`.
   - **Pricing:** išjunk `Allow customers to pay what they want` -> **Save and continue**.
3. **Content** skirtuke:
   - Spausk **`Insert ⌄`** -> **`License key`**.
   - Po juo įklijuok aktyvavimo instrukciją iš `catalog-exporter/README.md` 7 skilties (`Thank you for upgrading to Catalog & Price Exporter PRO! ...`) -> **Publish and continue**.
4. Per `curl -sL https://arturian534.gumroad.com/l/catalog-exporter-pro` iš `data-page` JSON ištrauk tikrą **vidinį base64 `product.id`** (`props.product.id`, pvz. `'...=='`) ir atnaujink abi konstantas faile `catalog-exporter/popup.js`:
   ```javascript
   const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/catalog-exporter-pro?wanted=true';
   const GUMROAD_PRODUCT_ID = '<internal_base64_product_id>';
   ```
5. Supakuok švarų `catalog-exporter/catalog-exporter.zip` (tik 7 failai šaknyje, be tėvinio aplanko):
   ```bash
   python3 -c "import zipfile; s='catalog-exporter'; e='catalog-engine.js'; z=zipfile.ZipFile(f'{s}/{s}.zip','w',zipfile.ZIP_DEFLATED); [z.write(f'{s}/{f}', f) for f in ['manifest.json','popup.html','popup.js',e,'icon16.png','icon48.png','icon128.png']]; z.close()" && unzip -l catalog-exporter/catalog-exporter.zip
   ```

### 3 žingsnis. Google Chrome Web Store
1. DevConsole (`https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53`) -> **+ New item** -> įkelk `catalog-exporter/catalog-exporter.zip`.
2. **Store listing** (`catalog-exporter/README.md` **3 skiltis**):
   - **Description\*:** įklijuok pilną CWS-saugų aprašą iš 3 skilties.
   - **Category\*:** `Productivity` -> **`Workflow and planning`** (pasirink tikru pelės paspaudimu `page.mouse.click(x, y)`).
   - **Language\*:** `English`.
   - **Store icon\*:** `catalog-exporter/img/store_icon_128x128.png`.
   - **Screenshots\*:** `catalog-exporter/img/store_screenshot_1_1280x800.png` ir `catalog-exporter/img/store_screenshot_2_1280x800.png`.
   - **Small promo tile:** `catalog-exporter/img/small_promo_440x280.png`.
   - **Marquee promo tile:** `catalog-exporter/img/marquee_promo_1400x560.png`.
3. **Privacy practices** (`catalog-exporter/README.md` **4 skiltis**):
   - Užpildyk `Single purpose` + 3 leidimų paaiškinimus (`activeTab`, `scripting`, `storage`).
   - **Privacy policy URL\*:** `1 žingsnio` Gist URL.
   - 12 checkbox: pirmi 9 = `false` (nepažymėti), paskutiniai 3 = `true` (pažymėti).
   - Remote code: `No, I am not using remote code`.
4. **Save draft** -> **Submit for review** (palik varnelę *Publish automatically after it has passed review*). Išsisaugok 32 simbolių CWS Extension ID.

### 4 žingsnis. Microsoft Edge Add-ons
1. Partner Center (`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`) -> **+ Create new extension**.
2. **Packages:** per `Browse your files` (`filechooser`) įkelk `catalog-exporter/catalog-exporter.zip`, palauk `Your current package has been verified` -> `Continue`.
3. **Availability:** `Public` (visos rinkos).
4. **Properties:** Category = `Productivity`, Website/Support tušti, Mature = `false` -> `Save & Continue`.
5. **Privacy:** 4 `textarea` iš `catalog-exporter/README.md` 4 skilties, Privacy URL = `1 žingsnio` Gist URL, Remote code = `No`, 12 `v6_he-checkbox` (`0-8 = false`, `9-11 = true`) -> `Save & Continue`.
6. **Store listings** (`Edit details`):
   - **Description:** iš `catalog-exporter/README.md` 3 skilties.
   - **Search terms:** įvesk 7 frazes iš `catalog-exporter/README.md` **5 skilties** per `input#last-search-item` + `Enter`.
   - **Assets:** Small promo (`catalog-exporter/img/small_promo_440x280.png`) + 2 Screenshots (`catalog-exporter/img/store_screenshot_1_1280x800.png`, `catalog-exporter/img/store_screenshot_2_1280x800.png`).
7. **Submit:** pasirink `#testerInfoNo` ir spausk **Publish** -> patikrink statusą `In review`. Išsisaugok Edge Product ID ir Store ID.

### 5 žingsnis. Repozitorijos atnaujinimas, `git push` ir SUSTOJIMAS
1. Įrašyk `catalog-exporter` gautus ID (CWS ID, Edge Product/Store ID, Gumroad permalink + `GUMROAD_PRODUCT_ID`, Gist URL) į `catalog-exporter/README.md` viršų (`0. Publikavimo būsena ir ID`) ir į `AGENTS.md` plėtinių matricą.
2. Patikrink `git status --short` (neliesk kūrėjo vietinių failų ir neįtrauk `*.zip` archyvų!), sukomitink tik `catalog-exporter/popup.js`, `catalog-exporter/README.md` ir `AGENTS.md`, ir atlik `git push` į `origin/master`.
3. **SUSTOK** — nepublikuok jokių kitų plėtinių (`property-exporter`, `review-exporter`, `order-exporter` laukia papildomo testavimo)!

---

## Atsakymo šablonas po `catalog-exporter` registracijos

```text
OPENCODE ATASKAITA (catalog-exporter):
- Užregistruotas plėtinys: Catalog & Price Exporter v1.0.0 (catalog-exporter/)
- 1. Privacy Policy Gist: [URL]
- 2. Gumroad (EUR 9.99): [URL] | product_id: [ID] | popup.js atnaujintas: [TAIP/NE]
- 3. Chrome Web Store: [Extension ID] - Status: [Pending review / Klaida]
- 4. Microsoft Edge Add-ons: [Product ID / Store ID] - Status: [In review / Klaida]
- 5. GitHub commit & push: [commit SHA]
- Kiti plėtiniai (property-exporter, review-exporter, order-exporter): NELIESTI (sustabdyti papildomam testavimui)
```
