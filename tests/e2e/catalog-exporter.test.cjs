const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const extension = path.join(__dirname, '..', '..', 'catalog-exporter');
const base = 'http://127.0.0.1:8124';
const licenseUrl = 'https://api.gumroad.com/v2/licenses/verify';
let browser;

before(async () => {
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

function items(count) {
  return Array.from({ length: count }, (_, i) => [
    `https://shop.test/p/${i}`, `Item ${i}`, '9.99', '', 'EUR', '', 'Brand', 'In Stock', `SKU-${i}`,
  ]);
}

async function popup(page, rows, { pro, productId } = {}) {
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
  await page.addInitScript(({ rows, pro }) => {
    if (pro !== undefined && sessionStorage.getItem('pro') === null) sessionStorage.setItem('pro', JSON.stringify(pro));
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => [{ result: { items: rows } }] };
    chrome.storage = { local: {
      get: async () => ({ catalog_exporter_pro: JSON.parse(sessionStorage.getItem('pro') ?? 'null') }),
      set: async values => {
        if ('catalog_exporter_pro' in values) sessionStorage.setItem('pro', JSON.stringify(values.catalog_exporter_pro));
      },
      remove: async () => {},
    } };
  }, { rows, pro });
  await page.goto(`${base}/popup.html`);
  await page.waitForFunction(() => document.getElementById('item-count').textContent !== '');
}

async function verify(page, key) {
  await page.fill('#pro-input', key);
  await page.click('#btn-verify');
  await page.waitForFunction(() => !document.getElementById('btn-verify').disabled
    || document.getElementById('pro-pill').classList.contains('visible'));
}

test('limits free export and hides payment while the product is not configured', async t => {
  const page = await fixture(t);
  await popup(page, items(20), { productId: '' });
  assert.equal(await page.locator('#item-count').innerText(), '15');
  assert.equal(await page.locator('#item-total').innerText(), '/ 20');
  await page.click('#btn-pro');
  assert.equal(await page.locator('#btn-buy').isVisible(), false);
  await verify(page, '00000000-00000000-00000000-00000000');
  assert.equal(await page.locator('#pro-status').innerText(), 'Invalid license key');
  assert.equal(await page.locator('#pro-pill').isVisible(), false);
});

test('requires a confirmed purchase and persists activation for the configured product', async t => {
  const page = await fixture(t);
  let response = { abort: true };
  const requests = [];
  await page.route(licenseUrl, route => {
    requests.push(new URLSearchParams(route.request().postData()));
    if (response.abort) return route.abort();
    return route.fulfill({ status: response.status, json: response.body });
  });
  await popup(page, items(20), { productId: 'fixture-product' });
  await page.click('#btn-pro');
  assert.equal(await page.locator('#btn-buy').isVisible(), true);

  await verify(page, 'AAAAAAAA-BBBBBBBB-CCCCCCCC-DDDDDDDD');
  assert.match(await page.locator('#pro-status').innerText(), /retry/i);
  assert.equal(await page.locator('#pro-pill').isVisible(), false);

  response = { status: 200, body: { success: true, purchase: { refunded: true } } };
  await verify(page, 'AAAAAAAA-BBBBBBBB-CCCCCCCC-DDDDDDDD');
  assert.equal(await page.locator('#pro-pill').isVisible(), false);

  response = { status: 200, body: { success: true, purchase: { refunded: false, chargebacked: false } } };
  await verify(page, 'AAAAAAAA-BBBBBBBB-CCCCCCCC-DDDDDDDD');
  await page.locator('#pro-pill').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#item-count').innerText(), '20');
  assert.deepEqual(requests.map(params => params.get('product_id')), ['fixture-product', 'fixture-product', 'fixture-product']);

  await page.reload();
  await page.locator('#pro-pill').waitFor({ state: 'visible' });
});

test('rejects developer keys and development activations for a configured product', async t => {
  const page = await fixture(t);
  await page.route(licenseUrl, route => route.fulfill({ status: 404, json: { success: false } }));
  await popup(page, items(20), { pro: 'development', productId: 'fixture-product' });
  assert.equal(await page.locator('#pro-pill').isVisible(), false);
  assert.equal(await page.locator('#item-count').innerText(), '15');
  await page.click('#btn-pro');
  await verify(page, 'PRO-2026');
  assert.equal(await page.locator('#pro-status').innerText(), 'Invalid license key');
  assert.equal(await page.locator('#pro-pill').isVisible(), false);
});
