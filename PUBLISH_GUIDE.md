# Publikavimo Gidas (`PUBLISH_GUIDE.md`) - Visu 6 pletiniu saugi patikra ir publikavimas (Gumroad + Chrome Web Store + Edge Add-ons + Firefox AMO)

Sis failas yra pagrindinis zingsnis po zingsnio darbu planas bet kuriam **DI agentui / harness'ui** ir kurejui, kad visi 6 `auto-capital` repozitorijos pletiniai butu saugiai patikrinti ir supublishinti i **Gumroad**, **Google Chrome Web Store (CWS)**, **Microsoft Edge Add-ons** bei **Mozilla Firefox Add-ons (AMO)**.

> **SVARBU SEKANCIAM AGENTUI (2026-12-12 busena):** visi 6 Gumroad produktai ir Gist puslapiai jau sukurti, Microsoft Edge parduotuveje 5 is 6 pletiniu jau `Live` (1 `In review`), o CWS 2 `Published`, 1 `Pending review` ir 1 `Draft` (blokuoja 3 pletiniu limitas). Pries darant bet kokius veiksmus portaluose **pirmiausia perskaityk [`STORE_FIXES.md`](./STORE_FIXES.md)**, kad nesukurtum dublikatu ir istaisytum ten surasytus raktazodziu / Discover tagu / promo baneriu netikslumus!

Pries pradedamas perskaityk:
- [`AGENTS.md`](./AGENTS.md) - ypatingai **2.4** (tikras vidinis base64 `GUMROAD_PRODUCT_ID`), **7.2-7.3** (PNG be alpha) ir **9.1-9.9** (CDP sesija ant `9222` porto, CWS kategorijos paspaudimas peles koordinatemis, CWS *Spam and placement* draudimas mineti svetimus prekes zenklus, Edge `filechooser` ir `v6_he-checkbox` shadow DOM niuansai).
- [`TESTING_GUIDE.md`](./TESTING_GUIDE.md) - vietinės regresijos, Playwright MV3 ir Firefox patikra.

---

## Greitas starto promptas DI agentui (bet kuriam harness'ui)

Paleisk savo naudojama agenta repozitorijos saknyje ir paduok:

```text
1) Patikrink pasirinktų plėtinių būseną pagal STORE_FIXES.md ir parduotuvės įrašus. Atnaujink esamus įrašus; naują kurk tik jei jo nėra.
2) Paleisk TESTING_GUIDE.md regresijas ir sugeneruok pasirinktos parduotuvės paketą. Firefox leidimui pirmiausia atlik rankinę sutikimo ir aktyvacijos patikrą.
3) Keisk parduotuvės įrašus tik jei prašoma publikuoti. Prieš ataskaitą patikrink, ar įrašas pateiktas peržiūrai, ar jau viešas.
4) Naujus ID ir patikrintą būseną įrašyk į atitinkamus README.md ir AGENTS.md. Kodo siuntimas į GitHub nereiškia pateikimo parduotuvėms. ZIP paketai į Git nepatenka.
```

---

## 1. Visu 6 pletiniu publikavimo matrica

Visi 6 pletiniai turi MV3 manifestus su minimaliais leidimais, 6 kalbu tamsu UI, griezta Gumroad API patikra, CWS-saugius aprasus `<slug>/README.md` (be svetimu prekes zenklu) ir visus 10 patikrintu PNG failu.

### A grupe - Jau sukurti parduotuvese (reikia tik ikelti nauja `.zip` paketo versija)

| Aplankas | Nauja versija | Gumroad (`product_id` jau irasytas!) | Chrome Web Store ID | Microsoft Edge Product ID / Store ID | Ka reikia atlikti |
|:---|:---|:---|:---|:---|:---|
| `easy-scraper` | `1.1.1` | `unptmq` (`oonvDqnDc_DQeaC7upUTBw==`) | `oejpnpkomjknngkoppafigbbnkhiclah` | `113c6a7b-1968-4d32-8b1a-64e3e7203862` | Sugeneruoti `easy-scraper/easy-scraper.zip` (`v1.1.1`) ir ikelti **Package -> Upload new package** i CWS ir Edge -> **Submit / Publish**. |
| `lead-extractor` | `1.0.1` | `lead-extractor-pro` (`v6GdedvLfG2IGyvfyx43NQ==`) | `pejfcfdcamfmmgmcmiogklcehbfdfdmc` | `c557144c-7b24-4cd8-aa81-02bb0811c3cc` (`0RDCKF0HBH09`) | Patikrinti CWS ir Edge `v1.0.0` perziuros busena. Jei perziura jau baigta (`Published` / `Live`), ikelti `lead-extractor/lead-extractor.zip` (`v1.0.1`). **Pastaba:** kol `v1.0.0` dar `Pending review` / `In review`, parduotuves naujo paketo ikelti neleidzia - tokiu atveju praleisk iki patvirtinimo ir tesk su B grupe. |

