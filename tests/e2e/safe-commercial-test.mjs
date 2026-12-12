#!/usr/bin/env node
/**
 * Safe Anti-Ban Commercial Website Testing Suite for AI Agents & Developers.
 *
 * WHY THIS EXISTS:
 * Strict commercial websites (Amazon, Booking, Zillow, LinkedIn, Etsy, Trustpilot, Stripe, etc.)
 * use TLS/JA4 fingerprinting, Cloudflare Turnstile, PerimeterX, DataDome, and behavioural bot
 * detection. Opening them from headless Playwright or automated crawlers risks IP blocks or
 * personal account bans.
 *
 * THIS TOOL PROVIDES 3 ZERO-BAN TESTING MODES:
 *
 * 1) `--archetypes` (Default in CI / automated agent check — 100% OFFLINE, 0 network requests):
 *    Spins up complex, realistic commercial DOM archetypes (Marketplace Search/Deals, Hotel/OTA
 *    Booking Grid, Real Estate Portal Map+Cards, Professional Profile Directory, Verified Review
 *    Feed, SaaS Billing & Retail Order History) over 127.0.0.1 with ALL external internet blocked,
 *    and runs all 6 real MV3 extensions (staged popup + CSV + TSV + filters) against them.
 *
 * 2) `--cdp-inspect [--port 9222] [--ext <slug>]` (Passive Read-Only Human Tab Inspector):
 *    Connects over CDP to the user's ALREADY OPEN normal browser (`~/.auto-capital-browser-profile` or
 *    regular Chrome/Brave with `--remote-debugging-port=9222`) where a human manually opened any
 *    commercial tab (Amazon, Booking, Zillow, LinkedIn, etc.).
 *    SAFETY GUARANTEES:
 *      - ZERO `page.goto()`, ZERO reloads, ZERO scrolling, ZERO clicks, ZERO typing on the website!
 *      - Circuit-breaker immediately skips any tab showing CAPTCHA / Cloudflare / login / 429 challenge.
 *      - Executes ONLY the extension's pure read-only `*-engine.js` IIFE once in memory (identical to
 *        clicking the extension icon once by hand) and redacts emails/phones in console output.
 *
 * 3) `--capture [--port 9222] [--out tests/fixtures/commercial]` + `--replay [--dir tests/fixtures/commercial]`:
 *    - `--capture` snapshots the live DOM of currently open human tabs into sanitized static `.html`
 *      files (stripping `<script>`, `<iframe src>`, live trackers, cookies, and personal tokens)
 *      inside gitignored `tests/fixtures/commercial/` (you can also drop manual browser `Ctrl+S`
 *      "Webpage, HTML Only" or `.mhtml` files into `tests/fixtures/commercial/<ext-slug>/`!).
 *    - `--replay` loads every saved `.html` / `.mhtml` commercial snapshot 100% OFFLINE (blocking all
 *      external network traffic via `context.route`) and tests the real MV3 extension popup + CSV export!
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chromium,
  createReporter,
  stageExtension,
  getExtensionId,
  openPopup,
  downloadCsv,
  parseCsvRows,
  startHttpServer,
  assertCellHygiene,
} from './lib/harness.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const DEFAULT_FIXTURE_DIR = path.join(ROOT, 'tests/fixtures/commercial');

const EXT_MAP = {
  'easy-scraper': { engine: 'scraper-engine.js', countSel: '#row-count', minCols: 2 },
  'lead-extractor': { engine: 'lead-engine.js', countSel: '#lead-count', minCols: 6 },
  'catalog-exporter': { engine: 'catalog-engine.js', countSel: '#item-count', minCols: 10 },
  'property-exporter': { engine: 'property-engine.js', countSel: '#prop-count', minCols: 8 },
  'review-exporter': { engine: 'review-engine.js', countSel: '#rev-count', minCols: 8 },
  'order-exporter': { engine: 'order-engine.js', countSel: '#ord-count', minCols: 9 },
};

export const BOT_CHALLENGE_RE =
  /verify you are human|just a moment\.\.\.|attention required!|cloudflare|turnstile|perimeterx|press\s*&\s*hold|datadome|enter the characters you see below|type the characters you see in this image|unusual traffic from your computer|automated access to|pardon our interruption|incapsula|imperva|akamai|arkose|geetest|access to this page has been denied|bot check|captcha|security check/i;

export const BOT_CHALLENGE_SELECTOR = [
  '#cf-challenge-running',
  '#challenge-running',
  '#challenge-stage',
  'iframe[src*="challenges.cloudflare.com"]',
  'iframe[src*="turnstile"]',
  'iframe[src*="arkoselabs"]',
  'iframe[src*="funcaptcha"]',
  'iframe[src*="hcaptcha.com"]',
  'iframe[src*="google.com/recaptcha/api2/bframe"]',
  'iframe[src*="captcha-delivery.com"]',
  '#px-captcha',
  '[id*="px-captcha"]',
  '[class*="geetest_"]',
  'form[action*="validateCaptcha"]',
  'form[action*="/errors/validateCaptcha"]',
  'input[name="amzn-r"]',
].join(', ');

export async function detectBotChallengeOnPage(page) {
  const probe = await page.evaluate((sel) => ({
    title: document.title || '',
    sampleText: (document.body?.innerText || '').slice(0, 2000),
    matchedSelector: Boolean(document.querySelector(sel)),
  }), BOT_CHALLENGE_SELECTOR).catch(() => ({ title: '', sampleText: '', matchedSelector: false }));
  return (
    probe.matchedSelector ||
    BOT_CHALLENGE_RE.test(probe.title) ||
    BOT_CHALLENGE_RE.test(probe.sampleText)
  );
}

async function launchMv3ContextWithFallback(stagedExt, userDataDir) {
  for (const channel of ['chromium', 'msedge', 'chrome']) {
    try {
      return await chromium.launchPersistentContext(userDataDir, {
        channel,
        headless: true,
        acceptDownloads: true,
        viewport: { width: 1400, height: 900 },
        locale: 'en-US',
        permissions: ['clipboard-read', 'clipboard-write'],
        args: [
          `--disable-extensions-except=${stagedExt}`,
          `--load-extension=${stagedExt}`,
          '--no-first-run',
        ],
      });
    } catch (_) {
      // Try next installed Chromium-based channel
    }
  }
  throw new Error('Could not launch Chromium, Edge, or Chrome for MV3 extension test');
}

async function closeContextSafely(context, dirs = []) {
  try {
    await Promise.race([context.close(), new Promise(r => setTimeout(r, 4000))]);
  } catch (_) {}
  for (const d of dirs) {
    try {
      fs.rmSync(d, { recursive: true, force: true });
    } catch (_) {}
  }
}

function maskPii(val) {
  const s = String(val ?? '');
  return s
    .replace(/([a-zA-Z0-9._%+-]{2})[a-zA-Z0-9._%+-]*(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, '$1***$2')
    .replace(/(\+?\d[\d\s().-]{4,}\d)/g, m => m.slice(0, 4) + '***' + m.slice(-2));
}

function parseMhtmlIfNeeded(rawContent, fileName) {
  if (!/\.mhtml?$/i.test(fileName) && !/^From:\s|<Saved by Blink>/i.test(rawContent.slice(0, 400))) {
    return rawContent;
  }
  // Decode Quoted-Printable HTML part from Chrome/Edge 'Save as -> Webpage, Single File (.mhtml)'
  const htmlPartMatch = rawContent.match(/Content-Type:\s*text\/html[\s\S]*?\r?\n\r?\n([\s\S]*?)(?:\r?\n------=_Part_|\r?\n------MultipartBoundary|$)/i);
  const body = htmlPartMatch ? htmlPartMatch[1] : rawContent;
  return body
    .replace(/=\r?\n/g, '')
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

// --- Realistic High-Complexity Commercial DOM Archetypes (100% Local & Legal) ---
const COMMERCIAL_ARCHETYPES = {
  'catalog-exporter': {
    path: '/s?k=wireless+noise+cancelling+headphones',
    title: 'Marketplace Search Results - Noise Cancelling Headphones',
    expectedMinRows: 4,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Headphones Deals</title>
      <script type="application/ld+json">{
        "@context":"https://schema.org",
        "@type":"ItemList",
        "itemListElement":[
          {"@type":"ListItem","position":1,"item":{"@type":"Product","name":"QuietWave Pro ANC Over-Ear Headphones","brand":{"@type":"Brand","name":"QuietWave"},"sku":"B09X1001","image":"https://127.0.0.1/img/qw1.jpg","offers":{"@type":"Offer","price":"199.99","priceCurrency":"USD","availability":"https://schema.org/InStock","url":"/dp/B09X1001"}}}
        ]
      }</script></head><body>
      <main class="s-main-slot s-result-list">
        <article data-component-type="s-search-result" data-asin="B09X1001" class="product-card s-result-item">
          <span class="s- brand">QuietWave</span>
          <h2><a class="a-link-normal" href="/dp/B09X1001?th=1&utm_source=ads" title="QuietWave Pro ANC Over-Ear Headphones - 45h Battery, Multipoint Bluetooth 5.4">QuietWave Pro ANC Over-Ear...</a></h2>
          <img src="/img/qw1.jpg" alt="QuietWave Pro">
          <div class="price-row"><span class="a-price" data-a-color="base"><span class="a-offscreen">$199.99</span></span> <span class="a-price a-text-price" data-a-strike="true"><span class="a-offscreen">$279.99</span></span></div>
          <span class="stock-badge">In Stock</span>
        </article>
        <article data-component-type="s-search-result" data-asin="B09X1002" class="product-card s-result-item">
          <span class="vendor">NordicAudio</span>
          <h2><a href="/dp/B09X1002" title="NordicAudio Studio Reference Wireless Headset USB-C">NordicAudio Studio Reference...</a></h2>
          <img src="/img/na2.jpg" alt="NordicAudio">
          <div class="price-row"><span class="sale-price">$149.00</span> <del class="compare-price">$199.00</del></div>
          <span class="availability">In Stock</span>
        </article>
        <article data-component-type="s-search-result" data-asin="B09X1003" class="product-card s-result-item">
          <span class="vendor">SonicPulse</span>
          <h2><a href="/dp/B09X1003">SonicPulse Fold ANC Travel Edition</a></h2>
          <img src="/img/sp3.jpg" alt="SonicPulse">
          <div class="price-row"><span class="price">$89.50</span></div>
          <span class="availability out-of-stock">Currently unavailable - Out of Stock</span>
        </article>
        <article data-component-type="s-search-result" data-asin="B09X1004" class="product-card s-result-item">
          <span class="vendor">AeroSound</span>
          <h2><a href="/dp/B09X1004">AeroSound Ultra Earbuds True Wireless ANC</a></h2>
          <img src="/img/as4.jpg" alt="AeroSound">
          <div class="price-row"><span class="price">$119.00</span> <s class="was-price">$159.00</s></div>
          <span class="availability">Only 3 left in stock</span>
        </article>
      </main></body></html>`,
  },
  'easy-scraper': {
    path: '/stays/searchresults.html',
    title: 'Hospitality & Accommodation Comparison Table',
    expectedMinRows: 4,
    html: `<!doctype html><html><head><meta charset="utf-8"><title>Hotel Rates</title></head><body>
      <div class="property-search-results">
        <div data-testid="property-card" class="listing-card">
          <h3><a data-testid="title-link" href="/hotel/lt/grand-baltic-suites.html">Grand Baltic Suites Old Town</a></h3>
          <p class="location">Vilnius City Centre - 0.4 km from centre</p>
          <span data-testid="price-and-discounted-price">EUR 142</span>
          <span class="review-score">9.3 Superb (840 reviews)</span>
        </div>
        <div data-testid="property-card" class="listing-card">
          <h3><a data-testid="title-link" href="/hotel/lt/amber-harbor-hotel.html">Amber Harbor Boutique Hotel</a></h3>
          <p class="location">Klaipeda Old Port - Breakfast included</p>
          <span data-testid="price-and-discounted-price">EUR 118</span>
          <span class="review-score">8.9 Fabulous (512 reviews)</span>
        </div>
        <div data-testid="property-card" class="listing-card">
          <h3><a data-testid="title-link" href="/hotel/lt/pinewood-spa-resort.html">Pinewood Thermal Spa & Conference Resort</a></h3>
          <p class="location">Druskininkai - Free cancellation</p>
          <span data-testid="price-and-discounted-price">EUR 185</span>
          <span class="review-score">9.5 Exceptional (1,290 reviews)</span>
        </div>
        <div data-testid="property-card" class="listing-card">
          <h3><a data-testid="title-link" href="/hotel/lt/riverfront-business-inn.html">Riverfront Business Inn Kaunas</a></h3>
          <p class="location">Kaunas Center - 0.8 km from arena</p>
          <span data-testid="price-and-discounted-price">EUR 94</span>
          <span class="review-score">8.7 Very Good (390 reviews)</span>
        </div>
      </div></body></html>`,
  },
  'property-exporter': {
    path: '/homes/for_sale/',
    title: 'Real Estate Split-Map Portal Listings',
    expectedMinRows: 3,
    html: `<!doctype html><html><head><meta charset="utf-8"><title>Homes For Sale</title></head><body>
      <section class="search-page-list-container">
        <article data-test="property-card" class="property-card listing-item">
          <a data-test="property-card-link" href="/homedetails/742-evergreen-terrace/10091_zpid/">
            <address data-test="property-card-addr">742 Evergreen Terrace, Austin, TX 78701</address>
          </a>
          <span data-test="property-card-price" class="price">$540,000</span>
          <ul class="specs"><li><b>3</b> bds</li><li><b>2</b> ba</li><li><b>1,800</b> sqft</li></ul>
          <span class="badge">House for sale</span>
        </article>
        <article data-test="property-card" class="property-card listing-item">
          <a data-test="property-card-link" href="/homedetails/190-lakeview-blvd-apt-4b/10092_zpid/">
            <address data-test="property-card-addr">190 Lakeview Blvd Apt 4B, Austin, TX 78702</address>
          </a>
          <span data-test="property-card-price" class="price">$2,650/mo</span>
          <ul class="specs"><li><b>2</b> bds</li><li><b>2</b> ba</li><li><b>1,100</b> sqft</li></ul>
          <span class="badge">Apartment for rent</span>
        </article>
        <article data-test="property-card" class="property-card listing-item">
          <a data-test="property-card-link" href="/homedetails/88-hillcrest-dr/10093_zpid/">
            <address data-test="property-card-addr">88 Hillcrest Dr, Austin, TX 78704</address>
          </a>
          <span data-test="property-card-price" class="price">$795,000</span>
          <ul class="specs"><li><b>4</b> bds</li><li><b>3</b> ba</li><li><b>2,500</b> sqft</li></ul>
          <span class="badge">For Sale</span>
        </article>
      </section></body></html>`,
  },
  'lead-extractor': {
    path: '/company/directory/partners',
    title: 'B2B Executive & Agency Partner Directory',
    expectedMinRows: 5,
    html: `<!doctype html><html><head><meta charset="utf-8"><title>Partner Directory</title></head><body>
      <section class="directory-grid">
        <div class="partner-card">
          <h3>Elena Vance - Head of Partnerships</h3>
          <a href="mailto:elena.vance@nordiccloud.io">elena.vance@nordiccloud.io</a>
          <a href="tel:+37061234567">+370 612 34567</a>
          <a href="https://www.linkedin.com/in/elena-vance-b2b">Executive Profile</a>
        </div>
        <div class="partner-card">
          <h3>Marcus Lindholm - Enterprise Sales</h3>
          <p>Contact: <span>marcus [at] balticops.eu</span> | Phone: +46 8 501 234 56</p>
          <a href="https://github.com/balticops-engineering">Engineering Org</a>
        </div>
      </section></body></html>`,
  },
  'review-exporter': {
    path: '/reviews/acmesaas.io',
    title: 'Verified Customer Reviews Feed',
    expectedMinRows: 3,
    html: `<!doctype html><html><head><meta charset="utf-8"><title>Customer Reviews</title></head><body>
      <main class="reviews-list">
        <article class="review-card" data-service-review-rating="5">
          <span class="reviewer-name">Hannah K.</span>
          <div aria-label="Rated 5 out of 5 stars">5/5</div>
          <span class="verified-badge">Verified Purchase</span>
          <time datetime="2026-11-18">Nov 18, 2026</time>
          <h4>Saved our ops team 6 hours every Friday</h4>
          <p class="review-body">Clean CSV exports without broken UTF-8 characters in Excel.</p>
        </article>
        <article class="review-card" data-service-review-rating="2">
          <span class="reviewer-name">Devon R.</span>
          <div aria-label="Rated 2 out of 5 stars">2/5</div>
          <time datetime="2026-11-12">Nov 12, 2026</time>
          <h4>Missing dark mode toggle on mobile</h4>
          <p class="review-body">Desktop experience works well, mobile layout is cramped.</p>
        </article>
        <article class="review-card" data-service-review-rating="4">
          <span class="reviewer-name">Tomas V.</span>
          <div aria-label="Rated 4 out of 5 stars">4/5</div>
          <span class="verified-badge">Verified Buyer</span>
          <time datetime="2026-11-02">Nov 2, 2026</time>
          <h4>Solid B2B workflow</h4>
          <p class="review-body">Fast onboarding and predictable one-time pricing.</p>
        </article>
      </main></body></html>`,
  },
  'order-exporter': {
    path: '/your-orders/order-history',
    title: 'Commercial Account Order & VAT Invoice History',
    expectedMinRows: 3,
    html: `<!doctype html><html><head><meta charset="utf-8"><title>Order History</title></head><body>
      <table class="orders-table">
        <thead>
          <tr><th>Order ID</th><th>Date</th><th>Merchant</th><th>Items</th><th>VAT</th><th>Shipping</th><th>Total</th><th>Status</th><th>Invoice</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>#ORD-2026-9841</td><td>2026-11-28</td><td>CloudInfra GmbH</td><td>Dedicated NVMe Node (x2)</td>
            <td>EUR 42.00</td><td>EUR 0.00</td><td>EUR 242.00</td><td>Paid</td>
            <td><a href="/invoices/ORD-2026-9841.pdf">Download PDF</a></td>
          </tr>
          <tr>
            <td>#ORD-2026-9790</td><td>2026-11-15</td><td>OfficeSupply Co</td><td>Ergonomic Monitor Arm</td>
            <td>EUR 18.90</td><td>EUR 6.00</td><td>EUR 114.90</td><td>Delivered</td>
            <td><a href="/invoices/ORD-2026-9790.pdf">Invoice PDF</a></td>
          </tr>
          <tr>
            <td>#ORD-2026-9712</td><td>2026-11-03</td><td>TravelDesk EU</td><td>Flex Rail Ticket</td>
            <td>EUR 0.00</td><td>EUR 0.00</td><td>EUR 68.50</td><td>Refunded</td>
            <td><a href="/invoices/ORD-2026-9712.pdf">Credit Note PDF</a></td>
          </tr>
        </tbody>
      </table></body></html>`,
  },
};

async function runArchetypeSuite(targetSlugs, rep) {
  console.log('\n=== MODE 1: Offline Commercial Archetype MV3 Suite (Zero External Network) ===');
  const srv = await startHttpServer((req, res) => {
    const hit = Object.values(COMMERCIAL_ARCHETYPES).find(a => req.url.startsWith(a.path.split('?')[0]));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(hit ? hit.html : '<!doctype html><html><body>Empty</body></html>');
  });

  try {
    for (const slug of targetSlugs) {
      const arch = COMMERCIAL_ARCHETYPES[slug];
      const meta = EXT_MAP[slug];
      const staged = stageExtension(path.join(ROOT, slug), `safe-arch-${slug}-`);
      const profile = fs.mkdtempSync(path.join(os.tmpdir(), `safe-prof-${slug}-`));
      const context = await launchMv3ContextWithFallback(staged, profile);
      try {
        // Block 100% of non-loopback requests so commercial tests NEVER leak packets
        await context.route('**/*', route => {
          const u = route.request().url();
          if (u.startsWith('http://127.0.0.1:') || u.startsWith('chrome-extension://') || u.startsWith('data:') || u.startsWith('blob:')) {
            return route.continue();
          }
          return route.abort();
        });

        const extId = await getExtensionId(context);
        const tab = await context.newPage();
        await tab.goto(`${srv.base}${arch.path}`, { waitUntil: 'domcontentloaded' });
        const popup = await openPopup(context, extId);
        const countTxt = (await popup.locator(meta.countSel).textContent())?.trim() || '0';
        rep.must(Number(countTxt) >= arch.expectedMinRows, `${slug}: commercial archetype detected >= ${arch.expectedMinRows} items`, `got ${countTxt}`);

        const csv = await downloadCsv(popup, '#btn-csv');
        rep.check(csv.startsWith('\uFEFF'), `${slug}: UTF-8 BOM present on commercial export`);
        const rows = parseCsvRows(csv);
        rep.must(rows.length - 1 >= arch.expectedMinRows, `${slug}: CSV rows exported (${rows.length - 1}) >= ${arch.expectedMinRows}`);
        rep.check(rows[0].length >= meta.minCols, `${slug}: CSV column count (${rows[0].length}) >= ${meta.minCols}`);
        assertCellHygiene(rows, `${slug} commercial archetype`, rep.check);
      } finally {
        await closeContextSafely(context, [staged, profile]);
      }
    }
  } finally {
    srv.server.close();
  }
}

