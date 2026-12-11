// Property Exporter — Playwright MV3 PRO E2E
//   node tests/e2e/property-exporter.e2e.mjs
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
const extSrc = path.join(repoRoot, 'property-exporter');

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

const { log, check, must, summary } = createReporter();

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function makePropertyPage(items, title = 'Homes') {
  const cards = items.map((it, i) => `
    <article class="property-card">
      <address>${esc(it.addr)}</address>
      <div class="price">${esc(it.price)}</div>
      ${it.statusText ? `<div class="status">${esc(it.statusText)}</div>` : ''}
      <ul>
        <li>${it.beds} beds</li>
        <li>${it.baths} baths</li>
        <li>${it.area} sqft</li>
      </ul>
      <a href="${esc(it.href || `/listing/${i + 1}`)}">View details</a>
    </article>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <title>${esc(title)}</title>
    <meta property="og:site_name" content="Fixture Realty">
    </head><body><main><h1>${esc(title)}</h1>
    <div class="listings">${cards}</div>
    </main></body></html>`;
}

function buildItems(offset, seed) {
  const items = [];
  // 12 Sale
  for (let i = 0; i < 12; i++) {
    const n = offset + i + 1;
    const addr = i === 11
      ? `=CMD|' /C calc'!A0, ${100 + seed} Main Street`
      : `${100 + n} ${['Main Street', 'Oak Avenue', 'Pine Road', 'Cedar Lane'][i % 4]}, Boston, MA`;
    items.push({
      addr,
      price: `$${(600000 + n * 1000).toLocaleString('en-US')}`,
      beds: 2 + (i % 3),
      baths: 1 + (i % 2),
      area: 1200 + i * 90,
      href: `/listing/sale-${seed}-${i}`,
    });
  }
  // 5 Rent
  for (let i = 0; i < 5; i++) {
    const n = offset + 100 + i;
    items.push({
      addr: `${200 + n} Rental Court, Chicago, IL`,
      price: `$${(2400 + i * 150).toLocaleString('en-US')} /mo`,
      beds: 1 + (i % 2),
      baths: 1,
      area: 850 + i * 60,
      statusText: 'For Rent',
      href: `/listing/rent-${seed}-${i}`,
    });
  }
  // 3 Sold
  for (let i = 0; i < 3; i++) {
    const n = offset + 200 + i;
    items.push({
      addr: `${300 + n} Soldier Field Road, Denver, CO`,
      price: `$${(525000 + i * 15000).toLocaleString('en-US')}`,
      beds: 3,
      baths: 2,
      area: 1600 + i * 100,
      statusText: 'Sold for asking price',
      href: `/sold/${seed}-${i}`,
    });
  }
  return items;
}

const jsonLdPage = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Structured listings</title>
<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[
 {"@type":"RealEstateListing","name":"10 Oak Ave","url":"/listing/j1",
  "address":{"streetAddress":"10 Oak Ave","addressLocality":"Austin","addressRegion":"TX"},
  "offers":{"@type":"Offer","price":"525000","priceCurrency":"USD"},
  "numberOfBedrooms":3,"numberOfBathroomsTotal":2,
  "floorSize":{"value":1600,"unitCode":"FTK"}},
 {"@type":"House","name":"22 Pine St","url":"/listing/j2",
  "address":"22 Pine St, Denver, CO",
  "offers":{"price":"410000","priceCurrency":"USD"},
  "numberOfBedrooms":2,"numberOfBathroomsTotal":1,
  "floorSize":{"value":1200,"unitCode":"FTK"}}
]}
</script></head><body><h1>Structured listings</h1></body></html>`;

function assertPropertyQuality(rows, label) {
  const problems = [];
  const allowedStatus = new Set(['Sale', 'Rent', 'Sold']);
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const [status, addr, price, beds, baths, area, ppu, url] = row;
    if (row.length !== 8) { problems.push(`row ${r} has ${row.length} cols`); continue; }
    if (!allowedStatus.has(status)) problems.push(`row ${r} status ${status}`);
    if (!addr || addr.length < 4) problems.push(`row ${r} empty address`);
    if (!/\d/.test(price || '')) problems.push(`row ${r} price ${price}`);
    if (beds && !/^(?:\d+(?:\.\d+)?|Studio)$/.test(beds)) problems.push(`row ${r} beds ${beds}`);
    if (baths && !/^\d+(?:\.\d+)?$/.test(baths)) problems.push(`row ${r} baths ${baths}`);
    if (!isAbsoluteUrl(url)) problems.push(`row ${r} url ${url}`);
  }
  check(problems.length === 0, `Quality: ${label} (${rows.length - 1} rows)`, problems.slice(0, 4).join(' | '));
  assertCellHygiene(rows, label, check);
}

async function main() {
  const pages = {
    '/listings': makePropertyPage(buildItems(0, 1), 'Homes for sale'),
    '/listings-2': makePropertyPage(buildItems(500, 2), 'Homes page 2'),
    '/jsonld': jsonLdPage,
    '/empty': '<!doctype html><html><head><title>Empty</title></head><body><h1>Nothing here</h1></body></html>',
  };

  const { server, base } = await startHttpServer((req, res) => {
    const body = pages[(req.url || '').split('?')[0]] || pages['/empty'];
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  });

  try {
    await runSuite({ extDir: extSrc, prefix: 'property-ext-', title: 'Property Exporter E2E' }, async (context) => {
      const extId = await getExtensionId(context);
      console.log(`Extension ID: ${extId}`);
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `chrome-extension://${extId}` }).catch(() => {});

      const store = await context.newPage();
      await store.goto(`${base}/listings`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(600);

      let popup = await openPopup(context, extId);
      const count = () => popup.locator('#prop-count').innerText();
      const total = () => popup.locator('#prop-total').innerText();

      // ---------- A: FREE limit ----------
      must((await count()) === '15', 'A1 FREE count capped at 15', await count());
      must((await total()) === '/ 20', 'A1 total shows / 20', await total());
      must(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible')), 'A1 limit banner visible');
      must((await popup.locator('#limit-text').innerText()) === '🔒 +5', 'A1 limit text +5', await popup.locator('#limit-text').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'A1 PRO pill hidden');
      must(await popup.locator('#btn-append').evaluate(el => el.classList.contains('pro-locked')), 'A1 append PRO-locked');

      const freeCsv = await downloadCsv(popup);
      must(freeCsv.startsWith('\uFEFF'), 'A1 CSV has UTF-8 BOM');
      must(/\r\n/.test(freeCsv), 'A1 CSV uses CRLF');
      const freeRows = parseCsvRows(freeCsv);
      must(freeRows.length === 16, 'A1 CSV header + 15 rows', `got ${freeRows.length}`);
      assertPropertyQuality(freeRows, 'free listings');

      // ---------- B: PRO unlock ----------
      await popup.click('#btn-pro');
      await popup.fill('#pro-input', 'WRONG-KEY');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(700);
      must((await popup.locator('#pro-status').innerText()) !== '✓ PRO Unlocked (Unlimited + Comps List)', 'B1 wrong key rejected', await popup.locator('#pro-status').innerText());
      must(!(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible'))), 'B1 PRO pill still hidden');

      await popup.fill('#pro-input', 'PRO-2026');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(900);
      must(await popup.locator('#pro-pill').evaluate(el => el.classList.contains('visible')), 'B2 PRO pill visible');
      must(!(await popup.locator('#limit-banner').evaluate(el => el.classList.contains('visible'))), 'B2 limit banner hidden');
      must((await count()) === '20', 'B2 PRO count 20', await count());
      must((await total()) === '', 'B2 total cleared', await total());
      must(await popup.locator('#btn-buy').evaluate(el => getComputedStyle(el).display === 'none'), 'B2 buy button hidden');

      // ---------- C: filters ----------
      must((await popup.locator('#cnt-sale').innerText()) === '12', 'C1 sale count 12', await popup.locator('#cnt-sale').innerText());
      must((await popup.locator('#cnt-rent').innerText()) === '5', 'C1 rent count 5', await popup.locator('#cnt-rent').innerText());
      must((await popup.locator('#cnt-sold').innerText()) === '3', 'C1 sold count 3', await popup.locator('#cnt-sold').innerText());

      await popup.click('#filter-rent');
      await popup.waitForTimeout(400);
      const rentRows = parseCsvRows(await downloadCsv(popup));
      must(rentRows.length === 6, 'C2 rent filter exports 5 rows', `got ${rentRows.length - 1}`);
      must(rentRows.slice(1).every(r => r[0] === 'Rent'), 'C2 every rent row has Rent status');

      await popup.click('#filter-sold');
      await popup.waitForTimeout(400);
      const soldRows = parseCsvRows(await downloadCsv(popup));
      must(soldRows.length === 4, 'C3 sold filter exports 3 rows', `got ${soldRows.length - 1}`);
      must(soldRows.slice(1).every(r => r[0] === 'Sold'), 'C3 every sold row has Sold status');

      await popup.click('#filter-sale');
      await popup.waitForTimeout(400);
      const saleRows = parseCsvRows(await downloadCsv(popup));
      must(saleRows.length === 13, 'C4 sale filter exports 12 rows', `got ${saleRows.length - 1}`);
      const formula = saleRows.find(r => r[1] && r[1].startsWith("'=CMD"));
      must(Boolean(formula), 'C4 formula address neutralized with apostrophe', saleRows.map(r => r[1]).filter(Boolean).slice(0, 3).join(' | '));
      must(saleRows.slice(1).some(r => r[6] && /\/sqft$/.test(r[6])), 'C4 price / unit computed for sale comps', saleRows.slice(1).map(r => r[6]).filter(Boolean)[0] || 'none');

      await popup.click('#filter-all');
      await popup.waitForTimeout(300);

      // ---------- D: multi-page comps ----------
      await popup.click('#btn-append');
      await popup.waitForTimeout(600);
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 append label (20)', await popup.locator('#append-label').innerText());
      must(await popup.locator('#btn-clear').evaluate(el => el.classList.contains('visible')), 'D1 clear button visible');
      await popup.click('#btn-append');
      await popup.waitForTimeout(500);
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 duplicate append stays 20', await popup.locator('#append-label').innerText());

      await store.goto(`${base}/listings-2`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(600);
      await reloadPopup(popup);
      must((await count()) === '40', 'D2 page-2 count 40', await count());
      await popup.click('#btn-append');
      await popup.waitForTimeout(600);
      must((await popup.locator('#append-label').innerText()).includes('(40)'), 'D2 append label (40)', await popup.locator('#append-label').innerText());

      await popup.click('#btn-copy');
      await popup.waitForTimeout(400);
      const tsv = await popup.evaluate(() => navigator.clipboard.readText());
      const tsvLines = tsv.split('\n').filter(l => l.length > 0);
      must(tsvLines.length === 41, 'D3 TSV 41 lines', `got ${tsvLines.length}`);
      must(tsvLines.every(l => l.split('\t').length === 8), 'D3 TSV every row 8 columns');

      const proRows = parseCsvRows(await downloadCsv(popup));
      must(proRows.length === 41, 'D3 CSV 41 rows', `got ${proRows.length}`);
      must(new Set(proRows.slice(1).map(r => r[7])).size === 40, 'D3 CSV 40 unique URLs');
      assertPropertyQuality(proRows, 'multi-page comps');

      await popup.click('#btn-clear');
      await popup.waitForTimeout(700);
      must((await count()) === '20', 'D4 clear returns to page count 20', await count());

      // ---------- E: JSON-LD structured path ----------
      await store.goto(`${base}/jsonld`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(500);
      await reloadPopup(popup);
      const jCount = Number(await count());
      must(jCount >= 2, 'E1 JSON-LD listings detected', await count());
      const jRows = parseCsvRows(await downloadCsv(popup));
      assertPropertyQuality(jRows, 'JSON-LD listings');
      must(jRows.slice(1).some(r => r[2].includes('525,000') || r[2].includes('525000')), 'E1 JSON-LD price parsed', jRows.slice(1).map(r => r[2]).join(' | '));

      // ---------- F: live smoke (public demo site only) ----------
      // A book catalogue has no listings: the exporter must stay clean and show
      // no false positives or phantom pagination state.
      const live = await context.newPage();
      try {
        const resp = await live.goto('https://books.toscrape.com/catalogue/page-1.html', {
          waitUntil: 'domcontentloaded', timeout: 60000,
        });
        const status = resp ? resp.status() : 0;
        check(status > 0 && status < 400, 'F1 live page loads', `HTTP ${status}`);
        if (status > 0 && status < 400) {
          await live.waitForTimeout(1200);
          const lp = await openPopup(context, extId);
          must((await lp.locator('#prop-count').innerText()) === '0', 'F1 no false listings on live book catalogue', await lp.locator('#prop-count').innerText());
          must((await lp.locator('#prop-total').innerText()) === '', 'F1 live total empty');
          must(!(await lp.locator('#limit-banner').evaluate(el => el.classList.contains('visible'))), 'F1 live limit banner hidden');
          must(await lp.locator('#btn-csv').isDisabled(), 'F1 live CSV disabled with no listings');
          await lp.close();
        }
      } catch (err) {
        check(false, 'F1 live smoke', err.message.slice(0, 160));
      } finally {
        await live.close().catch(() => {});
      }

      await popup.close();
      await store.close();
    });
  } finally {
    server.close();
  }

  const failed = summary();
  if (failed.length) process.exitCode = 1;
}

main().catch(err => { console.error('FATAL', err); process.exitCode = 1; });
