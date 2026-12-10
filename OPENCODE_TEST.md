# Užduotis `opencode` konsoliniam agentui - Automatinis Playwright MV3 PRO E2E testavimas (`catalog-exporter`)

Šis failas skirtas **`opencode` CLI** agentui (ir kūrėjui namuose) atlikti pilną automatinį naršyklės plėtinio testavimą kaip tikram vartotojui su įjungta **PRO** versija ant tikrų el. parduotuvių svetainių.

> **APIMTIES TAISYKLĖ:**
> Šiame etape atlik tik **`catalog-exporter/`** (`Catalog & Price Exporter v1.0.0`) automatinį E2E testavimą ir rastų klaidų pataisymą.
> Kitų plėtinių (`property-exporter/`, `review-exporter/`, `order-exporter/`) kodo kol kas nekeisk ir nepublikuok.

---

## Kaip paleisti namuose per `opencode`

1. Atsinaujink repozitoriją:
   ```bash
   git pull
   ```
2. Paleisk `opencode` projekto šaknyje ir paduok šį promptą:
   ```text
   Perskaityk OPENCODE_TEST.md ir AGENTS.md. Sukurk ir prasuk Playwright MV3 PRO E2E testus plėtiniui catalog-exporter ant gyvų svetainių ir lokalių edge-case maketų, ištaisyk visas rastas realaus pasaulio klaidas catalog-exporter kode (įskaitant sutrumpintus pavadinimus su '...' kai <a title="..."> turi pilną pavadinimą), vėl prasuk testus iki 100% žalių ir pateik ataskaitą.
   ```

---

## 1. Architektūra: „Staged Temp Extension“ wrapperis (produkcinis kodas lieka 100% švarus!)

Produkcinis `catalog-exporter/manifest.json` naudoja minimalius parduotuvių leidimus (`["activeTab", "scripting", "storage"]`), neturi `background.service_worker` ir neturi `<all_urls>`. Todėl naiviai užkrovus aplanką į Playwright atsiranda 3 techniniai barjerai:

1. **Naršyklės kanalas:** senasis headless arba `msedge` headless ignoruoja `--load-extension`. Privaloma naudoti Playwright Chromium su naujuoju headless režimu:
   ```javascript
   import { chromium } from 'playwright';
   // Paleidžiant persistent context su plėtiniu:
   const context = await chromium.launchPersistentContext(userDataDir, {
     channel: 'chromium',
     headless: true,
     acceptDownloads: true,
     permissions: ['clipboard-read', 'clipboard-write'],
     args: [
       `--disable-extensions-except=${stagedExtDir}`,
       `--load-extension=${stagedExtDir}`,
     ],
   });
   ```
   *(Jei `playwright` arba `chromium` dar neįdiegtas aplinkoje, įsidiek atskirame testų aplanke arba `/tmp/pw-e2e`: `npm init -y && npm i -D playwright && npx playwright install chromium` — neįtrauk `node_modules/` į Git!)*

2. **Dinaminis `extensionId` nustatymas:** kadangi produkciniame `manifest.json` nėra `service_worker`, laikinoje kopijoje (`os.tmpdir()`) testų paleidiklis:
   - sukuria 1 eilutės failą `__test_sw.js` (`self.__e2e = true;`);
   - laikinoje `manifest.json` kopijoje prideda `"background": { "service_worker": "__test_sw.js" }`, `"host_permissions": ["<all_urls>"]` ir `"tabs"` į `permissions`;
   - iš `context.serviceWorkers()[0] || await context.waitForEvent('serviceworker')` URL (`chrome-extension://<id>/__test_sw.js`) ištraukia tikslų `extId`.

3. **Tikro svetainės tabo skenavimas iš `popup.html`:** kai Playwright atidaro `chrome-extension://${extId}/popup.html` kaip tabą, `chrome.tabs.query({ active: true, currentWindow: true })` grąžintų patį `popup.html` vietoj testuojamos el. parduotuvės. Todėl **tik laikinoje `popup.js` kopijoje** pačioje failo pradžioje įklijuojamas 8 eilučių maršrutizatorius:
   ```javascript
   // INJECTED ONLY IN TEMP STAGED COPY FOR PLAYWRIGHT E2E
   (() => {
     const origQuery = chrome.tabs.query.bind(chrome.tabs);
     chrome.tabs.query = async (queryInfo) => {
       const allTabs = await origQuery({});
       const target = allTabs.filter(t => /^https?:\/\//i.test(t.url || '')).pop();
       return target ? [target] : origQuery(queryInfo);
     };
   })();
   ```

