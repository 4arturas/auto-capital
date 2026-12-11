# Instrukcija `opencode` agentui - Automatinis Playwright MV3 PRO E2E ir Saugus Anti-Ban Komerciniu Svetainiu Testavimas

Sis failas apraso visa **`auto-capital`** visu 6 pletiniu testavimo architektura **`opencode` CLI** agentui ir kurejui:
1. Greitus regresinius varikliu ir `popup.js` testus (`tests/e2e/*.test.cjs`).
2. Pilnus Playwright MV3 narsykles E2E rinkinius (`tests/e2e/*.e2e.mjs`).
3. **3 lygiu saugu (Zero-Ban) komerciniu svetainiu su griezta botu apsauga testavima** (`tests/e2e/safe-commercial-test.mjs` - Amazon, Booking, Zillow, LinkedIn, Trustpilot, Stripe ir pan. be jokios IP ar paskyros blokavimo rizikos).

---

## 1. Greita visu testu komandu suvestine

Paleidziama is repozitorijos saknies (jei `tests/e2e/node_modules` dar nera: `cd tests/e2e && npm install && npx playwright install chromium`):

```bash
# 1. Pre-publish auditas ir visu 6 .zip pakuociu sugeneravimas
node scripts/release-prep.mjs

# 2. Greiti unit / regresiniai varikliu ir licenciju testai (su --test-force-exit del Edge proceso)
node --test --test-force-exit tests/e2e/easy-scraper.test.cjs
node --test --test-force-exit tests/e2e/lead-extractor.test.cjs
node --test --test-force-exit tests/e2e/catalog-exporter.test.cjs
node --test --test-force-exit tests/e2e/property-exporter.test.cjs
node --test --test-force-exit tests/e2e/review-exporter.test.cjs
node --test --test-force-exit tests/e2e/order-exporter.test.cjs

# 3. Pilni Playwright MV3 narsykles PRO E2E rinkiniai (373 patikros per 6 pletinius)
node tests/e2e/easy-scraper.e2e.mjs
node tests/e2e/lead-extractor.e2e.mjs
node tests/e2e/catalog-exporter.e2e.mjs
node tests/e2e/property-exporter.e2e.mjs
node tests/e2e/review-exporter.e2e.mjs
node tests/e2e/order-exporter.e2e.mjs

# 4. Saugus komerciniu svetainiu testavimas (Zero-Ban - zr. 3 skilti zemiau)
node tests/e2e/safe-commercial-test.mjs --archetypes
node tests/e2e/safe-commercial-test.mjs --cdp-inspect --port 9222
node tests/e2e/safe-commercial-test.mjs --capture --port 9222
node tests/e2e/safe-commercial-test.mjs --replay
```

---

## 2. Architektura: „Staged Temp Extension“ wrapperis (`tests/e2e/lib/harness.mjs`)

Produkciniai `manifest.json` failai naudoja tik minimalius parduotuviu leidimus (`["activeTab", "scripting"]` arba `+ "storage"`), neturi `background.service_worker` ir neturi `<all_urls>`. Kad produkcinis kodas liktu **100 % svarus**, `stageExtension()` daro laikina kopija tik `os.tmpdir()` aplanke:
- Sukuria 1 eilutes `__test_sw.js` (`extId` nuskaitymui is `chrome-extension://<id>/__test_sw.js`).
- Laikinoje `manifest.json` kopijoje prideda `tabs` ir `<all_urls>`.
- Laikinoje `popup.js` kopijoje nukreipia `chrome.tabs.query` i paskutini atidaryta `http(s)://` taba.
- Visuose 6 pletiniuose bandomasis raktas `PRO-2026` veikia tik kurejo / isskleistame rezime (`chrome.management.getSelf()?.installType === 'development'`), todel parduotuves `.zip` pakuoteje su irasytu `GUMROAD_PRODUCT_ID` priimami **tik tikri apmoketi Gumroad raktai**.

---

## 3. Kaip `opencode` saugiai testuoja tikras komercines svetaines su griezta botu apsauga (Amazon, Booking, Zillow, LinkedIn ir kt.)

### Kodel negalima naudoti iprasto headless crawlerio?
Didziosios komercines platformos (Amazon, Booking.com, Zillow, LinkedIn, Etsy, eBay, Trustpilot, Airbnb) tikrina:
1. **TLS / JA4 ir WebDriver pedsakus** (`headless` narsykle be zmogaus slapuku krenta is karto).
2. ** Dirbtine navigacija ir uzklausu dazni** (automatiniai `page.goto()`, greiti paspaudimai ar keliu puslapiu ciklas aktyvuoja Cloudflare Turnstile, PerimeterX, DataDome arba uzblokuoja namu IP / asmenine paskyra).

Todėl sukurtas specialus irankis **`tests/e2e/safe-commercial-test.mjs`**, turintis **3 visiskai saugius (Zero-Ban) rezimus**:

