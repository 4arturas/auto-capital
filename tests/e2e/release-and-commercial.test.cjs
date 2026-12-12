const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { after, before, test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const base = 'https://commercial-safety.test';
const SLUGS = [
  'easy-scraper',
  'lead-extractor',
  'catalog-exporter',
  'property-exporter',
  'review-exporter',
  'order-exporter',
];
let browser;
let safeMod;

function extractFileFromZip(zipPath, entryName) {
  const buf = fs.readFileSync(zipPath);
  const eocdOffset = buf.length - 22;
  const count = buf.readUInt16LE(eocdOffset + 8);
  let ptr = buf.readUInt32LE(eocdOffset + 16);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(ptr + 10);
    const compLen = buf.readUInt32LE(ptr + 20);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localOffset = buf.readUInt32LE(ptr + 42);
    const name = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');
    if (name === entryName) {
      const lNameLen = buf.readUInt16LE(localOffset + 26);
      const lExtraLen = buf.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const compSlice = buf.subarray(dataStart, dataStart + compLen);
      return method === 8 ? zlib.inflateRawSync(compSlice) : compSlice;
    }
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`Entry ${entryName} not found in ${zipPath}`);
}

before(async () => {
  safeMod = await import(pathToFileURL(path.join(__dirname, 'safe-commercial-test.mjs')).href);
  try {
    browser = await chromium.launch({ channel: 'msedge' });
  } catch {
    browser = await chromium.launch({ channel: 'chromium' });
  }
});

after(async () => browser?.close());

test('allows PRO-2026 only in unpacked development installType after GUMROAD_PRODUCT_ID is configured', async t => {
  const extDir = path.join(root, 'catalog-exporter');
  const context = await browser.newContext({ locale: 'en-US' });
  t.after(() => context.close());

  await context.route('**/*', route => route.abort());
  await context.route('https://api.gumroad.com/v2/licenses/verify', route =>
    route.fulfill({ status: 404, json: { success: false } })
  );
  await context.route(`${base}/popup.html`, route => route.fulfill({ path: path.join(extDir, 'popup.html') }));

  const popupJs = fs.readFileSync(path.join(extDir, 'popup.js'), 'utf8')
    .replace(/const GUMROAD_PRODUCT_ID = '[^']*';/, "const GUMROAD_PRODUCT_ID = 'configured-prod-id==';");
  await context.route(`${base}/popup.js`, route => route.fulfill({
    contentType: 'application/javascript',
    body: popupJs,
  }));

  const rows = Array.from({ length: 20 }, (_, i) => [
    String(i + 1), `Item ${i + 1}`, 'Acme', '10.00', '', '', 'USD', 'In Stock', `SKU-${i}`, '', `${base}/p/${i}`,
  ]);

  // 1) Store/normal installType MUST reject PRO-2026
  const storePage = await context.newPage();
  await storePage.addInitScript((items) => {
    chrome.management = { getSelf: async () => ({ installType: 'normal' }) };
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => [{ result: { items } }] };
    chrome.storage = { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } };
  }, rows);
  await storePage.goto(`${base}/popup.html`);
  await storePage.waitForFunction(() => document.getElementById('item-count').textContent === '15');
  await storePage.click('#btn-pro');
  await storePage.fill('#pro-input', 'PRO-2026');
  await storePage.click('#btn-verify');
  await storePage.waitForFunction(() => !document.getElementById('btn-verify').disabled);
  assert.equal(await storePage.locator('#pro-pill').isVisible(), false);
  assert.equal(await storePage.locator('#pro-status').innerText(), 'Invalid license key');

  // 2) Unpacked development installType MUST accept PRO-2026 for local E2E testing
  const devPage = await context.newPage();
  await devPage.addInitScript((items) => {
    chrome.management = { getSelf: async () => ({ installType: 'development' }) };
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => [{ result: { items } }] };
    chrome.storage = { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } };
  }, rows);
  await devPage.goto(`${base}/popup.html`);
  await devPage.waitForFunction(() => document.getElementById('item-count').textContent === '15');
  await devPage.click('#btn-pro');
  await devPage.fill('#pro-input', 'PRO-2026');
  await devPage.click('#btn-verify');
  await devPage.locator('#pro-pill').waitFor({ state: 'visible' });
  assert.equal(await devPage.locator('#item-count').innerText(), '20');
});

