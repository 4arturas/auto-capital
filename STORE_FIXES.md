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
3) Mozilla Firefox Add-ons / AMO (5B skiltis + PUBLISH_GUIDE.md 6 skiltis): užregistruok nemokamą AMO kūrėjo paskyrą (Non-trader, be 3 plėtinių limito) ir iš karto įkelk visus 6 <slug>/<slug>-firefox.zip paketus.
4) Chrome Web Store (5A skiltis): patikrink ar jau padidintas >3 plėtinių limitas ir ar catalog-exporter v1.0.0 jau patvirtintas (jei taip - pateik likusius plėtinius ir išleisk catalog-exporter v1.0.1).
5) Atlik 6 skilties automatinę viešų API patikrą, įrašyk gautus CWS / AMO nuorodų ID į STORE_FIXES.md / AGENTS.md / <slug>/README.md ir supušink į GitHub.
```

---

## 1. Gyva publikavimo būsena (patikrinta 2026-12-12)

| Plėtinys | Gumroad (`EUR 9.99`) | Chrome Web Store | Microsoft Edge Add-ons | Rastos spragos (ką pataisyti) |
|:---|:---|:---|:---|:---|
| **Easy Scraper** (`v1.1.1`) | `Live` (`/l/unptmq`, ID `oonvDqnDc_DQeaC7upUTBw==`) | `v1.1.1 Published - public` (`oejpnpkomjknngkoppafigbbnkhiclah`) | `v1.1.1 Live` (`0RDCKF5GM20F`, 7/7 raktažodžiai, 2 screenshot + Large promo) | Gumroad: trūksta Discover kategorijos ir 5 žymų (`tags`). |
| **Lead Extractor** (`v1.0.1`) | `Live` (`/l/lead-extractor-pro`, ID `v6GdedvLfG2IGyvfyx43NQ==`) | `v1.0.1 Published - public` (`pejfcfdcamfmmgmcmiogklcehbfdfdmc`) | `v1.0.1 Live` (`0RDCKF0HBH09`, 7/7 raktažodžiai, 2 screenshot + Large promo) | Gumroad: trūksta Discover kategorijos ir 5 žymų (`tags`). |
| **Catalog & Price Exporter** (`v1.0.0`) | `Live` (`/l/catalog-exporter-pro`, ID `d4TaZvW7ywyhpoOoCJ-rJg==`) | `v1.0.0 Pending review` (`anmljpcfflphldcbjclohajmmpgbiimm`) | `v1.0.0 Live` (`0RDCKD93Z0WN`, **6/7 raktažodžiai**, 2 screenshot + Large promo) | **Edge:** prapuolė 1-as raktažodis `product catalog exporter`. **Gumroad:** trūksta 5 tags. **Kodas:** po CWS patvirtinimo išleisti `v1.0.1` (URL case pataisa). |
| **Property Exporter** (`v1.0.0`) | `Live` (`/l/property-exporter-pro`, ID `I1j5QviaVHPxCXEbuA0kqw==`) | `v1.0.0 Draft` (`kkmcmbbfgppkfnjhaejdammfagijfdog`, laukia >3 limito) | `v1.0.0 Live` (`0RDCKF2SS9LM`, **6/7 raktažodžiai**, **nėra Large promo**) | **Edge:** prapuolė 1-as raktažodis `real estate exporter` + neįkeltas `marquee_promo_1400x560.png`. **Gumroad:** trūksta 5 tags. **CWS:** spausti `Submit` pakėlus limitą. |
| **Review Exporter** (`v1.0.0`) | `Live` (`/l/review-exporter-pro`, ID `P0doLp32ffr9BLihwozizw==`) | Neįkeltas (laukia >3 limito) | `v1.0.0 Live` (`0RDCK9WMDVTS`, **6/7 raktažodžiai**, **nėra Large promo**) | **Edge:** prapuolė 1-as raktažodis `product review exporter` + neįkeltas `marquee_promo_1400x560.png`. **Gumroad:** trūksta 5 tags. **CWS:** įkelti pakėlus limitą. |
| **Order & Invoice Exporter** (`v1.0.0`) | `Live` (`/l/order-exporter-pro`, ID `7CFbGQB_lHEadDKx9zBZyQ==`) | Neįkeltas (laukia >3 limito) | `v1.0.0 In review` (`0RDCKBVVQJ01`, Partner ID `de81ceee-4da8-482f-8477-b13c2d2f91fe`) | **Edge:** pasibaigus `In review`, patikrinti ar nedingo 1-as raktažodis `order history exporter` ir `marquee_promo_1400x560.png`. **Gumroad:** trūksta 5 tags. **CWS:** įkelti pakėlus limitą. |

---

## 2. Kaip raktažodžiai veikia visose 3 platformose

1. **Microsoft Edge Partner Center (`Store listings -> Search terms`):** turi atskirą raktažodžių lauką (iki **7 frazių**, `<= 30` simbolių frazėje, `<= 21` žodis iš viso). **Čia radome realią klaidą:** 3 naujai patvirtintuose plėtiniuose (`Catalog`, `Property`, `Review`) automatizacijos metu pirmasis svarbiausias raktažodis neįsirašė (liko 6 iš 7).
2. **Gumroad (`Share -> Gumroad Discover`):** produkto `Product` ir `Content` skirtukuose raktažodžių nėra - jie pildomi **`Share`** skirtuko apačioje (**Category** + iki **5 Tags**). Dabar visų 6 produktų `tags_data = []`, todėl Gumroad vidinėje paieškoje (`gumroad.com/discover`) produktai nerodomi.
3. **Google Chrome Web Store (`DevConsole`):** atskiro raktažodžių (`keywords`/`tags`) lauko CWS platformoje **apskritai nėra**. CWS paieška indeksuoja tik `manifest.json` `name` + `description` ir `Store listing` pilną `Description` tekstą (už dirbtinį raktažodžių ar prekės ženklų sąrašą apraše CWS atmeta su `Spam and placement - Excessive keywords`). Esami CWS aprašai parinkti teisingai.

---

## 3. Žingsnis po žingsnio: ką pataisyti Microsoft Edge Partner Center

Atidaryk Partner Center su asmenine Microsoft paskyra:
`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`

> **Pastaba automatizacijai:** pildant `input#last-search-item`, po paskutinės frazės `Enter` privaloma patikrinti, kad DOM'e matomi visi **7 sukurti paieškos tagai** prieš spaudžiant `Save draft`.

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

