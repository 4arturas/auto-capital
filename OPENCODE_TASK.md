# Užduotis `opencode` konsoliniam agentui — `Easy Scraper v1.1.0` publikavimo užbaigimas

Šis failas skirtas **`opencode` CLI** agentui. Perskaityk šią instrukciją ir `AGENTS.md`, atlik visus žemiau nurodytus veiksmus (1–6 žingsnius) ir pabaigoje pateik atsakymą **tiksliai pagal 4 skyriaus šabloną**.

---

## 1. Kas jau paruošta repozitorijoje (keisti kodo nereikia, nebent rasi neatitikimą)

- **`easy-scraper/` (`v1.1.0`) kodas pilnai paruoštas:**
  - `manifest.json` — Manifest V3, versija `1.1.0`, leidimai `["activeTab", "scripting"]`, ikonos `16/48/128`.
  - `popup.html` + `popup.js` — *Icon-First Dark UI*, 6 kalbos (`en`, `lt`, `de`, `es`, `fr`, `pl`), 15 eilučių nemokamas limitas, Gumroad PRO patikra (`GUMROAD_PRODUCT_ID = 'oonvDqnDc_DQeaC7upUTBw=='`, `CHECKOUT_URL = 'https://arturian534.gumroad.com/l/unptmq?wanted=true'`).
  - `scraper-engine.js` — lentelių, Google paieškos rezultatų ir pasikartojančių sąrašų ištraukimas.
- **Visi vizualai jau sugeneruoti ir patikrinti `easy-scraper/img/` aplanke (24-bit RGB kur reikalaujama):**
  - `easy-scraper/img/gumroad_cover_1280x720.png` (`1280x720`) — Gumroad **Cover**
  - `easy-scraper/img/gumroad_thumbnail_800x800.png` (`800x800`) — Gumroad **Thumbnail**
  - `easy-scraper/img/2c2fafa2-3cfc-4477-af0a-21877da815f7.png` (`128x128`) — Chrome Web Store **Store icon**
  - `easy-scraper/img/0a28d563-cc0e-426a-b0a6-02ae21c39ae7.png` (`1280x800`) — **Screenshot 1** (Chrome & Edge)
  - `easy-scraper/img/4c86c373-dd7b-4b1c-9412-ec18905db493.png` (`1280x800`) — **Screenshot 2** (Chrome & Edge)
  - `easy-scraper/img/small_promo_440x280.png` (`440x280`) — **Small promo tile** (Chrome & Edge)
  - `easy-scraper/img/marquee_promo_1400x560.png` (`1400x560`) — **Marquee promo tile** (Chrome)
- **Gumroad produktas jau sukurtas ir publikuotas:**
  - Viešas URL: `https://arturian534.gumroad.com/l/unptmq` (`Easy Scraper PRO — Lifetime License Key`, kaina `€9.99`, įjungtas `License key` generatorius).
- **Privacy Policy Gist:**
  - `https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01`

---

## 2. Kaip paleisti `opencode`

Terminale projekto šaknyje (`auto-capital/`):
```bash
git pull
opencode
```
Ir duok `opencode` komandą:
> `Perskaityk OPENCODE_TASK.md ir įvykdyk visus žingsnius nuo 1 iki 6.`

*(Pastaba naršyklės automatizacijai su Playwright: naudok Brave arba Chrome su dedikuotu darbiniu profiliu, pvz. `~/.opencode-browser-profile`. Jei kurioje nors svetainėje — Gumroad, GitHub, Chrome Web Store ar Microsoft Partner Center — pasirodo prisijungimo / 2FA langas, sustok, paprašyk vartotojo prisijungti tame lange ir po prisijungimo tęsk automatizaciją.)*

---

## 3. Žingsnis po žingsnio: ką `opencode` privalo atlikti