### Rezimas 1: `--archetypes` (100 % Offline sudetingu komerciniu DOM maketu MV3 testas)
```bash
node tests/e2e/safe-commercial-test.mjs --archetypes
```
- Paleidzia vietini `127.0.0.1` serveri ir per `context.route('**/*')` **100 % blokuoja bet koki isorini interneta**.
- Tikrina visus 6 tikrus MV3 pletinius pries tikroviskas komercines DOM strukturas:
  - Marketplace prekiu paieska su `data-asin`, `a-offscreen` kainomis, `a-text-price` senomis kainomis, sutrumpintais pavadinimais ir JSON-LD (`catalog-exporter`);
  - Viesbuciu / OTA paieskos korteles su `data-testid="property-card"` ir `data-testid="price-and-discounted-price"` (`easy-scraper`);
  - NT portalo split-map korteles su `<address>..., TX 78701</address>` + `$540,000` ir `$2,650/mo` (`property-exporter`);
  - B2B partneriu kataloga su `[at]` maskuotais el. pastais, telefonais ir profiliu URL (`lead-extractor`);
  - Sertifikuotu atsiliepimu srauta su `data-service-review-rating` ir reitingu filtrais (`review-exporter`);
  - Paskyros uzsakymu bei PVM PDF saskaitu lentele su Paid / Delivered / Refunded statusais (`order-exporter`).

### Rezimas 2: `--cdp-inspect` (Pasyvus Read-Only skaitymas is JAU atidaryto zmogaus narsykles tabo)
Kai kurejas ar `opencode` nori patikrinti pletini ant **tikro gyvo Amazon, Booking, Zillow ar LinkedIn puslapio**:
1. Naudojama jau veikianti normali darbalaukio Chrome/Brave narsykle su `--remote-debugging-port=9222` (pvz. `~/.opencode-browser-profile`), kurioje **zmogus iprastai atsidare 1 puslapi** (su savo normaliu TLS fingerprintu ir sesija).
2. `opencode` paleidzia:
   ```bash
   node tests/e2e/safe-commercial-test.mjs --cdp-inspect --port 9222
   # arba tik vienam pletiniui:
   node tests/e2e/safe-commercial-test.mjs --cdp-inspect --port 9222 --ext catalog-exporter
   ```
3. **5 grieztos saugos garantijos (`--cdp-inspect`):**
   - **Nulis navigacijos:** skriptas NIEKADA nekviecia `page.goto()`, `reload()`, `click()`, `scroll()` ir nekeicia URL.
   - **CAPTCHA / WAF saugiklis (*Circuit Breaker*):** jei puslapyje matomas Cloudflare / Turnstile / CAPTCHA / `unusual traffic` tekstas, skriptas taba is karto praleidzia ir pranasa vartotojui.
   - **Vienkartinis pasyvus DOM skaitymas:** atmintyje ivykdomas tik skaitymo `*-engine.js` IIFE (100 % identiska tam, kas ivyksta zmogui viena karta paspaudus pletinio ikona `activeTab` rezime).
   - **PII maskavimas:** el. pastai ir telefono numeriai konsoles ataskaitoje uzmaskuojami (`el***@nordiccloud.io`, `+370***67`).
   - **Narsykle lieka atidaryta:** `browser.close()` ant CDP tik atjungia Playwright lizda ir neuzdaro vartotojo langu.

### Rezimas 3: `--capture` + `--replay` („Issaugok 1 karta -> Testuok 1000 kartu Offline“)
Tai geriausias budas `opencode` agentui taisyti DOM bugus (TDD) ant tikru Amazon / Zillow / Booking puslapiu nesikreipiant i svetaine antra karta:
1. **Variantas 3A (automatinis DOM snapshot is atidaryto CDP tabo):**
   ```bash
   node tests/e2e/safe-commercial-test.mjs --capture --port 9222
   ```
   Skriptas nuskaitys atidaryto tabo sugeneruota DOM, **ismest visus `<script>`, `<iframe>`, sekimo pikselius, inline `on*` atributus bei slapukus**, pridės `<base href="...">` ir issaugos statini `.html` faila i `tests/fixtures/commercial/` (sis aplankas itrauktas i `.gitignore`, kad privatus duomenys niekada nepatektu i GitHub!).
2. **Variantas 3B (visiskai rankinis `Ctrl+S` is bet kurios narsykles net be CDP):**
   Atidaryk bet kuria komercine svetaine savo kasdieneje narsykleje, paspausk `Ctrl+S`, pasirink *Webpage, Single File (`.mhtml`)* arba *Webpage, HTML Only (`.html`)* ir imesk faila i `tests/fixtures/commercial/<ext-slug>/` (pvz. `tests/fixtures/commercial/property-exporter/zillow-austin.mhtml`).
3. **Atkurimas 100 % Offline su pilnu MV3 popup ir CSV eksportu:**
   ```bash
   node tests/e2e/safe-commercial-test.mjs --replay
   ```
   Skriptas iskoduoja `.html` bei `.mhtml` failus, uzblokuoja bet koki isorini tinkla (`route.abort()`), pakelia tikra MV3 pletini, patikrina `popup.html` skaitiklius, atsisiuncia CSV ir patikrina kiekvieno langelio higiena!