### B grupe - 4 nauji pletiniai pilnam publikavimui (Gist -> Gumroad -> `popup.js` -> `.zip` -> CWS -> Edge)

| Eile | Aplankas | Pletinio pavadinimas (`manifest.json`) | Variklio failas | Gumroad Permalink (`EUR 9.99`) | Aprasu ir Search Terms saltinis |
|:---|:---|:---|:---|:---|:---|
| 1 | `catalog-exporter` | `Catalog & Price Exporter` | `catalog-engine.js` | `catalog-exporter-pro` | `catalog-exporter/README.md` (1-8 sk.) |
| 2 | `property-exporter` | `Property Exporter` | `property-engine.js` | `property-exporter-pro` | `property-exporter/README.md` (1-8 sk.) |
| 3 | `review-exporter` | `Review Exporter` | `review-engine.js` | `review-exporter-pro` | `review-exporter/README.md` (1-8 sk.) |
| 4 | `order-exporter` | `Order & Invoice Exporter` | `order-engine.js` | `order-exporter-pro` | `order-exporter/README.md` (1-8 sk.) |

---

## 2. Pasiruosimas, automatine patikra ir saugus komerciniu svetainiu testas

1. Atsinaujink repozitorija ir patikrink busena:
   ```bash
   git pull
   node scripts/release-prep.mjs
   ```
   Kai reikia tik audito, pridėk `--check-only`. Pakavimo variantai ir vietinio ZIP tikrintuvo reikalavimai nurodyti [`AGENTS.md`](./AGENTS.md) 2.5 skiltyje.

2. Prasuk automatinius testus ir offline komerciniu maketu patikra (0 isorinio tinklo uzklausu):
   ```bash
   node tests/e2e/safe-commercial-test.mjs --archetypes
   ```

3. Jei maketo neužtenka, pakartok scenarijų su leistina vietine puslapio kopija pagal [`TESTING_GUIDE.md`](./TESTING_GUIDE.md) 3 skiltį. Gyvi komerciniai puslapiai nėra leidimo testų dalis.

4. Paleisk dedikuota Chrome profili publikavimui per CDP (`~/.auto-capital-browser-profile`, port `9222`, zr. `AGENTS.md` 9.1):
   ```bash
   google-chrome --user-data-dir="$HOME/.auto-capital-browser-profile" --profile-directory=Default \
     --remote-debugging-port=9222 --remote-allow-origins=* --no-first-run --window-size=1400,1000 &
   curl -s http://127.0.0.1:9222/json/version
   ```
   Jei kuriame nors portale (GitHub, Gumroad, Google CWS, Microsoft Partner Center) sesija pasibaigusi ar praso 2FA/MFA, aktyvuok langa ir paprasyk vartotojo prisijungti.

---

## 3. A grupes atnaujinimas (`easy-scraper v1.1.1` ir `lead-extractor v1.0.1`)

1. Isitikink, kad archyvai perrinkti su naujais pakeitimais:
   ```bash
   node scripts/release-prep.mjs easy-scraper lead-extractor
   ```
2. **`easy-scraper` (`v1.1.1`):**
   - **CWS:** atidaryk `https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53/oejpnpkomjknngkoppafigbbnkhiclah/edit/package` -> **Upload new package** -> ikelk `easy-scraper/easy-scraper.zip` -> **Save draft** -> **Submit for review** (su varnele *Publish automatically after it has passed review*).
   - **Edge:** atidaryk `https://partner.microsoft.com/en-us/dashboard/microsoftedge/113c6a7b-1968-4d32-8b1a-64e3e7203862/packages` -> ikelk `easy-scraper/easy-scraper.zip` per `Browse your files` (`filechooser`) -> palauk `verified` -> `Continue` -> `Submission` (`#testerInfoNo`) -> **Publish**.
