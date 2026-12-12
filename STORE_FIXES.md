# Parduotuvių ir raktažodžių auditas bei taisymo instrukcija (2026-12-12)

Šis failas apibendrina gyvą visų 6 `auto-capital` ("Silent Software") plėtinių patikrą per **Gumroad**, **Google Chrome Web Store (CWS)** ir **Microsoft Edge Add-ons** (įskaitant realiai platinamus CRX paketus, raktažodžius, paveikslėlius ir parduotuvių API).

Instrukcija pritaikyta tiek kūrėjui rankiniu būdu, tiek bet kuriam DI agentui / harness'ui, veikiančiam kompiuteryje su prisijungta asmenine Chrome/Edge sesija (`~/.auto-capital-browser-profile`).

### Greitas promptas DI agentui (paleidus namų / publikavimo kompiuteryje)
```text
Perskaityk AGENTS.md (0, 4B ir 9.13 skiltis), STORE_FIXES.md bei PUBLISH_GUIDE.md (6 skiltį).
0) Pirmiausia namų kompiuteryje atsinaujink repozitoriją ir lokaliai sugeneruok visus 12 paketų (*.zip į GitHub nekeliami dėl .gitignore): git pull && node scripts/release-prep.mjs
Prisijunk prie esamos ~/.auto-capital-browser-profile CDP sesijos (127.0.0.1:9222) ir nuosekliai atlik visus darbus, kurių negalima atlikti iš darbinio kompiuterio be asmeninių parduotuvių paskyrų:
1) Microsoft Edge Partner Center (3 skiltis): pridėk trūkstamą 1-ąjį raktažodį (patikrink, kad DOM'e yra visi 7 lustai prieš Save draft!) ir trūkstamus Large promotion tile (1400x560) failus, taip pat patikrink Order & Invoice Exporter kai baigsis In review.
2) Gumroad Share -> Gumroad Discover (4 skiltis): visiems 6 produktams nustatyk Category ir suvesk po 5 Tags, bei paslėpk pašalinį produktą oovusf iš profilio.
3) Mozilla Firefox Add-ons / AMO (5B skiltis): prieš įkeliant paketus patikrink Firefox sutikimą, PRO aktyvaciją ir eksportą pagal TESTING_GUIDE.md.
4) Chrome Web Store (5A skiltis): patikrink ar jau padidintas >3 plėtinių limitas ir ar catalog-exporter v1.0.0 jau patvirtintas (jei taip - pateik likusius plėtinius ir išleisk catalog-exporter v1.0.1).
5) Atlik 6 skilties automatinę viešų API patikrą, įrašyk gautus CWS / AMO nuorodų ID į STORE_FIXES.md / AGENTS.md / <slug>/README.md ir supušink į GitHub.
```

---

## 1. Gyva publikavimo būsena (patikrinta 2026-12-12)

> Paskutinį kartą patvirtinta `node scripts/store-audit.mjs` (žr. 6 skiltį). **2026-12-12 (vakaras) atlikta su prisijungusia naršykle:** Edge `catalog-exporter`, `property-exporter` ir `review-exporter` listingai sutaisyti ir pateikti (`In review`), Gumroad 6 produktams įrašyta kategorija `Software Development > Software & Plugins` ir po 5 žymas. CWS vis dar `3/3` limitas, `Request increase` blokuoja 24 val. riba.

