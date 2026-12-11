const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const extension = path.join(__dirname, '..', '..', 'property-exporter');
const base = 'https://properties.test';
let browser;
let engine;

before(async () => {
  engine = await fs.readFile(path.join(extension, 'property-engine.js'), 'utf8');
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
  page.setDefaultTimeout(2000);
  return page;
}

async function scan(page, html) {
  const url = `${base}/search/results`;
  await page.route(url, route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: '<!doctype html>' + html,
  }));
  await page.goto(url);
  return (await page.evaluate(engine)).listings;
}

async function openPopup(page, listings, { saved = [], pro = false, productId, proScope } = {}) {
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
  await page.addInitScript(({ listings, saved, pro, proScope }) => {
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => [{ result: { listings } }] };
    chrome.storage = { local: {
      get: async () => ({
        property_exporter_pro: JSON.parse(sessionStorage.getItem('pro') ?? JSON.stringify(proScope ?? pro)),
        property_exporter_saved: JSON.parse(sessionStorage.getItem('saved') ?? JSON.stringify(saved)),
      }),
      set: async items => {
        if (window.rejectComps) throw new Error('Write failed');
        if ('property_exporter_saved' in items) sessionStorage.setItem('saved', JSON.stringify(items.property_exporter_saved));
        if ('property_exporter_pro' in items) sessionStorage.setItem('pro', JSON.stringify(items.property_exporter_pro));
      },
      remove: async () => {
        if (window.rejectComps) throw new Error('Remove failed');
        sessionStorage.setItem('saved', '[]');
      },
    } };
  }, { listings, saved, pro, proScope });
  await page.goto(`${base}/popup.html`);
  await page.waitForFunction(() => /^\d+$/.test(document.getElementById('prop-count').textContent));
}

test('reads grouped metric area and skips the unit price before the total', async t => {
  const page = await fixture(t);
  const listings = await scan(page, `
    <article>
      <address>12 Parko gatvė</address><p>1 234 €/m²</p><p>1 851 000 €</p><p>1 500 m²</p>
    </article>
    <article>
      <address>20 Oak Avenue</address><p>$2,400 monthly</p><p>1,200 sqft</p>
    </article>
    <article>
      <address>26 Pine Avenue</address><p>$600k</p><p>1,200 sqft</p>
    </article>`);
  assert.deepEqual(listings.map(r => [r[0], r[1], r[2], r[5], r[6]]), [
    ['Sale', '12 Parko gatvė', '1 851 000 €', '1500 m2', '€1,234/m2'],
    ['Rent', '20 Oak Avenue', '$2,400 monthly', '1200 sqft', '$2.00/sqft'],
    ['Sale', '26 Pine Avenue', '$600k', '1200 sqft', '$500/sqft'],
  ]);
});

test('does not glue a preceding postal code across a newline to the dollar sign of the next line price', async t => {
  const page = await fixture(t);
  const listings = await scan(page, `
    <article class="property-card">
      <a href="/homedetails/742-evergreen-terrace/10091_zpid/">
        <address>742 Evergreen Terrace, Austin, TX 78701</address>
      </a>
      <div class="price">$540,000</div>
      <ul><li>3 bds</li><li>2 ba</li><li>1,800 sqft</li></ul>
    </article>`);
  assert.equal(listings.length, 1);
  assert.deepEqual(listings[0].slice(0, 7), [
    'Sale',
    '742 Evergreen Terrace, Austin, TX 78701',
    '$540,000',
    '3',
    '2',
    '1800 sqft',
    '$300/sqft',
  ]);
});

test('does not pull a separate area into the price or lose an attached currency code', async t => {
  const page = await fixture(t);
  const listings = await scan(page, `
    <article><address>12 Oak Avenue</address><p>$700 /mo</p><p>850 sqft</p></article>
    <article><address>20 Oak Avenue</address><p>$900</p><p>850 sqft</p><p>For rent</p></article>
    <article><address>28 Oak Avenue</address><p>1230EUR</p><p>60 m²</p><p>For rent</p></article>`);
  assert.deepEqual(listings.map(r => [r[2], r[5], r[6]]), [
    ['$700 /mo', '850 sqft', '$0.82/sqft'],
    ['$900', '850 sqft', '$1.06/sqft'],
    ['1230EUR', '60 m2', '€21/m2'],
  ]);
});

test('prefers the detail link and preserves case-sensitive paths and query IDs', async t => {
  const page = await fixture(t);
  const listings = await scan(page, `
    <article><a href="/agent">Agent profile</a><h2>Offer heading</h2><address>10 Oak Avenue</address>
      <p>$800,000</p><p>1,250 sqft</p><a href="listing/Flat?id=1">Details</a></article>
    <article><address>10 Oak Avenue</address><p>$800,000</p><p>1,250 sqft</p>
      <a href="listing/Flat?id=2">Details</a></article>
    <article><address>10 Oak Avenue</address><p>$800,000</p><p>1,250 sqft</p>
      <a href="listing/flat?id=2">Details</a></article>`);
  assert.deepEqual(listings.map(r => [r[1], r[7]]), [
    ['10 Oak Avenue', `${base}/search/listing/Flat?id=1`],
    ['10 Oak Avenue', `${base}/search/listing/Flat?id=2`],
    ['10 Oak Avenue', `${base}/search/listing/flat?id=2`],
  ]);
  await openPopup(page, listings, { saved: [listings[0]], pro: true, productId: '' });
  assert.equal(await page.locator('#prop-count').textContent(), '3');
});