3. **`lead-extractor` (`v1.0.1`):**
   - Patikrink CWS (`pejfcfdcamfmmgmcmiogklcehbfdfdmc`) ir Edge (`c557144c-7b24-4cd8-aa81-02bb0811c3cc`).
   - Jei `v1.0.0` jau publikuotas (`Published` / `Live`), lygiai taip pat ikelk `lead-extractor/lead-extractor.zip` (`v1.0.1`). Jei dar `Pending review` / `In review`, uzfiksuok tai ataskaitoje ir eik prie B grupes.

---

## 4. B grupes registravimo ciklas (kartoti kiekvienam is 4 nauju pletiniu)

Vykdyk nuosekliai po viena pletini (`<slug>` is `catalog-exporter`, `property-exporter`, `review-exporter`, `order-exporter`). Pries kurdamas nauja irasa visada pasitikrink CWS DevConsole, Edge Partner Center ir Gumroad Products sarasa, kad nesukurtum dublikato, jei ankstesne sesija jau dali zingsniu atliko.

### 1 zingsnis. Viesas Privacy Policy GitHub Gist
1. Atsidaryk `https://gist.github.com/` ir sukurk **Public** Gist:
   - **Filename:** `PRIVACY_POLICY.md`
   - **Content:** tikslus tekstas is `<slug>/README.md` **6 skilties** (`# Privacy Policy for ...`).
2. Patikrink per `curl -sL <raw_gist_url>`, kad tekstas atsidaro viesoje nuorodoje, ir issisaugok Gist URL (`https://gist.github.com/4arturas/<gist_id>`).

### 2 zingsnis. Gumroad produktas, `GUMROAD_PRODUCT_ID` irasymas ir gyva licencijos patikra (PRIES pakuojant galutini `.zip`!)
1. Eik i `https://gumroad.com/products` -> **New product**:
   - **Name:** is `<slug>/README.md` **7 skilties** (`<Extension Name> PRO - Lifetime License Key`)
   - **Type:** `Digital product`
   - **Price:** `EUR 9.99` (vienkartinis mokestis)
2. **Product** skirtuke (`<slug>/README.md` **7 skiltis**):
   - **Description:** iklijuok `Gumroad Description` (**NEDEK** virselio paveikslelio i aprasymo redaktoriu!).
   - **Cover:** per `Add cover` -> **Computer files** (`page.waitForEvent('filechooser')`, zr. `AGENTS.md` 9.8) ikelk `<slug>/img/gumroad_cover_1280x720.png`.
   - **Thumbnail:** ikelk `<slug>/img/gumroad_thumbnail_800x800.png`.
   - **Call to action:** `I want this!`
   - **Summary** ir **Additional details (3 eilutes):** is `<slug>/README.md` 7 skilties.
   - **URL / Permalink:** `<slug>-pro` (pvz. `catalog-exporter-pro`).
   - **Pricing:** isjunk `Allow customers to pay what they want` -> **Save and continue**.
3. **Content** skirtuke (KRITISKA):
   - Spausk **`Insert`** -> **`License key`** (kad kiekvienas pirkejas gautu unikalu licencijos rakta).
   - Tiesiai po juo iklijuok 4 eiluciu `Gumroad Content Note` is `<slug>/README.md` 7 skilties -> **Publish and continue**.
   - **Share** skirtuke (PRIVALOMA Gumroad paieskai): skiltyje **Gumroad Discover** pasirink kategorija `Software Development -> Software & Plugins`, ivesk **5 Tags** is `<slug>/README.md` 7 skilties ir spausk **Save changes** (be sio zingsnio `tags_data` lieka tuscias `[]`!).
4. Istrauk tikra **vidini base64 `product.id`** (NE permalink!) is vieso produkto puslapio `data-page` JSON objekto:
   ```bash
   curl -sL https://arturian534.gumroad.com/l/<slug>-pro | python3 -c "import sys,re,html,json; m=re.search(r'data-page=\"([^\"]+)\"', sys.stdin.read()); d=json.loads(html.unescape(m.group(1))); print('PRODUCT_ID=', d['props']['product']['id'])"
   ```