| Plėtinys | Gumroad (`EUR 9.99`) | Chrome Web Store | Microsoft Edge Add-ons | Rastos spragos (ką pataisyti) |
|:---|:---|:---|:---|:---|
| **Easy Scraper** (`v1.1.1`) | `Live` (`/l/unptmq`, ID `oonvDqnDc_DQeaC7upUTBw==`) | `v1.1.1 Published - public` (`oejpnpkomjknngkoppafigbbnkhiclah`) | `v1.1.1 Live` (`0RDCKF5GM20F`, 7/7 raktažodžiai, 2 screenshot + Large promo) | Gumroad: trūksta Discover kategorijos ir 5 žymų (`tags`). |
| **Lead Extractor** (`v1.0.1`) | `Live` (`/l/lead-extractor-pro`, ID `v6GdedvLfG2IGyvfyx43NQ==`) | `v1.0.1 Published - public` (`pejfcfdcamfmmgmcmiogklcehbfdfdmc`) | `v1.0.1 Live` (`0RDCKF0HBH09`, 7/7 raktažodžiai, 2 screenshot + Large promo) | Gumroad: trūksta Discover kategorijos ir 5 žymų (`tags`). |
| **Catalog & Price Exporter** (`v1.0.0`) | `Live` (`/l/catalog-exporter-pro`, ID `d4TaZvW7ywyhpoOoCJ-rJg==`) | `v1.0.0 Pending review` (`anmljpcfflphldcbjclohajmmpgbiimm`) | `v1.0.0 Live` + **listing `In review`** (`0RDCKD93Z0WN`, raktažodis `product catalog exporter` pridėtas 2026-12-12) | **Gumroad:** kategorija + 5 žymos įrašytos. **Kodas:** po CWS patvirtinimo išleisti `v1.0.1` (URL case pataisa). |
| **Property Exporter** (`v1.0.0`) | `Live` (`/l/property-exporter-pro`, ID `I1j5QviaVHPxCXEbuA0kqw==`) | `v1.0.0 Draft` (`kkmcmbbfgppkfnjhaejdammfagijfdog`, laukia >3 limito) | `v1.0.0 Live` + **listing `In review`** (`0RDCKF2SS9LM`, `real estate exporter` + Large promo įkelti 2026-12-12) | **Gumroad:** kategorija + 5 žymos įrašytos. **CWS:** `Submit for review` neaktyvus dėl `3/3` limito. |
| **Review Exporter** (`v1.0.0`) | `Live` (`/l/review-exporter-pro`, ID `P0doLp32ffr9BLihwozizw==`) | Neįkeltas (laukia >3 limito) | `v1.0.0 Live` + **listing `In review`** (`0RDCK9WMDVTS`, `product review exporter` + Large promo įkelti 2026-12-12) | **Gumroad:** kategorija + 5 žymos įrašytos. **CWS:** įkelti pakėlus limitą. |
| **Order & Invoice Exporter** (`v1.0.0`) | `Live` (`/l/order-exporter-pro`, ID `7CFbGQB_lHEadDKx9zBZyQ==`) | Neįkeltas (laukia >3 limito) | `v1.0.0 In review` (`0RDCKBVVQJ01`, Partner ID `de81ceee-4da8-482f-8477-b13c2d2f91fe`) | **Edge:** pasibaigus `In review`, patikrinti ar nedingo 1-as raktažodis `order history exporter` ir `marquee_promo_1400x560.png`. **Gumroad:** kategorija + 5 žymos įrašytos. **CWS:** įkelti pakėlus limitą. |

---

## 2. Kaip raktažodžiai veikia visose 3 platformose

1. **Microsoft Edge Partner Center (`Store listings -> Search terms`):** turi atskirą raktažodžių lauką (iki **7 frazių**, `<= 30` simbolių frazėje, `<= 21` žodis iš viso). **Čia radome realią klaidą:** 3 naujai patvirtintuose plėtiniuose (`Catalog`, `Property`, `Review`) automatizacijos metu pirmasis svarbiausias raktažodis neįsirašė (liko 6 iš 7).
2. **Gumroad (`Share -> Gumroad Discover`):** produkto `Product` ir `Content` skirtukuose raktažodžių nėra - jie pildomi **`Share`** skirtuko apačioje (**Category** + iki **5 Tags**). Dabar visų 6 produktų `tags_data = []`, todėl Gumroad vidinėje paieškoje (`gumroad.com/discover`) produktai nerodomi.
3. **Google Chrome Web Store (`DevConsole`):** atskiro raktažodžių (`keywords`/`tags`) lauko CWS platformoje **apskritai nėra**. CWS paieška indeksuoja tik `manifest.json` `name` + `description` ir `Store listing` pilną `Description` tekstą (už dirbtinį raktažodžių ar prekės ženklų sąrašą apraše CWS atmeta su `Spam and placement - Excessive keywords`). Esami CWS aprašai parinkti teisingai.

