const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const extension = path.join(__dirname, '..', '..', 'order-exporter');
const base = 'https://orders.test';
let browser;
let engine;

before(async () => {
  engine = await fs.readFile(path.join(extension, 'order-engine.js'), 'utf8');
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

async function scan(page, html) {
  await page.route(`${base}/history`, route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: '<!doctype html>' + html,
  }));
  await page.goto(`${base}/history`);
  return (await page.evaluate(engine)).orders;
}

async function openPopup(page, orders, { saved = [], pro = true, productId = '', installType = 'normal', legacyLocalPro = false, proScope } = {}) {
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
  await page.addInitScript(({ orders, saved, pro, installType, legacyLocalPro, proScope }) => {
    if (legacyLocalPro && sessionStorage.getItem('legacySeeded') === null) {
      localStorage.setItem('order_exporter_pro', '1');
      sessionStorage.setItem('legacySeeded', '1');
    }
    if (sessionStorage.getItem('pro') === null) sessionStorage.setItem('pro', JSON.stringify(proScope ?? pro));
    chrome.management = { getSelf: async () => ({ installType }) };
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => [{ result: { orders } }] };
    chrome.storage = { local: {
      get: async () => ({
        order_exporter_pro: JSON.parse(sessionStorage.getItem('pro')),
        order_exporter_saved: JSON.parse(sessionStorage.getItem('saved') ?? JSON.stringify(saved)),
      }),
      set: async items => {
        if (window.rejectLedger) throw new Error('Ledger write failed');
        if ('order_exporter_saved' in items) sessionStorage.setItem('saved', JSON.stringify(items.order_exporter_saved));
        if ('order_exporter_pro' in items) sessionStorage.setItem('pro', JSON.stringify(items.order_exporter_pro));
      },
      remove: async () => {
        if (window.rejectLedger) throw new Error('Ledger clear failed');
        sessionStorage.setItem('saved', '[]');
      },
    } };
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => {
      if (window.rejectCopy) throw new Error('Clipboard unavailable');
      window.copiedText = text;
    } } });
  }, { orders, saved, pro, installType, legacyLocalPro, proScope });
  await page.goto(`${base}/popup.html`);
  await page.waitForFunction(() => /^\d+$/.test(document.getElementById('ord-count').textContent));
}

test('reads labeled totals, ISO currency and order IDs rather than neighboring columns', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <table><thead><tr><th>Order Date</th><th>Order Status</th><th>Order ID</th>
      <th>Tax Amount</th><th>Total Amount</th><th>Currency</th></tr></thead><tbody>
      <tr><td>2026-03-01</td><td>Paid</td><th scope="row">ORD-001</th><td>234,50</td>
        <td>1.234,50</td><td>EUR</td></tr>
      <tr><td>2026-03-02</td><td>Refunded</td><th scope="row">ORD-002</th><td>20%</td>
        <td>($1,234.50)</td><td>CAD</td></tr>
      <tr><td>2026-03-03</td><td>Paid</td><th scope="row">ORD-003</th><td></td>
        <td>$1,2,3</td><td>USD</td></tr>
      <tr><td>2026-03-04</td><td>Paid</td><th scope="row">ORD-004</th><td>5.00 USD</td>
        <td>15,00 EUR</td><td>EUR</td></tr>
    </tbody></table>
    <div role="table">
      <div role="row"><span role="columnheader">Invoice ID</span><span role="columnheader">Total</span></div>
      <div role="row"><span role="rowheader">INV-004</span><span role="cell">1.234 EUR</span></div>
    </div>`);
  assert.deepEqual(rows.map(r => [r[2], ...r.slice(5, 11)]), [
    ['ORD-001', '1000.00', '234.50', '', '1234.50', 'EUR', 'Paid'],
    ['ORD-002', '', '', '', '-1234.50', 'CAD', 'Refunded'],
    ['ORD-004', '', '', '', '15.00', 'EUR', 'Paid'],
    ['INV-004', '', '', '', '1234.00', 'EUR', 'Unknown'],
  ]);
});

test('reads the card total, not the subtotal, and resolves a web invoice link', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <article class="order-card" data-order-id="ORD-100">
      <time datetime="2026-03-01">Yesterday</time>
      <div>Subtotal: 1&nbsp;000,00 EUR</div><div>VAT: 200,00 EUR</div><div>Shipping: 12,00 EUR</div>
      <div>Order total: EUR 1.212,00</div>
      <span class="status">Delivered</span>
      <a href="mailto:billing@example.test">Invoice support</a>
      <a download href="/profile.csv">Download profile</a>
      <a href="/INV-100.pdf?download=1">Open</a>
    </article>
    <article class="order-card" data-order-id="ORD-101">
      <div>Order total: &minus;C$1,200.00</div>
    </article>
    <article class="order-card" data-order-id="ORD-102">
      <div>Subtotal: 250 EUR</div><div class="item-price">100 EUR</div>
    </article>`);
  assert.deepEqual(rows.map(r => [r[1], r[2], ...r.slice(5, 12)]), [
    ['2026-03-01', 'ORD-100', '1000.00', '200.00', '12.00', '1212.00', 'EUR', 'Delivered', `${base}/INV-100.pdf?download=1`],
    ['', 'ORD-101', '', '', '', '-1200.00', 'CAD', 'Refunded', ''],
  ]);
});