Visi 6 Gumroad produktai techniškai veikia tvarkingai (`EUR 9.99`, `is_licensed: true`, `?wanted=true` veda tiesiai į `Checkout/Show`, `GUMROAD_PRODUCT_ID` visuose 6 `popup.js` sutampa 100 %, viršeliai ir miniatiūros įkelti). Reikia tik užpildyti **Share -> Gumroad Discover** raktažodžius ir paslėpti 1 pašalinį nemokamą produktą.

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

## 5B. Žingsnis po žingsnio: Mozilla Firefox Add-ons (`addons.mozilla.org` - visi 6 plėtiniai iškart, be limito)

Darbiniame kompiuteryje visi 6 plėtiniai jau pritaikyti Firefox naršyklei (`popup.js` su atidėtu `Blob` URL atšaukimu bei `safeLocalGet`/`safeLocalSet`, o `scripts/release-prep.mjs` sugeneruoja AMO reikalavimus atitinkančius `<slug>/<slug>-firefox.zip` paketus), tačiau įkelti į AMO portalą reikia iš namų kompiuterio su asmenine Firefox paskyra:

1. **Sugeneruok paketus namų kompiuteryje** (nes `*.zip` yra `.gitignore` ir į GitHub nekeliami):
   ```bash
   git pull
   node scripts/release-prep.mjs
   ```
2. **Prisijunk prie AMO Developer Hub:** `https://addons.mozilla.org/developers/` (registracija $0, ES DSA skiltyje pasirink `Non-trader`, kad asmeninis adresas ir telefonas nebūtų rodomi viešai; 3 plėtinių limito čia nėra).
3. **Sukelk visus 6 `<slug>/<slug>-firefox.zip` paketus** tiksliai pagal [`PUBLISH_GUIDE.md`](./PUBLISH_GUIDE.md) **6 skilties** lentelę:
   - **Where to Host:** `On this site`.
   - **Upload file:** `<slug>/<slug>-firefox.zip` (ne `<slug>.zip`!).
   - **Do you need to submit source code?:** `No` (100 % neminifikuotas vanilla ES2022).
   - **Categories (iki 2), Tags (5), Description, Privacy Policy ir 2 Screenshots (`1280x800`):** imk iš `PUBLISH_GUIDE.md` 6 skilties ir `<slug>/README.md` 3 bei 6 skilčių.
4. Paskelbus įrašyk viešus `addons.mozilla.org` puslapių URL į `AGENTS.md` ir `<slug>/README.md`.

---

## 6. Privaloma automatinė patikra atlikus pataisymus (be prisijungimo)

Agentas ar kūrėjas, atlikęs 3-5B skilčių pakeitimus, privalo paleisti šią vienos eilutės patikrą ir įsitikinti, kad vieši parduotuvių API grąžina tikslius skaičius (pastaba: Edge API `searchKeywords` yra kableliais atskirta eilutė, o didysis baneris grąžinamas lauke `largePromotionImage.uri`; po Edge listing `Publish` atnaujinimas viešame API pasirodo išėjus iš `In review`):

```bash
node -e "(async()=>{const edge=[['easy-scraper','hdilpjcejfdghgdnlpaknefhgfmikdpk'],['lead-extractor','ahdcbggnondfjpogamnnhmhbmimhcflf'],['catalog-exporter','jheniolgmdfhlopjojihmnamonameaib'],['property-exporter','aoomejnmlpkhgdmlpejlngdbnlkconog'],['review-exporter','ahfokfkdepolgampponklecnndljjplm'],['order-exporter','geomfndbkgkefapbfohbfbjblohcjkpa']];for(const [s,id] of edge){const r=await fetch('https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/'+id+'?hl=en-US&gl=US');if(!r.ok){console.log(s,'Edge HTTP',r.status);continue;}const j=await r.json();const kw=String(j.searchKeywords||'').split(',').map(x=>x.trim()).filter(Boolean);console.log(s,'Edge v'+j.version,'keywords:',kw.length,'first:',kw[0],'largePromo:',Boolean(j.largePromotionImage&&j.largePromotionImage.uri));}const html=await (await fetch('https://arturian534.gumroad.com/')).text();const m=html.match(/data-page="([^"]+)"/);if(m){const d=JSON.parse(m[1].replace(/&quot;/g,'"').replace(/&amp;/g,'&'));for(const p of (d.props?.products||[])){console.log('Gumroad:',p.permalink,'name:',p.name,'tags:',(p.tags_data||[]).length);}}})()"
```

**Tikslinis rezultatas:**
- Visi 6 Edge plėtiniai: `keywords: 7`, `largePromo: true`.
- Visi 6 Gumroad produktai: `tags: 5`, o pašalinio `oovusf` produkto viešame `props.products` sąraše nebėra.
- Visi 6 Firefox AMO plėtiniai (`https://addons.mozilla.org/api/v5/addons/addon/<slug>@silentsoftware.dev/` po patvirtinimo): HTTP `200`.