---

## 3. Žingsnis po žingsnio: ką pataisyti Microsoft Edge Partner Center

Atidaryk Partner Center su asmenine Microsoft paskyra:
`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`

> **Pastaba automatizacijai (patikrinta 2026-12-12):** `Enter` šioje formoje **neveikia**. Įrašyk frazę į `input#last-search-item`, palauk ~1,5 s, tada spausk nuorodą **`Add Term`**. Tik po to lustas atsiranda ir lauke atsiranda naujas tuščias laukas. Prieš `Save draft` patikrink, kad `input[placeholder="Enter a search term"]` su reikšmėmis yra lygiai 7.
>
> `Save draft`, `Close` ir `Publish` yra ne `<button>`, o `span` tekstai custom elementuose (`v6_he-button`). Spausk juos per `span` tekstą, o `Publish` (submission lange) — realiu pelės kliku į `v6_he-button` centrą.
>
> Jei po `Save draft` puslapio URL praranda produkto ID (lieka `.../microsoftedge/`), atidaryk naują skirtuką su pilnu `.../listings` URL ir tęsk ten.

### 3.1. Catalog & Price Exporter (pridėti 1 raktažodį)
1. Atidaryk: `https://partner.microsoft.com/en-us/dashboard/microsoftedge/56a939d6-8462-4c87-b200-439397bacb17/listings` -> **Edit details**.
2. Skiltyje **Search terms** dabar yra 6 frazės (`price scraper csv`, `ecommerce products excel`, `store catalog to csv`, `sku price extractor`, `competitor price tool`, `inventory export`). Pridėk trūkstamą 7-ąją frazę (3 žodžiai, 24 simb. -> iš viso bus 7 frazės ir lygiai 21 žodis):
   - `product catalog exporter`
3. Spausk **Save draft** -> **Close** -> viršuje **Publish** (`#testerInfoNo` -> **Publish**).

### 3.2. Property Exporter (pridėti 1 raktažodį + Large promo tile)
1. Atidaryk: `https://partner.microsoft.com/en-us/dashboard/microsoftedge/4b0f7c37-0c84-4bcb-9f35-32a3be8cfb71/listings` -> **Edit details**.
2. Skiltyje **Search terms** pridėk trūkstamą 7-ąją frazę (3 žodžiai, 20 simb. -> iš viso 7 frazės, 20 žodžių):
   - `real estate exporter`
3. Skiltyje **Large promotion tile (1400 x 560)** įkelk failą:
   - `property-exporter/img/marquee_promo_1400x560.png`
4. Spausk **Save draft** -> **Close** -> viršuje **Publish** (`#testerInfoNo` -> **Publish**).

### 3.3. Review Exporter (pridėti 1 raktažodį + Large promo tile)
1. Atidaryk: `https://partner.microsoft.com/en-us/dashboard/microsoftedge/7e333806-8077-4cc7-b268-c0233f2e6a76/listings` -> **Edit details**.
2. Skiltyje **Search terms** pridėk trūkstamą 7-ąją frazę (3 žodžiai, 23 simb. -> iš viso 7 frazės, 19 žodžių):
   - `product review exporter`
3. Skiltyje **Large promotion tile (1400 x 560)** įkelk failą:
   - `review-exporter/img/marquee_promo_1400x560.png`
4. Spausk **Save draft** -> **Close** -> viršuje **Publish** (`#testerInfoNo` -> **Publish**).

### 3.4. Order & Invoice Exporter (kai pasibaigs dabartinis `In review`)
1. Kol paketas yra `In review`, Partner Center blokuoja listing `Publish`. Kai statusas taps `Live`, atidaryk:
   `https://partner.microsoft.com/en-us/dashboard/microsoftedge/de81ceee-4da8-482f-8477-b13c2d2f91fe/listings` -> **Edit details**.