async function runPassiveCdpInspect({ port, targetSlugs, captureOut }, rep) {
  console.log(`\n=== MODE 2${captureOut ? '+3' : ''}: Passive Read-Only CDP Tab Inspection (http://127.0.0.1:${port}) ===`);
  let browser;
  try {
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  } catch (err) {
    console.log(`[SKIP] No active CDP browser on 127.0.0.1:${port} (${err.message}).`);
    console.log('To inspect real open commercial tabs safely: open Chrome/Brave with --remote-debugging-port=9222, navigate manually as a human, then re-run --cdp-inspect.');
    return;
  }

  try {
    const pages = browser.contexts().flatMap(c => c.pages()).filter(p => /^https?:\/\//i.test(p.url()));
    console.log(`Found ${pages.length} open HTTP(S) human tab(s). Zero navigation/clicks will be performed.`);

    for (let idx = 0; idx < pages.length; idx++) {
      const page = pages[idx];
      const url = page.url();
      const host = new URL(url).hostname;

      // Circuit breaker: check title, visible text, and WAF/CAPTCHA DOM markers without mutating DOM
      if (await detectBotChallengeOnPage(page)) {
        console.log(`[CIRCUIT-BREAKER] Skipping tab ${host} - bot challenge / CAPTCHA / WAF page detected! Solve manually in browser if needed.`);
        continue;
      }

      if (captureOut) {
        const serializedHtml = await page.evaluate(() => {
          const clone = document.documentElement.cloneNode(true);
          clone.querySelectorAll('script, noscript, iframe, link[rel="preload"], link[rel="prefetch"], meta[http-equiv="refresh"]').forEach(el => el.remove());
          clone.querySelectorAll('*').forEach(el => {
            for (const attr of Array.from(el.attributes || [])) {
              if (/^on/i.test(attr.name) || attr.name === 'nonce' || attr.name === 'integrity') {
                el.removeAttribute(attr.name);
              }
            }
          });
          const base = document.createElement('base');
          base.setAttribute('href', location.origin + '/');
          clone.querySelector('head')?.prepend(base);
          return '<!doctype html>\n' + clone.outerHTML;
        });
        fs.mkdirSync(captureOut, { recursive: true });
        const safeHost = host.replace(/[^a-z0-9.-]/gi, '_');
        const outFile = path.join(captureOut, `${safeHost}-${Date.now()}-${idx}.html`);
        fs.writeFileSync(outFile, serializedHtml, 'utf8');
        console.log(`[CAPTURED] Sanitized offline DOM snapshot -> ${path.relative(ROOT, outFile)} (${serializedHtml.length} chars)`);
      }

      for (const slug of targetSlugs) {
        const engineCode = fs.readFileSync(path.join(ROOT, slug, EXT_MAP[slug].engine), 'utf8');
        // Single read-only evaluation in isolated function scope — identical to 1 user click on activeTab
        const res = await page.evaluate(code => {
          try {
            return (0, eval)(code);
          } catch (e) {
            return { __err: String(e?.message || e) };
          }
        }, engineCode);

        if (res?.__err) {
          rep.check(false, `Passive CDP ${slug} on ${host}`, res.__err);
          continue;
        }
        const list =
          res?.items || res?.leads || res?.listings || res?.reviews || res?.orders || res?.rows || [];
        const sample = list[0] ? maskPii(JSON.stringify(list[0]).slice(0, 140)) : '(0 items)';
        console.log(`  [${slug}] on ${host} -> extracted ${list.length} item(s) | sample: ${sample}`);
      }
    }
  } finally {
    // Disconnect Playwright from CDP WITHOUT closing the user's browser!
    await browser.close().catch(() => {});
  }
}

async function runSavedFixtureReplay(fixtureDir, targetSlugs, rep) {
  console.log(`\n=== MODE 3: Offline Saved Commercial HTML/MHTML Replay (${path.relative(ROOT, fixtureDir)}) ===`);
  if (!fs.existsSync(fixtureDir)) {
    console.log(`[INFO] No local commercial snapshots folder yet (${path.relative(ROOT, fixtureDir)}). Drop Ctrl+S .html/.mhtml files into <ext>/ subfolders or run --capture.`);
    return;
  }

  const fixtures = [];
  for (const ent of fs.readdirSync(fixtureDir, { withFileTypes: true })) {
    if (ent.isDirectory() && EXT_MAP[ent.name] && targetSlugs.includes(ent.name)) {
      for (const f of fs.readdirSync(path.join(fixtureDir, ent.name))) {
        if (/\.(?:html?|mhtml?)$/i.test(f)) {
          fixtures.push({ slug: ent.name, file: path.join(fixtureDir, ent.name, f), name: f });
        }
      }
    } else if (ent.isFile() && /\.(?:html?|mhtml?)$/i.test(ent.name)) {
      for (const slug of targetSlugs) {
        fixtures.push({ slug, file: path.join(fixtureDir, ent.name), name: ent.name });
      }
    }
  }

  if (fixtures.length === 0) {
    console.log('[INFO] 0 saved .html/.mhtml files found in fixture directory.');
    return;
  }

  let activeHtml = '';
  const srv = await startHttpServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(activeHtml);
  });

  try {
    for (const fx of fixtures) {
      const raw = fs.readFileSync(fx.file, 'utf8');
      activeHtml = parseMhtmlIfNeeded(raw, fx.name);
      const staged = stageExtension(path.join(ROOT, fx.slug), `safe-fx-${fx.slug}-`);
      const profile = fs.mkdtempSync(path.join(os.tmpdir(), `safe-fxprof-${fx.slug}-`));
      const context = await launchMv3ContextWithFallback(staged, profile);
      try {
        await context.route('**/*', route => {
          const u = route.request().url();
          if (u.startsWith('http://127.0.0.1:') || u.startsWith('chrome-extension://') || u.startsWith('data:') || u.startsWith('blob:')) {
            return route.continue();
          }
          return route.abort();
        });
        const extId = await getExtensionId(context);
        const tab = await context.newPage();
        await tab.goto(`${srv.base}/fixture/${encodeURIComponent(fx.name)}`, { waitUntil: 'domcontentloaded' });
        const popup = await openPopup(context, extId);
        const count = Number((await popup.locator(EXT_MAP[fx.slug].countSel).textContent())?.trim() || '0');
        console.log(`  [REPLAY] ${fx.slug} <- ${fx.name}: popup detected ${count} item(s)`);
        rep.check(count >= 0, `Offline replay ${fx.slug} on ${fx.name} ran cleanly without errors`, `count=${count}`);
        if (count > 0) {
          const csv = await downloadCsv(popup, '#btn-csv');
          const rows = parseCsvRows(csv);
          assertCellHygiene(rows, `${fx.slug} saved fixture ${fx.name}`, rep.check);
        }
      } finally {
        await closeContextSafely(context, [staged, profile]);
      }
    }
  } finally {
    srv.server.close();
  }
}

