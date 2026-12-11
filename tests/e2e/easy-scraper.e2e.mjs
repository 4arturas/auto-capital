// Easy Scraper — Playwright MV3 Free + PRO E2E
//   node tests/e2e/easy-scraper.e2e.mjs
//
// Polite live-site policy: ONLY dedicated public scraper-sandbox domains
// (webscraper.io/test-sites, books.toscrape.com, scrapeme.live, quotes.toscrape.com),
// 1 single page load per domain, sequential with >= 2000ms pause, never Google
// or commercial anti-bot properties.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  chromium, createReporter, openPopup, reloadPopup, getExtensionId, downloadCsv,
  parseCsvRows, startHttpServer, assertCellHygiene, isAbsoluteUrl, runSuite,
} from './lib/harness.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const extSrc = path.join(repoRoot, 'easy-scraper');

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

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeTablePage() {
  const dataRows = Array.from({ length: 20 }, (_, i) => {
    const idx = i + 1;
    const metric = i === 0 ? "=CMD|' /C calc'!A0" : `Metric ${idx}`;
    const delta = i % 2 === 0 ? `-${(idx * 1.25).toFixed(2)}` : `+${(idx * 2.5).toFixed(2)}`;
    const note = i === 1 ? 'Alpha, "Beta"' : `Row ${idx} summary`;
    return `<tr>
      <td>${esc(metric)}</td>
      <td>${esc(delta)}</td>
      <td><div>${esc(note)}<span hidden>secret-${idx}</span></div></td>
    </tr>`;
  }).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Financial Table</title></head>
  <body>
    <table><tr><td>Tiny 1</td></tr><tr><td>Tiny 2</td></tr></table>
    <table id="main-table">
      <thead>
        <tr><th colspan="3">Quarterly Overview</th></tr>
        <tr><th>Metric</th><th>Delta</th><th>Notes</th></tr>
      </thead>
      <tbody>
        ${dataRows}
        <tr style="display:none"><td>Hidden</td><td>0</td><td>Hidden</td></tr>
      </tbody>
    </table>
  </body></html>`;
}

function makeCardsPage() {
  const cards = Array.from({ length: 18 }, (_, i) => {
    const n = i + 1;
    const fullTitle = `Enterprise Widget Model ${n} Long Edition`;
    const shownTitle = i === 0 ? 'Enterprise Widget ...' : fullTitle;
    return `<article class="product-card">
      <h3><a href="/items/widget-${n}" title="${esc(fullTitle)}">${esc(shownTitle)}</a></h3>
      <span class="badge">New</span>
      <div class="price">&euro;${(19 + n).toFixed(2).replace('.', ',')}</div>
      <p class="description">Industrial sensor package #${n}</p>
    </article>`;
  }).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Cards</title></head>
  <body>
    <nav><ul><li><a href="/nav1">Nav 1</a></li><li><a href="/nav2">Nav 2</a></li><li><a href="/nav3">Nav 3</a></li><li><a href="/nav4">Nav 4</a></li></ul></nav>
    <main><div class="grid">${cards}</div></main>
  </body></html>`;
}