### Žingsnis 1 — Sugeneruoti švarų `easy-scraper/easy-scraper.zip` paketą
1. Sukurk `easy-scraper/easy-scraper.zip`, kurio **šaknyje** (be jokio tėvinio `easy-scraper/` aplanko viduje!) būtų **tik šie 7 failai**:
   - `manifest.json`
   - `popup.html`
   - `popup.js`
   - `scraper-engine.js`
   - `icon16.png`
   - `icon48.png`
   - `icon128.png`
2. Patikrink sukurtą archyvą (`unzip -l` arba su Python `zipfile`): įsitikink, kad viduje nėra `img/`, `README.md`, `.git` ar poaplankių, ir kad `manifest.json` versija yra `1.1.0`.
3. Neprikabink `.zip` prie Git (`*.zip` jau yra `.gitignore`).

### Žingsnis 2 — Užbaigti Gumroad produkto vizualus ir profilio vardą
1. Atsidaryk `https://gumroad.com/products/unptmq/edit`:
   - **Cover** skiltyje įkelk `easy-scraper/img/gumroad_cover_1280x720.png`.
   - **Thumbnail** skiltyje įkelk `easy-scraper/img/gumroad_thumbnail_800x800.png`.
   - Patikrink, kad kaina yra `€9.99`, `Allow customers to pay what they want` išjungta, aprašymas atitinka `easy-scraper/README.md` skiltį `Gumroad Description`, o `Content` skirtuke yra `License key` blokas su aktyvavimo instrukcija.
   - Paspausk **Save changes**.
2. Atsidaryk `https://gumroad.com/settings/profile`:
   - Patikrink, kad viešas vardas (*Name*) yra `Silent Software`, ir išsaugok (**Update profile**), jei dar nenustatytas.
3. Patikrink viešą puslapį `https://arturian534.gumroad.com/l/unptmq` (arba jo HTML `data-page` JSON), kad produktas rodo ir **Cover**, ir **Thumbnail** paveikslėlius bei `Silent Software` autorių.

### Žingsnis 3 — Patikrinti Privacy Policy Gist
1. Patikrink viešą Gist `https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01`.
2. Įsitikink, kad jame jau yra **3 skyrius (`Optional PRO License Verification`)** apie `api.gumroad.com` licencijos rakto patikrą (tikslus tekstas yra `easy-scraper/README.md` apačioje). Jei Gist'e dar sena versija be Gumroad paminėjimo — atnaujink Gist pagal `easy-scraper/README.md`.

### Žingsnis 4 — Atnaujinti `Easy Scraper v1.1.0` į Google Chrome Web Store
1. Atsidaryk `https://chrome.google.com/webstore/devconsole/753500a1-fcd7-4db2-ba6f-166558c9eb53/oejpnpkomjknngkoppafigbbnkhiclah/edit`.
2. **Package -> Upload new package:** įkelk `easy-scraper/easy-scraper.zip` (`v1.1.0`).
3. **Store listing:**
   - Patikrink / atnaujink **Description** pagal `easy-scraper/README.md` (`Description` blokas su `Generous Free Tier & Optional Lifetime PRO`).
   - Įsitikink, kad įkelti vizualai iš `easy-scraper/img/`: Store icon (`2c2fafa2-3cfc-4477-af0a-21877da815f7.png`), abu `1280x800` screenshot'ai (`0a28d563-cc0e-426a-b0a6-02ae21c39ae7.png`, `4c86c373-dd7b-4b1c-9412-ec18905db493.png`), `small_promo_440x280.png` ir `marquee_promo_1400x560.png`.
4. **Privacy practices:**
   - Single purpose: `Extracts structured HTML tables, search results, and lists from the active tab into CSV or clipboard upon user click.`
   - `activeTab`: `Used only to read structured tables and lists from the currently open tab when the user clicks the extension icon.`
   - `scripting`: `Used only to run the local table/list extraction script `scraper-engine.js` on the active tab when triggered by the user.`
   - Remote code: `No, I am not using remote code`.
   - Data usage: visi 9 duomenų rinkimo punktai nepažymėti, visi 3 apatiniai sertifikavimo punktai pažymėti.
   - Privacy policy URL: `https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01`.
