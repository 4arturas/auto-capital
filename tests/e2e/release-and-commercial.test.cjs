const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { after, before, test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const base = 'https://commercial-safety.test';
let browser;
let safeMod;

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

test('release-prep.mjs audits and packages all 6 extensions with valid root-level store entries', () => {
  const out = execFileSync(process.execPath, [path.join(root, 'scripts/release-prep.mjs')], { cwd: root, encoding: 'utf8' });
  assert.match(out, /\[READY \(PRO\+STORE\)\] easy-scraper v1\.1\.1/);
  assert.match(out, /\[READY \(PRO\+STORE\)\] lead-extractor v1\.0\.1/);
  for (const slug of ['easy-scraper', 'lead-extractor', 'catalog-exporter', 'property-exporter', 'review-exporter', 'order-exporter']) {
    assert.equal(fs.existsSync(path.join(root, slug, `${slug}.zip`)), true);
  }
});
