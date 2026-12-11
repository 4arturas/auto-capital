// Lead Extractor — Playwright MV3 Free + PRO E2E
//   node tests/e2e/lead-extractor.e2e.mjs
//
// Polite live-site policy: ONLY dedicated public scraper-sandbox domains
// (webscraper.io/test-sites, books.toscrape.com, quotes.toscrape.com),
// 1 single page load per domain, sequential with >= 2200ms pause, never commercial
// or anti-bot properties.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chromium, createReporter, openPopup, reloadPopup, getExtensionId, downloadCsv,
  parseCsvRows, startHttpServer, assertCellHygiene, isAbsoluteUrl, runSuite,
} from './lib/harness.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const extSrc = path.join(repoRoot, 'lead-extractor');

// Seamless Windows fallback when bundled Playwright Chromium cannot be downloaded:
// harness.mjs remains untouched; Edge loads unpacked MV3 extensions identically.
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
  ctx.close = () => Promise.race([
    origClose(),
    new Promise(resolve => setTimeout(resolve, 4000)),
  ]);
  return ctx;
};

const { check, must, summary } = createReporter();

function encodeCfEmail(email, key = 0x2a) {
  return [key, ...Array.from(email, ch => ch.charCodeAt(0) ^ key)]
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function makeDirectoryPage1() {
  const cfSupport = encodeCfEmail('support@acme-leads.test', 0x2a);
  const cfBilling = encodeCfEmail('billing@acme-leads.test', 0x35);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Acme Directory — Page 1</title></head>
  <body>
    <h1>Verified Partner Directory</h1>
    <!-- 8 unique valid emails + hidden/placeholder noise -->
    <article class="card"><h3>Sales Desk</h3><a href="mailto:sales@acme-leads.test?subject=Inquiry">Email Sales</a></article>
    <article class="card"><h3>=CMD|' /C calc'!A0</h3><a href="mailto:ops@acme-leads.test">Email Ops</a></article>
    <article class="card"><h3>Support Team</h3><span class="__cf_email__" data-cfemail="${cfSupport}">[email&#160;protected]</span></article>
    <article class="card"><h3>Billing Office</h3><a href="/cdn-cgi/l/email-protection#${cfBilling}">Billing Protected</a></article>
    <article class="card"><h3>Press Office</h3><p>Reach us at press [at] acme-leads [dot] test anytime.</p></article>
    <article class="card"><h3>Partnerships</h3><p>Contact: partners@acme-leads.test</p></article>
    <article class="card"><h3>Legal Team</h3><p>Email legal@acme-leads.test</p></article>
    <article class="card"><h3>Careers</h3><p>Write to talent@acme-leads.test</p></article>
    <div hidden>hidden-secret@acme-leads.test +1-202-555-0198</div>
    <p>Ignore placeholder user@example.com and asset banner@2x.png</p>

    <!-- 6 unique valid phones (href + multi-group international + local) + date/version noise -->
    <article class="card"><h3>US HQ</h3><a href="tel:+1-202-555-0101">+1 (202) 555-0101</a></article>
    <article class="card"><h3>UK Office</h3><p>Phone: +44 20 7946 0958</p></article>
    <article class="card"><h3>Vilnius Desk</h3><p>Tel: +370 5 212 3456 - 24/7 support</p></article>
    <article class="card"><h3>Paris Office</h3><p>Tel: +33 1 42 68 53 00. 2026 edition</p></article>
    <article class="card"><h3>Berlin Support</h3><p>Phone: +49 (0) 30 123456-0</p></article>
    <article class="card"><h3>West Coast</h3><p>Call (415) 555-0144</p></article>
    <p>Published 2025-12-09, roadmap 2024-2026, release 2.4.1, ref 12345678901234567890</p>

    <!-- 6 unique valid social profiles + share-intent noise -->
    <nav class="socials">
      <a href="https://www.linkedin.com/in/jane-founder/?trk=directory">Jane Founder</a>
      <a href="https://www.linkedin.com/company/acme-leads/">Acme LinkedIn</a>
      <a href="https://x.com/acmeleads?utm_source=web">Acme on X</a>
      <a href="https://github.com/acmeleads">Acme GitHub</a>
      <a href="https://www.youtube.com/@acmeleads/videos">Acme YouTube</a>
      <a href="https://t.me/acmeleads">Acme Telegram</a>
      <a href="https://twitter.com/intent/tweet?text=hello">Share this page</a>
    </nav>
  </body></html>`;
}

function makeDirectoryPage2() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Acme Directory — Page 2</title></head>
  <body>
    <!-- 3 cross-format duplicates from page 1 -->
    <article class="card"><h3>Duplicate Sales</h3><a href="mailto:SALES@acme-leads.test">sales</a></article>
    <article class="card"><h3>Duplicate US HQ</h3><p>+1.202.555.0101</p></article>
    <article class="card"><h3>Duplicate Founder</h3><a href="https://linkedin.com/in/JANE-FOUNDER">Jane</a></article>

    <!-- 10 brand-new unique contacts (4 Email + 3 Phone + 3 Social) -->
    <article class="card"><h3>Nordics</h3><a href="mailto:nordics@acme-leads.test">nordics@acme-leads.test</a></article>
    <article class="card"><h3>DACH</h3><a href="mailto:dach@acme-leads.test">dach@acme-leads.test</a></article>
    <article class="card"><h3>Benelux</h3><a href="mailto:benelux@acme-leads.test">benelux@acme-leads.test</a></article>
    <article class="card"><h3>Iberia</h3><a href="mailto:iberia@acme-leads.test">iberia@acme-leads.test</a></article>

    <article class="card"><h3>Mobile LT</h3><p>+370 612 34 567</p></article>
    <article class="card"><h3>Boston Line</h3><p>617-555-0177</p></article>
    <article class="card"><h3>Austin Line</h3><p>(512) 555-0188</p></article>

    <a href="https://www.instagram.com/acmeleads/">Acme Instagram</a>
    <a href="https://www.facebook.com/acmeleads">Acme Facebook</a>
    <a href="https://www.tiktok.com/@acmeleads">Acme TikTok</a>
  </body></html>`;
}

function makeCleanArticlePage() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Plain Technical Article</title></head>
  <body>
    <article>
      <h1>Quarterly Architecture Notes</h1>
      <p>Updated on 2026-03-15 for build 3.14.159 and fiscal period 2025-2026.</p>
      <img src="/diagram@2x.png" alt="Architecture">
    </article>
  </body></html>`;
}

function assertLeadRowsQuality(rows, label) {
  check(rows.length >= 2, `Quality (${label}): has header + data`, `rows=${rows.length}`);
  check(
    JSON.stringify(rows[0]) === JSON.stringify(['Type', 'Contact', 'Name / Context', 'Domain / Platform', 'Source Title', 'Source URL']),
    `Quality (${label}): exact 6-column CSV header`
  );
  const data = rows.slice(1);
  check(data.every(r => r.length === 6), `Quality (${label}): every row has 6 columns`);
  check(data.every(r => ['Email', 'Phone', 'Social'].includes(r[0])), `Quality (${label}): valid Type values`);
  check(data.every(r => Boolean(r[1]?.trim())), `Quality (${label}): non-empty Contact`);
  check(data.every(r => isAbsoluteUrl(r[5])), `Quality (${label}): absolute Source URL`);
  assertCellHygiene(rows, label, check);
}

async function verifyProductionManifestActivation() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lead-prod-manifest-'));
  const prodManifest = JSON.parse(fs.readFileSync(path.join(extSrc, 'manifest.json'), 'utf8'));
  must(
    JSON.stringify(prodManifest.permissions) === JSON.stringify(['activeTab', 'scripting', 'storage']) &&
    !prodManifest.host_permissions,
    'G1 production manifest.json has minimal permissions only',
    JSON.stringify(prodManifest.permissions)
  );
  const ctx = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    args: [
      `--disable-extensions-except=${extSrc}`,
      `--load-extension=${extSrc}`,
      '--no-first-run',
    ],
  });
  try {
    // Compute Chromium/Edge unpacked extension ID candidates from path + Preferences
    const realExtPath = fs.realpathSync(extSrc);
    const toCrxId = buf => Array.from(crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32))
      .map(ch => String.fromCharCode(97 + parseInt(ch, 16))).join('');
    const candidates = new Set([
      toCrxId(Buffer.from(realExtPath, 'utf16le')),
      toCrxId(Buffer.from(realExtPath[0].toLowerCase() + realExtPath.slice(1), 'utf16le')),
      toCrxId(Buffer.from(realExtPath[0].toUpperCase() + realExtPath.slice(1), 'utf16le')),
      toCrxId(Buffer.from(realExtPath, 'utf8')),
    ]);
    for (const prefFile of ['Secure Preferences', 'Preferences']) {
      try {
        const raw = fs.readFileSync(path.join(userDataDir, 'Default', prefFile), 'utf8');
        for (const m of raw.matchAll(/"([a-p]{32})"/g)) candidates.add(m[1]);
      } catch {}
    }
    const probe = await ctx.newPage();
    let prodExtId = '';
    for (const id of candidates) {
      const resp = await probe.goto(`chrome-extension://${id}/manifest.json`).catch(() => null);
      if (resp && resp.ok()) {
        const txt = await probe.evaluate(() => document.body?.innerText || '');
        if (txt.includes('Lead Extractor')) {
          prodExtId = id;
          break;
        }
      }
    }
    if (!prodExtId) {
      const extPage = await ctx.newPage();
      await extPage.goto('chrome://extensions');
      await extPage.waitForTimeout(2500);
      prodExtId = await extPage.evaluate(() => {
        const mgr = document.querySelector('extensions-manager');
        const list = mgr?.shadowRoot?.querySelector('extensions-item-list');
        const items = list?.shadowRoot?.querySelectorAll('extensions-item') || [];
        return Array.from(items)
          .find(i => (i.shadowRoot?.querySelector('#name')?.textContent || '').includes('Lead Extractor'))?.id || '';
      });
      await extPage.close();
    }
    must(Boolean(prodExtId), 'G2 unpacked production extension loaded cleanly', prodExtId);
    const p = await ctx.newPage();
    await p.goto(`chrome-extension://${prodExtId}/popup.html`);
    await p.waitForFunction(() => !document.getElementById('btn-verify').disabled);
    await p.click('#btn-pro');
    await p.fill('#pro-input', 'PRO-2026');
    await p.click('#btn-verify');
    await p.waitForFunction(() => document.getElementById('pro-pill').classList.contains('visible'));
    check(await p.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'G3 dev key unlocks under unmodified production manifest');
    await p.reload();
    await p.waitForFunction(() => document.getElementById('pro-pill').classList.contains('visible'));
    check(await p.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'G4 PRO activation persists across reload under production manifest');
  } finally {
    await ctx.close().catch(() => {});
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

async function main() {
  const { server, base: baseUrl } = await startHttpServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (u.pathname === '/directory-1') return res.end(makeDirectoryPage1());
    if (u.pathname === '/directory-2') return res.end(makeDirectoryPage2());
    if (u.pathname === '/clean-article') return res.end(makeCleanArticlePage());
    res.statusCode = 404;
    res.end('not found');
  });

  try {
    await runSuite({ extDir: extSrc, prefix: 'lead-ext-', title: 'Lead Extractor E2E' }, async (context) => {
      const extId = await getExtensionId(context);
      console.log(`Extension ID: ${extId}`);
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `chrome-extension://${extId}` }).catch(() => {});

      let gumroadMode = 'not_found';
      const gumroadCalls = [];
      await context.route('https://api.gumroad.com/v2/licenses/verify', async route => {
        const params = Object.fromEntries(new URLSearchParams(route.request().postData() || ''));
        gumroadCalls.push(params);
        if (gumroadMode === 'refunded') {
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, purchase: { refunded: true } }) });
        }
        if (gumroadMode === 'valid') {
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, purchase: { refunded: false, chargebacked: false } }) });
        }
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'Not found' }) });
      });

      // ---------- A: FREE 15-lead cap + obfuscation + international phones + formula safety ----------
      const tab = await context.newPage();
      await tab.goto(`${baseUrl}/directory-1`, { waitUntil: 'domcontentloaded' });
      let popup = await openPopup(context, extId);

      must((await popup.locator('#lead-count').innerText()) === '15', 'A1 FREE count capped at 15', await popup.locator('#lead-count').innerText());
      must((await popup.locator('#lead-total').innerText()) === '/ 20', 'A1 total shows / 20', await popup.locator('#lead-total').innerText());
      must((await popup.locator('#cnt-email').innerText()) === '8', 'A1 email count 8', await popup.locator('#cnt-email').innerText());
      must((await popup.locator('#cnt-phone').innerText()) === '6', 'A1 phone count 6', await popup.locator('#cnt-phone').innerText());
      must((await popup.locator('#cnt-social').innerText()) === '6', 'A1 social count 6', await popup.locator('#cnt-social').innerText());
      must(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible')), 'A1 limit banner visible');
      must((await popup.locator('#limit-text').innerText()) === '🔒 +5', 'A1 limit text +5', await popup.locator('#limit-text').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'A1 PRO pill hidden');
      must(await popup.locator('#btn-append').evaluate(el => el.classList.contains('pro-locked')), 'A1 append PRO-locked');

      const freeCsv = await downloadCsv(popup);
      must(freeCsv.startsWith('\uFEFF'), 'A2 CSV has UTF-8 BOM');
      must(/\r\n/.test(freeCsv), 'A2 CSV uses CRLF');
      const freeRows = parseCsvRows(freeCsv);
      must(freeRows.length === 16, 'A2 FREE CSV header + 15 rows', `got ${freeRows.length}`);
      assertLeadRowsQuality(freeRows, 'free leads');
      const freeContacts = freeRows.slice(1).map(r => r[1]);
      check(freeContacts.includes('support@acme-leads.test'), 'A2 Cloudflare data-cfemail decoded');
      check(freeContacts.includes('billing@acme-leads.test'), 'A2 Cloudflare email-protection link decoded');
      check(freeContacts.includes('press@acme-leads.test'), 'A2 [at]/[dot] obfuscated email decoded');
      check(!freeContacts.includes('hidden-secret@acme-leads.test') && !freeContacts.includes('user@example.com'), 'A2 hidden and placeholder emails excluded');
      const opsRow = freeRows.find(r => r[1] === 'ops@acme-leads.test');
      check(Boolean(opsRow && opsRow[2].startsWith("'")), 'A2 formula context neutralized with apostrophe', opsRow?.[2]);

      // ---------- B: Strict Gumroad license verification & persistence ----------
      await popup.click('#btn-pro');
      must(await popup.locator('#btn-buy').isVisible(), 'B1 buy button visible before PRO');

      gumroadMode = 'not_found';
      await popup.fill('#pro-input', 'WRONG-KEY-0000');
      await popup.click('#btn-verify');
      await popup.waitForFunction(() => !document.getElementById('btn-verify').disabled);
      must((await popup.locator('#pro-status').innerText()) === 'Invalid license key', 'B1 invalid key rejected', await popup.locator('#pro-status').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'B1 PRO pill remains hidden');

      gumroadMode = 'refunded';
      await popup.fill('#pro-input', 'REFUNDED-KEY-0000');
      await popup.click('#btn-verify');
      await popup.waitForFunction(() => !document.getElementById('btn-verify').disabled);
      must((await popup.locator('#pro-status').innerText()) === 'Invalid license key', 'B2 refunded purchase rejected', await popup.locator('#pro-status').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'B2 PRO pill still hidden after refunded key');

      gumroadMode = 'valid';
      await popup.fill('#pro-input', 'Case-Preserved-Customer-Key');
      await popup.click('#btn-verify');
      await popup.waitForFunction(() => document.getElementById('pro-pill').classList.contains('visible'));
      must(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'B3 confirmed Gumroad purchase unlocks PRO');
      check(gumroadCalls.at(-1)?.license_key === 'Case-Preserved-Customer-Key', 'B3 license key case preserved in Gumroad request');
      must(!(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible'))), 'B3 limit banner hidden');
      must(await popup.locator('#btn-buy').evaluate(el => el.hidden), 'B3 buy button hidden');
      must((await popup.locator('#lead-count').innerText()) === '20', 'B3 PRO unlocks all 20 leads', await popup.locator('#lead-count').innerText());
      must((await popup.locator('#lead-total').innerText()) === '', 'B3 total cleared in PRO');

      await reloadPopup(popup);
      must(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'B4 PRO persists across popup reload');
      must((await popup.locator('#lead-count').innerText()) === '20', 'B4 count stays 20 after reload');

      // ---------- C: Category filters (Email / Phone / Social) ----------
      await popup.click('#filter-email');
      must((await popup.locator('#lead-count').innerText()) === '8', 'C1 Email filter count 8');
      const emailRows = parseCsvRows(await downloadCsv(popup));
      check(emailRows.length === 9 && emailRows.slice(1).every(r => r[0] === 'Email'), 'C1 Email filter exports 8 Email rows');

      await popup.click('#filter-phone');
      must((await popup.locator('#lead-count').innerText()) === '6', 'C2 Phone filter count 6');
      const phoneRows = parseCsvRows(await downloadCsv(popup));
      const phones = phoneRows.slice(1).map(r => r[1]);
      check(phoneRows.length === 7 && phoneRows.slice(1).every(r => r[0] === 'Phone'), 'C2 Phone filter exports 6 Phone rows');
      check(
        phones.includes("'+44 20 7946 0958") &&
        phones.includes("'+370 5 212 3456") &&
        phones.includes("'+33 1 42 68 53 00") &&
        phones.includes("'+49 (0) 30 123456-0"),
        'C2 multi-group UK/LT/FR/DE phones extracted intact with spreadsheet text protection',
        phones.join(' | ')
      );

      await popup.click('#filter-social');
      must((await popup.locator('#lead-count').innerText()) === '6', 'C3 Social filter count 6');
      const socialRows = parseCsvRows(await downloadCsv(popup));
      const socials = socialRows.slice(1).map(r => r[1]);
      check(socialRows.length === 7 && socialRows.slice(1).every(r => r[0] === 'Social'), 'C3 Social filter exports 6 Social rows');
      check(
        socials.includes('https://linkedin.com/in/jane-founder') &&
        socials.includes('https://youtube.com/@acmeleads') &&
        !socials.some(s => s.includes('/intent/')),
        'C3 canonical profile URLs normalized and share intents excluded',
        socials.join(' | ')
      );

      await popup.click('#filter-all');
      must((await popup.locator('#lead-count').innerText()) === '20', 'C4 ALL filter restores 20 leads');

      // ---------- D: Multi-page merge, cross-format deduplication, TSV clipboard & clear ----------
      await popup.click('#btn-append');
      await popup.waitForFunction(() => document.getElementById('append-label').textContent.includes('(20)'));
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 append saves 20 leads', await popup.locator('#append-label').innerText());
      must(await popup.locator('#btn-clear').evaluate(el => el.classList.contains('visible')), 'D1 clear button visible');

      await popup.click('#btn-append');
      await popup.waitForTimeout(250);
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 duplicate append stays (20)');

      await tab.goto(`${baseUrl}/directory-2`, { waitUntil: 'domcontentloaded' });
      await reloadPopup(popup);
      must((await popup.locator('#lead-count').innerText()) === '30', 'D2 page-2 merged count is 30 (3 cross-format duplicates deduplicated)', await popup.locator('#lead-count').innerText());

      await popup.click('#btn-append');
      await popup.waitForFunction(() => document.getElementById('append-label').textContent.includes('(30)'));
      must((await popup.locator('#append-label').innerText()).includes('(30)'), 'D2 append saves 30 merged leads');

      await popup.click('#btn-copy');
      await popup.waitForTimeout(250);
      const tsv = await popup.evaluate(() => navigator.clipboard.readText());
      const tsvLines = tsv.split('\n');
      check(tsvLines.length === 31, 'D3 TSV clipboard has 31 lines', `got ${tsvLines.length}`);
      check(tsvLines.every(line => line.split('\t').length === 6), 'D3 TSV every line has 6 columns');

      const mergedRows = parseCsvRows(await downloadCsv(popup));
      check(mergedRows.length === 31, 'D3 merged CSV has 31 rows', `got ${mergedRows.length}`);
      assertLeadRowsQuality(mergedRows, 'multi-page merged leads');

      await popup.click('#btn-clear');
      await popup.waitForFunction(() => !document.getElementById('btn-clear').classList.contains('visible'));
      check((await popup.locator('#lead-count').innerText()) === '13', 'D4 clear resets count to page-2 13 leads', await popup.locator('#lead-count').innerText());

      // ---------- E: Clean prose page without contacts ----------
      await tab.goto(`${baseUrl}/clean-article`, { waitUntil: 'domcontentloaded' });
      await reloadPopup(popup);
      check((await popup.locator('#lead-count').innerText()) === '0', 'E1 clean prose article yields 0 leads');
      check(await popup.locator('#btn-csv').isDisabled(), 'E1 CSV disabled when 0 leads');
      check(await popup.locator('#btn-copy').isDisabled(), 'E1 COPY disabled when 0 leads');

      await popup.close();
      await tab.close();

      // ---------- F: Polite Live Sandbox Smoke (1 request/domain, >=2.2s pause) ----------
      const liveTargets = [
        {
          name: 'webscraper.io test-site (positive footer contacts)',
          url: 'https://webscraper.io/test-sites/e-commerce/allinone',
          minLeads: 1,
        },
        {
          name: 'books.toscrape.com catalog (negative check)',
          url: 'https://books.toscrape.com/catalogue/page-1.html',
          maxLeads: 0,
        },
        {
          name: 'quotes.toscrape.com quotes (negative check)',
          url: 'https://quotes.toscrape.com/',
          maxLeads: 0,
        },
      ];

      for (let i = 0; i < liveTargets.length; i++) {
        if (i > 0) await new Promise(r => setTimeout(r, 2200));
        const target = liveTargets[i];
        const livePage = await context.newPage();
        try {
          const resp = await livePage.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
          const status = resp ? resp.status() : 0;
          check(status >= 200 && status < 400, `F${i + 1} ${target.name} HTTP OK`, `HTTP ${status}`);
          if (!(status >= 200 && status < 400)) continue;
          await livePage.waitForTimeout(1200);
          const lp = await openPopup(context, extId);
          const n = Number(await lp.locator('#lead-count').innerText());
          console.log(`Info F${i + 1} ${target.name}: leads=${n}`);
          if (target.minLeads !== undefined) {
            check(n >= target.minLeads, `F${i + 1} ${target.name} detected >= ${target.minLeads} leads`, `got ${n}`);
          }
          if (target.maxLeads !== undefined) {
            check(n <= target.maxLeads, `F${i + 1} ${target.name} zero false positives`, `got ${n}`);
          }
          if (n > 0) {
            const liveCsvRows = parseCsvRows(await downloadCsv(lp));
            assertLeadRowsQuality(liveCsvRows, target.name);
          }
          await lp.close();
        } catch (err) {
          check(false, `F${i + 1} ${target.name}`, String(err?.message || err).slice(0, 160));
        } finally {
          await livePage.close().catch(() => {});
        }
      }
    });

    // ---------- G: Unmodified production manifest.json activation ----------
    // Runs after runSuite closes the staging context (single Chromium instance).
    await verifyProductionManifestActivation();
  } finally {
    server.close();
  }

  const failed = summary();
  if (failed.length) process.exitCode = 1;
}

main().catch(err => {
  console.error('FATAL', err);
  process.exitCode = 1;
});