5. Spausk **Save draft** -> **Submit for review** (su pažymėtu automatiniu publikavimu po patikros).

### Žingsnis 5 — Atnaujinti `Easy Scraper v1.1.0` į Microsoft Edge Add-ons
1. Atsidaryk `https://partner.microsoft.com/en-us/dashboard/microsoftedge/113c6a7b-1968-4d32-8b1a-64e3e7203862/packages`.
2. **Packages:** įkelk tą patį `easy-scraper/easy-scraper.zip` (`v1.1.0`).
3. **Properties & Privacy:** patikrink, kad Privacy policy URL nurodo `https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01`, o *Does your extension collect personal data?* = **No**.
4. **Store listings:**
   - Atnaujink **Description** pagal `easy-scraper/README.md`.
   - Įsitikink, kad įkelti abu `1280x800` screenshot'ai ir `small_promo_440x280.png`.
   - Patikrink **Search terms** (`<= 7` frazės, kiekviena `<= 30` simbolių, iš viso `<= 21` žodis), pvz.:
     1. `table to csv`
     2. `web scraper`
     3. `export html table`
     4. `copy table to excel`
     5. `google search scraper`
     6. `list extractor`
     7. `csv exporter`
5. Spausk **Save** ir **Publish**.

### Žingsnis 6 — Jei keitei ką nors repozitorijoje
- Saugumo taisyklė: repozitorijoje negali būti jokių asmeninių kelių, slapukų, naršyklės profilių, `.zip` failų ar pašalinių organizacijų/darboviečių pavadinimų. Git autorius šioje repozitorijoje — `art <art@art.lt>`.
- Jei atnaujinai `AGENTS.md` ar `OPENCODE_TASK.md` statusą, padaryk `git push`.

---

## 4. Privalomas atsakymo šablonas (ką `opencode` turi išvesti vartotojui)

Kai baigsi (arba jei kuriame nors žingsnyje liks klausimas), **pabaigoje išvesk tiksliai šį užpildytą bloką**, kad vartotojas galėtų jį tiesiog nukopijuoti ir įklijuoti atgal kitam agentui:

```text
OPENCODE ATASKAITA (auto-capital / Easy Scraper v1.1.0):
1. ZIP paketas: [OK / KLAIDA] — easy-scraper/easy-scraper.zip (7 failai šaknyje, versija 1.1.0).
2. Gumroad (unptmq): [OK / DALINAI / KLAIDA]
   - Cover (1280x720): [įkeltas / neįkeltas, URL arba pastaba]
   - Thumbnail (800x800): [įkeltas / neįkeltas, URL arba pastaba]
   - Profilio vardas (Silent Software): [patvirtintas / nepakeistas]
   - Viešas puslapis patikrintas: https://arturian534.gumroad.com/l/unptmq (kaina 9.99 EUR, License key aktyvus)
3. Privacy Policy Gist: [OK / ATNAUJINTAS / KLAIDA] — https://gist.github.com/4arturas/cff4b3bd941edb11fdb123b51dd20b01 (PRO licencijos punktas yra).
4. Chrome Web Store (oejpnpkomjknngkoppafigbbnkhiclah): [SUBMITTED FOR REVIEW / DRAFT / KLAIDA] — v1.1.0 paketas, Store listing ir Privacy practices būsena: [detalės].
5. Microsoft Edge Add-ons (113c6a7b-1968-4d32-8b1a-64e3e7203862): [IN REVIEW / PUBLISHED / DRAFT / KLAIDA] — v1.1.0 paketas ir Store listing būsena: [detalės].
6. GitHub (4arturas/auto-capital): [CLEAN / PUSHED commit <hash>] — repozitorijoje jokių jautrių duomenų nėra.
7. Kas liko / pastabos sekančiam etapui (focus-reader, gmail-unclip, speed-controller): [trumpai 1-2 sakiniai].
```