function makeMockGoogleSerp() {
  const items = Array.from({ length: 6 }, (_, i) => {
    const n = i + 1;
    return `<div class="MjjYbeb"><div class="tF2Cxc">
      <a href="https://example.org/result-${n}"><h3>Organic Result ${n}</h3></a>
      <div class="VwiC3b">Clean organic snippet description number ${n} for search testing.</div>
    </div></div>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>test - Google Search</title></head>
  <body><div id="search"><div id="rso">
    <a href="https://www.google.com/search?q=related"><h3>Related Google Link</h3></a>
    ${items}
  </div></div></body></html>`;
}

async function main() {
  const pages = {
    '/table': makeTablePage(),
    '/cards': makeCardsPage(),
    '/empty': '<!doctype html><html><head><title>Empty</title></head><body><h1>Nothing structured here</h1><p>Just prose.</p></body></html>',
  };

  const { server, base } = await startHttpServer((req, res) => {
    const pathname = (req.url || '').split('?')[0];
    const body = pages[pathname] || pages['/empty'];
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  });

  try {
    await runSuite({ extDir: extSrc, prefix: 'easy-scraper-e2e-', title: 'Easy Scraper MV3 E2E' }, async context => {
      const extId = await getExtensionId(context);
      must(/^[a-p]{32}$/.test(extId), 'MV3 service worker discovered extension ID', extId);

      const tab = await context.newPage();

      // ---------- A: Local HTML Table (Free tier 15-row cap + headers + formula safety) ----------
      await tab.goto(`${base}/table`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await tab.waitForTimeout(300);
      let popup = await openPopup(context, extId);

      const count = () => popup.locator('#row-count').innerText();
      const total = () => popup.locator('#row-total').innerText();

      must((await count()) === '15', 'A1 Free mode caps 20-row table at 15 data rows', await count());
      must((await total()) === '/ 20', 'A1 Free mode shows / 20 total data rows (excluding 2 thead rows)', await total());
      must(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible')), 'A1 limit banner visible');
      must((await popup.locator('#limit-text').innerText()).includes('+5'), 'A1 limit banner shows +5 locked rows', await popup.locator('#limit-text').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'A1 PRO pill hidden on Free tier');

      // Toggle Help panel and check persistence + mode label
      await popup.click('#btn-help');
      await popup.waitForTimeout(150);
      must(await popup.locator('#help-panel').evaluate(el => el.classList.contains('visible')), 'A2 help panel opens');
      must((await popup.locator('#help-mode').innerText()) === 'Mode: HTML Table', 'A2 mode label is HTML Table', await popup.locator('#help-mode').innerText());

      const freeCsvRaw = await downloadCsv(popup);
      must(freeCsvRaw.startsWith('\uFEFF'), 'A3 CSV starts with UTF-8 BOM');
      must(freeCsvRaw.includes('\r\n'), 'A3 CSV uses CRLF line endings');
      const freeRows = parseCsvRows(freeCsvRaw);
      // 2 header rows + 15 free data rows = 17 rows
      must(freeRows.length === 17, 'A3 Free CSV exports 2 header rows + 15 data rows (17 total)', `got ${freeRows.length}`);
      must(freeRows[2][0].startsWith("'=CMD"), 'A3 CSV neutralizes formula injection cell', freeRows[2][0]);
      must(freeRows[2][1] === '-1.25', 'A3 CSV preserves negative signed number without apostrophe', freeRows[2][1]);
      must(freeRows[3][2] === 'Alpha, "Beta"', 'A3 CSV round-trips embedded commas/quotes and strips hidden span', freeRows[3][2]);
      assertCellHygiene(freeRows, 'local table free CSV', check);

      // ---------- B: Gumroad License Verification (fail closed -> valid Gumroad purchase -> persistence) ----------
      let gumroadCalls = 0;
      await context.route('https://api.gumroad.com/v2/licenses/verify', async route => {
        gumroadCalls++;
        const params = new URLSearchParams(route.request().postData() || '');
        const key = params.get('license_key');
        const pid = params.get('product_id');
        if (key === 'AAAAAAAA-BBBBBBBB-CCCCCCCC-DDDDDDDD') {
          return route.abort('internetdisconnected');
        }
        if (pid !== 'oonvDqnDc_DQeaC7upUTBw==') {
          return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false }) });
        }
        if (key === 'REFUNDED-KEY') {
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, purchase: { refunded: true, chargebacked: false } }) });
        }
        if (key === 'VALID-GUMROAD-KEY') {
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, purchase: { refunded: false, chargebacked: false } }) });
        }
        return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false }) });
      });

      await popup.click('#limit-banner');
      await popup.waitForTimeout(150);
      must(await popup.locator('#pro-panel').evaluate(el => el.classList.contains('visible')), 'B1 clicking limit banner opens PRO panel');

      await popup.fill('#pro-input', 'AAAAAAAA-BBBBBBBB-CCCCCCCC-DDDDDDDD');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(300);
      must((await popup.locator('#pro-status').innerText()) === 'Could not verify the license. Try again.', 'B1 network failure rejects format-matching key', await popup.locator('#pro-status').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'B1 stays Free after offline key attempt');

      await popup.fill('#pro-input', 'WRONG-KEY');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(300);
      must((await popup.locator('#pro-status').innerText()) === 'Invalid license key', 'B1 invalid key rejected', await popup.locator('#pro-status').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'B1 stays Free after invalid key');

      await popup.fill('#pro-input', 'REFUNDED-KEY');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(300);
      must((await popup.locator('#pro-status').innerText()) === 'Invalid license key', 'B2 refunded purchase rejected', await popup.locator('#pro-status').innerText());

      await popup.fill('#pro-input', 'VALID-GUMROAD-KEY');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(300);
      must(gumroadCalls === 4, 'B3 Gumroad API called 4 times with product_id', `calls=${gumroadCalls}`);
      must((await popup.evaluate(() => localStorage.getItem('easy_scraper_pro'))) === 'oonvDqnDc_DQeaC7upUTBw==', 'B3 saved activation scoped to GUMROAD_PRODUCT_ID');
      must(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'B3 PRO pill visible after valid license');
      must(!(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible'))), 'B3 limit banner hidden in PRO');
      must((await count()) === '20', 'B3 PRO unlocks all 20 data rows', await count());
      must((await total()) === '', 'B3 PRO clears / total suffix', await total());
      must(await popup.locator('#btn-buy').evaluate(el => getComputedStyle(el).display === 'none'), 'B3 buy button hidden in PRO');

      // Reload popup to confirm PRO & help state persist
      await reloadPopup(popup);
      must(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'B4 PRO persists across popup reload');
      must(await popup.locator('#help-panel').evaluate(el => el.classList.contains('visible')), 'B4 helpOpen persists across popup reload');
      must((await count()) === '20', 'B4 persisted PRO still shows 20 rows', await count());

      const proRows = parseCsvRows(await downloadCsv(popup));
      must(proRows.length === 22, 'B4 PRO CSV exports 2 header + 20 data rows (22 total)', `got ${proRows.length}`);

      await popup.click('#btn-copy');
      await popup.waitForTimeout(300);
      const tsv = await popup.evaluate(() => navigator.clipboard.readText());
      const tsvLines = tsv.split('\n').filter(Boolean);
      must(tsvLines.length === 22, 'B4 PRO TSV clipboard has 22 lines', `got ${tsvLines.length}`);
      must(tsvLines.every(line => line.split('\t').length === 3), 'B4 PRO TSV every line has 3 tab-separated columns');

      // ---------- C: Repeating Cards / List mode (local fixture) ----------
      await tab.goto(`${base}/cards`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await tab.waitForTimeout(300);
      await reloadPopup(popup);
      must((await count()) === '18', 'C1 List mode detects 18 product cards (skipping nav)', await count());
      must((await popup.locator('#help-mode').innerText()) === 'Mode: List / Cards', 'C1 mode label is List / Cards', await popup.locator('#help-mode').innerText());
      const cardRows = parseCsvRows(await downloadCsv(popup));
      must(cardRows.length === 19, 'C1 List CSV has header + 18 rows', `got ${cardRows.length}`);
      must(cardRows[0].join(',') === 'Title,Link,Details', 'C1 List CSV header is Title,Link,Details', cardRows[0].join(','));
      must(isAbsoluteUrl(cardRows[1][1]), 'C1 relative card link resolved to absolute URL', cardRows[1][1]);
      must(cardRows[1][2].includes('€20,00') && cardRows[1][2].includes('Industrial sensor package #1'), 'C1 price + description combined cleanly', cardRows[1][2]);
      must(cardRows[1][0] === 'Enterprise Widget Model 1 Long Edition', 'C1 truncated card heading recovered from title attribute', cardRows[1][0]);
      assertCellHygiene(cardRows, 'local cards CSV', check);

      // ---------- D: Mocked Google Search SERP (intercepted locally, ZERO traffic to google.com) ----------
      await context.route('https://www.google.com/search**', route => {
        route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: makeMockGoogleSerp() });
      });
      await tab.goto('https://www.google.com/search?q=test', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await tab.waitForTimeout(300);
      await reloadPopup(popup);
      must((await count()) === '6', 'D1 Mocked Google SERP extracts 6 organic results (skips self google link)', await count());
      must((await popup.locator('#help-mode').innerText()) === 'Mode: Search Results', 'D1 mode label is Search Results', await popup.locator('#help-mode').innerText());
      const serpRows = parseCsvRows(await downloadCsv(popup));
      must(serpRows[0].join(',') === 'Title,URL,Description', 'D1 SERP header is Title,URL,Description', serpRows[0].join(','));
      must(serpRows[1][0] === 'Organic Result 1' && serpRows[1][1] === 'https://example.org/result-1', 'D1 SERP title + URL accurate', serpRows[1].join(' | '));
      assertCellHygiene(serpRows, 'mocked Google SERP', check);

      // ---------- E: Empty page & idempotent repeated scans ----------
      await tab.goto(`${base}/empty`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await tab.waitForTimeout(250);
      await reloadPopup(popup);
      await reloadPopup(popup); // second injection on same page checks IIFE idempotency
      must((await count()) === '0', 'E1 Empty prose page yields 0 rows', await count());
      must((await popup.locator('#help-mode').innerText()) === 'No structured data', 'E1 mode label is No structured data', await popup.locator('#help-mode').innerText());
      must(await popup.locator('#btn-csv').isDisabled(), 'E1 CSV button disabled on empty page');
      must(await popup.locator('#btn-copy').isDisabled(), 'E1 Copy button disabled on empty page');

      await popup.close();
      await tab.close();

      // ---------- F: Polite Live Sandbox Smoke (ONLY scraper-testing sandboxes, 1 request each, >=2.2s pause) ----------
      const liveTargets = [
        {
          name: 'webscraper.io HTML tables sandbox',
          url: 'https://webscraper.io/test-sites/tables',
          expectMode: 'Mode: HTML Table',
          minRows: 3,
        },
        {
          name: 'books.toscrape.com catalog sandbox',
          url: 'https://books.toscrape.com/catalogue/page-1.html',
          expectMode: 'Mode: List / Cards',
          minRows: 20,
          expectFirstTitle: 'A Light in the Attic',
        },
        {
          name: 'scrapeme.live WooCommerce sandbox',
          url: 'https://scrapeme.live/shop/',
          expectMode: 'Mode: List / Cards',
          minRows: 10,
        },
        {
          name: 'quotes.toscrape.com quotes sandbox',
          url: 'https://quotes.toscrape.com/',
          expectMode: 'Mode: List / Cards',
          minRows: 10,
          expectFirstDetailIncludes: 'Albert Einstein',
        },
      ];

      for (let i = 0; i < liveTargets.length; i++) {
        const target = liveTargets[i];
        if (i > 0) await new Promise(r => setTimeout(r, 2200)); // polite anti-burst delay
        const livePage = await context.newPage();
        try {
          const resp = await livePage.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
          const status = resp ? resp.status() : 0;
          check(status >= 200 && status < 400, `F${i + 1} ${target.name} HTTP OK`, `HTTP ${status}`);
          if (!(status >= 200 && status < 400)) continue;
          await livePage.waitForTimeout(1200);
          const lp = await openPopup(context, extId);
          const detectedCount = Number(await lp.locator('#row-count').innerText());
          const detectedMode = await lp.locator('#help-mode').innerText();
          console.log(`Info F${i + 1} ${target.name}: mode="${detectedMode}", rows=${detectedCount}`);
          if (target.expectMode) {
            check(detectedMode === target.expectMode, `F${i + 1} ${target.name} mode`, `${detectedMode} (expected ${target.expectMode})`);
            check(detectedCount >= target.minRows, `F${i + 1} ${target.name} row count >= ${target.minRows}`, `got ${detectedCount}`);
            if (detectedCount > 0) {
              const csvRows = parseCsvRows(await downloadCsv(lp));
              assertCellHygiene(csvRows, target.name, check);
              console.log(`Info F${i + 1} sample row 1: ${JSON.stringify(csvRows[1]?.slice(0, 3))}`);
              if (target.expectFirstTitle) {
                check(csvRows[1]?.[0] === target.expectFirstTitle, `F${i + 1} ${target.name} full non-truncated title`, csvRows[1]?.[0]);
              }
              if (target.expectFirstDetailIncludes) {
                check((csvRows[1]?.[2] || '').includes(target.expectFirstDetailIncludes), `F${i + 1} ${target.name} author/details`, csvRows[1]?.[2]);
              }
            }
          }
          await lp.close();
        } catch (err) {
          check(false, `F${i + 1} ${target.name}`, String(err?.message || err).slice(0, 160));
        } finally {
          await livePage.close().catch(() => {});
        }
      }
    });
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
