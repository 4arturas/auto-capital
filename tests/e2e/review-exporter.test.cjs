const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const extension = path.join(__dirname, '..', '..', 'review-exporter');
const base = 'http://127.0.0.1:8123';
let browser;
let engine;

before(async () => {
  engine = await fs.readFile(path.join(extension, 'review-engine.js'), 'utf8');
  try {
    browser = await chromium.launch({ channel: 'msedge' });
  } catch {
    browser = await chromium.launch({ channel: 'chromium' });
  }
});
after(async () => browser?.close());

async function fixture(t) {
  const context = await browser.newContext({ locale: 'en-US' });
  t.after(() => context.close());
  await context.route('**/*', route => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(3000);
  return page;
}

async function scan(page, html, pathname = '/product') {
  const url = `${base}${pathname}`;
  await page.route(url, route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html>' + html }));
  await page.goto(url);
  return (await page.evaluate(engine)).reviews;
}

async function popup(page, reviews, { saved = [], pro = false, productId } = {}) {
  await page.route(`${base}/popup.html`, route => route.fulfill({ path: path.join(extension, 'popup.html') }));
  await page.route(`${base}/popup.js`, async route => {
    const file = path.join(extension, 'popup.js');
    if (productId === undefined) return route.fulfill({ path: file });
    const script = await fs.readFile(file, 'utf8');
    return route.fulfill({
      contentType: 'application/javascript',
      body: script.replace(/const GUMROAD_PRODUCT_ID = '[^']*';/, `const GUMROAD_PRODUCT_ID = ${JSON.stringify(productId)};`),
    });
  });
  await page.addInitScript(({ reviews, saved, pro }) => {
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => [{ result: { reviews } }] };
    chrome.storage = { local: {
      get: async () => ({
        review_exporter_saved: JSON.parse(sessionStorage.getItem('saved') ?? JSON.stringify(saved)),
        review_exporter_pro: JSON.parse(sessionStorage.getItem('pro') ?? JSON.stringify(pro)),
      }),
      set: async items => {
        if (window.rejectStorage) throw new Error('Storage unavailable');
        if ('review_exporter_saved' in items) sessionStorage.setItem('saved', JSON.stringify(items.review_exporter_saved));
        if ('review_exporter_pro' in items) sessionStorage.setItem('pro', JSON.stringify(items.review_exporter_pro));
      },
      remove: async () => {
        if (window.rejectStorage) throw new Error('Storage unavailable');
        sessionStorage.setItem('saved', '[]');
      },
    } };
  }, { reviews, saved, pro });
  await page.goto(`${base}/popup.html`);
  await page.waitForFunction(() => /^\d+$/.test(document.getElementById('rev-count').textContent));
}

async function exportReviews(page) {
  const { downloadCsv, parseCsvRows } = await import('./lib/harness.mjs');
  return parseCsvRows(await downloadCsv(page)).slice(1);
}

test('exports only the actual visible review, including a short body and metadata fields', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <h1>Shop</h1><h1 id="productTitle">Test Kettle</h1>
    <div class="reviews-list"><h3>Reviews</h3><span class="star-rating" aria-label="5 stars"></span>
      <article class="review-card"><meta itemprop="ratingValue" content="4.25">
        <p class="review-body">OK</p><span class="author">Ann</span>
        <meta itemprop="datePublished" content="2026-03-07T10:00:00Z"><span class="unverified">Unverified purchase</span>
      </article>
    </div>
    <article class="review-card" style="display:none" data-rating="5"><p>Hidden copy of a review</p></article>
  `);
  assert.deepEqual(rows.map(row => row.slice(1, 8)), [['4.3', '', 'OK', 'Ann', '2026-03-07', 'No', 'Test Kettle']]);
});

test('reads distinct cards within a generic review list', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <div class="customer-reviews">
      <div class="review" data-rating="4"><p>Would buy again.</p></div>
      <div class="review" data-rating="2"><p>It did not last.</p></div>
    </div>
  `);
  assert.deepEqual(rows.map(row => [row[1], row[3]]), [['4', 'Would buy again.'], ['2', 'It did not last.']]);
});