test('deduplicates marketing link variants and preserves different addresses sharing a link', async t => {
  const page = await fixture(t);
  const listings = await scan(page, `
    <article><address>10 Oak Avenue</address><p>$800,000</p><a href="/listing?id=1">Details</a></article>
    <article><address>10 Oak Avenue</address><p>$800,000</p><a href="/listing?id=1&amp;utm_source=test">Details</a></article>
    <article><address>20 Oak Avenue</address><p>$800,000</p><a href="/agent">Contact</a></article>
    <article><address>24 Oak Avenue</address><p>$800,000</p><a href="/agent">Contact</a></article>`);
  assert.deepEqual(listings.map(r => [r[1], r[7]]), [
    ['10 Oak Avenue', `${base}/listing?id=1`],
    ['20 Oak Avenue', `${base}/agent`],
    ['24 Oak Avenue', `${base}/agent`],
  ]);
});

test('exports structured real-estate offers but not merchandise', async t => {
  const page = await fixture(t);
  const data = [
    { '@type': 'Product', name: 'Designer bookshelf', offers: { price: 1750, priceCurrency: 'EUR' } },
    { '@type': 'RealEstateListing', url: '/listing/rent-1',
      mainEntity: { '@type': 'Apartment', address: '21 Minties gatvė', numberOfBedrooms: 0,
        floorSize: { value: 40, unitText: 'square metres' } },
      offers: { price: '1 200,50', priceCurrency: 'EUR', businessFunction: 'https://schema.org/LeaseOut' } },
  ];
  assert.deepEqual(await scan(page, `<script type="application/ld+json">${JSON.stringify(data)}</script>`), [
    ['Rent', '21 Minties gatvė', '€1,200.50', '0', '', '40 m2', '€30/m2', `${base}/listing/rent-1`],
  ]);
});

test('uses the hydrated status and currency rather than defaulting to sale and dollars', async t => {
  const page = await fixture(t);
  const data = { properties: [{ address: '42 Oak Avenue', price: 1250, currency: 'EUR',
    beds: 0, livingArea: 45, areaUnit: 'm²', homeStatus: 'FOR_RENT', detailUrl: '/listing/42' }] };
  assert.deepEqual(await scan(page, `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(data)}</script>`), [
    ['Rent', '42 Oak Avenue', '€1,250', '0', '', '45 m2', '€28/m2', `${base}/listing/42`],
  ]);
});

test('does not offer checkout before a Gumroad product is configured', async t => {
  const page = await fixture(t);
  await openPopup(page, [], { productId: '' });
  await page.locator('#btn-pro').click();
  assert(await page.locator('#pro-input').isVisible());
  assert(!(await page.locator('#btn-buy').isVisible()));
});

test('requires a confirmed purchase and persists activation for the configured product', async t => {
  const page = await fixture(t);
  const productId = 'local-test-product';
  const testLicense = 'Case-Sensitive-Fixture';
  let response = { success: true, purchase: { refunded: true } };
  let status = 200;
  const submitted = [];
  await page.route('https://api.gumroad.com/v2/licenses/verify', route => {
    submitted.push(Object.fromEntries(new URLSearchParams(route.request().postData())));
    return route.fulfill({ status, json: response, headers: { 'Access-Control-Allow-Origin': base } });
  });
  await openPopup(page, [], { productId, pro: true });
  await page.locator('#btn-pro').click();
  assert(await page.locator('#btn-buy').isVisible());
  const input = page.locator('#pro-input');
  await input.fill(testLicense);
  for (const [invalidStatus, invalidBody] of [
    [200, response],
    [200, { success: true, purchase: [] }],
    [200, { success: true, purchase: 'unexpected response' }],
    [500, { success: true, purchase: { refunded: false, chargebacked: false } }],
  ]) {
    status = invalidStatus;
    response = invalidBody;
    await input.press('Enter');
    await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
    assert(!(await page.locator('#pro-pill').isVisible()));
    assert.equal(await page.locator('#pro-status').textContent(), invalidStatus === 500
      ? 'Could not verify or save the license. Try again.'
      : 'Invalid license key');
  }

  status = 200;
  response = { success: true, purchase: { refunded: false, chargebacked: false } };
  await input.press('Enter');
  await page.locator('#pro-pill').waitFor();
  assert.deepEqual(submitted, Array(5).fill({ product_id: productId, license_key: testLicense, increment_uses_count: 'true' }));
  await page.reload();
  await page.locator('#pro-pill').waitFor();
  assert.equal(submitted.length, 5);
});

test('keeps the previous saved count when a comps write fails', async t => {
  const page = await fixture(t);
  const rows = [
    ['Sale', '10 Oak Avenue', '$120,000', '2', '1', '1200 sqft', '$100/sqft', `${base}/listing/1`],
    ['Rent', '20 Oak Avenue', '$1,200 /mo', '1', '1', '800 sqft', '$1.50/sqft', `${base}/listing/2`],
  ];
  await openPopup(page, rows, { saved: rows.slice(0, 1), pro: true, productId: '', proScope: 'development' });
  const append = page.locator('#btn-append');
  const clear = page.locator('#btn-clear');
  const error = page.getByRole('status').filter({ hasText: 'Could not update saved comps' });
  await page.evaluate(() => { window.rejectComps = true; });
  await append.click();
  await error.waitFor();
  assert.match(await append.textContent(), /\(1\)/);
  await page.evaluate(() => { window.rejectComps = false; });
  await append.click();
  await page.getByText('+ Save to Comps (2)', { exact: true }).waitFor();
  await page.reload();
  await page.getByText('+ Save to Comps (2)', { exact: true }).waitFor();
  await page.evaluate(() => { window.rejectComps = true; });
  await clear.click();
  await error.waitFor();
  assert.match(await append.textContent(), /\(2\)/);
  await page.evaluate(() => { window.rejectComps = false; });
  await clear.click();
  await page.getByText('+ Save to Comps (0)', { exact: true }).waitFor();
});