**GRIEŽTA TAISYKLĖ:** šie pakeitimai daromi **TIK `fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-ext-'))` laikinoje kopijoje**! Tikrasis `catalog-exporter/manifest.json` ir `catalog-exporter/popup.js` repozitorijoje niekada negali gauti `tabs`, `<all_urls>` ar `__test_sw.js`.

---

## 2. Kur dėti E2E testų skriptą projekte

- Sukurk švarų testų paleidiklį `tests/e2e/catalog-exporter.e2e.mjs` (ir, jei reikia lokalių priklausomybių, `tests/e2e/package.json` — `node_modules/` ir `test-results/` jau ignoruojami `.gitignore`).
- Testas paleidžiamas viena komanda:
  ```bash
  node tests/e2e/catalog-exporter.e2e.mjs
  ```

---

## 3. Ką privaloma ištestuoti `catalog-exporter` E2E scenarijuose

### A. Pilnas vartotojo kelias (UI + FREE -> PRO + Multi-Page + CSV + Clipboard)
Naudojant `catalog-exporter/popup.html` elementus:
1. **FREE režimo ribojimas (`FREE_ITEM_LIMIT = 15`):**
   - Atidaryk katalogo puslapį su `> 15` prekių (pvz. `https://books.toscrape.com/catalogue/page-1.html`, 20 prekių).
   - Atidaryk `chrome-extension://${extId}/popup.html`.
   - Patikrink: `#item-count` == `'15'`, `#item-total` == `'/ 20'`, `#limit-banner.visible` matomas su `#limit-text` == `'🔒 +5'`, `#pro-pill` nematomas, `#btn-append` turi klasę `pro-locked`.
   - Paspausk `#btn-csv`, sugauk `popupPage.waitForEvent('download')` -> patikrink, kad parsiųstame CSV yra UTF-8 BOM (`\uFEFF`), tiksliai **16 eilučių** (1 antraštė + 15 prekių) ir `\r\n` eilučių pabaigos.
2. **Neteisingo ir teisingo PRO rakto patikra:**
   - Paspausk `#btn-pro` (arba `#limit-banner`), į `#pro-input` suvesk `'WRONG-KEY'`, spausk `#btn-verify` -> `#pro-status` parodo klaidą, `isPro` lieka `false`.
   - Suvesk `'PRO-2026'`, spausk `#btn-verify` -> `#pro-pill.visible` tampa matomas (`PRO`), `#limit-banner` pasislepia, `#item-count` tampa `'20'`, `#item-total` tampa `''`, `#btn-buy` paslėptas.
3. **PRO Multi-Page sujungimas, deduplikacija ir išvalymas (`chrome.storage.local`):**
   - Paspausk `#btn-append` -> `#append-label` rodo `(20)`, `#btn-clear.visible` tampa matomas.
   - Dar kartą paspausk `#btn-append` tame pačiame puslapyje -> kiekis lieka `20` (jokių dublikatų!).
   - Svetainės tabe pereik į `page-2.html`, perkrauk `popupPage.reload()` -> `#item-count` iškart rodo **`40`** (20 išsaugotų + 20 naujo puslapio).
   - Paspausk `#btn-append` -> išsaugota `(40)`.
   - Patikrink `#btn-copy` -> `await popupPage.evaluate(() => navigator.clipboard.readText())` grąžina TSV su **41 eilute** ir 10 stulpelių (`\t`).
   - Patikrink `#btn-csv` -> parsiųstas `product-catalog-*.csv` turi **41 eilutę** (antraštė + 40 unikalių prekių).
   - Paspausk `#btn-clear` -> išsaugotas sąrašas išsivalo, `#item-count` grįžta į einamojo puslapio `20`.
4. **Filtrų (`ALL`, `% Sale`, `IN Stock`, `OUT Sold Out`) ir CSV saugos (Formula Injection) patikra:**
   - Lokaliame HTML makete (užkrautame per `page.setContent(...)` arba vietinį `http.createServer` ant `http://127.0.0.1:0`) pateik kontrolinį rinkinį:
     - prekę su nuolaida (`Regular Price: €100.00`, `Sale Price: €75.00` -> `Discount %` = `25%`, `In Stock`);
     - išparduotą prekę (`Out of Stock`);
     - europietiškas kainas (`1.299,99 €` -> `1299.99`, `EUR`);
     - pavadinimą prasidedantį `=CMD|' /C calc'!A0` -> CSV/TSV eksporte privalo būti neutralizuotas su apostrofu `'=CMD...`, o neigiamas skaičius kainos stulpelyje neturi gauti apostrofo.
   - Patikrink, kad `#cnt-sale`, `#cnt-stock`, `#cnt-out` tiksliai atitinka prekių skaičių, o paspaudus `#filter-sale` / `#filter-stock` / `#filter-out` eksportuojamos tik atitinkamos eilutės.