2. Patikrink, ar **Search terms** sąraše yra visos 7 frazės (ypač pirmoji):
   - `order history exporter`
   - `invoices to csv`
   - `billing history excel`
   - `receipt table scraper`
   - `purchase export tool`
   - `accounting order csv`
   - `expense ledger`
3. Patikrink, ar įkeltas **Large promotion tile (1400 x 560)**:
   - `order-exporter/img/marquee_promo_1400x560.png`
4. Jei trūko - pridėk, spausk **Save draft** -> **Close** -> **Publish**.

---

## 4. Žingsnis po žingsnio: ką pataisyti Gumroad (Discover raktažodžiai + profilio švara)

Visi 6 Gumroad produktai techniškai veikia tvarkingai (`EUR 9.99`, `is_licensed: true`, `?wanted=true` veda tiesiai į `Checkout/Show`, `GUMROAD_PRODUCT_ID` visuose 6 `popup.js` sutampa 100 %, viršeliai ir miniatiūros įkelti). **2026-12-12 užpildyta:** visiems 6 produktams `Share` skirtuke nustatyta kategorija `Software Development > Software & Plugins` ir po 5 žymas.

**Nauja Gumroad tvarka (2026-12):**
- `Category` ir `Tags` laukai yra `Share` skirtuke, bet Discover sąrašas įjungiamas tik kai produktas turi bent 1 pardavimą, o paskyra — `$100` balansą. Kol to nėra, Gumroad rodo tik įspėjimą, tačiau kategoriją ir žymas išsaugoti leidžia.
- Viešas produkto ir profilio `data-page` JSON **neberodo jokių `tags` laukų**, todėl žymų nebeįmanoma patikrinti be logino. `scripts/store-audit.mjs` nuo šiol žymes tikrina tik tada, kai laukas yra.
- Žymos: 2–20 simbolių, iki 10 vienam produktui. Darbo eiga: atidaryk `https://gumroad.com/products/<permalink>/edit/share`, pasirink kategoriją per pirmą `input[role=combobox]`, tada įvesk žymą į `input[role=combobox][maxlength="20"]` ir spausk `Enter`, galiausiai `Save changes`.

### 4.1. Užpildyk Category ir 5 Tags kiekvienam produktui (`Share` skirtukas)

Kiekvienam produktui atidaryk nurodytą `Share` nuorodą, skiltyje **Gumroad Discover** pasirink kategoriją **`Software Development -> Software & Plugins`** (arba artimiausią `Software Development` subkategoriją), įrašyk 5 žymas (**Tags**) ir spausk **Save changes**:

1. **Easy Scraper PRO** (`https://gumroad.com/products/unptmq/edit/share`):
   - Tags: `chrome extension`, `web scraper`, `table to csv`, `data extraction`, `excel export`
2. **Lead Extractor PRO** (`https://gumroad.com/products/xsdcnd/edit/share`):
   - Tags: `chrome extension`, `lead generation`, `email extractor`, `contact scraper`, `b2b sales`
3. **Catalog & Price Exporter PRO** (`https://gumroad.com/products/bizboq/edit/share`):
   - Tags: `chrome extension`, `price scraper`, `ecommerce tools`, `product catalog`, `competitor research`
4. **Property Exporter PRO** (`https://gumroad.com/products/jzffq/edit/share`):
   - Tags: `chrome extension`, `real estate`, `property comps`, `rental analysis`, `csv exporter`
5. **Review Exporter PRO** (`https://gumroad.com/products/gebdu/edit/share`):
   - Tags: `chrome extension`, `review scraper`, `product research`, `customer feedback`, `sentiment analysis`
6. **Order & Invoice Exporter PRO** (`https://gumroad.com/products/hildeq/edit/share`):
   - Tags: `chrome extension`, `invoice exporter`, `order history`, `bookkeeping`, `expense tracking`

*(Pastaba: Easy Scraper permalink `unptmq` nekeisk į kitą, nes publikuoti CWS ir Edge `v1.1.1` paketai nukreipia pirkėjus į `/l/unptmq?wanted=true`.)*

