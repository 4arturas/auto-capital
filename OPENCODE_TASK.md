# Instrukcija `opencode` agentui - Visu 6 pletiniu saugi patikra ir publikavimas (Gumroad + Chrome Web Store + Edge Add-ons)

Sis failas yra pagrindinis zingsnis po zingsnio darbu planas **`opencode` CLI** agentui (ir kurejui namuose), kad visi 6 `auto-capital` repozitorijos pletiniai butu saugiai patikrinti ir supublishinti i **Gumroad**, **Google Chrome Web Store (CWS)** bei **Microsoft Edge Add-ons**.

Pries pradedamas perskaityk:
- [`AGENTS.md`](./AGENTS.md) - ypatingai **2.4** (tikras vidinis base64 `GUMROAD_PRODUCT_ID`), **7.2-7.3** (PNG be alpha) ir **9.1-9.9** (CDP sesija ant `9222` porto, CWS kategorijos paspaudimas peles koordinatemis, CWS *Spam and placement* draudimas mineti svetimus prekes zenklus, Edge `filechooser` ir `v6_he-checkbox` shadow DOM niuansai).
- [`OPENCODE_TEST.md`](./OPENCODE_TEST.md) - automatiniai Playwright MV3 E2E testai ir **3 lygiu saugus anti-ban komerciniu svetainiu testavimas** (`tests/e2e/safe-commercial-test.mjs`).

---

## Greitas starto promptas `opencode` agentui

Paleisk `opencode` repozitorijos saknyje ir paduok:

```text
Perskaityk OPENCODE_TASK.md, OPENCODE_TEST.md ir AGENTS.md (ypac 9.1-9.9 skiltis).
1) Atsinaujink repo ir prasuk node scripts/release-prep.mjs bei node tests/e2e/safe-commercial-test.mjs --archetypes.
2) Jei per CDP (127.0.0.1:9222) atidaryti komerciniu svetainiu tabai arba yra issaugotu puslapiu tests/fixtures/commercial/, prasuk saugia pasyvia patikra (--cdp-inspect / --replay) be jokio automatinio naršymo.
3) Pagal OPENCODE_TASK.md matrica atnaujink jau publikuotus pletinius (easy-scraper v1.1.1, lead-extractor v1.0.1) ir viena po kito pilnai uzregistruok bei supublishink 4 naujus pletinius (catalog-exporter, property-exporter, review-exporter, order-exporter): Gist -> Gumroad EUR 9.99 + internal base64 product.id i popup.js -> node scripts/release-prep.mjs <slug> -> gyva PRO rakto patikra -> Chrome Web Store -> Microsoft Edge Add-ons.
4) Irasyk visus gautus ID i README.md bei AGENTS.md, sukomitink (be *.zip!) ir atlik git push.
```

---

## 1. Visu 6 pletiniu publikavimo matrica

Visi 6 pletiniai turi MV3 manifestus su minimaliais leidimais, 6 kalbu tamsu UI, griezta Gumroad API patikra, CWS-saugius aprasus `<slug>/README.md` (be svetimu prekes zenklu) ir visus 10 patikrintu PNG failu.

### A grupe - Jau sukurti parduotuvese (reikia tik ikelti nauja `.zip` paketo versija)

| Aplankas | Nauja versija | Gumroad (`product_id` jau irasytas!) | Chrome Web Store ID | Microsoft Edge Product ID / Store ID | Ka reikia atlikti `opencode` |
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
   *(Skriptas `scripts/release-prep.mjs` veikia tiek Linux, tiek Windows be jokiu papildomu priklausomybiu: patikrina `manifest.json`, JS sintakse, PNG matmenis bei RGB no-alpha sluoksni, CWS prekes zenklu higiena ir sugeneruoja svarius 7 failu `<slug>/<slug>.zip` archyvus.)*

2. Prasuk automatinius testus ir offline komerciniu maketu patikra (0 isorinio tinklo uzklausu):
   ```bash
   node tests/e2e/safe-commercial-test.mjs --archetypes
   ```

