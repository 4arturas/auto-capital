import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const origLaunchPersistent = chromium.launchPersistentContext.bind(chromium);
chromium.launchPersistentContext = async (userDataDir, opts = {}) => {
  let ctx;
  try {
    ctx = await origLaunchPersistent(userDataDir, opts);
  } catch (err) {
    if (opts.channel === 'chromium' && /Executable doesn't exist/i.test(String(err?.message || ''))) {
      console.log('Info: bundled chromium missing, falling back to channel=msedge');
      ctx = await origLaunchPersistent(userDataDir, { ...opts, channel: 'msedge' });
    } else {
      throw err;
    }
  }
  const origClose = ctx.close.bind(ctx);
  ctx.close = () => Promise.race([origClose(), new Promise(resolve => setTimeout(resolve, 4000))]);
  return ctx;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '../..');
const extSrc = path.join(repoRoot, 'catalog-exporter');

const results = [];
function log(ok, name, detail = '') {
  results.push({ ok, name, detail });
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' :: ' + detail : ''}`);
}
function check(cond, name, detail = '') {
  log(Boolean(cond), name, detail);
  return Boolean(cond);
}
function must(cond, name, detail = '') {
  if (!check(cond, name, detail)) throw new Error(`Assertion failed: ${name}${detail ? ' :: ' + detail : ''}`);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function stageExtension() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-ext-'));
  copyDir(extSrc, tmp);

  fs.writeFileSync(path.join(tmp, '__test_sw.js'), 'self.__e2e = true;\n');

  const manifestPath = path.join(tmp, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.background = { service_worker: '__test_sw.js' };
  manifest.permissions = Array.from(new Set([...(manifest.permissions || []), 'tabs']));
  manifest.host_permissions = ['<all_urls>'];
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

  const popupJsPath = path.join(tmp, 'popup.js');
  const popupJs = fs.readFileSync(popupJsPath, 'utf8');
  const marker = '// INJECTED ONLY IN TEMP STAGED COPY FOR PLAYWRIGHT E2E';
  if (!popupJs.startsWith(marker)) {
    const injected = `${marker}
