# AGENTS.md — `auto-capital` („Silent Software“) Kūrimo, Publikavimo ir Monetizacijos Gidas

Šis dokumentas yra pagrindinis instrukcijų šaltinis bet kuriam DI agentui / harness'ui ir kūrėjui, dirbantiems su **`auto-capital`** monorepo projektu.

Baigęs užduotį, papildyk atitinkamą šio failo skiltį, jei radai patikrintą taisyklę, kuri pravers kitam darbui. Įtrauk pakeitimą į užduoties `git push`, jei siuntimas į GitHub sutartas.

**Naujos žinios:** užduoties pabaigoje šiame faile įrašyk patikrintą faktą ar sprendimą, kuris padės atliekant panašias užduotis. Atnaujink esamą taisyklę, jei ji paseno. Jei atsirado ką įrašyti, įkelk `AGENTS.md` pakeitimą į GitHub; jei ne, failo nekeisk.

> **Darbų ir testavimo gidai (bet kuriam DI harness'ui ar kūrėjui):**
> - Parduotuvių ir raktažodžių auditas bei likę taisymai (Edge Search terms, Gumroad Discover tags, CWS limitas): žr. [`STORE_FIXES.md`](./STORE_FIXES.md).
> - Testavimas: regresijos, Playwright MV3 ir vietiniai HTML maketai - [`TESTING_GUIDE.md`](./TESTING_GUIDE.md).
> - Visų 6 plėtinių paruošimas, atnaujinimas ir publikavimas į Gumroad / CWS / Edge / Firefox AMO: žr. [`PUBLISH_GUIDE.md`](./PUBLISH_GUIDE.md).

## 0. Bendros darbo taisyklės bet kuriam DI agentui / harness'ui (PRIVALOMA)

1. **Failų pavadinimai be konkretaus įrankio vardo:** su repozitorija dirba skirtingi agentai ir harness'ai (skirtinguose kompiuteriuose ir OS). Niekada nekurk failų vardais `OPENCODE_*.md`, `CLAUDE_*.md`, `COPILOT_*.md` ir pan. Naudok tik bendrinius pagal paskirtį pavadintus failus (`AGENTS.md`, `PUBLISH_GUIDE.md`, `TESTING_GUIDE.md`, `STORE_FIXES.md`, `NEXT_STEPS.md`).
2. **Darbinis kompiuteris vs. publikavimo (namų) kompiuteris:**
   - Jei aplinkoje nėra asmeninio `~/.auto-capital-browser-profile` su aktyviomis Gumroad / Google CWS / asmeninės Microsoft paskyros sesijomis (pvz., darbiniame kompiuteryje Partner Center grąžina `Access Denied` su darbine paskyra), **nebandyk jungtis darbinėmis paskyromis**. Atlik pilną viešą *read-only* auditą be logino (CWS/Edge CRX paketai, Edge `getproductdetailsbycrxid` API, Gumroad `data-page` JSON ir `/v2/licenses/verify`), sutvarkyk kodą/testus/dokumentaciją ir tikslius portalo žingsnius surašyk į [`STORE_FIXES.md`](./STORE_FIXES.md).
   - Publikavimo kompiuteryje (su `~/.auto-capital-browser-profile` ant CDP `9222` porto) pirmiausia perskaityk [`STORE_FIXES.md`](./STORE_FIXES.md) ir [`PUBLISH_GUIDE.md`](./PUBLISH_GUIDE.md), atlik veiksmus portaluose ir **privalomai** patikrink rezultatą per viešus API (žr. 9.7 ir 9.13) prieš laikydamas darbą baigtu.
3. **Draudžiami svetimi prekės ženklai `<slug>/README.md` ir kode:** `node scripts/release-prep.mjs` automatiškai tikrina `manifest.json`, `popup.html`, `popup.js` ir `<slug>/README.md` dėl CWS draudžiamų prekės ženklų (`Amazon`, `Booking.com`, `Zillow`, `LinkedIn`, `Shopify`, `Trustpilot`, `Stripe`, `PayPal` ir kt.). Niekada nerašyk šių pavadinimų į `<slug>/*` failus.
4. **Git ir darbo švara:** prieš keisdamas failus patikrink `git status -s` ir `git pull --ff-only`. Į Git niekada netrauk `*.zip`, `node_modules/`, `tests/fixtures/commercial/` ar laikinų audito skriptų. Prieš užbaigdamas darbą privalomai prasuk `node scripts/release-prep.mjs --check-only` ir regresinius testus.
>
> Projektas skirtas **pajamų generavimui be tiesioginio bendravimo su klientais** (*Zero-Contact Monetization* / *Fast Follower* mikro-įrankių strategija): kuriame greitus, privatumą gerbiančius, 100 % lokaliai veikiančius naršyklės plėtinius (*Chrome, Microsoft Edge & Mozilla Firefox Extensions*) ir monetizuojame juos **Freemium + vienkartinio Lifetime PRO licencijos rakto** modeliu per **Gumroad**.

---

## 1. Verslo kontekstas, paskyros ir esamų plėtinių būsena

### Pagrindiniai rekvizitai (naudoti nuosekliai visuose plėtiniuose)
- **Viešas leidėjo vardas (*Publisher Display Name*):** `Silent Software`
- **Teisinis / DSA statusas:**
  - **Chrome Web Store:** `This is a non-trader account` (apsaugo asmeninį namų adresą ir telefoną nuo viešo skelbimo pagal ES DSA).
  - **Microsoft Partner Center (Edge):** `Individual` paskyra ($0 registracija, be įmonės dokumentų).
  - **Mozilla Add-ons (Firefox AMO):** Firefox Account ($0 registracija); ES DSA skiltyje deklaruok faktinį prekiautojo statusą.
- **Kūrėjo pultai:**
  - **Chrome Web Store DevConsole:** `https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53`
  - **Microsoft Edge Partner Center:** `https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`
  - **Mozilla Firefox Add-on Developer Hub (AMO):** `https://addons.mozilla.org/developers/`
- **Gumroad parduotuvė (*Merchant of Record*):** `https://arturian534.gumroad.com/l/<permalink>` (automatiškai apskaičiuoja ir sumoka pasaulinius PVM/VAT mokesčius, generuoja licencijos raktus ir išmoka lėšas per *Payouts* į IBAN).
- **Privatumo politikų talpinimas:** vieši GitHub Gist puslapiai (`PRIVACY_POLICY.md`, pvz., `https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01`).

### Repozitorijos plėtinių matrica

| Aplankas | Pavadinimas | Versija | Būsena | Ką dar reikia atlikti iki pilnos monetizacijos |
|---|---|---|---|---|
| `easy-scraper/` | **Easy Scraper** | `1.1.1` | **CWS `v1.1.1 Published - public`** / **Edge `v1.1.1 Live`** — Chrome ID `oejpnpkomjknngkoppafigbbnkhiclah`, Edge ID `113c6a7b-1968-4d32-8b1a-64e3e7203862` (Store ID `0RDCKF5GM20F`), Gumroad `unptmq` / `oonvDqnDc_DQeaC7upUTBw==` (€9.99), Gist `cff4b3bd941edb11fdb123b51dd20b01` | Užpildyti Gumroad Discover 5 tags (žr. `STORE_FIXES.md`). |
| `lead-extractor/` | **Lead Extractor** | `1.0.1` | **CWS `v1.0.1 Published - public`** / **Edge `v1.0.1 Live`** — Chrome ID `pejfcfdcamfmmgmcmiogklcehbfdfdmc`, Edge Product ID `c557144c-7b24-4cd8-aa81-02bb0811c3cc` (Store ID `0RDCKF0HBH09`), Gumroad `lead-extractor-pro` / `v6GdedvLfG2IGyvfyx43NQ==` (€9.99), Gist `0c42f3c0fb4ba728bbb128e9df60e8d9` | Užpildyti Gumroad Discover 5 tags (žr. `STORE_FIXES.md`). |
| `catalog-exporter/` | **Catalog & Price Exporter** | `1.0.0` | **CWS `v1.0.0 Pending review`** (ID `anmljpcfflphldcbjclohajmmpgbiimm`) + **Gumroad + Gist + Edge `v1.0.0 Live`** — Edge Product ID `56a939d6-8462-4c87-b200-439397bacb17` (Store ID `0RDCKD93Z0WN`), Gumroad `catalog-exporter-pro` / `d4TaZvW7ywyhpoOoCJ-rJg==` (€9.99), Gist `dd28ff0063282594af857beedbb3ecad` | Edge pridėti 1-ą raktažodį `product catalog exporter`, Gumroad 5 tags, po CWS review išleisti `v1.0.1` (`STORE_FIXES.md`). |
| `property-exporter/` | **Property Exporter** | `1.0.0` | **CWS `v1.0.0 Draft` (listing + privacy užpildyti)** (ID `kkmcmbbfgppkfnjhaejdammfagijfdog`) + **Gumroad + Gist + Edge `v1.0.0 Live`** — Edge Product ID `4b0f7c37-0c84-4bcb-9f35-32a3be8cfb71` (Store ID `0RDCKF2SS9LM`), Gumroad `property-exporter-pro` / `I1j5QviaVHPxCXEbuA0kqw==` (€9.99), Gist `943d87a52c2c349cbc2b89a4b3f8b8be` | Edge pridėti `real estate exporter` + Large promo, Gumroad 5 tags, CWS `Submit` pakėlus limitą (`STORE_FIXES.md`). |
| `review-exporter/` | **Review Exporter** | `1.0.0` | **Gumroad + Gist + Edge `v1.0.0 Live`** — Edge Product ID `7e333806-8077-4cc7-b268-c0233f2e6a76` (Store ID `0RDCK9WMDVTS`), Gumroad `review-exporter-pro` / `P0doLp32ffr9BLihwozizw==` (€9.99), Gist `8670d5c0932f8f1b08a50baa62505d1e` | Edge pridėti `product review exporter` + Large promo, Gumroad 5 tags, CWS įkelti pakėlus limitą (`STORE_FIXES.md`). |
| `order-exporter/` | **Order & Invoice Exporter** | `1.0.0` | **Gumroad + Gist + Edge `v1.0.0 In review`** — Edge Product ID `de81ceee-4da8-482f-8477-b13c2d2f91fe` (Store ID `0RDCKBVVQJ01`), Gumroad `order-exporter-pro` / `7CFbGQB_lHEadDKx9zBZyQ==` (€9.99), Gist `372a9dbfdaca4aca3bcfd0165bd0386a` | Po Edge review patikrinti 7 raktažodžius + Large promo, Gumroad 5 tags, CWS įkelti pakėlus limitą (`STORE_FIXES.md`). |
**Firefox Add-ons (AMO) būsena (2026-12-12):** visi 6 plėtiniai pateikti ir `Awaiting Review`:
`easy-scraper-silent-software`, `lead-extractor-silent-software`, `catalog-exporter-pro`, `property-exporter-pro`, `review-exporter-pro`, `order-exporter-silent-software` (po `https://addons.mozilla.org/firefox/addon/<slug>/`). Ekrano nuotraukos ir žymos dar neįkeltos — AMO `Edit Product Page` jokių failo įkėlimo laukų nerado.

*(Ankstesni bendriniai B2C prototipai `focus-reader/`, `gmail-unclip/` ir `speed-controller/` pašalinti kaip silpnos monetizacijos kryptys su didele nemokama konkurencija — portfelis fokusuojamas tik į B2B / duomenų eksporto ir darbo našumo mikro-įrankius.)*

---

## 2. Ką reikia atlikti iš programavimo pusės (Engineering Checklist)

MV3 ir UI pavyzdžiai yra `easy-scraper` aplanke; naujai licencijos patikrai taikyk 2.4 skiltį.

### 2.1. Aplanko struktūra ir versijavimas
1. **Vienas aplankas visam gyvavimo ciklui:** nekurk atskiro `*-pro` aplanko. Tiek bazinė `v1.0.0`, tiek monetizuota `v1.1.0+` versija vystoma tame pačiame plėtinio aplanke — vartotojai iš parduotuvės atsisiunčia nemokamą plėtinį, o PRO režimas atrakinamas viduje licencijos raktu.
2. **Versijos kėlimas:** prieš kiekvieną naują įkėlimą į Chrome/Edge parduotuves padidink `"version"` faile `manifest.json` (pvz., `"1.0.0"` -> `"1.1.0"`).
3. **Švara repozitorijoje:** `.gitignore` privalo ignoruoti `.idea/`, `*.iml`, `node_modules/`, `browser_data/`, `*.zip`, `.env*`. Kadangi `.gitignore` nepanaikina anksčiau susektų failų, tvarkant plėtinį patikrink `git ls-files` ir pašalink iš Git indekso susektus archyvus ar darbinius failus (pvz., `git rm --cached easy-scraper/easy-scraper.zip`, `git rm gmail-unclip/tst.txt`).

### 2.2. `manifest.json` (Manifest V3 ir greitos patikros taisyklės)
1. **`"manifest_version": 3`**.
2. **Angliški metaduomenys:** `"name"` ir `"description"` (`<= 132` simboliai) **privalo būti anglų kalba** ir turėti pagrindinius paieškos raktažodžius.
3. **Minimalūs leidimai (*Least Privilege*):**
   - Kur tik įmanoma, naudok tik `["activeTab", "scripting"]` ir injektuok skriptą per `chrome.scripting.executeScript` vartotojui paspaudus ikoną — tokie plėtiniai Google ir Microsoft patikrą praeina per 24–72 val.
   - Jei plėtinys privalo veikti automatiškai fone per `content_scripts`, ribok `matches` iki siauriausio būtino domeno arba paruošk tikslų 1 sakinio pagrindimą *Privacy* skiltims.
   - Jei PRO būseną turi matyti `content_scripts`, pridėk `"storage"` leidimą ir saugok PRO vėliavėlę `chrome.storage.local` (nes `popup.js` `localStorage` nėra pasiekiamas `content.js` puslapio kontekste!).
4. **Jokio išorinio kodo (*Zero Remote Code*):** draudžiama krauti išorinius `.js` ar CSS iš CDN, naudoti `eval()` ar telemetriją/analitiką. Visos SVG ikonos ir stiliai turi būti pačiame pakete.
5. **Ikonų registracija:** privalomai nurodyk `16`, `48`, `128` PNG failus tiek po `"icons"`, tiek po `"action.default_icon"`.

### 2.3. UI/UX standartas („Icon-First Dark UI“)
1. **Dizaino sistema:** kompaktiškas langelis (`width: 220px–240px`), tamsi tema (`#14171a` fonas, `#1e2328` kortelės, `#10b981` smaragdinis pagrindinio veiksmo mygtukas, `#f59e0b` / `#fbbf24` auksinis PRO akcentas).
2. **Jokių `title` tooltip'ų:** mažuose popup languose iššokantys naršyklės tooltip'ai užstoja turinį. Vietoje jų viršutinėje juostoje (`header-controls`) dedami du jungikliai:
   - **`?` (Pagalba / Legenda):** įjungia/išjungia apatinę ikonų paaiškinimų kortelę (`help-panel`) ir įsimena pasirinkimą (`localStorage`).
   - **`🔑` (PRO raktas):** įjungia/išjungia licencijos aktyvavimo skydelį (`pro-panel`). Aktyvavus PRO, šalia plėtinio pavadinimo rodomas auksinis `PRO` ženkliukas (`pro-pill`).
3. **Automatinė 6 kalbų lokalizacija (`I18N`):** pagal `(navigator.language || 'en').slice(0, 2).toLowerCase()` palaikomos kalbos: **`en` (numatytoji), `lt`, `de`, `es`, `fr`, `pl`**.

### 2.4. Freemium + Gumroad PRO licencijos patikra (be savo serverio)
1. **Freemium balansas:** nemokama versija turi iš karto duoti realią naudą (kad vartotojas įsitikintų kokybe), bet viršijus limitą aiškiai parodyti užrakintą vertę (klikabilus auksinis `limit-banner`, pvz., `🔒 +70 | PRO →`, atidarantis `pro-panel`):
   - `easy-scraper`: nemokamai iki **15 eilučių** eksportui; PRO — neribotai.
   - Naujiems B2B / duomenų eksporto įrankiams: nemokamai iki **10–15 įrašų / eksportų**, kad vartotojas iš karto patikrintų duomenų švarą Excel/CSV faile; PRO (€9.99 Lifetime) — neribotas eksportas, automatinis puslapiavimas / sujungimas ir papildomi stulpeliai.
2. **Privalomos konstantos `popup.js` viršuje:**
   ```javascript
   const FREE_LIMIT = 15;
   const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/<permalink>?wanted=true';
   const GUMROAD_PRODUCT_ID = '<internal_gumroad_product_id>'; // pvz. 'oonvDqnDc_DQeaC7upUTBw==' (NE permalink!)
   ```
   - Parametras **`?wanted=true`** yra privalomas — jis atidaro Gumroad puslapį iš karto su atsiskaitymo forma (kortelė / Apple Pay / Google Pay), todėl pirkėjui nereikia papildomai spausti *I want this!*.
   - **KRITIŠKA (`GUMROAD_PRODUCT_ID` vs `permalink`):** Gumroad `POST https://api.gumroad.com/v2/licenses/verify` reikalauja vidinio base64 produkto ID (`product_id`, pvz., `oonvDqnDc_DQeaC7upUTBw==`), kurį rasi paskelbto produkto viešo puslapio HTML `data-page` JSON objekte (`"product":{"id":"...","permalink":"..."}`). Padavus trumpąjį `permalink` (`unptmq`), API visada grąžins `404`.
3. **Naujos PRO aktyvacijos patikra** (pavyzdys: `review-exporter\popup.js`):
   - Užklausą į `https://api.gumroad.com/v2/licenses/verify` siųsk iš `popup.js`. Prieš publikuodamas patikrink tikrą aktyvavimą su produkcinio `manifest.json` leidimais, nes testinės MV3 kopijos leidimai platesni.
   - Aktyvuok tik gavęs sėkmingą HTTP atsakymą, `success === true` ir `purchase` objektą be `refunded` / `chargebacked`. Tinklo klaidos, netinkamas atsakymas ir rakto formatas pirkimo nepatvirtina. Išsaugotą aktyvaciją susiek su konkrečiu produkto ID.
   - Kol produkto ID nenustatytas, slėpk pirkimo mygtuką. Įvedus produkto ID, neperkelk nesukonfigūruoto režimo bandomosios aktyvacijos į klientų režimą.
   - Jei reikia bandomojo rakto su sukonfigūruotu produktu, kaip `lead-extractor`, leisk jį tik išpakuotame kūrėjo plėtinyje: `chrome.management.getSelf()` grąžina `installType === 'development'` be papildomo `management` leidimo. Parduotuvės pakete naudok įprastą Gumroad patikrą.
   - Firefox pakete prieš siunčiant raktą iš naudotojo aktyvavimo veiksmo paprašyk `authenticationInfo` duomenų perdavimo leidimo. Atsisakius palik nemokamą režimą ir nesiųsk užklausos.

### 2.5. `.zip` pakavimas parduotuvėms (Chromium + Firefox AMO)

Audituok su `node scripts/release-prep.mjs --check-only` (failų nekeičia; negalima derinti su `--set-gumroad`). Komanda be šios vėliavėlės generuoja **abu** archyvus; `--target chromium` arba `--target firefox` apriboja pakavimą. Pakavimui reikia bent vieno vietinio ZIP tikrintuvo: `python3`, `python`, `tar` arba `unzip`.
- `<slug>/<slug>.zip` - Chromium paketas (**Chrome Web Store** ir **Microsoft Edge Add-ons**), švarus be `browser_specific_settings`.
- `<slug>/<slug>-firefox.zip` - Firefox 140+ paketas. `release-prep` įterpia `gecko.id`; jei sukonfigūruotas Gumroad, deklaruoja pasirenkamą `authenticationInfo` šalia `required: ["none"]`. Prieš pateikdamas AMO įvykdyk [Firefox patikrą](./TESTING_GUIDE.md#5-firefox-patikra-prieš-pateikiant-amo).

Privalomos kelių naršyklių taisyklės (automatiškai tikrinamos `release-prep.mjs`):
- `manifest.json` `name` ilgis privalo būti `2..45` simboliai (griežtas AMO `addons-linter` limitas), `description` `<= 132` simboliai.
- `popup.js` CSV atsisiuntime **draudžiama** kviesti sinchroninį `URL.revokeObjectURL(url)` iškart po `a.click()` (Firefox nutraukia `Blob` atsisiuntimą) - privaloma naudoti `setTimeout(() => URL.revokeObjectURL(url), 1000)`.
- `popup.js` prieiga prie `localStorage` privalo eiti per `safeLocalGet` / `safeLocalSet` (su `try/catch`), kad griežtose Firefox privatumo konfigūracijose (`dom.storage.enabled = false`) popup nenulūžtų.

Rankinis atsarginis Chromium pakavimo pavyzdys:
Chrome ir Edge parduotuvės reikalauja, kad `manifest.json` gulėtų **pačioje `.zip` archyvo šaknyje** (be tėvinio aplanko, be `img/`, `README.md`, `.git`, `.iml` ar `tst.txt`). Kiekvieno plėtinio `README.md` viršuje turi būti iš IntelliJ paleidžiamas (`▶ Run`) `bash` blokas:

```bash
cd "$( [ -d "<ext-folder>" ] && echo "<ext-folder>" || echo "." )" && \
rm -f ../<ext-folder>.zip <ext-folder>.zip && \
powershell.exe -NoProfile -Command "Compress-Archive -Path manifest.json,popup.html,popup.js,<engine-or-content.js>,icon16.png,icon48.png,icon128.png -DestinationPath <ext-folder>.zip -Force" && \
echo "✅ Sėkmingai sukurtas: $(pwd)/<ext-folder>.zip"
```

### 2.6. Techniniai Manifest V3 spąstai (Engineering Gotchas)
1. **Popup langelio gyvavimo ciklas:** naršyklė visiškai sunaikina `popup.html` / `popup.js` procesą vos tik vartotojas uždaro popup. Niekada nelaikyk būsenos tik JS kintamuosiuose — atidarius popup visada atstatyk nustatymus iš `localStorage` / `chrome.storage.local` ir sinchronizuok su aktyviu skirtuku.
2. **Idempotentiška skripto injekcija (`executeScript`):** injektuojamus `*-engine.js` failus visada apgaubk IIFE `(function () { ... })()`. Viršutinio lygio `const` ar `let` deklaracijos antrą kartą paspaudus plėtinio ikoną tame pačiame puslapyje išmeta `SyntaxError: Identifier has already been declared`, o neapsaugoti `onMessage` klausytojai pradeda dubliuotis.
3. **Saugomi naršyklės puslapiai:** `chrome://`, `edge://`, `about:`, `view-source:` ir pačiuose Chrome Web Store / Edge Add-ons puslapiuose naršyklė blokuoja skriptų injekciją. Visus `chrome.scripting.executeScript` ir `chrome.tabs.sendMessage` kvietimus apgaubk `try/catch` ir parodyk neutralią neaktyvią UI būseną be klaidų konsolėje.
4. **Perteklinių leidimų vengimas:** jei plėtinys jau įkrauna `content.js` per `content_scripts`, jam **nereikia** `"scripting"` leidimo. Kiekvienas nereikalingas leidimas prailgina parduotuvių patikrą.
5. **Tarptautinis CSV / Excel eksportas:** generuojant CSV privaloma pradžioje pridėti UTF-8 BOM simbolį (`'\uFEFF'`) ir naudoti `\r\n` eilučių pabaigas (kad Microsoft Excel neiškraipytų `ąčęėįšųūž`, `äöüß`, `ąćęłńóśźż` raidžių), o kopijavimui į iškarpinę naudoti TSV (`\t`) formatą tiesioginiam `Ctrl+V` įklijavimui į Excel ar Google Sheets.
   - Puslapio tekstą, kurį skaičiuoklė gali suprasti kaip formulę, neutralizuok abiejuose formatuose prieš CSV kabučių ar TSV skirtukų tvarkymą. Telefono numeris su `+` yra tekstas, ne skaičius; pavyzdys: `lead-extractor/popup.js`.
6. **Finansinių duomenų eksporto taisyklės (išmokta per `order-exporter` code review, commit `818fbf0`):**
   - Neatpažinto statuso niekada nepriskirk `Paid` — grąžink `Unknown` (filtras `Paid` = tik `Paid` / `Delivered`).
   - Sumas parsink griežtai (`parseMoney`): netinkamas grupavimas (`$1,2,3`) ar procentai (`20%`) -> `null`, o ne atspėtas skaičius; `$` / `kr` valiuta imama iš valiutos stulpelio.
   - Lentelėje `total` stulpelį rink tik iš stulpelių, kurių neužėmė kiti laukai (ID, mokesčiai, pristatymas); statusą imk tik iš statuso stulpelio.
   - Deduplikacijos ir Multi-Page sujungimo raktai privalo turėti valiutą; kitos valiutos mokesčius / pristatymą atmesk.
   - Nuorodas (`invoiceUrl`) priimk tik `http(s)` be kredencialų; PDF nuoroda turi pirmenybę.
7. **Kelių puslapių sąrašas:** deduplikuok pagal įrašo tapatybę, ne pagal sutrumpintą tekstą ar puslapiavimo URL. Santykines nuorodas paversk absoliučiomis pagal `document.baseURI`; išsaugok kelio raidžių dydį ir įrašo ID užklausos parametruose. Šalink tik žinomus sekimo parametrus, pvz., `utm_source`. Išsaugotą sąrašą ir jo skaitiklį keisk tik po sėkmingo `chrome.storage.local` įrašymo ar ištrynimo. Nepavykus parodyk klaidą (`role="status"`) ir palik ankstesnius duomenis.
8. **Kainos iš DOM ir JSON-LD:** išsaugok DOM laukų ribas, kad ploto skaičius netaptų kainos tūkstančių grupe. NT eksportui atskirk visą kainą nuo kainos už ploto vienetą; bendriniai JSON-LD `Product` ir `Offer` tipai be NT požymių nėra skelbimai.
9. **Matomų kontaktų nuskaitymas:** matomumą tikrink gyvame DOM, nes atjungtos kopijos `innerText` gali grąžinti ir paslėptą tekstą. Sujunk kontaktą, padalytą tarp gretimų `inline` elementų, bet nejunk teksto per blokų ribas. Telefono dublikatams puslapyje ir išsaugotame sąraše lygink visus numerio skaitmenis, ne galūnę; pavyzdys: `lead-extractor/lead-engine.js`.

---

## 3. Sudiegimas ir publikavimas į Google Chrome Web Store

### 3.1. Lokalus testavimas naršyklėje
1. Atidaryk `chrome://extensions/` ir viršuje dešinėje įjunk **Developer mode**.
2. Paspausk **Load unpacked** ir pasirink konkretų plėtinio aplanką (pvz., `auto-capital/easy-scraper`).
3. Po bet kokio kodo pakeitimo paspausk **Reload (↻)** ties plėtinio kortele ir perkrauk testuojamą tinklalapį.

### 3.2. Kūrėjo paskyros paruošimas (vienkartinis)
- Pultas: `https://chrome.google.com/webstore/devconsole` (vienkartinis $5 registracijos mokestis galioja neribotam plėtinių skaičiui).
- Google paskyroje privalo būti įjungtas **2-Step Verification (2FA)** (be jo neleidžia įkelti `.zip`).
- Skiltyje **Account / Settings**:
  - Pasirinkta **`This is a non-trader account`**.
  - **Publisher Display Name:** `Silent Software`.
  - **Contact email:** įvedamas per viršutinį kairįjį meniu `☰ -> Settings` ir privalomai patvirtinamas per **Verify email** laišką (be šio patvirtinimo mygtukas `Submit for review` lieka neaktyvus).
  - **Privacy policy URL:** įklijuojama **dviejose vietose** — tiek bendroje **Account** skiltyje, tiek kiekvieno plėtinio **Privacy practices** skirtuke.

### 3.3. Naujo plėtinio įkėlimas arba atnaujinimas
1. **Įkėlimas:** naujam plėtiniui — **Items -> + New item** ir įkelk `<ext>.zip`; esamam plėtiniui (pvz., v1.0.0 -> v1.1.0) — **Package -> Upload new package**.
2. **Store Listing skirtukas:**
   - Užpildyk **Description\*** (pilnas SEO aprašas anglų k.).
   - **Category\*:** `Productivity` (*Workflow & Planning* arba *Tools*).
   - **Language\*:** `English`.
   - Įkelk **Store icon\*** (`128×128`), bent 1 **Screenshot\*** (`1280×800`, 24-bit PNG be permatomumo), **Small promo tile** (`440×280`, 24-bit PNG be permatomumo) ir **Marquee promo tile** (`1400×560`, 24-bit PNG be permatomumo).
   - Laukus *Global promo video*, *Official URL*, *Homepage URL*, *Support URL* palik tuščius; *Mature content* — išjungtą.
3. **Privacy Practices skirtukas (kritiška greitam patvirtinimui):**
   - **Single purpose description\*:** 1 sakinys anglų k., ką tiksliai daro plėtinys.
   - **Permission justification\*:** atskiras 1 sakinio paaiškinimas kiekvienam `manifest.json` leidimui (`activeTab`, `scripting`, `storage` ir kt.).
   - **Are you using remote code?:** privalomai pasirink **`No, I am not using remote code`**.
   - **Data usage:** vadovaukis dabartinėmis parduotuvės kategorijomis ir faktiniu paketo veikimu. Atskirai įvertink pasirenkamą licencijos rakto perdavimą Gumroad; neišsiųsti svetainių duomenys ir perduodamas raktas nėra tas pats. Patvirtink deklaraciją tik ją patikrinęs.
   - **Privacy policy URL\*:** įklijuok to plėtinio GitHub Gist URL.
4. **Pateikimas:** spausk **Save draft** -> **Submit for review** -> pažymėk **Publish automatically after it has passed review** (patikra paprastai užtrunka 24–72 val.).

---

## 4. Sudiegimas ir publikavimas į Microsoft Edge Add-ons

Microsoft Edge parduotuvė priima **tą patį `<ext>.zip` archyvą**, registracija kainuoja **$0**, konkurencija yra ~10 kartų mažesnė nei Chrome, o Windows vartotojai masiškai naudoja būtent Edge.

### 4.1. Lokalus testavimas Edge naršyklėje
1. Atidaryk `edge://extensions/` ir kairiajame meniu įjunk **Developer mode**.
2. Paspausk **Load unpacked** ir pasirink plėtinio aplanką. (Pastaba: po pakeitimų būtinai paspausk **Reload** prie plėtinio ir perkrauk aktyvų skirtuką, nes Edge stipriai kešuoja seną popup/engine kodą).

### 4.2. Kūrėjo paskyra Partner Center
- Pultas: `https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview` (tiesioginė registracija: `https://partner.microsoft.com/en-us/dashboard/microsoftedge/public/login?ref=dd`).
- **Account type:** `Individual` ($0), **Publisher display name:** `Silent Software`.
- Užsiregistravus per `Programs` / `My access -> Microsoft Edge`, kairysis Partner Center meniu dėl kešavimo gali atsinaujinti ne iš karto — tokiu atveju atidaryk tiesioginį `overview` URL viršuje.
- Jei iššoka paskyros verifikacijos langas (*Request verification code*), į **Product ID** įrašyk jau užregistruoto Chrome Web Store įskiepio ID (pvz., `oejpnpkomjknngkoppafigbbnkhiclah`), įvesk savo el. paštą ir patvirtink gautą kodą.

### 4.3. Plėtinio publikavimo žingsniai
1. Paspausk **+ Create new extension** ir įvesk SEO optimizuotą **Extension Name** (pvz., `Easy Scraper — Export Tables & Search Results`).
2. **Packages:** įkelk tą patį `<ext>.zip` failą.
3. **Availability:** palik matomą visoms rinkoms (*Public*).
4. **Properties:** pasirink **Category\*** -> `Productivity` (arba *Search Tools* / *Developer Tools*); *Website* ir *Support contact* gali likti tušti; *Mature content* — nepažymėta. Spausk **Save**.
5. **Privacy:** įklijuok GitHub Gist **Privacy policy URL** ir atsakyk pagal dabartines Edge kategorijų apibrėžtis bei faktinį duomenų perdavimą, įskaitant pasirenkamą PRO licencijos patikrą.
6. **Store listings:**
   - Įklijuok tą patį anglišką **Description**.
   - Įkelk **visus 5 vaizdo failus**: `Extension logo` (`store_icon_128x128.png`), `Small promotion tile` (`small_promo_440x280.png`), `Large promotion tile` (`marquee_promo_1400x560.png`) ir 2 `Screenshots` (`store_screenshot_1_1280x800.png`, `store_screenshot_2_1280x800.png`).
   - Užpildyk **Search terms** laikantis griežtų Microsoft ribojimų:
     - Ne daugiau kaip **7 frazės**;
     - Ne daugiau kaip **30 simbolių** vienoje frazėje;
     - Ne daugiau kaip **21 atskiras žodis** sudėjus visas frazes kartu (pvz., 7 frazės po 2–3 žodžius = 18 žodžių).
     - **KRITIŠKA automatizacijai:** prieš spausdamas `Save draft` privalomai patikrink DOM'e, kad susikūrė visi **7 paieškos žodžių lustai (chips)** ir nedingo 1-oji frazė (žr. 9.13)!
7. Kai kairiajame meniu visi skyriai pažymėti žaliomis varnelėmis (✅), spausk **Publish**.

---

## 4B. Sudiegimas ir publikavimas į Mozilla Firefox Add-ons (AMO)

Atlik [Firefox patikrą](./TESTING_GUIDE.md#5-firefox-patikra-prieš-pateikiant-amo). Kūrėjo raktas nepatikrina Gumroad ryšio ar Firefox leidimo dialogo.

Publikavimas: [AMO pateikimas ir metaduomenys](./PUBLISH_GUIDE.md#6-mozilla-firefox-add-ons-amo).

---

## 5. Monetizacija ir produkto paruošimas Gumroad platformoje

Kiekvienam plėtiniui Gumroad platformoje kuriamas atskiras skaitmeninis licencijos raktų produktas.

### 5.1. Produkto sukūrimas (`Product` skirtukas)
1. Eik į Gumroad **Products -> New product**:
   - **Name:** `<Extension Name> PRO — Lifetime License Key` (pvz., `Easy Scraper PRO — Lifetime License Key`).
   - **Type:** `Digital product`.
   - **Price:** `€9.99` (arba `$9.99` vienkartinis mokestis). Spausk **Next: Customize**.
2. Užpildyk **Product** langą:
   - **Description:** įklijuok Gumroad pardavimo aprašą (*WHAT YOU GET* + *HOW TO ACTIVATE*).
   - **Cover:** įkelk `gumroad_cover_1280x720.png` (`1280×720 px`).
   - **Thumbnail:** įkelk `gumroad_thumbnail_800x800.png` (`800×800 px`).
   - **Product info:**
     - *Call to action:* `Buy this` arba `I want this!`
     - *Summary:* 1 sakinio vertės santrauka.
     - *Additional details (+ Add detail, 3 eilutės):*
       1. `License` -> `Lifetime (One-time payment)`
       2. `<Limit Name, pvz. Row Limit>` -> `Unlimited ...`
       3. `Delivery` -> `Instant License Key`
   - **Integrations:** visus jungiklius (Discord, Circle ir kt.) **palik IŠJUNGTUS**.
   - **Pricing:** **išjunk** `Allow customers to pay what they want` (kad kaina būtų fiksuota ir pirkimas vyktų 1 paspaudimu greičiau).
   - **Versions** ir **Settings:** visus 6 papildomus jungiklius palik **išjungtus**, *Custom domain* — tuščią.
   - Spausk **Save and continue**.

### 5.2. Licencijos raktų generatoriaus įjungimas (`Content` skirtukas — KRITIŠKA)
1. Viršutinėje **Content** redaktoriaus juostoje paspausk **`Insert ⌄`** -> pasirink **`License key`** (baltame plote atsiras automatinis unikalių licencijos raktų generatorius kiekvienam pardavimui).
2. Tiesiai po *License key* bloku įklijuok 4 eilučių aktyvavimo instrukciją pirkėjui:
   ```text
   Thank you for upgrading to <Extension Name> PRO!

   How to activate your Lifetime License Key:
   1. Open the <Extension Name> extension in your Chrome or Edge browser.
   2. Click the Key icon (🔑) in the top-right corner of the popup.
   3. Paste the License Key shown above and click "✓".
   ```
3. Spausk **Publish and continue** ir nusikopijuok sugeneruotą trumpą produkto kodą (*permalink*, pvz., `unptmq` iš `https://arturian534.gumroad.com/l/unptmq`).
4. Įrašyk permalink į `CHECKOUT_URL` su `?wanted=true`, o vidinį produkto ID į `GUMROAD_PRODUCT_ID` (žr. 2.4). Iš naujo sugeneruok `<ext>.zip` ir atnaujink Chrome bei Edge parduotuvėse.
5. Gumroad kairiajame meniu **Payouts** įsitikink, kad suvesta banko sąskaita (IBAN) automatinėms išmokoms.

### 5.3. Gumroad Discover paieškos raktažodžiai (`Share` skirtukas — PRIVALOMA)
1. Vien `Product` ir `Content` skirtukų užpildymo nepakanka: be `Share` skirtuko nustatymų produktas turi `tags_data: []` ir yra nematomas `gumroad.com/discover` paieškoje.
2. Atidaryk produkto **Share** skirtuką (tikslią redagavimo nuorodą imk iš `https://gumroad.com/products` sąrašo, nes vidinis redagavimo kodas gali skirtis nuo viešo `<slug>-pro` permalink!), skiltyje **Gumroad Discover** pasirink **Category** (`Software Development -> Software & Plugins`), suvesk **5 Tags** iš `<slug>/README.md` 7 skilties ir spausk **Save changes**.
3. Patikrink viešą profilį `https://arturian534.gumroad.com/`: vitrinoje turi būti rodomi tik `Silent Software` plėtiniai (pašaliniams ar bandomiesiems produktams nuimk `Display on profile`).
4. **Niekada nekeisk jau publikuoto produkto `permalink`** (pvz., `unptmq` plėtinyje `easy-scraper`), jei tas URL jau įrašytas į CWS/Edge išsiųstą `popup.js` (`CHECKOUT_URL`).

---

## 6. Kokius aprašus reikia paruošti kiekvienam plėtiniui (Copywriting Checklist)

Ruošiant bet kurį `auto-capital` plėtinį publikavimui, agentas privalo paruošti ir išsaugoti plėtinio `README.md` faile šiuos **7 tekstinius blokus (anglų kalba)**:

1. **`manifest.json` `description` (`<= 132` simboliai):**
   - Trumpas, aiškus sakinys su pagrindiniu raktažodžiu ir „one click“ arba „automatically“ nauda.
2. **Store SEO Title (Chrome & Edge pavadinimas):**
   - Formatas: `<Brand Name> — <Primary Keyword & Core Benefit>` (pvz., `Easy Scraper — Export Tables & Search Results`).
3. **Chrome & Edge Store Full Description:**
   - 1–2 įvadinės pastraipos (kokią problemą ir kam sprendžia įrankis, su natūraliais paieškos raktažodžiais).
   - `KEY FEATURES:` (5 punktai su `•`: pagrindinė funkcija, greitis/eksportas, patogumas, *Minimalist Icon-First UI* su 6 kalbomis, *100% Local & Private*).
   - `HOW TO USE:` (3 trumpi sunumeruoti žingsniai `1. ... 2. ... 3. ...`).
4. **Chrome Privacy Practices atsakymai:**
   - `Single purpose description` (1 sakinys).
   - `Permission justification` kiekvienam `manifest.json` leidimui atskirai (`activeTab`, `scripting`, `storage`, `host_permissions`).
5. **Microsoft Edge Search Terms:**
   - Tiksliai apskaičiuotos `<= 7` paieškos frazės, kiekviena `<= 30` simbolių, bendras žodžių skaičius per visas frazes **`<= 21` žodis**.
6. **Privacy Policy (`PRIVACY_POLICY.md` viešam GitHub Gist):**
   ```markdown
   # Privacy Policy for <Extension Name>

   **Last updated:** <Month Year>

   <Extension Name> ("the Extension") is developed by Silent Software.

   ## 1. Data Collection and Usage
   <Extension Name> extracts and exports data locally. It does not send browsing history or website content to any server.

   ## 2. Permissions
   - **<permission>**: Used solely to <exact local action when triggered by the user>.

   ## 3. Optional PRO License Verification
   When you verify a PRO license, the extension sends the entered key and product ID to Gumroad solely to validate your purchase. In Firefox, the extension first requests permission to send that data.

   ## 4. Third-Party Sharing
   Except for optional verification by Gumroad, the extension does not send user data to third parties. We do not sell user data.
   ```
7. **Gumroad aprašų rinkinys:**
   - **Gumroad Description:** įžanginis sakinys (`Unlock UNLIMITED ... with a one-time Lifetime PRO License Key.`), `WHAT YOU GET:` (5 punktai) ir `HOW TO ACTIVATE:` (3 žingsniai su `🔑` ir `✓`).
   - **Gumroad Summary:** 1 sakinys po pirkimo mygtuku (`Instant Lifetime PRO License Key for <Extension> (Chrome & Edge). Unlocks <benefit>.`).
   - **Gumroad Content Note:** 4 eilučių padėka ir aktyvavimo instrukcija po `License key` bloku.
   - **Gumroad Discover (`Share` skirtukas):** kategorija (`Software Development -> Software & Plugins`) ir 5 paieškos žymos (`tags`).

---

## 7. Kokius paveikslėlius reikia sukurti kiekvienam plėtiniui (Visual Assets Checklist)

Etaloniniai pavyzdžiai yra `easy-scraper/` ir `easy-scraper/img/`. Kiekvienam plėtiniui reikalingas šis **pilnas vizualų rinkinys**:

### 7.1. Plėtinio paketo ikonos (laikomos `<ext>/` šaknyje, įtraukiamos į `.zip`)
| Failas | Matmenys | Formatas | Paskirtis |
|---|---|---|---|
| `icon16.png` | `16 × 16 px` | PNG su permatomu fonu (RGBA) | Naršyklės įrankių juosta (toolbar) |
| `icon48.png` | `48 × 48 px` | PNG su permatomu fonu (RGBA) | `chrome://extensions` ir `edge://extensions` valdymo langas |
| `icon128.png` | `128 × 128 px` | PNG su permatomu fonu (RGBA) | Diegimo langas ir Web Store paketo ikona |

### 7.2. Parduotuvių ir Gumroad grafika (laikoma `<ext>/img/`, NEĮTRAUKIAMA į `.zip`)
| Failas | Matmenys | Griežtas formato reikalavimas | Kur keliamas ir ką vaizduoja |
|---|---|---|---|
| `store_icon_128x128.png` | `128 × 128 px` | PNG su permatomu fonu (`96×96 px` centrinė ikona + `16 px` permatomos paraštės) | **Chrome Web Store -> Store icon\*** |
| `store_screenshot_1280x800.png` *(1–3 vnt.)* | `1280 × 800 px` | **24-bit PNG BE permatomumo (`RGB`, no alpha)** arba JPEG | **Chrome & Edge -> Screenshots\***: tamsus fonas, realus tamsus plėtinio popup + puslapio pavyzdys ir 3–4 ryškūs naudos punktai |
| `small_promo_440x280.png` | `440 × 280 px` | **24-bit PNG BE permatomumo (`RGB`, no alpha)** arba JPEG | **Chrome -> Small promo tile** ir **Edge -> Promotional tile** (rodoma paieškos ir katalogo kortelėse, smarkiai didina paspaudimus) |
| `marquee_promo_1400x560.png` | `1400 × 560 px` | **24-bit PNG BE permatomumo (`RGB`, no alpha)** arba JPEG | **Chrome -> Marquee promo tile** ir **Edge -> Large promotion tile**: didysis reklaminis baneris su logotipu, pagrindine verte ir `Silent Software` prierašu |
| `gumroad_thumbnail_800x800.png` | `800 × 800 px` | PNG / JPEG kvadratas (Gumroad min. `600×600 px`) | **Gumroad -> Thumbnail**: stambi plėtinio ikona + auksinis `PRO` akcentas tamsiame fone |
| `gumroad_cover_1280x720.png` | `1280 × 720 px` | PNG / JPEG (16:9 kraštinių santykis) | **Gumroad -> Cover**: plėtinio PRO skydelio vaizdas, auksinis atrakinimo akcentas ir *Lifetime License* vertė |

### 7.3. Techninė paveikslėlių patikros taisyklė agentams
- **Alfa kanalo klaida:** Chrome Web Store atmeta `1280×800`, `440×280` ir `1400×560` PNG failus, jei juose yra `RGBA` permatomumo sluoksnis. Kuriant ar apdorojant šiuos failus su Python (`Pillow`) ar Node.js, privaloma konvertuoti į `RGB` (`image.convert('RGB')`), kad PNG būtų tikras **24-bit be alpha**.
- **Matmenų ir vizualo patikra:** prieš atiduodant paveikslėlius, patikrink tikslius pikselių matmenis ir peržiūrėk vizualiai, kad tekstai nebūtų nukirpti (ypač prie dešinėje esančio popup rėmelio), nesilietų prie kraštų ir išlaikytų vieningą tamsią `Silent Software` estetiką (`#14171a` / `#10b981` / `#f59e0b`). Jei paveikslėlių generavimui naudojamas OpenCV (`cv2.putText` su Hershey šriftais), tekstuose naudok tik gryną ASCII (`-` arba `|`, o ne UTF-8 brūkšnį `—` ar `•`), nes ne ASCII simbolius Hershey šriftas paverčia į `???`.

---

## 8. Srauto pritraukimas be bendravimo ir darbo eiga agentui

### Be-kontakčio marketingo kanalai (po publikavimo)
1. **Chrome Web Store & Edge Add-ons SEO (nemokamas srautas):** tikslūs raktažodžiai įskiepio pavadinime, pirmose `Description` eilutėse ir 7 Edge `Search terms` frazėse + ryškus `small_promo_440x280.png`.
2. **Mikro-biudžeto Google Search Ads ($5/d., tik *Desktop*):** tikslinės paieškos frazės žmonėms, ieškantiems konkretaus sprendimo ar konkurento alternatyvos (pvz., `"export html table to excel"`, `"instant data scraper alternative"`), vedančios tiesiai į oficialų Chrome Web Store puslapį.
3. **Alternatyvų katalogai ($0):** įtraukimas į *AlternativeTo.net* ir nišinius įrankių katalogus kaip greita, švari, privatumą sauganti alternatyva.
4. **Portfelio kryžminis pardavimas ir PRO paketas (*Bundle*):** išleidus 3–4 tikslinius B2B įrankius, Gumroad platformoje sukurti bendrą `Silent Software B2B Data Bundle — All PRO Keys` paketą (pvz., `€19.99`), o atskirų produktų Gumroad puslapiuose ir `README` aprašuose pridėti nuorodas į kitus `Silent Software` plėtinius.

### Naujų plėtinių idėjų atrankos filtras („Fast Follower“ 1★–2★ metodas)
Ieškant sekančių `auto-capital` įrankių idėjų, taikomi 4 griežti kriterijai:
1. **Įrodyta paklausa:** Chrome Web Store jau yra analogų su `10,000–200,000+` aktyvių vartotojų.
2. **Konkurentų silpnybė (1★ ir 2★ atsiliepimų analizė):** populiarūs analogai yra apleisti, perkrauti reklamomis/registracijomis, prašo perteklinių leidimų, lūžta ant naujo svetainių dizaino arba įvedė brangias mėnesines prenumeratas.
3. **100 % lokali architektūra (0 € serverių kaštų):** problema išsprendžiama grynai naršyklės DOM / JS lygyje be jokio savo backend serverio ar mokamų trečiųjų šalių API (jokių trapių *Thin AI Wrappers*).
4. **Paprastas testuojamumas viešose svetainėse:** pirmenybė įrankiams, kuriuos galima greitai testuoti bet kuriose atvirose svetainėse (Wikipedia, Google, naujienų portaluose, el. parduotuvėse).

### Darbo seka DI agentui ruošiant naują plėtinį
1. **Auditas ir kodas:** patikrink `manifest.json` (MV3, EN aprašas, minimalūs leidimai, ikonos), perkelk UI į *Icon-First Dark UI* su 6 kalbų `I18N`, `?` legenda ir `🔑` Gumroad PRO raktų patikra (`chrome.storage.local`, jei naudojamas `content.js`).
2. **Ikonos ir vizualai:** sugeneruok `icon16.png`, `icon48.png`, `icon128.png` šaknyje bei visus 6 parduotuvių/Gumroad paveikslėlius `<ext>/img/` aplanke (patikrink `RGB` no-alpha ir matmenis).
3. **Aprašai ir pakavimas:** surašyk į `<ext>/README.md` paleidžiamą `.zip` pakavimo komandą bei visus 7 aprašų blokus (Store Listing, Privacy Practices, Edge Search Terms, Privacy Policy Gist tekstą, Gumroad tekstus) ir patikrink, kad `.zip` archyvo šaknyje būtų tik produkciniai plėtinio failai.
4. **Naršyklė Playwright automatizacijai:** jei agentui reikia su Playwright atsidaryti išorines svetaines (Gumroad, Gist, Chrome Web Store, Edge Partner Center ar testuojamus puslapius), naudoti **Brave** naršyklę (`executablePath` į `brave.exe`), o jei jos nėra — **Chrome** (`channel: 'chrome'`).

---

## 9. Praktinė patirtis, įgyta publikuojant `Easy Scraper v1.1.0` (2026-12)

> Ši skiltis — trumpa atmintinė sekančiam agentui. Ji nekeičia aukščiau aprašytų taisyklių, tik pateikia konkrečius radinius, kurie sutaupo laiko.

### 9.1. Naršyklės automatizavimas Linux aplinkoje
- `gh` CLI dažnai nėra; `playwright-core` diegiamas atskirame kataloge (pvz., `/tmp/pw-runner`), o ne sistemiškai.
- Chrome neleidžia `--remote-debugging-port` su numatytuoju profiliu (Chrome 158 blokuoja) — naudok dedikuotą `~/.auto-capital-browser-profile`:
  ```bash
  google-chrome --user-data-dir="$HOME/.auto-capital-browser-profile" --profile-directory=Default \
    --remote-debugging-port=9222 --remote-allow-origins=* --no-first-run --window-size=1400,1000
  ```
- Prieš kiekvieną scenarijų patikrink, ar CDP gyvas: `curl -s http://127.0.0.1:9222/json`.
- `chromium.connectOverCDP('http://127.0.0.1:9222')` prijungia prie jau veikiančio Chrome; `browser.close()` tik atjungia Playwright, bet neuždaro naršyklės.
- `Network.deleteCookies` veikia tik page lygio CDP sesijoje; `Storage.clearDataForOrigin` dažnai grąžina „Internal error“.
- Jei reikia, kad vartotojas prisijungtų, pakelk automatizavimo langą: `DISPLAY=:0 xdotool windowactivate --sync <window_id>` ir paprašyk vartotojo užbaigti login/2FA tame lange.
- Partner Center ir kiti Angular portalai naudoja custom elementus (`v6_he-*`, `formly-*`) su shadow DOM — įprasti `page.locator('input')` gali nieko nerasti; naudok `element.shadowRoot.querySelector(...)` arba `element.click()` per `page.evaluate`.

### 9.2. Chrome Web Store (`devconsole`)
- Po sėkmingo „Submit for review“ viršuje rodoma `Status: Pending review`; aprašymo limitas — 16 000 simbolių (1734 simbolių aprašas praėjo).
- Privacy practices: atsakymus parink pagal 3.3 skiltį, ne pagal laukų indeksus.
- Patogu pirmiausia išsaugoti juodraštį (`Save draft`), tada pateikti (`Submit for review`) su varnele „Publish automatically after it has passed review“.
- DevConsole publisher vardas gali būti rodomas `Silent Software!` (su šauktuku) — tai esamas paskyros vardas, ne klaida.

### 9.3. Microsoft Edge Partner Center — sesijos ir formos
- Pasibaigus sesijai `/api/clientsessioncontext` grąžina **403** (trūksta ACRS/MFA claims). Nepadės nei `localStorage`/`sessionStorage` valymas, nei API atsakymo falsifikavimas — reikia realaus interaktyvaus re-login.
- Sprendimas: ištrinti `*.microsoft.com`, `*.microsoftonline.com`, `login.live.com` slapukus per CDP, tada leisti portalui nukreipti į `login.microsoftonline.com` / `login.live.com` ir paprašyti vartotojo įvesti MFA kodą. Po to `/privacy` ir `/listings` vėl veikia.
- **Store listings** (`.../listings`): redagavimo forma atidaroma JS `click()` į „Edit details“ mygtuką (Playwright `getByRole` kartais jo nemato). Formoje:
  - aprašymas — `textarea[id*="textarea_description"]` (šiuo atveju `#formly_2_textarea_description_1`);
  - paieškos frazės — `input#search-term-0` … `input#search-term-6` (≤ 7 frazės, ≤ 30 simbolių, ≤ 21 žodis);
  - ekrano nuotraukos — mygtukas `Add Image` atidaro file chooser; po įkėlimo palauk ir patikrink `img[alt^="Screenshot"]` (turi būti abu 1280×800).
- **Privacy** (`.../privacy`): checkbox'ai yra `v6_he-checkbox` su shadow DOM `input`. Tikrink laukus pagal jų tekstą; žr. 4.3 skiltį. Po užpildymo `Save & Continue`.
- **Submit** (`.../submission`): pasirink `#testerInfoNo` („No, testers can access…“); tada certification notes tampa neprivalomi, o textarea — `readOnly`. Jei nori palikti pastabas, laikinai nuimk `readonly`, įrašyk tekstą ir spausk header mygtuką `Publish`. Sėkmė → `.../packages/dashboard` su `Extension status: In review`.
- Po submit patikrink `.../packages/dashboard`: turi būti `In review`, o ne `In draft`.

### 9.4. Gumroad
- Cover ir Thumbnail įkeliami tik atitinkamose **Cover** ir **Thumbnail** skiltyse per `https://gumroad.com/products/<permalink>/edit` (nedėk viršelio paveikslėlio papildomai į `Description` tekstinį lauką, nes tuomet viešame puslapyje po pagrindiniu Cover baneriu tas pats paveikslėlis atvaizduojamas antrą kartą); po įkėlimo būtinai `Save changes`.
- Patikra be prisijungimo: `curl -sL https://arturian534.gumroad.com/l/<permalink>` ir `data-page` JSON — `props.product.seller.name`, `props.product.price_cents` + `currency_code`, `cover_url`/`thumbnail_url`.
- Profilio vardas: `https://gumroad.com/settings/profile` → `Update profile`; patikra tame pačiame `data-page` (`seller.name`).
- License key blokas: `Content` skirtukas → `Insert → License key`; po juo 4 eilutės aktyvavimo instrukcijos. `GUMROAD_PRODUCT_ID` turi būti vidinis `product.id`, ne permalink.

### 9.5. GitHub kredencialai, kai `gh` nėra
- HTTPS push be kredencialų: `fatal: could not read Username for 'https://github.com'`.
- Sprendimas: sugeneruok atskirą raktą ir pridėk viešą raktą per naršyklę:
  ```bash
  ssh-keygen -t ed25519 -N '' -C 'art@auto-capital' -f ~/.ssh/<key>
  # https://github.com/settings/ssh/new  (GitHub gali prašyti sudo/2FA — tada paprašyk vartotojo; šioje sesijoje neprašė)
  git remote set-url origin git@github.com:<user>/<repo>.git
  git config core.sshCommand "ssh -i ~/.ssh/<key> -o IdentitiesOnly=yes"
  ```
- Commit'ams naudok `git -c user.name='art' -c user.email='art@art.lt' commit ...`, jei repo `user.name` neteisingas.
- Po push patikrink `git status --short` (turi būti tuščia) ir `git log -1 --format='%h %an <%ae> %s'`.

### 9.6. Repo higienos patikra
- `git ls-files` + `.gitignore`: `*.zip`, `.idea/`, `*.iml`, `browser_data/`, `.env*` neturi būti tracked.
- Šio ciklo metu pašalintas `gmail-unclip/tst.txt` (darbinis pokalbio failas) — commit `f34e406`.

### 9.7. Galutinės būsenos patikros šablonas
```text
CWS:     https://chrome.google.com/webstore/devconsole/<publisher>/<extension-id>/edit  → Status: Pending review
         (be logino) https://chromewebstore.google.com/detail/<slug>/<extension-id>  → Version / Updated data
Edge:    https://partner.microsoft.com/en-us/dashboard/microsoftedge/<extension-id>/packages/dashboard
         → "UPDATE - <Extension> Version <x> | In review" + publikuota "Version <x> | Live"
Gumroad: curl -sL https://arturian534.gumroad.com/l/<permalink> → data-page JSON: seller.name, price, cover, thumbnail
Gist:    curl -sL https://gist.githubusercontent.com/<user>/<gist-id>/raw → "Optional PRO License Verification"
Git:     git status --short && git log -1 --format='%h %an <%ae> %s'
```

### 9.8. Kosmetinių atnaujinimų operacijos (Gumroad viršelis, CWS/Edge screenshot)
- **Gumroad viršelio keitimas:** `Add cover` → dialogas „Upload images or videos“ → būtinai spausk **„Computer files“** (ne „External link“) ir įkelk per `page.waitForEvent('filechooser')`. **Nenaudok `input[type=file]` tiesiogiai:** pirmas toks input priklauso `Description` redaktoriui, todėl paveikslėlis įsiterps į aprašymą ir viešoje puslapyje atsiras dubliuotas `<figure><img>`.
- **Naujo viršelio aktyvavimas:** įkeltas viršelis atsiranda kaip papildoma kortelė `[role=tablist][aria-label="Product covers"] [role=tab]`; pirmiausia spausk ant naujos kortelės (`aria-selected="true"`), tada užvesk pelę ant seno viršelio ir spausk raudoną `[data-remove-cover]` X (patvirtinimo nėra), galiausiai `Save changes`.
- **Viršelio patikra:** `data-page` → `covers[0].original_url`; atsisiuntus failą, `Pillow` `ImageChops.difference` su repo failu turi duoti `bbox=None` (arba `mean diff = 0.0`). `description_html` turi prasidėti `<p>Unlock ...`, o ne `<figure><img`.
- **Dubliuoto aprašymo paveikslėlio šalinimas:** redaktoriuje spausk ant `<img>` ir `Delete`; patikrink, kad `innerHTML` prasideda `<p>` ir nebeliko `node-image`.
- **CWS screenshot keitimas (`devconsole` → Store listing):** failų input eilė yra `[Store icon, Screenshot add, Small promo, Marquee]`; `setInputFiles` į screenshot input **prideda naują** screenshot (Screenshot 3), o ne pakeičia esamą. Teisinga seka: `[aria-label="Remove image Screenshot 1"]` → dialoge spausk **„Remove“** → įkelk naują failą → `[aria-label="Reorder image move left: Screenshot N"]`, kol naujas atsidurs pirmas → `Save draft` (pasirodo „Item saved.“) → `Submit for review` → dialoge palik varnelę „Publish automatically after it has passed review“ → dar kartą `Submit for review`. Rezultatas: `Status: Pending review`, bet publikuota versija lieka gyva.
- **CWS sesijos expiry:** devconsole nukreipia į Google `Verify that it's you` (`accounts.google.com/v3/signin/confirmidentifier`). To apeiti negalima — reikia, kad vartotojas tame pačiame automatizavimo Chrome lange įvestų slaptažodį ir 2FA; po to URL pats grįžta į `devconsole`.
- **Edge listings screenshot keitimas, kai paketo atnaujinimas jau `In review`:** `.../listings` → „Edit details“ → `[aria-label^="Delete screenshot"]` (patvirtink) → `Add Image` (file input `multiple=false`, failai po vieną) → `Save draft` → `Close` → header `Publish` → `.../submission` (`#testerInfoNo`, certification notes) → `Publish`. Listing pateikimas yra atskiras nuo paketo, todėl saugus ir nekeičia jau vykstančios paketo peržiūros; dashboard rodys `UPDATE - ... | In review`, o publikuota versija liks `Live`.
- **Versijos patikra be logino:** CWS viešas puslapis rodo `Version` ir `Updated` datą; realiai platinamą versiją galima patikrinti per CRX:
  ```bash
  curl -sL "https://clients2.google.com/service/update2/crx?response=redirect&prodversion=<ver>&acceptformat=crx2,crx3&x=id%3D<extension-id>%26uc" -o cws.crx
  # CRX → ZIP (ieškok 'PK\x03\x04'), tada: unzip -p cws.zip manifest.json
  ```

### 9.9. Naujo plėtinio publikavimo patirtis (`Lead Extractor v1.0.0`, 2026-12)
- **`lead-extractor.zip` pakavimas Linux aplinkoje:** `powershell.exe` gali nebūti, todėl naudok Python `zipfile` su sąrašu `manifest.json,popup.html,popup.js,lead-engine.js,icon16.png,icon48.png,icon128.png` (failai ties `.zip` šaknyje). Prieš įkeldamas patikrink `unzip -t`.
- **Edge paketo įkėlimas:** „Something went wrong“ dažniausiai reiškia, kad failas įkeltas per paslėptą `input[type=file]` be pilno Angular įvykių ciklo. Patikimesnis būdas: spausk **„Browse your files“** ir naudok `page.waitForEvent('filechooser')`; po to palauk, kol atsiras „Your current package has been verified“, ir tik tada `Continue`.
- **Edge Properties:** kategorija yra native `<select id="formly_8_customselect_propertyDetails.category_1">`; pasirink `Productivity`, palik tuščius Website/Support, `Save & Continue`.
- **Edge Privacy:** matomi `textarea` laukeliai skirti paskirčiai ir leidimams, privacy URL - `input[type=text]`. Remote code klausimas yra `v6_he-radio` pora.
- **Edge Store listings:** `Extension name` yra `disabled` (imamas iš `manifest.json`), todėl SEO pavadinimo pakeisti negalima neperleidus paketo. Failų input eilė: `[logo, small promo, screenshot, large promo]`; screenshot įkėlimui reikia spausti sekcijos `v6_he-button.spacer-sm-bottom` kiekvienam papildomam paveikslėliui. Po `Save draft` puslapis gali grįžti į `properties` — tai normalu, listing lieka išsaugotas (`Complete`).
- **Edge Search terms:** įvedimas vyksta per `input#last-search-item` + `Enter` kiekvienai frazei; laukas po kiekvieno įvedimo atsikuria.
- **CWS naujas item:** įkelk `.zip` per „New item“ dialogą; gaunamas ID iškart. **Kategorijos spąstai:** sąraše „PRODUCTIVITY“ yra `disabled` grupės antraštė (`li[role=option]` su `OWXEXe-OWB6Me`), o pasirenkama kategorija yra vaikinė — rink **„Workflow and planning“** (tinka duomenų eksporto įrankiui). Rinkti reikia realiu pelės kliku (`page.mouse.click(x,y)`) tos `li` centro, nes Playwright `click()` blokuoja Material overlay, o `li.click()` per JS Angular neapdoroja.
- **CWS Privacy:** `textarea` laukeliai skirti paskirčiai ir leidimams, privacy URL - `input[type=text]`. Atskiro remote-code klausimo šioje formoje tuo metu nebuvo.
- **CWS submit:** `Submit for review` aktyvus tik kai kategorija išsaugota; dialoge palik varnelę „Publish automatically after it has passed review“ ir spausk dialogo `Submit for review`. Sėkmė → `Status: Pending review`.
- **Nauji ID (Lead Extractor):** CWS `pejfcfdcamfmmgmcmiogklcehbfdfdmc`; Edge Product `c557144c-7b24-4cd8-aa81-02bb0811c3cc`, Store ID `0RDCKF0HBH09`, CRX ID `ahdcbggnondfjpogamnnhmhbmimhcflf`; Gumroad `lead-extractor-pro`, `product.id = v6GdedvLfG2IGyvfyx43NQ==`; Gist `0c42f3c0fb4ba728bbb128e9df60e8d9`.
- **CWS atmetimas dėl „excessive keywords“ (2026-12, Lead Extractor):** pirmoji versija atmesta (`Violation type: Spam and placement in the Store`, `Yellow Argon`) todėl, kad apraše buvo išvardinti socialiniai tinklai „LinkedIn, X/Twitter, Instagram, Facebook, GitHub, YouTube, TikTok, and Telegram“. Taisyklė: **niekada nevardyk prekės ženklų sąrašo apraše** — rašyk bendrai („professional and social media profile URLs from major networks“). Ištaisius aprašą, pakanka `Save draft` → `Submit for review` tame pačiame item’e (naujo ID nereikia); statusas grįžta į `Pending review`.
- **Edge listing keitimas, kol paketas `In review`:** `Store listings` → redagavimas išsaugomas kaip juodraštis, bet `Publish` grąžina „Your extension is in-review. Update cannot be published right now“. Tokiu atveju listing pakeitimą reikia publikuoti po to, kai pasibaigia paketo peržiūra.

### 9.10. B grupės Edge / Gumroad publikavimo ir testų įžvalgos (2026-12-11)
- **Gumroad `product.id` tikslus registras (*case-sensitivity*):** `POST https://api.gumroad.com/v2/licenses/verify` su netikru raktu grąžina `{"success":false,"message":"That license does not exist for the provided product."}` net ir tuo atveju, kai `product_id` yra neteisingas arba skiriasi raidžių registras (pvz., `7CFbGQB_lHEADDKx9zBZyQ==` vietoj tikrojo `7CFbGQB_lHEadDKx9zBZyQ==` faile `order-exporter/popup.js`). Todėl `GUMROAD_PRODUCT_ID` privaloma imti tiesiogiai iš `data-page` JSON `props.product.id` (arba Gumroad `Content` skirtuko API ID) ir nelaikyti netikro rakto 404 atsakymo `product_id` teisingumo įrodymu.
- **Edge `Privacy` Shadow DOM (`v6_he-*`):** puslapyje pirmasis `textarea` DOM'e yra paslėptas AI asistento laukas (`disabled aria-label="Message AI Assistant"`), todėl formos laukams naudok `textarea:not([disabled])` ir `input[type="text"]:not([disabled])`. Būtina paspausti `Save & Continue` per `Availability`, `Properties` ir `Privacy` (su aiškiai pažymėtu `v6_he-radio` „No“), kitaip `Publish` mygtukas lieka išjungtas.
- **Edge `Store listings` failų įkėlimas:** naujam plėtiniui **privalomas `Extension logo *`** (`300×300` / min. `128×128` — tinka `img/store_icon_128x128.png`). Įkėlus vienos sekcijos failą (pvz., `Small promo`), jos `<input type="file">` išnyksta iš DOM, todėl fiksuoti `.nth()` indeksai pasislenka; patikimiausia kiekvieną `<input type="file">` surasti pagal tėvinio bloko dydžio tekstą (`300 x 300`, `440 x 280`, `1280 x 800`), naudoti `setInputFiles` ir po kiekvieno įkėlimo laukti atitinkamo `img[alt*="..."]` elemento.
- **Edge `Publish` iš `Store listings`:** tiesioginė navigacija `page.goto(.../submission)` neužkrauna Angular būsenos (rodo tuščią rėmą). Vietoje to eik į `.../listings` ir spausk `Publish` mygtuką — dabartinėje Partner Center versijoje tai gali iškart pateikti plėtinį (`In review`) arba atidaryti `/submission` su `#testerInfoNo`.
- **Unit testų suderinamumas po `GUMROAD_PRODUCT_ID` įrašymo:** `tests/e2e/*.test.cjs` ir `release-and-commercial.test.cjs` keisdami `popup.js` privalo naudoti `/const GUMROAD_PRODUCT_ID = '[^']*';/` (o ne tik tuščią `''`), ir prireikus turėti atsarginį `chromium` Paleidimą, jei `channel: 'msedge'` aplinkoje neįdiegtas.

### 9.11. CWS DevConsole publikavimas per CDP ir 3 plėtinių limitas (2026-12-11)
- **Aplankos limitas (svarbiausia):** `Silent Software!` leidėjo paskyroje galioja **3 plėtinių limitas** (`3/3 extension limit`), skaičiuojant `Published` + `Pending review` elementus; `Draft` į limitą neįeina. `New item` įkelia `.zip` ir sukuria juodraštį net viršijus limitą, bet `Submit for review` lieka `disabled`, o `Why can't I submit?` rodo „You have published the maximum allowed number of 3 extensions… (Request increase)“. `Request increase` paspaudimas parodo „Request limit reached“ — naują prašymą galima teikti tik praėjus 24 val. nuo ankstesnio; limitą didina tik Google.
- **Tvarka:** pirmiausia pildyti visą juodraštį (`Store listing` + `Privacy` + `Save draft`) ir tik tada spausti `Submit for review`. Kai limitas pakeltas, pakanka atidaryti `<id>/edit/listing` ir pateikti be naujo `.zip` įkėlimo.
- **`Submit for review` mygtukas yra `Store listing` puslapyje**, ne `Package`. `Package` skirtuke tik `Upload new package`. Sėkmės dialoge varnelė „Publish automatically after it has passed review“ jau būna pažymėta — patvirtinti reikia **dialogo** mygtuką `Submit for review`.
- **Paketo įkėlimas esamam plėtiniui:** `Upload new package` → dialoge `input[type=file]` (`.zip,.crx`) → `setInputFiles`, po −8 s `Draft Version` pasikeičia. Papildomas `Proceed`/`OK` spaudimas nebereikalingas, bet nekenkia.
- **Kategorijos ir kalbos pasirinkimas:** abu laukai yra `[role=combobox]` (`0` = Category, `1` = Language). Patikimiausia: paspausti combobox, **įvesti tekstą** (`page.keyboard.type('English')`) ir spausti realiu pelės paspaudimu `[role=option]` su tiksliu tekstu (`Workflow and planning`, `English`). Kitu atveju pasirinkimas lieka „Select a language“, ir `Submit` lieka `disabled`.
- **Paveikslų įkėlimas:** 4 `input[type=file]` (`multiple=false`) tvarka yra `[Store icon, Screenshots, Small promo tile, Marquee promo tile]`; antras screenshot įkeliamas į tą patį Screenshots lauką (`setInputFiles` antrą kartą), ir abu atsiranda kaip `Screenshot 1` / `Screenshot 2`. Laukus rasti pagal tėvinio bloko tekstą, nes po įkėlimo indeksai gali kisti.
### 9.12. Kodo peržiūros pataisymai (2026-12-11)
- **Deduplikacijos raktas neturi mažinti kelio raidžių:** `canonicalProductUrl` (`catalog-engine.js`) ir `normalizeRowUrlKey` (`catalog-exporter/popup.js`) anksčiau vertė visą `pathname` ir užklausos reikšmes į mažąsias raides. Tai sulieja skirtingus produktus (`/products/Red-Shirt` ir `/products/red-shirt`) case-sensitive serveriuose. Mažinti galima tik `origin` ir parametrų vardus, o kelio bei reikšmių raidžių dydį išsaugoti.
- **`LICENSE_SCOPE` privalo būti eilutė:** `property-exporter` ir `order-exporter` turėjo `GUMROAD_PRODUCT_ID || true`. Tuščio produkto ID atveju saugoma reikšmė būtų `true` (boolean), o nuskaitymas lygina su ta pačia konstantu — todėl visur naudok `|| 'development'`, kaip `catalog-exporter` ir `review-exporter`.
- **Išsaugotų sąrašų validacija:** prieš sujungiant ir atvaizduojant `chrome.storage.local` sąrašą tikrink `Array.isArray(row)`, tikslų stulpelių skaičių (`CSV_HEADER.length + 1`) ir kad visos reikšmės būtų eilutės. Be to senas ar sugadintas įrašas lūžtų `getRowDedupeKey` (`row[10]`). Pridėta `validCatalogRows` ir `validOrderRows`.
- **Pirkimo mygtukas be produkto ID:** `lead-extractor` slėpė `btnBuy` tik kai `isPro`; pridėta `|| !GUMROAD_PRODUCT_ID`, kad nesukonfigūruotas plėtinys nerodytų pirkimo nuorodos (AGENTS 2.4).
- **Testų fixtures po `LICENSE_SCOPE` pataisymo:** `tests/e2e/property-exporter.test.cjs` ir `order-exporter.test.cjs` `openPopup` dabar turi `proScope` parametrą. Testams su tuščiu produkto ID naudok `proScope: 'development'`; palikti `pro: true` be `proScope` reiškia seną boolean vėliavėlę, kuri sąmoningai neturi atrakinčio PRO.
- **Patikra po submit:** grįžti į `devconsole/<publisher>` ir skaityti lentelę. `Catalog & Price Exporter` (`anmljpcfflphldcbjclohajmmpgbiimm`) → `Pending review`; `Property Exporter` (`kkmcmbbfgppkfnjhaejdammfagijfdog`) → `Draft` (pasirengęs, blokuoja limitas). Abiejų atnaujinimai (`easy-scraper v1.1.1`, `lead-extractor v1.0.1`) po pateikimo tapo `Published - public`.

### 9.13. Raktažodžių, paveikslėlių ir gyvo parduotuvių audito taisyklės (2026-12-12)
- **Edge `input#last-search-item` pirmojo raktažodžio spąstai:** vedant 7 paieškos frazes automatizacijos būdu iškart atidarius `Edit details`, Angular forma dar nebūna pilnai inicializavusi fokuso ir **pradangina pirmąją (svarbiausią) frazę** (taip `catalog-exporter`, `property-exporter` ir `review-exporter` liko su 6/7 frazėmis). **Taisyklė agentui:** paspausk `input#last-search-item`, palauk ~300 ms, vesk frazes po vieną su `Enter` ir po kiekvienos patikrink, kad sukurtų lustų (chips) skaičius padidėjo vienetu. Prieš spausdamas `Save draft` privalomai įsitikink, kad DOM'e yra lygiai **7 paieškos lustai**.
- **Edge `Large promotion tile` (`1400x560`) nepamiršimas:** ankstesniuose aprašuose prie Edge buvo paminėtas tik `small_promo_440x280.png`, todėl `property-exporter` ir `review-exporter` buvo publikuoti be `marquee_promo_1400x560.png`. Edge `Store listings` visada įkelk visus 5 failus (`store_icon_128x128.png`, `small_promo_440x280.png`, `marquee_promo_1400x560.png` ir abu `1280x800` screenshot'us).
- **Gumroad `Share -> Gumroad Discover` žymos ir redagavimo URL:** produkto `Product` ir `Content` skirtukai neužpildo paieškos žymų (`tags_data: []`). Būtina atidaryti produkto `Share` skirtuką, parinkti **Category** (`Software Development -> Software & Plugins`) ir suvesti **5 Tags** iš `<slug>/README.md`. Atsimink: jei kūrėjas pakeitė viešą permalink į `<slug>-pro`, vidinis Gumroad redagavimo URL vis tiek naudoja pirminį trumpą kodą (pvz. `/products/bizboq/edit/share`), todėl redagavimo nuorodą visada imk iš `https://gumroad.com/products` lentelės arba `STORE_FIXES.md`.
- **Chrome Web Store atskiro raktažodžių lauko neturi:** neieškok `keywords`/`tags` įvesties CWS DevConsole — paieška indeksuoja tik `manifest.json` (`name`, `description`) ir `Store listing -> Description`.
- **Versijų sinchronizacija tarp CWS ir Edge:** jei po pateikimo peržiūrai repozitorijoje atsirado kodo pataisų (pvz. `catalog-exporter` `1054bdb`), niekada nekelk paketo tuo pačiu versijos numeriu ir nekelk kol vyksta `Pending review` / `In review`. Sulauk patvirtinimo, pakelk `manifest.json` versiją (`1.0.0 -> 1.0.1`), perrink su `node scripts/release-prep.mjs <slug>` ir įkelk į abi parduotuves.
- **Privaloma patikra be logino po kiekvieno publikavimo ar taisymo:**
  1. **Edge API:** `curl -s "https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/<edgeCrxId>?hl=en-US&gl=US"` -> patikrink `version`, `String(searchKeywords).split(',').filter(Boolean).length === 7` (įskaitant 1-ą raktažodį!), `screenshots.length === 2` ir `Boolean(largePromotionImage?.uri)`.
  2. **Gumroad:** `curl -sL https://arturian534.gumroad.com/l/<permalink>` (`data-page` JSON: `product.id` sutampa su `popup.js`, `is_licensed === true`, `price_cents === 999`, `covers.length === 1`, `description_html` be `<img`) ir `curl -sL https://arturian534.gumroad.com/` (`tags_data` turi 5 žymas kiekvienam produktui, profilyje nėra pašalinių nemokamų produktų).
  3. **Gyvi CWS ir Edge CRX paketai:** atsisiųsk CRX binarus, išpakuok nuo `PK\x03\x04` baito ir įsitikink, kad išplatintame `popup.js` įrašytas tikras `GUMROAD_PRODUCT_ID` ir `?wanted=true`.

### 9.14. Kodo peržiūros ir viešo audito pataisymai (2026-12-12)
- **Firefox duomenų sutikimo reikalavimas tapo audito taisykle:** Firefox paketas (`<slug>-firefox.zip`) deklaruoja `browser_specific_settings.gecko.data_collection_permissions.optional = ['authenticationInfo']`, todėl `popup.js` prieš licencijos patikrą privalo iškviesti `browser.permissions.request({ data_collection: ['authenticationInfo'] })`. `scripts/release-prep.mjs` dabar tikrina šią eilutę, kai `GUMROAD_PRODUCT_ID` įrašytas; be jos auditas grąžina klaidą ir paketas nesukuriamas. Taip AMO paketas negali likti be sutikimo, net jei ateityje kas nors perrašys `verifyLicenseKey`.
- **`order-exporter` licencijos užklausa neturėjo laiko limito:** kiti 5 plėtiniai naudoja `AbortSignal.timeout(10000)`, o `order-exporter` ne. Be limito lėtas tinklas palieka `btnVerify` išjungtą. Visose licencijos užklausose laikyk 10 s limitą.
- **`review-exporter` tikrino `resp.ok` po `json()`:** netinkamas atsakymas (HTML klaida) virsdavo `verifyError` vietoje `invalidKey`. Taisyklė: pirmiausia `if (!resp.ok) return false;`, tik tada `await resp.json().catch(() => ({}))`.
- **Gumroad profilio HTML struktūra pasikeitė (2026-12):** produktai nebe `props.products`, o `props.sections[].search_results.products`. Senoji viešo audito `node -e` eilutė nieko nespausdindavo ir atrodydavo sėkminga. Todėl vietoje kopijuojamų eilučių yra `scripts/store-audit.mjs` (Edge + Gumroad, `PASS`/`WARN`/`FAIL`, EXIT=1 tik esant `FAIL`) ir testai `tests/e2e/store-audit.test.cjs`. Jei Gumroad vėl pakeis žymėjimą, testai ir skriptas aiškiai praneš, o ne tylės.
- **`WARN` ir `FAIL` atskirtis:** dar neviešas įrašas (Edge `In review` → API `HTTP 404`) yra `WARN`, o viešas, bet neteisingas įrašas (6/7 raktažodžių, `tags: 0`) yra `FAIL`. Taip auditas gali būti naudojamas CI net tuo metu, kai dalis įrašų dar peržiūroje.
- **Šiame kompiuteryje nėra parduotuvių sesijos:** `~/.auto-capital-browser-profile` ir CDP `9222` neegzistuoja, todėl Edge Partner Center, Gumroad ir CWS veiksmus atlikite mašinoje su prisijungtomis paskyromis. Be sesijos nelieskite parduotuvių įrašų ir nebandykite apeiti prisijungimo.

### 9.15. Edge, Gumroad ir CWS pataisymai su prisijungusia sesija (2026-12-12)
- **Naršyklės profilio paleidimas turi būti atskirtas nuo terminalo:** `google-chrome ... &` su `nohup` žūva, kai `run_terminal_command` baigiasi pagal laiko limitą (procesų grupė nužudoma). Veikia `setsid google-chrome ... < /dev/null &` su `process_type: BACKGROUND`, tada `curl -s http://127.0.0.1:9222/json/version` patvirtina CDP.
- **CDP be papildomų paketų:** Node 22+ turi globalų `WebSocket`, todėl mažas `/tmp/cdp.mjs` (fetch `/json/list`, `Page.navigate`, `Runtime.evaluate`) pakanka. `PUT /json/new?url=...` šioje Chrome versijoje atidaro `about:blank`, todėl naviguok per `Page.navigate`. Didesniems scenarijams `npm i playwright-core` atskirame `/tmp/pw-runner` kataloge ir `chromium.connectOverCDP('http://127.0.0.1:9222')`.
- **Edge Search terms:** `input#last-search-item` reikšmė įrašoma per native setter + `input`/`change` įvykius, tada atskiru žingsniu (po ~1,5 s) spaudžiama nuoroda **`Add Term`**. `Enter` lusto nesukuria. Jei tarp šių veiksmų įkeliamas paveikslėlis ar formą perpiešia Angular, reikšmę reikia įrašyti dar kartą.
- **Edge mygtukai:** `Save draft`, `Close`, `Publish` yra `span` tekstai custom elementuose `v6_he-button`, ne `<button>`. Spausk pagal `span` tekstą; submission lange `Publish` — realiu pelės kliku į `v6_he-button` centrą (tada mygtukas rodo `Publishing`, o po ~10 s nukreipia į `packages/dashboard` su `In review`).
- **Edge SPA praranda produkto ID:** po `Save draft` ir `Close` URL kartais lieka `.../microsoftedge/`. Tada atidaryk naują skirtuką su pilnu `.../listings` URL; SPA būsena atsistato.
- **Gumroad kategorija ir žymos:** `https://gumroad.com/products/<permalink>/edit/share` → pirmas `input[role=combobox]` yra kategorija (`Software Development > Software & Plugins`), laukas su `maxlength="20"` yra žymos (kiekvieną įvesk ir spausk `Enter`). Išsaugota kategorija ir žymos **neatsiranda viešame `data-page` JSON** (2026-12), todėl `scripts/store-audit.mjs` žymes tikrina tik jei laukas yra.
- **Gumroad Discover sąlygos:** Discover įjungiamas tik produktui su bent 1 pardavimu ir paskyrai su `$100` balansu, bet kategoriją ir žymas išsaugoti leidžia ir be to.
- **Gumroad produkto meniu neturi `Unpublish`:** liko `Duplicate`, `Archive`, `Report piracy`, `Delete permanently`. Paslėpti pašalinį produktą galima tik `Archive` (grįžtama) arba `Delete` (negrįžtama) — abu keičia savininko duomenis, todėl pirma paklausk savininko.
- **CWS `3/3` limitas:** `Submit for review` neaktyvus, kol nepadidintas limitas. `Request increase` priima vieną užklausą per 24 val., todėl pakartotinas bandymas tą pačią dieną grąžina „Request limit reached“.
- **AMO pirmas pateikimas:** reikia priimti „Add-on Distribution Agreement“ ir įvesti `Display Name` (`Silent Software`). Mozilla reikalauja 2FA (TOTP) prieš leisdama pateikti.
- **AMO `slug` ≤ 30 simbolių ir paslėptas:** `<slug>-silent-software` tinka, kai telpa į 30; ilgiems naudok `<slug>-pro`. Reikšmę įrašyk per native setterį, ne `page.fill` (laukas `display:none`).
- **AMO `Edit Product Page` neturi `input[type=file]`:** ekrano nuotraukų ir žymų per šią formą įkelti nepavyko; tai daryti reikės AMO UI rankiniu būdu arba kai bus leidžiama po peržiūros.
- **AMO API kol įrašas `Awaiting Review` grąžina `HTTP 401`, ne 404:** todėl `scripts/store-audit.mjs` 401/403/404 laiko `WARN`.

---

## 10. Automatinis MV3 PRO E2E testavimas su Playwright (`TESTING_GUIDE.md`)

Prieš publikuodamas plėtinį (arba išleisdamas atnaujinimą), paleisk regresijas ir PRO scenarijus su vietiniais maketais:
- Pilnas testavimo gidas bet kuriam DI agentui ir kūrėjui: [`TESTING_GUIDE.md`](./TESTING_GUIDE.md).
- **Pagrindinis principas („Staged Temp Extension“):** produkcinis `manifest.json` (`["activeTab", "scripting", "storage"]`) lieka 100 % nepaliestas, o Playwright testų paleidiklis (`tests/e2e/*.e2e.mjs`) nusikopijuoja plėtinį į `os.tmpdir()`, laikinoje kopijoje prideda `__test_sw.js` (`extId` nustatymui), `<all_urls>` + `tabs` ir `chrome.tabs.query` maršrutizatorių į atidarytą `https://` tabą, bei paleidžia `chromium.launchPersistentContext(..., { channel: 'chromium', headless: true })`.
- Testai tikrina nemokamą limitą, PRO aktyvaciją, išsaugotų duomenų sujungimą, filtrus, CSV atsisiuntimą ir TSV iškarpinę.
- Esami rinkiniai (paleidžiama iš repo šaknies; prieš tai `cd tests/e2e && npm install`, jei dar nėra `node_modules`):
  ```bash
  node tests/e2e/easy-scraper.e2e.mjs       # 69/69
  node tests/e2e/lead-extractor.e2e.mjs     # 82/82
  node tests/e2e/catalog-exporter.e2e.mjs   # 73/73
  node tests/e2e/property-exporter.e2e.mjs  # 49/49
  node tests/e2e/review-exporter.e2e.mjs    # 50/50
  node tests/e2e/order-exporter.e2e.mjs     # 50/50
  ```
  Bendri pagalbiniai metodai (staging, popup, CSV/TSV, fixture serveris) yra `tests/e2e/lib/harness.mjs`. Live smoke matrix sąmoningai ribojamas tik viešų testavimo svetainių (`books.toscrape.com`, `webscraper.io`, `scrapeme.live`, `quotes.toscrape.com`) neigiamoms/teigiamoms patikroms (po 1 užklausą domenui su pauzėmis), kad nebūtume užblokuoti kaip robotai.
- **Greiti regresiniai testai (be staging):** `node --test tests/e2e/<ext>.test.cjs` (pvz., `order-exporter.test.cjs`, `lead-extractor.test.cjs`, `catalog-exporter.test.cjs`). Šablonas: `chromium.launch({ channel: 'msedge' })`, `context.route('**/*')` blokuoja tinklą ir grąžina fixture HTML, variklis paleidžiamas per `page.evaluate(engineSource)`, o popup testuojamas su netikru `chrome.*` (`addInitScript`). Bug fix'ui pirma parašyk krentantį testą.
- **Windows spąstai:** `harness.mjs` naudoja `channel: 'chromium'`, bet Playwright bundled Chromium gali būti neįdiegtas (`Executable doesn't exist ... chromium-XXXX`). Visi šeši `tests/e2e/*.e2e.mjs` dabar turi automatinį atsarginį persijungimą į `channel: 'msedge'` ir 4 s ribotą `context.close()` laikmatį, todėl `harness.mjs` lieka nepaliestas.
- **Edge `browser.close()` gali pakibti po `node --test`:** visi testai praeina, bet procesas laukia Edge pagalbinių procesų. Paleidžiant su `node --test --test-force-exit tests/e2e/<ext>.test.cjs`, procesas švariai užsidaro su `exit code 0` iškart po visų testų pabaigos.
- **Vietinės regresijos be išorinių svetainių:** komandos [Property Exporter README](./property-exporter/README.md) ir [Review Exporter README](./review-exporter/README.md). Jei MV3 rinkiniui trūksta Playwright Chromium, iš `tests\e2e` paleisk `npx playwright install chromium`. Jei Edge pakimba jau po patikrų, patikrink `browser.close()` su tuščia sesija ir atskirai nurodyk scenarijų rezultatą bei tai, ar testų procesas užsibaigė.
- **Komercinio DOM regresijos:** pagal nutylėjimą naudok vietinius `--archetypes` maketus. Svetainės kopiją naudok tik turėdamas leidimą, pašalink privačius duomenis ir laikyk ją ignoruojamame `tests/fixtures/commercial/`; žr. [`TESTING_GUIDE.md`](./TESTING_GUIDE.md).