3. **Saugus testavimas ant tikru komerciniu svetainiu su griezta botu apsauga (Amazon, Booking, Zillow, LinkedIn ir pan.):**
   - **GRIEZTA SAUGOS TAISYKLE:** Niekada neatidarinek Amazon, Booking, Zillow, LinkedIn ar kitu grieztai saugomu komerciniu svetainiu su `headless` Playwright ir niekada nerasinek automatinio puslapiu vaiksciojimo (`page.goto` ciklu, auto-scroll ar kliku robotu) - tai sukelia Cloudflare / PerimeterX / DataDome IP blokavima arba paskyros sustabdyma!
   - Vietoje to naudok **vienintelius 2 saugius budus** per `tests/e2e/safe-commercial-test.mjs` (detaliau `OPENCODE_TEST.md` 4 skiltyje):
     - **Budas A (Pasyvus CDP skaitymas is zmogaus atidaryto tabo):** paleisk kurejo Chrome su `--remote-debugging-port=9222` (`~/.opencode-browser-profile`), paprasyk vartotojo (arba atidaryk ranka iprastame lange) 1 norima puslapi ir paleisk:
       ```bash
       node tests/e2e/safe-commercial-test.mjs --cdp-inspect --port 9222
       ```
       Skriptas **nedaro jokio `goto`, reload, scroll ar click** - tik patikrina ar nera CAPTCHA/Cloudflare lango (circuit-breaker) ir viena karta atmintyje ivykdo `*-engine.js` (identiska vienam rankiniam pletinio ikonos paspaudimui).
     - **Budas B (100 % Offline issaugotu puslapiu atkurimas - `--capture` arba `Ctrl+S` -> `--replay`):** viena karta issaugok atidaryto tabo nuvalyta DOM su `--capture` (arba iprastoje narsykleje `Ctrl+S` -> *Webpage, Single File `.mhtml`* / *HTML Only* i `tests/fixtures/commercial/<slug>/`) ir suk neribotai be interneto:
       ```bash
       node tests/e2e/safe-commercial-test.mjs --capture --port 9222
       node tests/e2e/safe-commercial-test.mjs --replay
       ```

4. Paleisk dedikuota Chrome profili publikavimui per CDP (`~/.opencode-browser-profile`, port `9222`, zr. `AGENTS.md` 9.1):
   ```bash
   google-chrome --user-data-dir="$HOME/.opencode-browser-profile" --profile-directory=Default \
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
   - 12 checkbox: pirmi 9 = `false` (nepazymeti), paskutiniai 3 = `true` (pazymeti).
   - Remote code (jei rodomas): `No, I am not using remote code`.
4. **Save draft** -> **Submit for review** (su varnele *Publish automatically after it has passed review*). Patikrink, kad virsuje raso `Status: Pending review`.

### 4 zingsnis. Microsoft Edge Add-ons
1. Partner Center (`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`) -> **+ Create new extension**.
2. **Packages:** spausk **`Browse your files`** ir per `page.waitForEvent('filechooser')` ikelk `<slug>/<slug>.zip`, palauk `Your current package has been verified` -> `Continue`.
3. **Availability:** `Public` (visos rinkos).
4. **Properties:** Category = `Productivity`, Website/Support tusti, Mature = `false` -> `Save & Continue`.
5. **Privacy:** 4 `textarea` is `<slug>/README.md` 4 skilties, Privacy URL = `1 zingsnio` Gist URL, Remote code = `No`, 12 `v6_he-checkbox` (`0-8 = false`, `9-11 = true`) -> `Save & Continue`.
6. **Store listings** (`Edit details`):
   - **Description:** is `<slug>/README.md` 3 skilties.
   - **Search terms:** ivesk 7 frazes is `<slug>/README.md` **5 skilties** po viena per `input#last-search-item` + `Enter`.
   - **Assets:** Small promo (`<slug>/img/small_promo_440x280.png`) + 2 Screenshots (`<slug>/img/store_screenshot_1_1280x800.png`, `<slug>/img/store_screenshot_2_1280x800.png`).
7. **Submit:** pasirink `#testerInfoNo` ir spausk **Publish** -> patikrink `.../packages/dashboard`, kad statusas yra `In review`. Issisaugok Edge Product ID ir Store ID.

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

## Galutines `opencode` ataskaitos sablonas

```text
OPENCODE PUBLIKAVIMO ATASKAITA (auto-capital - 6/6 pletiniai):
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