5. Irasyk `GUMROAD_PRODUCT_ID` i `<slug>/popup.js` ir is karto perrink bei patikrink galutini `.zip` viena komanda:
   ```bash
   node scripts/release-prep.mjs <slug> --set-gumroad "<internal_base64_product_id>" --permalink "<slug>-pro"
   ```
   Isitikink, kad isvestyje matai `[READY (PRO+STORE)] <slug> ...` be jokio `WARN`!
6. **Gyva Gumroad API patikra:** patikrink, kad Gumroad endpointas atpazista nauja `product_id` (su netikru raktu grazina HTTP 404 `"That license does not exist for the provided product."`, o ne produkto klaida; jei Gumroad pulte turi testini / sample pirkimo rakta - patikrink `success: true`):
   ```bash
   curl -s -X POST https://api.gumroad.com/v2/licenses/verify \
     -d "product_id=<internal_base64_product_id>" \
     -d "license_key=TEST-CHECK-0000"
   ```
7. Dar karta prasuk to pletinio unit ir MV3 E2E testus, kad isitikintum, jog `popup.js` su realiu `GUMROAD_PRODUCT_ID` veikia idealiai:
   ```bash
   node --test --test-force-exit tests/e2e/<slug>.test.cjs
   node tests/e2e/<slug>.e2e.mjs
   ```

### 3 zingsnis. Google Chrome Web Store
1. DevConsole (`https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53`) -> **+ New item** -> ikelk `<slug>/<slug>.zip`. Issisaugok sugeneruota 32 simboliu CWS Extension ID.
2. **Store listing** (`<slug>/README.md` **3 skiltis**):
   - **Description\*:** iklijuok pilna CWS-saugu aprasa is 3 skilties (jokiu svetimu prekes zenklu!).
   - **Category\*:** `Productivity` -> **`Workflow and planning`** (pasirink tikru peles paspaudimu `page.mouse.click(x, y)` ant vaikines `li` centro, zr. `AGENTS.md` 9.9).
   - **Language\*:** `English`.
   - **Store icon\*:** `<slug>/img/store_icon_128x128.png`.
   - **Screenshots\*:** `<slug>/img/store_screenshot_1_1280x800.png` ir `<slug>/img/store_screenshot_2_1280x800.png`.
   - **Small promo tile:** `<slug>/img/small_promo_440x280.png`.
   - **Marquee promo tile:** `<slug>/img/marquee_promo_1400x560.png`.
3. **Privacy practices** (`<slug>/README.md` **4 skiltis**):
   - Uzpildyk `Single purpose` + 3 leidimu paaiskinimus (`activeTab`, `scripting`, `storage`).
   - **Privacy policy URL\*:** `1 zingsnio` Gist URL.
   - Duomenų kategorijas ir patvirtinimus užpildyk pagal [`AGENTS.md`](./AGENTS.md) 3.3 skiltį, įvertinęs pasirenkamą Gumroad patikrą.
   - Remote code (jei rodomas): `No, I am not using remote code`.
4. **Save draft** -> **Submit for review** (su varnele *Publish automatically after it has passed review*). Patikrink, kad virsuje raso `Status: Pending review`.