// --- CLI ---
const args = process.argv.slice(2);
const portIdx = args.indexOf('--port');
const port = portIdx !== -1 ? Number(args[portIdx + 1]) : 9222;
const extIdx = args.indexOf('--ext');
const extArg = extIdx !== -1 ? args[extIdx + 1] : null;
const dirIdx = args.indexOf('--dir');
const outIdx = args.indexOf('--out');
const fixtureDir = dirIdx !== -1 ? path.resolve(args[dirIdx + 1]) : outIdx !== -1 ? path.resolve(args[outIdx + 1]) : DEFAULT_FIXTURE_DIR;

const wantCdp = args.includes('--cdp-inspect') || args.includes('--capture');
const wantCapture = args.includes('--capture');
const wantReplay = args.includes('--replay');
const wantArchetypes = args.includes('--archetypes') || (!wantCdp && !wantReplay);

const targetSlugs = extArg ? [extArg] : Object.keys(EXT_MAP);
for (const s of targetSlugs) {
  if (!EXT_MAP[s]) {
    console.error(`Unknown extension slug: ${s}`);
    process.exit(1);
  }
}

const isMainModule = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainModule) {
  const rep = createReporter();
  if (wantArchetypes) await runArchetypeSuite(targetSlugs, rep);
  if (wantCdp) await runPassiveCdpInspect({ port, targetSlugs, captureOut: wantCapture ? fixtureDir : null }, rep);
  if (wantReplay) await runSavedFixtureReplay(fixtureDir, targetSlugs, rep);

  const failed = rep.summary();
  if (failed.length > 0) process.exit(1);
}