test('popup survives restricted Firefox localStorage and delays Blob revokeObjectURL on CSV export', async t => {
  const extDir = path.join(root, 'easy-scraper');
  const context = await browser.newContext({ locale: 'en-US' });
  t.after(() => context.close());

  await context.route('**/*', route => route.abort());
  await context.route(`${base}/popup.html`, route => route.fulfill({ path: path.join(extDir, 'popup.html') }));
  await context.route(`${base}/popup.js`, route => route.fulfill({
    contentType: 'application/javascript',
    body: fs.readFileSync(path.join(extDir, 'popup.js'), 'utf8'),
  }));

  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('The operation is insecure.', 'SecurityError'); },
    });
    window.__revokedImmediately = false;
    window.__createdBlobs = 0;
    const origCreate = URL.createObjectURL.bind(URL);
    const origRevoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = blob => { window.__createdBlobs += 1; return origCreate(blob); };
    URL.revokeObjectURL = url => { window.__revokedImmediately = true; return origRevoke(url); };
    HTMLAnchorElement.prototype.click = function mockClick() { window.__downloadedName = this.download; };
    chrome.management = { getSelf: async () => ({ installType: 'normal' }) };
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = {
      executeScript: async () => [{
        result: { type: 'table', headerRowCount: 1, rows: [['Col1', 'Col2'], ['A', 'B']] },
      }],
    };
  });

  await page.goto(`${base}/popup.html`);
  await page.waitForFunction(() => document.getElementById('row-count').textContent === '1');
  await page.click('#btn-csv');
  const dlState = await page.evaluate(() => ({
    created: window.__createdBlobs,
    revokedSync: window.__revokedImmediately,
    name: window.__downloadedName,
  }));
  assert.equal(dlState.created, 1);
  assert.equal(dlState.revokedSync, false);
  assert.match(dlState.name, /^easy-scraper-.*\.csv$/);

  // Also verify normal localStorage persistence works when not restricted
  const normalCtx = await browser.newContext({ locale: 'en-US' });
  t.after(() => normalCtx.close());
  await normalCtx.route('**/*', route => route.abort());
  await normalCtx.route(`${base}/popup.html`, route => route.fulfill({ path: path.join(extDir, 'popup.html') }));
  await normalCtx.route(`${base}/popup.js`, route => route.fulfill({
    contentType: 'application/javascript',
    body: fs.readFileSync(path.join(extDir, 'popup.js'), 'utf8'),
  }));
  const normalPage = await normalCtx.newPage();
  await normalPage.addInitScript(() => {
    chrome.management = { getSelf: async () => ({ installType: 'normal' }) };
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => [{ result: { type: 'none', headerRowCount: 0, rows: [] } }] };
  });
  await normalPage.goto(`${base}/popup.html`);
  await normalPage.click('#btn-help');
  assert.equal(await normalPage.evaluate(() => localStorage.getItem('easy_scraper_help')), '1');
});

test('detectBotChallengeOnPage trips circuit-breaker on Cloudflare, Amazon validateCaptcha, PerimeterX, and Arkose pages', async t => {
  const context = await browser.newContext();
  t.after(() => context.close());
  await context.route('**/*', route => route.abort());
  const page = await context.newPage();

  const challengePages = [
    '<!doctype html><html><head><title>Just a moment...</title></head><body><div id="cf-challenge-running"></div></body></html>',
    '<!doctype html><html><head><title>Robot Check</title></head><body><form action="/errors/validateCaptcha"><input name="amzn-r"></form></body></html>',
    '<!doctype html><html><head><title>Access Denied</title></head><body><div id="px-captcha">Press & Hold</div></body></html>',
    '<!doctype html><html><head><title>Verification</title></head><body><iframe src="https://client-api.arkoselabs.com/v2/"></iframe></body></html>',
  ];
  for (const html of challengePages) {
    await page.setContent(html);
    assert.equal(await safeMod.detectBotChallengeOnPage(page), true);
  }

  await page.setContent('<!doctype html><html><head><title>Wireless Headphones Catalog</title></head><body><article><h2>QuietWave Pro</h2><span>$199.00</span></article></body></html>');
  assert.equal(await safeMod.detectBotChallengeOnPage(page), false);
});