test('does not turn unsupported ratings or publisher names into review facts', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <script type="application/ld+json">
      {"@type":"Product","name":"Travel Kettle","review":[
        {"@type":"Review","reviewRating":{"ratingValue":5,"bestRating":10},"reviewBody":"Out of ten"},
        {"@type":"Review","reviewRating":{"ratingValue":0.5},"reviewBody":"Out of range"},
        {"@type":"Review","reviewRating":{"ratingValue":"4,75"},"reviewBody":"Good product",
         "verifiedPurchase":false,"publisher":{"name":"Unverified reviews"}}
      ]}
    </script><h1>Shop</h1>
    <article class="review-card"><span class="star-rating" aria-label="0.5 out of 5 stars"></span><p>Not a valid score</p></article>
    <article class="review-card"><span class="star-rating" aria-label="4,25 von 5"></span>
      <p>The verified purchase badge is discussed in the instructions.</p>
    </article>
  `);
  assert.deepEqual(rows.map(row => [row[1], row[3], row[6], row[7]]), [
    ['4.8', 'Good product', 'No', 'Travel Kettle'],
    ['4.3', 'The verified purchase badge is discussed in the instructions.', 'No', 'Shop'],
  ]);
});

test('keeps different reviews with a shared long prefix and merges repeats across pages', async t => {
  const page = await fixture(t);
  const prefix = 'The kettle has a few qualities worth describing before my final conclusion. '.repeat(2);
  const first = `<article class="review-card" data-rating="4"><p>${prefix}Worth buying.</p><span class="author">Ann</span><time datetime="2026-04-01"></time></article>`;
  const second = first.replace('Worth buying.', 'Order the newer model.');
  const third = first.replace('2026-04-01', '2026-05-01');
  const saved = await scan(page, `<h1>Kettle</h1>${first}`, '/reviews-1');
  const current = await scan(page, `<h1>Kettle</h1>${first}${second}${third}`, '/reviews-2');
  await popup(page, current, { saved, pro: 'development', productId: '' });
  const exported = await exportReviews(page);
  assert.deepEqual(exported.map(row => [row[2], row[4]]), [
    [`${prefix}Worth buying.`, '2026-04-01'],
    [`${prefix}Order the newer model.`, '2026-04-01'],
    [`${prefix}Worth buying.`, '2026-05-01'],
  ]);
});

test('does not offer payment for an unconfigured product or treat the key format as activation', async t => {
  const page = await fixture(t);
  await popup(page, [], { productId: '' });
  await page.click('#btn-pro');
  const buyVisible = await page.locator('#btn-buy').isVisible();
  await page.fill('#pro-input', '00000000-0000-0000-0000');
  await page.click('#btn-verify');
  assert.equal(await page.locator('#pro-status').innerText(), 'Invalid license key');
  assert.equal(await page.locator('#pro-pill').isVisible(), false);
  assert.equal(buyVisible, false);
});

test('requires a confirmed purchase and persists activation for the configured product', async t => {
  const page = await fixture(t);
  const licenseUrl = 'https://api.gumroad.com/v2/licenses/verify';
  let response = { status: 503, body: { success: false } };
  const requests = [];
  await page.route(licenseUrl, route => {
    requests.push(new URLSearchParams(route.request().postData()));
    return route.fulfill({ status: response.status, json: response.body });
  });
  await popup(page, [], { productId: 'fixture-product' });
  await page.click('#btn-pro');
  assert.equal(await page.locator('#btn-buy').isVisible(), true);
  await page.fill('#pro-input', 'TestKey');
  await page.click('#btn-verify');
  await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
  assert.match(await page.locator('#pro-status').innerText(), /retry/i);
  response = { status: 200, body: { success: true, purchase: { refunded: true } } };
  await page.click('#btn-verify');
  await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
  assert.equal(await page.locator('#pro-pill').isVisible(), false);
  response = { status: 200, body: { success: true, purchase: { refunded: false } } };
  await page.click('#btn-verify');
  await page.locator('#pro-pill').waitFor({ state: 'visible' });
  assert.deepEqual(requests.map(params => [params.get('product_id'), params.get('license_key')]), [
    ['fixture-product', 'TestKey'], ['fixture-product', 'TestKey'], ['fixture-product', 'TestKey'],
  ]);
  await page.reload();
  await page.locator('#pro-pill').waitFor({ state: 'visible' });
});

test('does not show unsaved reviews as saved or discard a list when storage fails', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <article class="review-card" data-rating="4"><p>Previously saved review.</p></article>
    <article class="review-card" data-rating="5"><p>Review saved on this page.</p></article>
  `);
  await popup(page, rows.slice(1), { saved: rows.slice(0, 1), pro: 'development', productId: '' });
  await page.evaluate(() => { window.rejectStorage = true; });
  await page.click('#btn-append');
  assert.match(await page.locator('#append-label').innerText(), /\(1\)$/);
  await page.click('#btn-clear');
  assert.equal(await page.locator('#rev-count').innerText(), '2');
  assert.match(await page.locator('#action-status').innerText(), /save/i);
  await page.evaluate(() => { window.rejectStorage = false; });
  await page.click('#btn-append');
  assert.match(await page.locator('#append-label').innerText(), /\(2\)$/);
  await page.reload();
  await page.waitForFunction(() => document.getElementById('append-label').textContent.endsWith('(2)'));
});

test('reports clipboard errors and can copy the same reviews on retry', async t => {
  const page = await fixture(t);
  const reviews = await scan(page, '<article class="review-card" data-rating="4"><p>Worth buying.</p></article>');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async text => {
        if (!window.allowCopy) throw new Error('Clipboard unavailable');
        window.copiedText = text;
      },
    } });
  });
  await popup(page, reviews);
  await page.click('#btn-copy');
  assert.match(await page.locator('#action-status').innerText(), /could not copy/i);
  await page.evaluate(() => { window.allowCopy = true; });
  await page.click('#btn-copy');
  assert.equal(await page.locator('#action-status').innerText(), '');
  assert.equal(await page.evaluate(() => window.copiedText.split('\n')[1].split('\t')[2]), 'Worth buying.');
});
