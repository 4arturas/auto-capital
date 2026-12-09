# Užduotis `opencode` konsoliniam agentui — Naujo plėtinio `Lead Extractor v1.0.0` pilnas publikavimas (Gumroad + GitHub Gist + Chrome Web Store + Microsoft Edge Add-ons)

Šis failas skirtas **`opencode` CLI** agentui. Prieš pradedant darbą, būtinai perskaityk bendrą taisyklių ir techninės patirties gidą [`AGENTS.md`](./AGENTS.md) (ypač **9 skiltį** apie CDP naršyklės sesiją `--remote-debugging-port=9222`, `~/.opencode-browser-profile`, Partner Center shadow DOM bei Gumroad `product.id`).

Visas `lead-extractor/` plėtinio kodas, ikonos, 7 parduotuvių/Gumroad PNG paveikslėliai (24-bit RGB be alpha kur privaloma) ir visi 7 SEO/Privacy/Gumroad tekstų blokai jau yra paruošti repozitorijoje (`lead-extractor/` ir `lead-extractor/README.md`).

---

## 0. Pasiruošimas

1. Terminale atsinaujink repozitoriją:
   ```bash
   git pull
   ```
2. Patikrink, kad matai `lead-extractor/` failus (`manifest.json`, `popup.html`, `popup.js`, `lead-engine.js`, `icon16.png`, `icon48.png`, `icon128.png`, `README.md` ir `lead-extractor/img/*.png`).
3. Paleisk dedikuotą naršyklės profilį su CDP (`~/.opencode-browser-profile`, port `9222`), kaip aprašyta `AGENTS.md` 9.1 skiltyje. Jei kuriame nors portale (GitHub, Gumroad, Google, Microsoft Partner Center) sesija pasibaigusi ar prašo 2FA/MFA, sustok ir paprašyk vartotojo prisijungti tame lange.

---

## 1. Žingsnis — Viešas Privacy Policy GitHub Gist

1. Atsidaryk `https://gist.github.com/`.
2. Sukurk **Public** Gist:
   - **Filename including extension:** `PRIVACY_POLICY.md`
   - **Content:** nukopijuok tikslų tekstą iš `lead-extractor/README.md` **6 skilties** (`# Privacy Policy for Lead Extractor ...`).
   - Spausk **Create public gist**.
3. Išsisaugok gautą viešą URL (pvz., `https://gist.github.com/4arturas/<gist_id>`) — jo reikės Chrome Web Store, Edge Partner Center ir `lead-extractor/README.md` įrašui.

---

## 2. Žingsnis — Gumroad produkto sukūrimas ir `GUMROAD_PRODUCT_ID` susiejimas kode (PRIEŠ pakuojant `.zip`!)

> **KRITIŠKA:** pirmiausia sukurk Gumroad produktą ir įrašyk jo tikrą `permalink` bei vidinį `product.id` į `lead-extractor/popup.js`, kad jau pirmasis į Chrome ir Edge parduotuves įkeltas `lead-extractor.zip` (`v1.0.0`) iš karto turėtų veikiantį atsiskaitymo URL ir raktų patikrą.

1. Eik į `https://gumroad.com/products` -> **New product**:
   - **Name:** `Lead Extractor PRO - Lifetime License Key`
   - **Type:** `Digital product`
   - **Price:** `€9.99` (vienkartinis mokestis)
   - Spausk **Next: Customize**.
2. **Product** skirtuke (`lead-extractor/README.md` **7 skiltis**):
   - **Description:** įklijuok `Gumroad Description` tekstą iš `lead-extractor/README.md` (**NEDĖK** viršelio paveikslėlio į teksto lauką!).
   - **Cover:** įkelk `lead-extractor/img/gumroad_cover_1280x720.png` (`1280x720`).
   - **Thumbnail:** įkelk `lead-extractor/img/gumroad_thumbnail_800x800.png` (`800x800`).
   - **Call to action:** `I want this!`
   - **Summary:** `Instant Lifetime PRO License Key for Lead Extractor (Chrome & Edge). Unlocks unlimited lead exports and multi-page list merging.`
   - **Additional details (3 eilutės):**
     - `License` -> `Lifetime (One-time payment)`
     - `Lead Limit` -> `Unlimited Emails, Phones & Socials`
     - `Delivery` -> `Instant License Key`
   - **Pricing:** išjunk `Allow customers to pay what they want`.
   - Visus kitus papildomus jungiklius (*Integrations*, *Versions*, *Settings*) palik išjungtus. Spausk **Save and continue**.