### 4 zingsnis. Microsoft Edge Add-ons
1. Partner Center (`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`) -> **+ Create new extension**.
2. **Packages:** spausk **`Browse your files`** ir per `page.waitForEvent('filechooser')` ikelk `<slug>/<slug>.zip`, palauk `Your current package has been verified` -> `Continue`.
3. **Availability:** `Public` (visos rinkos).
4. **Properties:** Category = `Productivity`, Website/Support tusti, Mature = `false` -> `Save & Continue`.
5. **Privacy:** naudok `<slug>/README.md` 4 skilties leidimų paaiškinimus, Gist URL ir užpildyk duomenų deklaraciją pagal [`AGENTS.md`](./AGENTS.md) 4.3 skiltį -> **Save & Continue**.
6. **Store listings** (`Edit details`):
   - **Description:** is `<slug>/README.md` 3 skilties.
   - **Search terms (SAUGIKLIS NUO 1-OJO RAKTAZODZIO PRAPUOLIMO):** paspausk `input#last-search-item`, palauk ~300 ms kol Angular forma aktyvuos fokusa, ir ivesk visas 7 frazes is `<slug>/README.md` **5 skilties** po viena su `Enter`. Pries spausdamas `Save draft` **privalomai patikrink DOM'e, kad matomi visi 7 sukurti paieskos lustai (chips)** (ypac pirmoji fraze!).
   - **Assets (visi 5 failai!):** Extension logo (`<slug>/img/store_icon_128x128.png`), Small promo (`<slug>/img/small_promo_440x280.png`), Large promotion tile (`<slug>/img/marquee_promo_1400x560.png`) + 2 Screenshots (`<slug>/img/store_screenshot_1_1280x800.png`, `<slug>/img/store_screenshot_2_1280x800.png`). Surask kiekviena `<input type="file">` pagal tevinio bloko matmenu teksta (`300 x 300`, `440 x 280`, `1400 x 560`, `1280 x 800`), nes ikelus faila input indeksai pasislenka.
7. **Submit:** pasirink `#testerInfoNo` ir spausk **Publish** -> patikrink `.../packages/dashboard`, kad statusas yra `In review`. Issisaugok Edge Product ID ir Store ID.

### 5 zingsnis. Privaloma gyva patikra be prisijungimo (po publikavimo / patvirtinimo)
Niekada nelaikyk publikavimo pilnai uzbaigtu vien pagal portalo UI mygtuka - patikrink realiai platinamus metaduomenis ir CRX paketus:
1. **Edge viesa API patikra:** `curl -s "https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/<edgeCrxId>?hl=en-US&gl=US"` -> isitikink, kad kableliais atskirta eilute `searchKeywords` turi visas **7/7** frazes (iskaitant 1-aja!), `screenshots` turi 2 elementus, o `largePromotionImage.uri` nera tuscias.
2. **Gumroad viesa patikra:** `curl -sL https://arturian534.gumroad.com/` -> isitikink, kad visi 6 produktai turi po **5 `tags_data` zymas**, `price_cents === 999`, `is_licensed === true`, ir profilyje nera pasalinio nemokamo produkto.
3. **CRX binaro patikra:** atsisiusk gyva CWS/Edge CRX, isskleisk `popup.js` ir patikrink, kad `GUMROAD_PRODUCT_ID` ir `CHECKOUT_URL` (`?wanted=true`) sutampa su Gumroad produktu.

---

## 5. Repozitorijos atnaujinimas ir `git push`

1. Kiekvienam uzregistruotam pletiniui irasyk gautus ID (CWS ID, Edge Product/Store ID, Gumroad permalink + `GUMROAD_PRODUCT_ID`, Gist URL) i `<slug>/README.md` virsu (`## 0. Publikavimo busena ir ID`) bei i `AGENTS.md` 1 skilties pletiniu matrica.
2. Patikrink repo higiena:
   ```bash
   node scripts/release-prep.mjs --check-only
   git status --short
   ```
   *(Isitikink, kad i Git nepatenka `*.zip`, `node_modules/`, `tests/fixtures/commercial/` ar laikini failai!)*
3. Sukomitink pakeitimus (`popup.js`, `README.md`, `AGENTS.md`) ir nusiuntes patikrink:
   ```bash
   git push origin master
   git status --short && git log -1 --format='%h %an <%ae> %s'
   ```

---

## Galutines publikavimo ataskaitos sablonas

```text
PUBLIKAVIMO ATASKAITA (auto-capital - 6/6 pletiniai):
- Saugus komerciniu svetainiu ir E2E testai: [PASS / pastabos]
- Atnaujinti esami pletiniai:
  1. easy-scraper v1.1.1: CWS [Pending review] | Edge [In review]
  2. lead-extractor v1.0.1: CWS [Pending review / v1.0.0 dar tikrinamas] | Edge [In review / v1.0.0 dar tikrinamas]
- Naujai publikuoti pletiniai:
  3. catalog-exporter v1.0.0: Gist [URL] | Gumroad [URL, pid=...] | CWS [ID, Pending review] | Edge [ID, In review]
  4. property-exporter v1.0.0: Gist [URL] | Gumroad [URL, pid=...] | CWS [ID, Pending review] | Edge [ID, In review]
  5. review-exporter v1.0.0: Gist [URL] | Gumroad [URL, pid=...] | CWS [ID, Pending review] | Edge [ID, In review]
  6. order-exporter v1.0.0: Gist [URL] | Gumroad [URL, pid=...] | CWS [ID, Pending review] | Edge [ID, In review]
- GitHub commit & push: [commit SHA]
```

