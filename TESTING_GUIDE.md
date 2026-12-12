# Testavimo gidas

Visiems šešiems plėtiniams: regresijos, Playwright MV3 scenarijai ir vietiniai komercinio DOM maketai. Firefox leidimui papildomai atlik [rankinę patikrą](#5-firefox-patikra-prieš-pateikiant-amo).

---

## 1. Greita visu testu komandu suvestine

Komandas paleisk iš repozitorijos šaknies su Node.js 24. Jei trūksta priklausomybių, aplanke `tests/e2e` paleisk `npm install` ir `npx playwright install chromium`, tada grįžk į šaknį.

```bash
# 1. Auditas be failų pakeitimų; regresijos (įskaitant abiejų formatų pakavimą)
node scripts/release-prep.mjs --check-only
node --test --test-force-exit "tests/e2e/*.test.cjs"

# 2. Playwright MV3 naršyklės PRO E2E rinkiniai
node tests/e2e/easy-scraper.e2e.mjs
node tests/e2e/lead-extractor.e2e.mjs
node tests/e2e/catalog-exporter.e2e.mjs
node tests/e2e/property-exporter.e2e.mjs
node tests/e2e/review-exporter.e2e.mjs
node tests/e2e/order-exporter.e2e.mjs

# 3. Vietiniai komercinio DOM maketai
node tests/e2e/safe-commercial-test.mjs --archetypes
```

---

## 2. Architektura: „Staged Temp Extension“ wrapperis (`tests/e2e/lib/harness.mjs`)

Produkciniai `manifest.json` failai naudoja tik minimalius parduotuviu leidimus (`["activeTab", "scripting"]` arba `+ "storage"`), neturi `background.service_worker` ir neturi `<all_urls>`. Kad produkcinis kodas liktu **100 % svarus**, `stageExtension()` daro laikina kopija tik `os.tmpdir()` aplanke:
- Sukuria 1 eilutes `__test_sw.js` (`extId` nuskaitymui is `chrome-extension://<id>/__test_sw.js`).
- Laikinoje `manifest.json` kopijoje prideda `tabs` ir `<all_urls>`.
- Laikinoje `popup.js` kopijoje nukreipia `chrome.tabs.query` i paskutini atidaryta `http(s)://` taba.
- Visuose 6 pletiniuose bandomasis raktas `PRO-2026` veikia tik kurejo / isskleistame rezime (`chrome.management.getSelf()?.installType === 'development'`), todel parduotuves `.zip` pakuoteje su irasytu `GUMROAD_PRODUCT_ID` priimami **tik tikri apmoketi Gumroad raktai**.

---

## 3. Vietiniai komercinio DOM testai

### Sintetiniai maketai
```bash
node tests/e2e/safe-commercial-test.mjs --archetypes
```

Maketuose tikrinamos prekių, apgyvendinimo ir NT kortelės, kontaktų katalogai, atsiliepimai, užsakymai ir sąskaitos. Vykdomi produkciniai nuskaitymo varikliai su laikinomis MV3 kopijomis; testuojamo puslapio užklausos už vietinio serverio ribų blokuojamos.

### Vietinė autorizuota puslapio kopija

1. Jei maketas neatkuria klaidos, naudok tik puslapį, kurį leidžiama kopijuoti ir testuoti. Pašalink privačius duomenis ir išsaugok `.html` arba `.mhtml` faile `tests/fixtures/commercial/<slug>/`.
2. Pakartok testą lokaliai:
   ```bash
   node tests/e2e/safe-commercial-test.mjs --replay
   ```

`--capture` ir `--cdp-inspect` nėra leidimo patikros. Naudok juos tik autorizuotame, izoliuotame testavimo profilyje; CDP skaitymas nėra anonimizavimas ir nesuteikia leidimo testuoti svetainės. Pamatęs prieigos patikrą ar CAPTCHA, sustok. Puslapių kopijų į Git netrauk.

---

## 4. Gyvu parduotuviu metaduomenu ir CRX paketu auditas be prisijungimo (Post-Publish Audit)

Bet kuris DI agentas (net ir kompiuteryje be asmeniniu CWS / Edge / Gumroad prisijungimo sesiju) gali ir privalo patikrinti realiai publikuotus pletinius per viesus parduotuviu endpointus. Tam skirta viena komanda (detalės - `STORE_FIXES.md` 6 skiltis):

```bash
node scripts/store-audit.mjs           # PASS / WARN / FAIL ataskaita, EXIT=1 jei bent vienas FAIL
node scripts/store-audit.mjs --json    # ta pati ataskaita mašininiu formatu
```

1. **Microsoft Edge Add-ons raktazodziu (7/7) ir paveiksleliu patikra:**
   - Endpointas: `https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/<edgeCrxId>?hl=en-US&gl=US`
   - Tikrinami laukai: `version`, `searchKeywords` (privalo buti lygiai 7 frazes, patikrinti ar nedingo 1-asis raktazodis!), `screenshots` (2 vnt.), `smallPromoTile` ir `largePromoTile` (`1400x560`).
2. **Gumroad vitrinos, `GUMROAD_PRODUCT_ID` ir `Discover` zymu patikra:**
   - Produkto puslapis `https://arturian534.gumroad.com/l/<permalink>` -> `data-page` JSON: `props.product.id` privalo tiksliai (case-sensitive!) sutapti su `<slug>/popup.js` `GUMROAD_PRODUCT_ID`; `price_cents === 999`; `is_licensed === true`; `covers.length === 1`; `description_html` neturi tureti dubliuoto `<img`.
   - Profilio puslapis `https://arturian534.gumroad.com/` -> `data-page` JSON: kiekvienas is 6 produktu turi tureti po 5 `tags_data` zymas (nustatomos per `Share -> Gumroad Discover`), o profilyje neturi buti pasalinio nemokamo produkto.
   - Licenciju endpointas `POST https://api.gumroad.com/v2/licenses/verify` (atpazista produkta; pastaba: 404 su netikru raktu neirodo `product_id` raidziu registro teisingumo - visada lygink su `data-page` `props.product.id`).
3. **Gyvu CWS ir Edge CRX binaru patikra:**
   - CWS CRX URL: `https://clients2.google.com/service/update2/crx?response=redirect&prodversion=131.0.0.0&acceptformat=crx2,crx3&x=id%3D<cwsId>%26uc`
   - Edge CRX URL: `https://edge.microsoft.com/extensionwebstorebase/v1/crx?response=redirect&x=id%3D<edgeCrxId>%26installsource%3Dondemand%26uc`
   - Nuskaitomas binaras, surandama ZIP antraste `PK\x03\x04` (`0x504b0304`), isskleidziamas `manifest.json` bei `popup.js` ir sulyginama su lokalia repozitorija.

## 5. Firefox patikra prieš pateikiant AMO

1. Paleisk `node scripts/release-prep.mjs <slug> --target firefox` ir per Firefox 140+ `about:debugging#/runtime/this-firefox` -> **Load Temporary Add-on** įkelk `<slug>/<slug>-firefox.zip`.
2. Ant vietinio HTTP maketo atidaryk plėtinį ir patikrink skaitiklį, CSV atsisiuntimą bei kopijavimą į iškarpinę.
3. Iš švarios aktyvacijos būsenos įvesk Gumroad testinį raktą ir atsisakyk Firefox leidimo. Patikrink, kad į Gumroad nesiunčiama užklausa, PRO neįjungiamas, o nemokamas eksportas tebeveikia.
4. Pakartok, šįkart suteik leidimą. Jei Firefox uždaro plėtinio langelį, atidaryk jį ir pakartok aktyvaciją. Patikrink, kad siunčiama viena licencijos patikros užklausa ir PRO išlieka atidarius langelį iš naujo. Kūrėjo raktai šiam scenarijui netinka.

Regresijos imituoja Firefox leidimo atsakymą ir Gumroad API; jos neatstoja šios patikros su tikra naršykle. Žr. [Mozilla duomenų perdavimo leidimų dokumentaciją](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/).