3. **Content** skirtuke:
   - Viršutinėje įrankių juostoje spausk **`Insert ⌄`** -> **`License key`**.
   - Tiesiai po `License key` bloku įklijuok 4 eilučių instrukciją iš `lead-extractor/README.md` (`Thank you for upgrading to Lead Extractor PRO! ...`).
   - Spausk **Publish and continue**.
4. Ištrauk produkto identifikatorius:
   - Nusikopijuok viešą trumpąjį `permalink` (pvz., `https://arturian534.gumroad.com/l/<permalink>`).
   - Patikrink viešą puslapį per `curl -sL https://arturian534.gumroad.com/l/<permalink>` ir iš HTML `data-page` JSON objekto ištrauk **vidinį base64 `product.id`** (`props.product.id`, pvz. `'...=='`).
5. Atnaujink `lead-extractor/popup.js` viršuje esančias dvi konstantas:
   ```javascript
   const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/<permalink>?wanted=true';
   const GUMROAD_PRODUCT_ID = '<internal_base64_product_id>';
   ```
6. Supakuok švarų `lead-extractor.zip` archyvą (be tėvinio aplanko, be `img/` ir be `README.md`):
   ```bash
   cd lead-extractor && rm -f ../lead-extractor.zip lead-extractor.zip && \
   zip -j lead-extractor.zip manifest.json popup.html popup.js lead-engine.js icon16.png icon48.png icon128.png
   ```
   *(Windows aplinkoje galima naudoti PowerShell `Compress-Archive` komandą iš `lead-extractor/README.md` viršaus. Patikrink su `unzip -l lead-extractor.zip`, kad archyvo šaknyje yra tik 7 failai.)*

---

## 3. Žingsnis — Publikavimas į Google Chrome Web Store