test('keeps only confirmed payments in PAID and preserves distinct currencies in CSV', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <table><tr><th>Order ID</th><th>Order Date</th><th>Total</th><th>Currency</th><th>Status</th></tr>
    <tr><td>ORD-001</td><td>2026-03-01</td><td>40.00</td><td>USD</td><td>Paid</td></tr>
    <tr><td>ORD-001</td><td>2026-03-01</td><td>40.00</td><td>EUR</td><td>Paid</td></tr>
    <tr><td>ORD-002</td><td>2026-03-01</td><td>50.00</td><td>USD</td><td>Pending</td></tr>
    <tr><td>ORD-003</td><td>2026-03-01</td><td>30.00</td><td>USD</td><td></td></tr>
    <tr><td>ORD-004</td><td>2026-03-01</td><td>60.00</td><td>USD</td><td>Partially paid</td></tr>
    <tr><td>ORD-005</td><td>2026-03-01</td><td>70.00</td><td>USD</td><td>Order complete</td></tr>
    <tr><td>ORD-006</td><td>2026-03-01</td><td>80.00</td><td>USD</td><td>Payment completed</td></tr>
    </table>`);
  const saved = rows.filter(r => r[9] === 'USD' && r[2] === 'ORD-001');
  await openPopup(page, rows, { saved });
  assert.equal(await page.locator('#ord-count').textContent(), '7');
  await page.locator('#filter-paid').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#btn-csv').click(),
  ]);
  const csv = await fs.readFile(await download.path(), 'utf8');
  assert.deepEqual(csv.split('\r\n').slice(1), [
    `2026-03-01,ORD-001,orders.test,,,,,40.00,USD,Paid,,${base}/history`,
    `2026-03-01,ORD-001,orders.test,,,,,40.00,EUR,Paid,,${base}/history`,
    `2026-03-01,ORD-006,orders.test,,,,,80.00,USD,Paid,,${base}/history`,
  ]);
});

test('reports ledger write failures without changing the saved count', async t => {
  const page = await fixture(t);
  const rows = await scan(page, `
    <table><tr><th>Order ID</th><th>Total</th></tr>
    <tr><td>ORD-001</td><td>$12.00</td></tr><tr><td>ORD-002</td><td>$24.00</td></tr></table>`);
  await openPopup(page, rows, { saved: rows.slice(0, 1), proScope: 'development' });
  const append = page.locator('#btn-append');
  const clear = page.locator('#btn-clear');
  const error = page.getByRole('status').filter({ hasText: 'Could not update the saved ledger' });
  await page.evaluate(() => { window.rejectLedger = true; });
  await append.click();
  await error.waitFor();
  assert.match(await append.textContent(), /\(1\)/);
  await page.evaluate(() => { window.rejectLedger = false; });
  await append.click();
  await page.getByText('+ Save Orders (2)', { exact: true }).waitFor();
  await page.reload();
  await page.getByText('+ Save Orders (2)', { exact: true }).waitFor();
  await page.evaluate(() => { window.rejectLedger = true; });
  await clear.click();
  await error.waitFor();
  assert.match(await append.textContent(), /\(2\)/);
  await page.evaluate(() => { window.rejectLedger = false; });
  await clear.click();
  await page.getByText('+ Save Orders (0)', { exact: true }).waitFor();
});

test('does not offer purchases until the Gumroad product is configured', async t => {
  const page = await fixture(t);
  await openPopup(page, [], { pro: false });
  await page.locator('#btn-pro').click();
  assert(await page.locator('#pro-input').isVisible());
  assert(!(await page.locator('#btn-buy').isVisible()));
});

test('enforces strict Gumroad verification, product scoping, and no offline regex bypass', async t => {
  const page = await fixture(t);
  const verifyUrl = 'https://api.gumroad.com/v2/licenses/verify';
  let mode = 'abort';
  const calls = [];
  await page.route(verifyUrl, route => {
    calls.push(Object.fromEntries(new URLSearchParams(route.request().postData())));
    if (mode === 'abort') return route.abort();
    if (mode === '503') return route.fulfill({ status: 503, body: 'Down' });
    if (mode === 'refunded') return route.fulfill({ status: 200, json: { success: true, purchase: { refunded: true } } });
    return route.fulfill({ status: 200, json: { success: true, purchase: { refunded: false, chargebacked: false } } });
  });

  const rows = await scan(page, `<table><tr><th>Order ID</th><th>Total</th></tr>` +
    Array.from({ length: 18 }, (_, i) => `<tr><td>ORD-${100 + i}</td><td>$10.00</td></tr>`).join('') + '</table>');
  await openPopup(page, rows, { pro: true, productId: 'order-prod-id', installType: 'normal', legacyLocalPro: true });

  assert.equal(await page.locator('#ord-count').textContent(), '15');
  assert(!(await page.locator('#pro-pill').isVisible()));
  await page.locator('#btn-pro').click();
  assert(await page.locator('#btn-buy').isVisible());

  // Dev key must not unlock customer install once productId is configured
  mode = 'refunded';
  await page.fill('#pro-input', 'PRO-2026');
  await page.click('#btn-verify');
  await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
  assert(!(await page.locator('#pro-pill').isVisible()));

  // Network failure with UUID-like key must NOT unlock via offline regex
  mode = 'abort';
  await page.fill('#pro-input', 'AAAAAAAA-BBBB-CCCC-DDDD');
  await page.click('#btn-verify');
  await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
  assert(!(await page.locator('#pro-pill').isVisible()));
  assert.match(await page.locator('#pro-status').textContent(), /verify|try again/i);

  // Valid Gumroad purchase unlocks and scopes activation to productId
  mode = 'ok';
  await page.fill('#pro-input', 'AAAAAAAA-BBBB-CCCC-DDDD');
  await page.click('#btn-verify');
  await page.locator('#pro-pill').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#ord-count').textContent(), '18');
  await page.reload();
  await page.locator('#pro-pill').waitFor({ state: 'visible' });
});

test('reports clipboard errors without unhandled rejection and recovers on retry', async t => {
  const page = await fixture(t);
  const rows = await scan(page, '<table><tr><th>Order ID</th><th>Total</th></tr><tr><td>ORD-77</td><td>$19.00</td></tr></table>');
  await openPopup(page, rows, { pro: false });
  await page.evaluate(() => { window.rejectCopy = true; });
  await page.click('#btn-copy');
  await page.getByRole('status').filter({ hasText: /copy/i }).waitFor();
  await page.evaluate(() => { window.rejectCopy = false; });
  await page.click('#btn-copy');
  await page.waitForFunction(() => Boolean(window.copiedText));
  assert.equal(await page.locator('#ledger-status').textContent(), '');
});
