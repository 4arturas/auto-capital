# Užduotis `opencode` konsoliniam agentui — Plėtinių registravimas PO VIENĄ (`1 paleidimas = 1 įskiepis`)

Šis failas skirtas **`opencode` CLI** agentui. Prieš pradedant darbą, būtinai perskaityk [`AGENTS.md`](./AGENTS.md) — ypač **9.1–9.9 skiltis** (CDP sesija `--remote-debugging-port=9222` su `~/.opencode-browser-profile`, tikras vidinis base64 Gumroad `product.id`, CWS `Workflow and planning` kategorijos paspaudimas pelės koordinatėmis, CWS *Spam and placement* taisyklė ir Microsoft Edge Partner Center `filechooser` bei `v6_he-checkbox` niuansai).

> **GRIEŽTA TAISYKLĖ — REGISTRUOK PO VIENĄ ĮSKIEPĮ (`ONE-BY-ONE`):**
> Vienos `opencode` užduoties / sesijos metu registruok ir publikuok **TIK VIENĄ (1)** plėtinį!
> **Draudžiama** vienu ypu bandyti registruoti du ar keturis plėtinius iš eilės (taip išvengiama naršyklės sesijų strigimo, parduotuvių anti-spam ribojimų ir pusiau užpildytų juodraščių).
> Kai pilnai užbaigsi **vieno** pasirinkto plėtinio registraciją (GitHub Gist + Gumroad + Chrome Web Store + Microsoft Edge Add-ons + `git commit & push`), pateik ataskaitą ir **SUSTOK**. Sekantį plėtinį iš eilės registruok tik kitame paleidime.

---

## 0. Pasiruošimas ir vieno įskiepio pasirinkimas iš eilės

1. Terminale atsinaujink repozitoriją:
   ```bash
   git pull
   ```
2. Jei vartotojas komandoje įvardijo konkretų aplanką (pvz., `catalog-exporter`), vykdyk jį. Jei nenurodė — patikrink publikavimo eilę žemiau ir pasirink **pirmą plėtinį, kurio `popup.js` faile `GUMROAD_PRODUCT_ID` dar yra tuščias (`''`) ir kurio dar nėra `AGENTS.md` publikuotų ID stulpelyje**:

| Eilės Nr. | Aplankas (`<SLUG>`) | Plėtinio pavadinimas | Variklio failas (`<ENGINE>`) | Gumroad Permalink | Edge Search Terms (tikslus sąrašas iš `<SLUG>/README.md` 5 sk.) |
|:---|:---|:---|:---|:---|:---|
| **1** | `property-exporter` | `Property Exporter` | `property-engine.js` | `property-exporter-pro` | `real estate exporter`, `property comps csv`, `rental listing scraper`, `listings to excel`, `property scraper`, `housing price csv`, `realtor comps tool` |
| **2** | `review-exporter` | `Review Exporter` | `review-engine.js` | `review-exporter-pro` | `product review exporter`, `reviews to csv`, `customer feedback csv`, `review scraper`, `star rating export`, `reviews to excel`, `seller research` |
| **3** | `catalog-exporter` | `Catalog & Price Exporter` | `catalog-engine.js` | `catalog-exporter-pro` | `product catalog exporter`, `price scraper csv`, `ecommerce products excel`, `store catalog to csv`, `sku price extractor`, `competitor price tool`, `inventory export` |
| **4** | `order-exporter` | `Order & Invoice Exporter` | `order-engine.js` | `order-exporter-pro` | `order history exporter`, `invoices to csv`, `billing history excel`, `receipt table scraper`, `purchase export tool`, `accounting order csv`, `expense ledger` |

3. Paleisk dedikuotą Chrome profilį su CDP (`~/.opencode-browser-profile`, port `9222`, žr. `AGENTS.md` 9.1). Jei kuriame nors portale (GitHub, Gumroad, Google CWS, Microsoft Partner Center) sesija pasibaigusi ar prašo 2FA/MFA, pakelk naršyklės langą ir paprašyk vartotojo prisijungti.
4. Prieš kurdamas įrašus dar kartą žvilgtelėk į CWS DevConsole ir Edge Partner Center — įsitikink, kad pasirinktas `<SLUG>` ten dar nebuvo įkeltas anksčiau.