(() => {
  const origQuery = chrome.tabs.query.bind(chrome.tabs);
  chrome.tabs.query = async (queryInfo) => {
    const allTabs = await origQuery({});
    const target = allTabs.filter(t => /^https?:\\/\\//i.test(t.url || '')).pop();
    return target ? [target] : origQuery(queryInfo);
  };
})();
`;
    fs.writeFileSync(popupJsPath, injected + popupJs);
  }
  return tmp;
}

async function getExtensionId(context) {
  let sw = context.serviceWorkers()[0];
  if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 20000 });
  const m = sw.url().match(/^chrome-extension:\/\/([a-p]{32})\//);
  if (!m) throw new Error(`Could not parse extension id from ${sw.url()}`);
  return m[1];
}

async function openPopup(context, extId) {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extId}/popup.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  return page;
}

async function reloadPopup(popupPage) {
  await popupPage.reload({ waitUntil: 'domcontentloaded' });
  await popupPage.waitForTimeout(1800);
}

async function downloadCsv(popupPage) {
  const [download] = await Promise.all([
    popupPage.waitForEvent('download', { timeout: 20000 }),
    popupPage.click('#btn-csv'),
  ]);
  const filePath = await download.path();
  if (!filePath) throw new Error('Download produced no path');
  return fs.readFileSync(filePath, 'utf8');
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQ = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQ) {
      if (ch === '"' && s[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\r') { /* skip */ }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur.length > 0 || row.length > 0) { row.push(cur); rows.push(row); }
  while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
  return rows;
}

const BAD_CELL_RE = /\[object Object\]|undefined|\bnull\b|\bNaN\b|<div|<span|<p\b|<a\b/i;
const PRICE_RE = /^\d+(?:\.\d{1,2})?$/;

function assertExportQuality(rows, label) {
  const problems = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row.length !== 10) { problems.push(`row ${r} has ${row.length} cols`); continue; }
    const [title, brand, price, regular, discount, currency, availability, sku, image, url] = row;
    for (let c = 0; c < row.length; c++) {
      if (BAD_CELL_RE.test(row[c])) problems.push(`row ${r} col ${c} bad value: ${row[c].slice(0, 60)}`);
    }
    if (!title || title.length < 2) problems.push(`row ${r} empty title`);
    if (!PRICE_RE.test(price) || Number(price) <= 0) problems.push(`row ${r} bad price: ${price}`);
    if (regular) {
      if (!PRICE_RE.test(regular)) problems.push(`row ${r} bad regular: ${regular}`);
      else if (!(Number(regular) > Number(price))) problems.push(`row ${r} regular <= price (${regular} <= ${price})`);
      if (!/^\d+%$/.test(discount)) problems.push(`row ${r} bad discount: ${discount}`);
    }
    if (currency && !/^[A-Z]{3}$/.test(currency)) problems.push(`row ${r} bad currency: ${currency}`);
    if (url && !/^https?:\/\//.test(url)) problems.push(`row ${r} bad url: ${url.slice(0, 60)}`);
    if (image && !/^https?:\/\//.test(image)) problems.push(`row ${r} bad image: ${image.slice(0, 60)}`);
  }
  check(problems.length === 0, `Quality: ${label} (${rows.length - 1} rows)`, problems.slice(0, 4).join(' | '));
}

function startFixtureServer() {
  const catalogHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta property="og:site_name" content="Fixture Store">
  <title>Fixture Catalog</title>
</head>
<body>
  <main>
    <h1>Fixture Catalog</h1>
    <ul class="products">
      <li class="product-card">
        <a class="product-link" href="/products/discounted-widget">
          <img src="https://cdn.example.com/widget.jpg" alt="Widget">
          <h3 class="product-title">Discounted Widget</h3>
        </a>
        <div class="price">
          <span class="price-current">€75.00</span>
          <span class="price-compare">Regular Price: €100.00</span>
          <span class="badge">Sale</span>
        </div>
        <div class="stock">In Stock</div>
        <div class="sku">SKU: WDG-001</div>
      </li>
      <li class="product-card">
        <a class="product-link" href="/products/soldout-gadget">
          <img src="https://cdn.example.com/gadget.jpg" alt="Gadget">
          <h3 class="product-title">Soldout Gadget</h3>
        </a>
        <div class="price">
          <span class="price-current">€49.00</span>
        </div>
        <div class="stock">Out of Stock</div>
        <div class="sku">SKU: GDG-002</div>
      </li>
      <li class="product-card">
        <a class="product-link" href="/products/euro-item">
          <img src="https://cdn.example.com/euro.jpg" alt="Euro Item">
          <h3 class="product-title">Euro Item</h3>
        </a>
        <div class="price">
          <span class="price-current">1.299,99 €</span>
        </div>
        <div class="stock">In Stock</div>
      </li>
      <li class="product-card">
        <a class="product-link" href="/products/formula-name">
          <img src="https://cdn.example.com/formula.jpg" alt="Formula">
          <h3 class="product-title">=CMD|' /C calc'!A0</h3>
        </a>
        <div class="price">
          <span class="price-current">€10.00</span>
          <span class="price-compare">€20.00</span>
        </div>
        <div class="stock">In Stock</div>
      </li>
      <li class="product-card">
        <a class="product-link" href="/products/truncated-title" title="A Light in the Attic">
          <img src="https://cdn.example.com/light.jpg" alt="Light">
          <h3 class="product-title">A Light in the ...</h3>
        </a>
        <div class="price">
          <span class="price-current">£51.77</span>
        </div>
        <div class="stock">In Stock</div>
      </li>
    </ul>
  </main>
</body>
</html>`;

  const shopifyCollectionHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta property="og:site_name" content="Shopify Fixture">
  <meta property="product:price:currency" content="USD">
  <title>All products</title>
</head>
<body>
  <main>
    <h1>All products</h1>
    <script type="application/json" id="shopify-products">
    {"products":[
      {"title":"Trail Runner","handle":"trail-runner","vendor":"Acme","variants":[{"title":"Default Title","price":"89.95","compare_at_price":"119.95","available":true,"sku":"TR-1","url":"/products/trail-runner"}],"featured_image":"https://cdn.example.com/trail.jpg"},
      {"title":"Cozy Socks","handle":"cozy-socks","vendor":"Acme","variants":[{"title":"Default Title","price":"12.00","compare_at_price":null,"available":false,"sku":"CS-1","url":"/products/cozy-socks"}],"featured_image":"https://cdn.example.com/socks.jpg"},
      {"title":"Hiking Boot","handle":"hiking-boot","vendor":"Acme","variants":[{"title":"Brown","price":"129.00","compare_at_price":null,"available":true,"sku":"HB-BR","url":"/products/hiking-boot?variant=1"},{"title":"Black","price":"129.00","compare_at_price":null,"available":true,"sku":"HB-BK","url":"/products/hiking-boot?variant=2"}],"featured_image":"https://cdn.example.com/boot.jpg"}
    ]}
    </script>
  </main>
</body>
</html>`;

  const shopifyPdpHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta property="og:site_name" content="Shopify Fixture">
  <meta property="og:type" content="product">
  <meta property="product:price:currency" content="USD">
  <link rel="canonical" href="http://HOST/products/test-lamp">
  <title>Test Lamp</title>
  <script type="application/ld+json">
  {"@context":"https://schema.org","@graph":[
    {"@type":"Product","name":"Recommendation Lamp","url":"http://HOST/products/other-lamp","offers":{"@type":"Offer","price":"30.00","priceCurrency":"USD","availability":"https://schema.org/InStock"}},
    {"@type":"Product","name":"Test Lamp","url":"http://HOST/products/test-lamp","sku":"LAMP-1","offers":{"@type":"Offer","price":"49.00","priceCurrency":"USD","availability":"https://schema.org/InStock"}}
  ]}
  </script>
</head>
<body>
  <main>
    <h1>Test Lamp</h1>
    <script type="application/json" id="shopify-product">
    {"product":{"title":"Test Lamp","handle":"test-lamp","vendor":"Acme","variants":[{"title":"Default Title","price":"49.00","compare_at_price":"60.00","available":true,"sku":"LAMP-1","url":"/products/test-lamp"}],"featured_image":"https://cdn.example.com/lamp.jpg"}}
    </script>
  </main>
</body>
</html>`;

  const server = http.createServer((req, res) => {
    const host = req.headers.host || '127.0.0.1';
    let body = catalogHtml;
    if ((req.url || '').startsWith('/collections/')) body = shopifyCollectionHtml;
    else if ((req.url || '').startsWith('/products/')) body = shopifyPdpHtml.replaceAll('http://HOST', `http://${host}`);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      const base = `http://127.0.0.1:${port}`;
      resolve({ server, url: `${base}/catalog`, shopifyCollection: `${base}/collections/all`, shopifyPdp: `${base}/products/test-lamp` });
    });
  });
}