### 4.2. Paslėpk seną pašalinį produktą iš `Silent Software` vitrinos
- Dabar viešame profilyje `https://arturian534.gumroad.com/` šalia 6 verslo plėtinių rodomas 7-as nemokamas produktas **"The 50/30/20 Rule Cheat Sheet"** (`oovusf`, `$0+`).
- Atidaryk `https://gumroad.com/products/oovusf/edit/share` (arba `https://gumroad.com/profile`), nuimk varnelę nuo **Display on profile** (arba spausk **Unpublish**, jei nebereikalingas) ir išsaugok.

---

## 5A. Žingsnis po žingsnio: Google Chrome Web Store (likusių 3 plėtinių pateikimas + `catalog-exporter v1.0.1`)

1. **Kai Google padidins 3 plėtinių limitą** (`https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53`):
   - **Property Exporter** (`kkmcmbbfgppkfnjhaejdammfagijfdog`): viskas jau užpildyta `Draft` būsenoje -> atidaryk `edit/listing` ir spausk **Submit for review**.
   - **Review Exporter**: spausk **+ New item**, įkelk `review-exporter/review-exporter.zip` (sugeneruok per `node scripts/release-prep.mjs review-exporter`), užpildyk `Store listing` + `Privacy practices` iš `review-exporter/README.md` (3-4 sk., Category = `Workflow and planning`, Language = `English`, Gist = `https://gist.github.com/4arturas/8670d5c0932f8f1b08a50baa62505d1e`) -> **Submit for review**.
   - **Order & Invoice Exporter**: spausk **+ New item**, įkelk `order-exporter/order-exporter.zip`, užpildyk `Store listing` + `Privacy practices` iš `order-exporter/README.md` (Gist = `https://gist.github.com/4arturas/372a9dbfdaca4aca3bcfd0165bd0386a`) -> **Submit for review**.
   - Gautus 2 naujus CWS ID įrašyk į `review-exporter/README.md`, `order-exporter/README.md` ir `AGENTS.md`.
2. **`catalog-exporter v1.0.1` sinchronizacija (po to, kai CWS baigs `v1.0.0` peržiūrą):**
   - Dabartinis gyvas Edge `v1.0.0` ir CWS `Pending review` `v1.0.0` paketas dar neturi `1054bdb` kodo pataisos (URL raidžių registro išsaugojimo ir `validCatalogRows` patikros).
   - Kai CWS patvirtins `v1.0.0`, faile `catalog-exporter/manifest.json` pakeisk `"version": "1.0.1"`, paleisk `node scripts/release-prep.mjs catalog-exporter` ir įkelk naują `catalog-exporter.zip` į CWS bei Edge (**Package -> Upload new package**).

---

## 5B. Mozilla Firefox Add-ons (`addons.mozilla.org`)