---

## Vienintelio pasirinkto plėtinio (`<SLUG>`) registravimo žingsniai

Visi paruošti tekstai be jokių trečiųjų šalių prekės ženklų guli pasirinkto plėtinio faile **`<SLUG>/README.md`** (1–8 skiltyse), o visi 10 patikrintų PNG paveikslėlių — `<SLUG>/` ir `<SLUG>/img/`.

### 1 žingsnis. Viešas Privacy Policy GitHub Gist
1. Atsidaryk `https://gist.github.com/` ir sukurk **Public** Gist:
   - **Filename:** `PRIVACY_POLICY.md`
   - **Content:** tikslus tekstas iš `<SLUG>/README.md` **6 skilties** (`# Privacy Policy for ...`).
2. Išsisaugok gautą viešą Gist URL (`https://gist.github.com/4arturas/<gist_id>`).

### 2 žingsnis. Gumroad produktas ir `GUMROAD_PRODUCT_ID` įrašymas (PRIEŠ pakuojant `.zip`!)
1. Eik į `https://gumroad.com/products` -> **New product**:
   - **Name:** iš `<SLUG>/README.md` **7 skilties** (`<Name> PRO - Lifetime License Key`)
   - **Type:** `Digital product`
   - **Price:** `€9.99` (vienkartinis mokestis)
2. **Product** skirtuke (`<SLUG>/README.md` **7 skiltis**):
   - **Description:** įklijuok `Gumroad Description` (**NEDĖK** viršelio paveikslėlio į teksto redaktorių!).
   - **Cover:** per `Add cover` -> `Computer files` (`filechooser`) įkelk `<SLUG>/img/gumroad_cover_1280x720.png`.
   - **Thumbnail:** įkelk `<SLUG>/img/gumroad_thumbnail_800x800.png`.
   - **Call to action:** `I want this!`
   - **Summary:** iš `<SLUG>/README.md` 7 skilties.
   - **Additional details (3 eilutės):** iš `<SLUG>/README.md` 7 skilties.
   - **URL / Permalink:** nustatyk lentelėje nurodytą permalink (pvz., `catalog-exporter-pro` arba `order-exporter-pro`).
   - **Pricing:** išjunk `Allow customers to pay what they want` -> **Save and continue**.
3. **Content** skirtuke:
   - Spausk **`Insert ⌄`** -> **`License key`**.
   - Po juo įklijuok 4 eilučių aktyvavimo instrukciją iš `<SLUG>/README.md` 7 skilties (`Thank you for upgrading ...`) -> **Publish and continue**.
4. Per `curl -sL https://arturian534.gumroad.com/l/<permalink>` iš `data-page` JSON ištrauk tikrą **vidinį base64 `product.id`** (`props.product.id`, pvz. `'...=='`) ir atnaujink abi konstantas faile `<SLUG>/popup.js`:
   ```javascript
   const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/<permalink>?wanted=true';
   const GUMROAD_PRODUCT_ID = '<internal_base64_product_id>';
   ```
5. Supakuok švarų `<SLUG>/<SLUG>.zip` (tik 7 failai šaknyje, be tėvinio aplanko):
   ```bash
   python3 -c "import zipfile; s='<SLUG>'; e='<ENGINE>'; z=zipfile.ZipFile(f'{s}/{s}.zip','w',zipfile.ZIP_DEFLATED); [z.write(f'{s}/{f}', f) for f in ['manifest.json','popup.html','popup.js',e,'icon16.png','icon48.png','icon128.png']]; z.close()" && unzip -l <SLUG>/<SLUG>.zip
   ```

### 3 žingsnis. Google Chrome Web Store
1. DevConsole (`https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53`) -> **+ New item** -> įkelk `<SLUG>/<SLUG>.zip`.
2. **Store listing** (`<SLUG>/README.md` **3 skiltis**):
   - **Description\*:** įklijuok pilną CWS-saugų aprašą iš 3 skilties.
   - **Category\*:** `Productivity` -> **`Workflow and planning`** (pasirink tikru pelės paspaudimu `page.mouse.click(x, y)`).
   - **Language\*:** `English`.
   - **Store icon\*:** `<SLUG>/img/store_icon_128x128.png`.
   - **Screenshots\*:** `<SLUG>/img/store_screenshot_1_1280x800.png` ir `<SLUG>/img/store_screenshot_2_1280x800.png`.
   - **Small promo tile:** `<SLUG>/img/small_promo_440x280.png`.
   - **Marquee promo tile:** `<SLUG>/img/marquee_promo_1400x560.png`.