1. Atsidaryk `https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53`.
2. Spausk **+ New item** ir įkelk `lead-extractor/lead-extractor.zip`.
3. **Store listing** skirtuke (pagal `lead-extractor/README.md`):
   - **Title (jei redaguojamas listing'e) / Summary:** naudok SEO aprašymą.
   - **Description\*:** įklijuok pilną aprašą iš `lead-extractor/README.md` **3 skilties**.
   - **Category\*:** `Productivity` -> `Tools` (arba `Workflow & Planning`).
   - **Language\*:** `English`.
   - **Store icon\*:** įkelk `lead-extractor/img/store_icon_128x128.png` (`128x128`).
   - **Screenshots\*:** įkelk abu `lead-extractor/img/store_screenshot_1_1280x800.png` ir `lead-extractor/img/store_screenshot_2_1280x800.png` (`1280x800`, 24-bit RGB).
   - **Small promo tile:** įkelk `lead-extractor/img/small_promo_440x280.png` (`440x280`, 24-bit RGB).
   - **Marquee promo tile:** įkelk `lead-extractor/img/marquee_promo_1400x560.png` (`1400x560`, 24-bit RGB).
4. **Privacy practices** skirtuke (pagal `lead-extractor/README.md` **4 skiltį**):
   - **Single purpose description\*:** įklijuok 1 sakinio aprašymą.
   - **Permission justification\*:** įklijuok paaiškinimus trims leidimams (`activeTab`, `scripting`, `storage`).
   - **Remote code:** pasirink `No, I am not using remote code`.
   - **Data usage:** visus **9 viršutinius** duomenų rinkimo punktus palik **nepažymėtus**; visus **3 apatinius** patvirtinimo punktus **pažymėk**.
   - **Privacy policy URL\*:** įklijuok 1 žingsnyje sukurtą GitHub Gist URL.
5. Spausk **Save draft** -> **Submit for review** (su įjungtu *Publish automatically after it has passed review*). Išsisaugok sugeneruotą 32 simbolių Chrome Extension ID.

---

## 4. Žingsnis — Publikavimas į Microsoft Edge Add-ons

1. Atsidaryk `https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`.
2. Spausk **+ Create new extension**.
3. **Packages:** įkelk tą patį `lead-extractor/lead-extractor.zip`.
4. **Availability:** `Public` (visos rinkos).
5. **Properties:**
   - **Display name (jei klausia) / Extension name:** `Lead Extractor - Export Emails, Phones & Socials to CSV` (arba `Lead Extractor`).
   - **Category\*:** `Productivity`.
   - *Mature content:* nepažymėta. Spausk **Save**.
6. **Privacy:**
   - **Privacy policy URL:** įklijuok 1 žingsnio GitHub Gist URL.
   - *Does your extension collect personal data?*: **No**.
   - Jei rodomi `v6_he-checkbox` elementai (žr. `AGENTS.md` 9.3), pirmi 9 = `false`, paskutiniai 3 = `true`. Spausk **Save & Continue**.
7. **Store listings** (`Edit details`):
   - **Description:** įklijuok pilną aprašą iš `lead-extractor/README.md` **3 skilties**.
   - **Search terms (7 frazės iš `lead-extractor/README.md` 5 skilties):**
     - `email extractor`
     - `phone number extractor`
     - `lead extractor csv`
     - `contact scraper`
     - `emails to excel`
     - `b2b lead generation`
     - `social link extractor`
   - **Screenshots:** įkelk `store_screenshot_1_1280x800.png` ir `store_screenshot_2_1280x800.png`.
   - **Promotional tile (440x280):** įkelk `small_promo_440x280.png`.
8. **Submit:** pasirink `#testerInfoNo` (testers can test directly on any public webpage; jei nori įrašyti pastabą testeriams: `Test on any public company Contact Us page; optional PRO test key: PRO-2026`) ir spausk **Publish**. Patikrink, kad statusas pasikeitė į `In review`.

---

## 5. Žingsnis — (Jei dar neatlikta) greita `Easy Scraper` Gumroad Cover patikra

- Patikrink `https://arturian534.gumroad.com/l/unptmq`: jei viršelyje vis dar senasis paveikslėlis su `???` arba aprašymo viršuje dubliuojasi `<figure><img`, atnaujink jį iš `easy-scraper/img/gumroad_cover_1280x720.png` (nekeisdamas CWS/Edge `Pending review` būsenos).

---

## 6. Žingsnis — Repozitorijos atnaujinimas ir `git push`

1. Įrašyk gautus naujus ID (Chrome ID, Edge ID, Gumroad permalink + `GUMROAD_PRODUCT_ID`, Gist URL) į `lead-extractor/README.md` ir `AGENTS.md` plėtinių matricą.
2. Įsitikink, kad `.zip` failai nėra įtraukti į Git (`git status --short`), sukomitink `lead-extractor/popup.js`, `lead-extractor/README.md`, `AGENTS.md` ir supušink į `origin/main` (arba aktyvią šaką).

---

## 7. Atsakymo šablonas po atlikimo

```text
OPENCODE ATASKAITA (Lead Extractor v1.0.0 publikavimas):
1. Privacy Policy Gist: [URL]
2. Gumroad (EUR 9.99 + License key): [URL] | product_id: [ID] | popup.js atnaujintas: [TAIP/NE]
3. Chrome Web Store: [Extension ID] — Status: [Pending review / Klaida]
4. Microsoft Edge Add-ons: [Product ID] — Status: [In review / Klaida]
5. GitHub push (popup.js + README.md + AGENTS.md): [commit SHA]
```