---

## 6. Mozilla Firefox Add-ons (AMO)

Sugeneruok **`<slug>/<slug>-firefox.zip`** su `node scripts/release-prep.mjs <slug> --target firefox` ir atlik [rankinę Firefox patikrą](./TESTING_GUIDE.md#5-firefox-patikra-prieš-pateikiant-amo). Sugeneruotas archyvas dar nėra AMO patvirtinimas. Jei yra ankstesnis įrašas, naudok jį ir pakelk `manifest.json` versiją.

### Zingsniai kiekvienam is 6 pletiniu (`https://addons.mozilla.org/developers/addon/submit/distribution`)
1. **Distribution:** pasirink **On this site** -> **Continue**.
2. **Upload Version:** ikelk **`<slug>/<slug>-firefox.zip`** (NE `<slug>.zip`!). Palauk zalio `Validated` patvirtinimo -> **Continue**.
3. **Source Code:** `Do you need to submit source code?` -> **No** (visas JS kodas pakete yra 100 % neminifikuotas vanilla ES2022).
4. **Listing laukai:**
   - **Name:** is `manifest.json` (`<= 45` simboliai).
   - **Summary:** is `manifest.json` `description` (`<= 132` simboliai).
   - **Description:** is `<slug>/README.md` 3 skilties.
   - **Categories (iki 2 is AMO saraso - AMO neturi `Productivity`):** zr. lentele zemiau.
   - **License:** `Custom License` (`Copyright (c) Silent Software. All rights reserved.`).
   - **Privacy Policy:** pazymek varnele ir iklijuok `<slug>/README.md` 6 skilties `PRIVACY_POLICY.md` teksta.
   - **Notes to Reviewer:** nurodyk, kad nemokamas eksportas vyksta lokaliai, o pasirenkama PRO aktyvacija tik po Firefox leidimo siunčia įvestą raktą ir produkto ID į `https://api.gumroad.com/v2/licenses/verify`. Jei reikia PRO patikros, pridėk Gumroad testinį raktą per recenzentui skirtą lauką, ne į Git.
5. **Images & Tags** (po Submit -> *Manage Listing*): ikelk `img/store_screenshot_1_1280x800.png` ir `img/store_screenshot_2_1280x800.png` bei irasyk AMO Search Tags is lenteles:

| Aplankas | Firefox AMO archyvas | Gecko ID | AMO Categories (2) | AMO Tags (5) |
|:---|:---|:---|:---|:---|
| `easy-scraper` | `easy-scraper/easy-scraper-firefox.zip` | `easy-scraper@silentsoftware.dev` | `Web Development`, `Search Tools` | `csv, web scraper, table export, data extraction, spreadsheet` |
| `lead-extractor` | `lead-extractor/lead-extractor-firefox.zip` | `lead-extractor@silentsoftware.dev` | `Search Tools`, `Web Development` | `email extractor, lead generation, contact scraper, csv, sales tools` |
| `catalog-exporter` | `catalog-exporter/catalog-exporter-firefox.zip` | `catalog-exporter@silentsoftware.dev` | `Shopping`, `Web Development` | `price tracker, ecommerce, product catalog, csv export, shopping` |
| `property-exporter` | `property-exporter/property-exporter-firefox.zip` | `property-exporter@silentsoftware.dev` | `Search Tools`, `Shopping` | `real estate, property listings, rental comps, csv export, housing` |
| `review-exporter` | `review-exporter/review-exporter-firefox.zip` | `review-exporter@silentsoftware.dev` | `Shopping`, `Search Tools` | `product reviews, star ratings, customer feedback, csv export, ecommerce` |
| `order-exporter` | `order-exporter/order-exporter-firefox.zip` | `order-exporter@silentsoftware.dev` | `Shopping`, `Download Management` | `order history, invoice export, bookkeeping, vat, csv export` |