3. **Privacy practices** (`<SLUG>/README.md` **4 skiltis**):
   - Užpildyk `Single purpose` + 3 leidimų paaiškinimus (`activeTab`, `scripting`, `storage`).
   - **Privacy policy URL\*:** `1 žingsnio` Gist URL.
   - 12 checkbox: pirmi 9 = `false` (nepažymėti), paskutiniai 3 = `true` (pažymėti).
   - Remote code: `No, I am not using remote code`.
4. **Save draft** -> **Submit for review** (palik varnelę *Publish automatically after it has passed review*). Išsisaugok 32 simbolių CWS Extension ID.

### 4 žingsnis. Microsoft Edge Add-ons
1. Partner Center (`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`) -> **+ Create new extension**.
2. **Packages:** per `Browse your files` (`filechooser`) įkelk `<SLUG>/<SLUG>.zip`, palauk `Your current package has been verified` -> `Continue`.
3. **Availability:** `Public` (visos rinkos).
4. **Properties:** Category = `Productivity`, Website/Support tušti, Mature = `false` -> `Save & Continue`.
5. **Privacy:** 4 `textarea` iš `<SLUG>/README.md` 4 skilties, Privacy URL = `1 žingsnio` Gist URL, Remote code = `No`, 12 `v6_he-checkbox` (`0-8 = false`, `9-11 = true`) -> `Save & Continue`.
6. **Store listings** (`Edit details`):
   - **Description:** iš `<SLUG>/README.md` 3 skilties.
   - **Search terms:** įvesk 7 frazes iš `<SLUG>/README.md` **5 skilties** per `input#last-search-item` + `Enter`.
   - **Assets:** Small promo (`<SLUG>/img/small_promo_440x280.png`) + 2 Screenshots (`<SLUG>/img/store_screenshot_1_1280x800.png`, `<SLUG>/img/store_screenshot_2_1280x800.png`).
7. **Submit:** pasirink `#testerInfoNo` ir spausk **Publish** -> patikrink statusą `In review`. Išsisaugok Edge Product ID ir Store ID.

### 5 žingsnis. Repozitorijos atnaujinimas, `git push` ir SUSTOJIMAS
1. Įrašyk šio **vieno** plėtinio gautus ID (CWS ID, Edge Product/Store ID, Gumroad permalink + `GUMROAD_PRODUCT_ID`, Gist URL) į `<SLUG>/README.md` viršų (`0. Publikavimo būsena ir ID`) ir į `AGENTS.md` plėtinių matricą.
2. Patikrink `git status --short` (neliesk kūrėjo vietinio `REVIEW-GITHUB.md` ir neįtrauk `*.zip` archyvų!), sukomitink tik `<SLUG>/popup.js`, `<SLUG>/README.md` ir `AGENTS.md`, ir atlik `git push` į `origin/master`.
3. **SUSTOK** — nepradėk kito plėtinio registravimo toje pačioje sesijoje!

---

## Atsakymo šablonas po VIENO plėtinio registracijos

```text
OPENCODE ATASKAITA (1 plėtinys iš eilės):
- Užregistruotas plėtinys: [<Name> v1.0.0 (<SLUG>/)]
- 1. Privacy Policy Gist: [URL]
- 2. Gumroad (EUR 9.99): [URL] | product_id: [ID] | popup.js atnaujintas: [TAIP/NE]
- 3. Chrome Web Store: [Extension ID] - Status: [Pending review / Klaida]
- 4. Microsoft Edge Add-ons: [Product ID / Store ID] - Status: [In review / Klaida]
- 5. GitHub commit & push: [commit SHA]
- Likę eilėje sekantiems paleidimams (po vieną): [likusių <SLUG> sąrašas]
```