### B. Realaus pasaulio gyvos el. parduotuvės (*Live Smoke Matrix*)
Prasuk skenavimą ir CSV kokybės patikrą bent ant **4 gyvų viešų svetainių tipų** (jei kuri vieša svetainė tuo metu nepasiekiama ar blokuoja botus, pakeisk kita vieša to paties variklio parduotuve):
1. **Klasikinis el. katalogas su puslapiavimu:** `https://books.toscrape.com/catalogue/page-1.html` ir `page-2.html` (GBP kainos, In Stock, multi-page).
2. **El. komercijos testinis katalogas (kortelės + kainos):** `https://webscraper.io/test-sites/e-commerce/allinone/computers/laptops` (USD kainos, aprašymai, pavadinimai).
3. **Tikra Shopify parduotuvė** (kolekcijos puslapis `/collections/all` ir produkto puslapis `/products/...` — JSON-LD / Shopify variants / compare-at nuolaidos).
4. **WooCommerce arba Schema.org `Product` katalogas** (pvz. `https://scrapeme.live/shop/` arba kita gyva WooCommerce parduotuvė — `li.product`, valiutos, likučiai).

### C. Automatinės duomenų kokybės patikros (*Quality Assertions*) kiekvienam eksportui
Kiekvienai eksportuotai CSV/TSV eilutei (`Title, Brand / Vendor, Price, Regular Price, Discount %, Currency, Availability, SKU / Variants, Image URL, Product URL`) automatiškai tikrink:
- Jokių `[object Object]`, `undefined`, `null`, `NaN` ar neišvalytų HTML žymų (`<div`, `<span`) jokioje ląstelėje.
- `Price` (ir `Regular Price`, jei ne tuščias) yra švarus skaičius `/^\d+(?:\.\d{1,2})?$/` (`> 0`).
- Jei `Regular Price` užpildytas, `Regular Price > Price`, o `Discount %` atitinka `/^\d+%$/`.
- `Product URL` (ir `Image URL`, jei yra) prasideda `http://` arba `https://`.
- **Pilni pavadinimai be dirbtinio nukirpimo:** jei DOM kortelėje matomas tekstas baigiasi `...` arba `…` (pvz. `A Light in the ...` svetainėje `books.toscrape.com` arba `webscraper.io`), o pats elementas ar nuoroda turi pilną `title` atributą (`<a title="A Light in the Attic">`), `catalog-engine.js` privalo paimti pilną `title` atributą vietoj nukirpto `textContent`! *(Žr. `catalog-exporter/catalog-engine.js` ~1109 eilutę — būtinai sutvarkyk šią logiką ir padenk E2E testu!)*

---

## 4. Darbo eiga radus klaidą ir užbaigimas

1. Jei testas ant gyvos svetainės ar lokalaus maketo parodo trūkumą `catalog-exporter/catalog-engine.js` ar `catalog-exporter/popup.js`:
   - pataisyk jį minimaliu, švariu pakeitimu (nepažeisdamas MV3 ir parduotuvių taisyklių iš `AGENTS.md`);
   - iš naujo paleisk `node tests/e2e/catalog-exporter.e2e.mjs`, kol **visi testai taps 100% žali**.
2. Jei keitei `catalog-exporter/` kodą ir jau buvo sugeneruotas `.zip`, pergeneruok `catalog-exporter/catalog-exporter.zip` (7 failai šaknyje, bet **neįtrauk** `.zip` į Git!).
3. Patikrink `git status -s` ir `git diff`:
   - įsitikink, kad `catalog-exporter/manifest.json` ir `catalog-exporter/popup.js` neturi likusių testinių injekcijų;
   - įsitikink, kad `node_modules/`, `*.zip` ar laikini failai nepakliuvo į Git.
4. Pateik trumpą ataskaitą: kokios svetainės ir scenarijai ištestuoti, kiek prekių ištraukta, kokie bugai rasti ir ištaisyti.