test('Firefox PRO sends a license key only after consent for every extension', async t => {
  const context = await browser.newContext({ locale: 'en-US' });
  t.after(() => context.close());
  await context.route('**/*', route => route.abort());
  const payloads = [];
  await context.route('https://api.gumroad.com/v2/licenses/verify', route => {
    payloads.push(new URLSearchParams(route.request().postData()));
    return route.fulfill({ json: { success: true, purchase: {} } });
  });
  await context.route(`${base}/*/popup.*`, route => {
    const [, slug, file] = new URL(route.request().url()).pathname.split('/');
    return route.fulfill({ path: path.join(root, slug, file) });
  });
  await context.addInitScript(() => {
    chrome.tabs = { query: async () => [] };
    chrome.storage = { local: { get: async () => ({}), set: async () => {} } };
    chrome.management = { getSelf: async () => ({ installType: 'normal' }) };
    window.consentRequests = [];
    window.browser = {
      runtime: { getManifest: () => ({ browser_specific_settings: { gecko: {
        data_collection_permissions: { required: ['none'], optional: ['authenticationInfo'] },
      } } }) },
      permissions: { request: async permissions => {
        window.consentRequests.push(permissions);
        return window.consentGranted === true;
      } },
    };
  });
  const page = await context.newPage();
  for (const [index, slug] of SLUGS.entries()) {
    await page.goto(`${base}/${slug}/popup.html`);
    await page.click('#btn-pro');
    await page.fill('#pro-input', 'synthetic-customer-key');
    await page.click('#btn-verify');
    await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
    assert.equal(payloads.length, index, `${slug} sent the key without consent`);
    assert.equal(await page.locator('#pro-pill').isVisible(), false, slug);

    await page.evaluate(() => { window.consentGranted = true; });
    await page.click('#btn-verify');
    await page.locator('#pro-pill').waitFor({ state: 'visible' });
    assert.deepEqual(await page.evaluate(() => window.consentRequests), [
      { data_collection: ['authenticationInfo'] },
      { data_collection: ['authenticationInfo'] },
    ], slug);
    assert.equal(payloads.length, index + 1, slug);
    assert.equal(payloads[index].get('license_key'), 'synthetic-customer-key', slug);
  }
});

test('release-prep.mjs audits and packages all 6 extensions for both Chromium and Firefox AMO', () => {
  const out = execFileSync(process.execPath, [path.join(root, 'scripts/release-prep.mjs')], { cwd: root, encoding: 'utf8' });
  for (const slug of SLUGS) {
    assert.ok(out.includes(`[READY (PRO+STORE)] ${slug} v`), slug);
    const chromiumZip = path.join(root, slug, `${slug}.zip`);
    const firefoxZip = path.join(root, slug, `${slug}-firefox.zip`);
    assert.equal(fs.existsSync(chromiumZip), true);
    assert.equal(fs.existsSync(firefoxZip), true);

    const crManifest = JSON.parse(extractFileFromZip(chromiumZip, 'manifest.json').toString('utf8'));
    assert.equal(crManifest.browser_specific_settings, undefined);

    const ffManifest = JSON.parse(extractFileFromZip(firefoxZip, 'manifest.json').toString('utf8'));
    assert.equal(ffManifest.manifest_version, 3);
    assert.ok(ffManifest.name.length >= 2 && ffManifest.name.length <= 45);
    assert.deepEqual(ffManifest.browser_specific_settings, {
      gecko: {
        id: `${slug}@silentsoftware.dev`,
        strict_min_version: '140.0',
        data_collection_permissions: {
          required: ['none'],
          optional: ['authenticationInfo'],
        },
      },
    });
  }
});