async function main() {
  const stagedExt = stageExtension();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-ext-profile-'));
  const fixture = await startFixtureServer();
  console.log(`Staged extension: ${stagedExt}`);
  console.log(`Fixture: ${fixture.url}`);

  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    acceptDownloads: true,
    viewport: { width: 1400, height: 900 },
    locale: 'en-US',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
    permissions: ['clipboard-read', 'clipboard-write'],
    args: [
      `--disable-extensions-except=${stagedExt}`,
      `--load-extension=${stagedExt}`,
      '--no-first-run',
    ],
  });
  try {
    const extId = await getExtensionId(context);
    console.log(`Extension ID: ${extId}`);
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `chrome-extension://${extId}` }).catch(() => {});

    // ---------- Scenario A: books.toscrape FREE -> PRO -> Multi-page ----------
    const store = await context.newPage();
    await store.goto('https://books.toscrape.com/catalogue/page-1.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await store.waitForTimeout(1200);

    let popup = await openPopup(context, extId);
    const count = () => popup.locator('#item-count').innerText();
    const total = () => popup.locator('#item-total').innerText();

    must((await count()) === '15', 'A1 FREE count capped at 15', await count());
    must((await total()) === '/ 20', 'A1 total shows / 20', await total());
    must(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible')), 'A1 limit banner visible');
    must((await popup.locator('#limit-text').innerText()) === '🔒 +5', 'A1 limit text +5', await popup.locator('#limit-text').innerText());
    must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'A1 PRO pill hidden');
    must(await popup.locator('#btn-append').evaluate(el => el.classList.contains('pro-locked')), 'A1 append PRO-locked');

    const freeCsv = await downloadCsv(popup);
    must(freeCsv.startsWith('\uFEFF'), 'A1 CSV has UTF-8 BOM');
    must(/\r\n/.test(freeCsv), 'A1 CSV uses CRLF line endings');
    const freeRows = parseCsvRows(freeCsv);
    must(freeRows.length === 16, 'A1 CSV has header + 15 rows', `got ${freeRows.length}`);
    const allBooksRows = parseCsvRows(freeCsv);
    const lightRow = allBooksRows.find(r => r[0].includes('A Light in the Attic'));
    must(Boolean(lightRow), 'A1 truncated book title expanded from title attr', allBooksRows.map(r => r[0]).slice(1, 4).join(' | '));

    // PRO verification
    await popup.click('#btn-pro');
    await popup.fill('#pro-input', 'WRONG-KEY');
    await popup.click('#btn-verify');
    await popup.waitForTimeout(700);
    must((await popup.locator('#pro-status').innerText()) !== '✓ PRO Unlocked (Unlimited + Multi-Page)', 'A2 wrong key rejected', await popup.locator('#pro-status').innerText());
    must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'A2 PRO pill still hidden');

    await popup.fill('#pro-input', 'PRO-2026');
    await popup.click('#btn-verify');
    await popup.waitForTimeout(900);
    must(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'A2 PRO pill visible');
    must(!(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible'))), 'A2 limit banner hidden');
    must((await count()) === '20', 'A2 PRO count 20', await count());
    must((await total()) === '', 'A2 total cleared', await total());
    must(await popup.locator('#btn-buy').evaluate(el => getComputedStyle(el).display === 'none'), 'A2 buy button hidden');

    // Multi-page append
    await popup.click('#btn-append');
    await popup.waitForTimeout(600);
    must((await popup.locator('#append-label').innerText()).includes('(20)'), 'A3 append label (20)', await popup.locator('#append-label').innerText());
    must(await popup.locator('#btn-clear').evaluate(el => el.classList.contains('visible')), 'A3 clear button visible');

    await popup.click('#btn-append');
    await popup.waitForTimeout(600);
    must((await popup.locator('#append-label').innerText()).includes('(20)'), 'A3 duplicate append stays 20', await popup.locator('#append-label').innerText());

    await store.goto('https://books.toscrape.com/catalogue/page-2.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await store.waitForTimeout(1000);
    await reloadPopup(popup);
    must((await count()) === '40', 'A3 page-2 count 40 (20 saved + 20 new)', await count());
    await popup.click('#btn-append');
    await popup.waitForTimeout(600);
    must((await popup.locator('#append-label').innerText()).includes('(40)'), 'A3 append label (40)', await popup.locator('#append-label').innerText());

    // Copy TSV
    await popup.click('#btn-copy');
    await popup.waitForTimeout(500);
    const tsv = await popup.evaluate(() => navigator.clipboard.readText());
    const tsvLines = tsv.split('\n').filter(l => l.length > 0);
    must(tsvLines.length === 41, 'A3 TSV has 41 lines', `got ${tsvLines.length}`);
    must(tsvLines.every(l => l.split('\t').length === 10), 'A3 TSV every row has 10 columns');

    const proCsv = await downloadCsv(popup);
    const proRows = parseCsvRows(proCsv);
    must(proRows.length === 41, 'A3 CSV has 41 rows', `got ${proRows.length}`);
    const uniqueUrls = new Set(proRows.slice(1).map(r => r[9]));
    must(uniqueUrls.size === 40, 'A3 CSV 40 unique product URLs', `got ${uniqueUrls.size}`);
    assertExportQuality(proRows, 'books.toscrape PRO 40 rows');

    await popup.click('#btn-clear');
    await popup.waitForTimeout(700);
    must((await count()) === '20', 'A3 clear returns to page count 20', await count());
    must(!(await popup.locator('#btn-clear').evaluate(el => el.classList.contains('visible'))), 'A3 clear button hidden');
    await popup.close();
    await store.close();

    // ---------- Scenario B: local fixture filters + CSV safety ----------
    const fixturePage = await context.newPage();
    await fixturePage.goto(fixture.url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await fixturePage.waitForTimeout(500);
    popup = await openPopup(context, extId);

    must((await count()) === '5', 'B1 fixture count 5', await count());
    must((await popup.locator('#cnt-sale').innerText()) === '2', 'B1 sale count 2', await popup.locator('#cnt-sale').innerText());
    must((await popup.locator('#cnt-stock').innerText()) === '4', 'B1 stock count 4', await popup.locator('#cnt-stock').innerText());
    must((await popup.locator('#cnt-out').innerText()) === '1', 'B1 out count 1', await popup.locator('#cnt-out').innerText());

    await popup.click('#filter-sale');
    await popup.waitForTimeout(400);
    const saleCsv = await downloadCsv(popup);
    const saleRows = parseCsvRows(saleCsv);
    must(saleRows.length === 3, 'B2 sale filter exports 2 products', `got ${saleRows.length - 1}`);
    const widget = saleRows.find(r => r[0] === 'Discounted Widget');
    must(Boolean(widget), 'B2 discounted widget present');
    if (widget) {
      must(widget[2] === '75.00', 'B2 sale price 75.00', widget[2]);
      must(widget[3] === '100.00', 'B2 regular price 100.00', widget[3]);
      must(widget[4] === '25%', 'B2 discount 25%', widget[4]);
      must(widget[6] === 'In Stock', 'B2 availability In Stock', widget[6]);
    }
    const formula = saleRows.find(r => r[0].startsWith("'=CMD"));
    must(Boolean(formula), 'B2 formula title neutralized with apostrophe', saleRows.map(r => r[0]).join(' | '));

    await popup.click('#filter-stock');
    await popup.waitForTimeout(400);
    const stockCsv = await downloadCsv(popup);
    const stockRows = parseCsvRows(stockCsv);
    must(stockRows.length === 5, 'B3 stock filter exports 4 products', `got ${stockRows.length - 1}`);
    const euro = stockRows.find(r => r[0] === 'Euro Item');
    must(Boolean(euro), 'B3 euro item present');
    if (euro) {
      must(euro[2] === '1299.99', 'B3 euro price 1299.99', euro[2]);
      must(euro[5] === 'EUR', 'B3 euro currency EUR', euro[5]);
    }
    const fullTitle = stockRows.find(r => r[0] === 'A Light in the Attic');
    must(Boolean(fullTitle), 'B3 truncated fixture title expanded', stockRows.map(r => r[0]).join(' | '));
    assertExportQuality(stockRows, 'fixture stock filter');

    await popup.click('#filter-out');
    await popup.waitForTimeout(400);
    const outCsv = await downloadCsv(popup);
    const outRows = parseCsvRows(outCsv);
    must(outRows.length === 2, 'B4 out filter exports 1 product', `got ${outRows.length - 1}`);
    must(outRows[1][6] === 'Out of Stock', 'B4 out availability', outRows[1][6]);
    await popup.close();
    await fixturePage.close();

    // ---------- Scenario D: Shopify-style structured data (local fixture, no live scraping) ----------
    const shop = await context.newPage();
    await shop.goto(fixture.shopifyCollection, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await shop.waitForTimeout(400);
    popup = await openPopup(context, extId);
    must((await count()) === '4', 'D1 Shopify collection 4 variant rows', await count());
    const shopCsv = parseCsvRows(await downloadCsv(popup));
    must(shopCsv.length === 5, 'D1 Shopify CSV header + 4 rows', `got ${shopCsv.length}`);
    const trail = shopCsv.find(r => r[0] === 'Trail Runner');
    must(Boolean(trail), 'D1 Trail Runner present', shopCsv.map(r => r[0]).join(' | '));
    if (trail) {
      must(trail[2] === '89.95', 'D1 Shopify sale price 89.95', trail[2]);
      must(trail[3] === '119.95', 'D1 Shopify compare-at 119.95', trail[3]);
      must(trail[4] === '25%', 'D1 Shopify discount 25%', trail[4]);
      must(trail[5] === 'USD', 'D1 Shopify currency USD', trail[5]);
      must(trail[6] === 'In Stock', 'D1 Shopify availability', trail[6]);
      must(trail[9] === 'http://127.0.0.1:' + new URL(fixture.url).port + '/products/trail-runner', 'D1 Shopify product URL', trail[9]);
    }
    const socks = shopCsv.find(r => r[0] === 'Cozy Socks');
    must(Boolean(socks) && socks[6] === 'Out of Stock', 'D1 Shopify sold-out variant', socks ? socks[6] : 'missing');
    must(shopCsv.filter(r => r[0] === 'Hiking Boot - Brown' || r[0] === 'Hiking Boot - Black').length === 2, 'D1 Shopify variants exported separately');
    assertExportQuality(shopCsv, 'Shopify-style collection fixture');
    await popup.close();

    await shop.goto(fixture.shopifyPdp, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await shop.waitForTimeout(400);
    popup = await openPopup(context, extId);
    must((await count()) === '1', 'D2 Shopify PDP scoped to main product only', await count());
    const pdpCsv = parseCsvRows(await downloadCsv(popup));
    must(pdpCsv.length === 2, 'D2 Shopify PDP CSV header + 1 row', `got ${pdpCsv.length}`);
    const lamp = pdpCsv[1] || [];
    must(lamp[0] === 'Test Lamp', 'D2 Shopify PDP main title', lamp[0]);
    must(lamp[2] === '49.00', 'D2 Shopify PDP price 49.00', lamp[2]);
    must(lamp[3] === '60.00', 'D2 JSON-LD + storefront JSON merged compare-at 60.00', lamp[3]);
    must(lamp[4] === '18%', 'D2 merged discount 18%', lamp[4]);
    assertExportQuality(pdpCsv, 'Shopify-style PDP fixture');
    await popup.close();
    await shop.close();

    // ---------- Scenario C: live smoke matrix ----------
    // Deliberately limited to public test/demo sites that allow automated access.
    // Real merchants are NOT hit repeatedly to avoid bot blocking or rate limits.
    const liveTargets = [
      { name: 'books.toscrape (GBP, grid)', url: 'https://books.toscrape.com/catalogue/page-1.html', min: 15 },
      { name: 'webscraper.io laptops (USD, cards)', url: 'https://webscraper.io/test-sites/e-commerce/allinone/computers/laptops', min: 5 },
      { name: 'WooCommerce (scrapeme.live)', url: 'https://scrapeme.live/shop/', min: 5 },
    ];

    for (const target of liveTargets) {
      await new Promise(r => setTimeout(r, 2200));
      const live = await context.newPage();
      try {
        const resp = await live.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await live.waitForTimeout(1500);
        const status = resp ? resp.status() : 0;
        if (!resp || status >= 400) {
          check(false, `C ${target.name} load`, `HTTP ${status}`);
          continue;
        }
        const lp = await openPopup(context, extId);
        const n = Number(await lp.locator('#item-count').innerText());
        const tot = await lp.locator('#item-total').innerText();
        const effective = tot ? Number(tot.replace(/[^\d]/g, '')) : n;
        check(effective >= target.min, `C ${target.name} detected products`, `count=${n} total=${tot || n}`);
        if (target.max) {
          check(effective <= target.max, `C ${target.name} PDP scoped (no recommendation cards)`, `got ${effective}, max ${target.max}`);
        }
        if (effective > 0) {
          const csv = await downloadCsv(lp);
          const rows = parseCsvRows(csv);
          assertExportQuality(rows, target.name);
        }
        await lp.close();
      } catch (err) {
        check(false, `C ${target.name}`, err.message.slice(0, 160));
      } finally {
        await live.close().catch(() => {});
      }
    }
  } finally {
    await context.close().catch(() => {});
    fixture.server.close();
    try { fs.rmSync(stagedExt, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }

  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('FAILED CHECKS:');
    for (const f of failed) console.log(` - ${f.name}${f.detail ? ' :: ' + f.detail : ''}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('FATAL', err);
  process.exitCode = 1;
});