Prieš įkeldamas kiekvieną paketą atlik [Firefox patikrą](./TESTING_GUIDE.md#5-firefox-patikra-prieš-pateikiant-amo). Tada vadovaukis [`PUBLISH_GUIDE.md`](./PUBLISH_GUIDE.md) 6 skiltimi. Paskelbus įrašyk viešus AMO puslapių URL į `AGENTS.md` ir atitinkamus `<slug>/README.md`.

**Atlikta 2026-12-12:** visi 6 paketai įkelti, validuoti be klaidų (`5 warnings`) ir pateikti — būsena `Awaiting Review`. AMO slapukai:
`easy-scraper-silent-software`, `lead-extractor-silent-software`, `catalog-exporter-pro`, `property-exporter-pro`, `review-exporter-pro`, `order-exporter-silent-software`.

**AMO spąstai:**
- Pirmoji pateikimo sesija reikalauja priimti „Add-on Distribution Agreement“ ir įvesti `Display Name` (`Silent Software`).
- `slug` laukas turi **≤ 30 simbolių**. `<slug>-silent-software` tinka ne visiems, todėl ilgiems (pvz., `catalog-exporter`) naudok `<slug>-pro`.
- `slug` laukas paslėptas (`vis:false`), todėl reikšmę reikia įrašyti per native setterį, ne `page.fill`.
- `source code` klausime rink `No` — kodas 100 % ne minimifikuotas.
- `Edit Product Page` formoje `input[type=file]` nerasta, todėl ekrano nuotraukų ir žymų AMO kol kas įkelti nepavyko.

---

## 6. Privaloma automatinė patikra atlikus pataisymus (be prisijungimo)

Agentas ar kūrėjas, atlikęs 3-5B skilčių pakeitimus, privalo paleisti šią patikrą ir įsitikinti, kad vieši parduotuvių API grąžina tikslius skaičius:

```bash
node scripts/store-audit.mjs           # žmogui skaitoma ataskaita, EXIT=1 jei bent vienas FAIL
node scripts/store-audit.mjs --json    # ta pati ataskaita mašininiu formatu
```

Skriptas išveda kiekvieno įrašo būseną (`PASS` / `WARN` / `FAIL`), todėl ilgos `node -e` eilutės kopijuoti nebereikia. `WARN` reiškia „įrašo dar nėra viešai“ (pvz. Edge `In review`) ir EXIT kodo nekeičia; `FAIL` reiškia „įrašas viešas, bet metaduomenys neteisingi“ ir visada duoda `EXIT=1`.

Ką skriptas tikrina:
- **Edge API:** `searchKeywords` yra kableliais atskirta eilutė (turi būti lygiai 7 frazės, įskaitant pirmąją), `screenshots` turi 2 elementus, o didysis baneris grąžinamas lauke `largePromotionImage.uri`. Po Edge listing `Publish` atnaujinimas viešame API pasirodo išėjus iš `In review`.
- **Gumroad profilis:** nuo 2026-12 produktai skelbiami `props.sections[].search_results.products`, o nebe `props.products`. Todėl senoji `node -e` patikra tylėdavo (spausdindavo nieko) ir atrodydavo sėkminga. Skriptas perskaito abi formas ir meta klaidą, jei profilyje nėra nė vieno produkto.

**Tikslinis rezultatas:**
- Visi 6 Edge plėtiniai: `keywords: 7`, `largePromo: true`, 2 screenshot'ai (po listing `In review` pabaigos).
- Visi 6 Gumroad produktai: `price_cents: 999`, o pašalinio `oovusf` produkto viešame profilyje nebėra. Žymos ir kategorija tikrinamos rankiniu būdu `Share` skirtuke, nes viešas API jų neberodo.
- Visi 6 Firefox AMO plėtiniai (`https://addons.mozilla.org/api/v5/addons/addon/<slug>@silentsoftware.dev/` po patvirtinimo): HTTP `200`.

**2026-12-12 automatinio audito rezultatas (be logino, po pataisymų):** Edge `easy-scraper` ir `lead-extractor` — `PASS`. `catalog-exporter`, `property-exporter` ir `review-exporter` listingai pateikti, todėl Edge API dar rodo senus duomenis (`6/7`, be `largePromo`) tol, kol pasibaigs `In review`. `order-exporter` — `WARN` (`HTTP 404`, dar `In review`). Gumroad: visi 6 produktai `999c` ir `PASS`; `oovusf` vis dar rodomas profilyje (Gumroad nebeturi `Unpublish` — liko tik `Archive` produkto meniu, todėl sprendimą turi priimti savininkas).

**CWS būsena 2026-12-12:** `3/3 extension limit`. `Property Exporter` juodraštis užpildytas, bet `Submit for review` neaktyvus. `Request increase` grąžina „You or another member of your publisher account submitted a request within the last 24 hours“ — bandyti dar kartą praėjus 24 val. nuo paskutinės užklausos.

---

## 7. Atviros problemos (2026-12-12)

Ši lentelė — vienas sąrašas visko, kas liko nepadaryta po Edge, Gumroad ir AMO pataisymų. Kiekviena eilutė turi priežastį ir kitą konkretų žingsnį.

| # | Problema | Kodėl taip yra | Ką daryti toliau | Būsena |
|:--|:---|:---|:---|:---|
| 1 | **CWS `3/3` limitas** — `Submit for review` neaktyvus | Google leidžia 3 publikuotus plėtinius. `Request increase` priima vieną užklausą per 24 val., o ankstesnė užklausa dar galioja | Palaukti 24 val. nuo paskutinės užklausos, tada `Property Exporter` → `Why can't I submit?` → `Request increase`. Padidinus limitą pateikti `Property Exporter`, `Review Exporter`, `Order & Invoice Exporter` | Blokuoja laikas |
| 2 | **CWS `Catalog & Price Exporter v1.0.0`** vis dar `Pending review` | Google peržiūra nebaigta | Kai patvirtins, išleisti `v1.0.1` (URL raidžių registro pataisa) ir įkelti į CWS bei Edge | Laukiama Google |
| 3 | **Edge `catalog-exporter`, `property-exporter`, `review-exporter`** rodo `6/7` raktažodžių ir trūkstamą banerį | Viešas Edge API atsinaujina tik pasibaigus `In review`; listingai jau sutaisyti ir pateikti | Nieko nekeisti. Po peržiūros paleisti `node scripts/store-audit.mjs` ir patvirtinti `7/7` + `largePromo: true` | Laukiama Microsoft |
| 4 | **Edge `order-exporter` v1.0.0 `In review`** | Paketas pateiktas 2026-12-11 | Po patvirtinimo patikrinti 7 raktažodžius ir `marquee_promo_1400x560.png` | Laukiama Microsoft |
| 5 | **`oovusf` („The 50/30/20 Rule Cheat Sheet“) vis dar rodomas Gumroad profilyje** | Gumroad pašalino `Unpublish`. Produkto meniu liko tik `Duplicate`, `Archive`, `Report piracy`, `Delete permanently` | Savininkas turi pasirinkti: `Archive` (grįžtama) arba palikti. `Delete` nenaudoti be aiškaus sutikimo | Reikia savininko sprendimo |
| 6 | **Gumroad Discover neįjungtas** nė vienam produktui | Discover reikalauja bent 1 pardavimo ir `$100` balanso. Kategorija ir 5 žymos jau įrašytos | Parduoti pirmą licenciją; tada Discover įsijungs automatiškai | Laukiama pirmo pardavimo |
| 7 | **Gumroad žymų neįmanoma patikrinti be logino** | Viešas `data-page` JSON neberodo `tags` laukų | Patikrinti `Share` skirtuke rankiniu būdu. Automatinis auditas žymes tikrina tik jei laukas yra | Ribojimas žinomas |
| 8 | **AMO: ekrano nuotraukos ir žymos neįkeltos** | AMO `Edit Product Page` formoje nėra `input[type=file]`; failo pasirinkimo valdiklio rasti nepavyko | Įkelti `img/store_screenshot_1_1280x800.png` ir `img/store_screenshot_2_1280x800.png` per AMO svetainę rankiniu būdu, po to įrašyti 5 žymas iš `PUBLISH_GUIDE.md` 6 skilties lentelės | Nepavyko automatizuoti |
| 9 | **AMO API grąžina `HTTP 401`** visiems 6 plėtiniams | Visi įrašai `Awaiting Review`, todėl viešos API nėra | Nieko nekeisti. Auditas 401 laiko `WARN`. Po patvirtinimo patikrinti `HTTP 200` | Laukiama Mozilla |
| 10 | **AMO `slug` ilgio riba** pakeitė URL | `slug` turi ≤ 30 simbolių, todėl `catalog-exporter` ir `property-exporter` gavo `-pro` galūnę | Naudoti įrašytus slapukus: `catalog-exporter-pro`, `property-exporter-pro`. Jau įrašyti į `<slug>/README.md` | Išspręsta, bet fiksuota |

**Kaip patikrinti viską vienu metu:**

```bash
node scripts/release-prep.mjs --check-only    # EXIT 0
node --test --test-force-exit "tests/e2e/store-audit.test.cjs"
node scripts/store-audit.mjs                  # EXIT 1, kol yra bent vienas FAIL
```

`EXIT 1` šiuo metu duoda 1, 3, 4 ir 5 eilučių problemos — visos jos arba laukia parduotuvės peržiūros, arba reikalauja savininko sprendimo.
