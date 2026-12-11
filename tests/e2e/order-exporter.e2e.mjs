// Order & Invoice Exporter — Playwright MV3 PRO E2E
//   node tests/e2e/order-exporter.e2e.mjs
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
const extSrc = path.join(repoRoot, 'order-exporter');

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

function buildOrders(offset, seed) {
  const orders = [];
  for (let i = 0; i < 10; i++) {
    const n = offset + i + 1;
    orders.push({
      kind: 'paid',
      date: `2026-0${1 + (i % 9)}-${String(5 + (i % 20)).padStart(2, '0')}`,
      id: `ORD-${seed}${String(1000 + n)}`,
      merchant: `Acme Store ${seed}`,
      items: i === 0 && seed === 1 ? "=CMD|' /C calc'!A0" : `Widget ${n}; Gadget ${n}`,
      subtotal: `$${(100 + n).toFixed(2)}`,
      tax: `$${(20 + n * 0.1).toFixed(2)}`,
      shipping: '$5.00',
      total: `$${(125 + n + n * 0.1).toFixed(2)}`,
      status: 'Paid',
      invoice: '',
    });
  }
  for (let i = 0; i < 5; i++) {
    const n = offset + 100 + i;
    orders.push({
      kind: 'invoice',
      date: `2026-0${2 + (i % 8)}-${String(10 + i).padStart(2, '0')}`,
      id: `INV-${seed}${String(2000 + n)}`,
      merchant: `Acme Store ${seed}`,
      items: `Invoice item ${n}`,
      subtotal: `$${(200 + i).toFixed(2)}`,
      tax: `$${(40 + i).toFixed(2)}`,
      shipping: '$0.00',
      total: `$${(240 + i * 2).toFixed(2)}`,
      status: 'Paid',
      invoice: `/invoices/INV-${seed}${2000 + n}.pdf`,
    });
  }
  for (let i = 0; i < 5; i++) {
    const n = offset + 200 + i;
    orders.push({
      kind: 'refund',
      date: `2026-0${3 + (i % 7)}-${String(15 + i).padStart(2, '0')}`,
      id: `REF-${seed}${String(3000 + n)}`,
      merchant: `Acme Store ${seed}`,
      items: `Refunded item ${n}`,
      subtotal: `-$${(45 + i).toFixed(2)}`,
      tax: '',
      shipping: '',
      total: `-$${(45 + i).toFixed(2)}`,
      status: 'Refunded',
      invoice: '',
    });
  }
  return orders;
}

function makeOrderPage(orders) {
  const rows = orders.map(o => `
    <tr>
      <td>${esc(o.date)}</td>
      <td>${esc(o.id)}</td>
      <td>${esc(o.merchant)}</td>
      <td>${esc(o.items)}</td>
      <td>${esc(o.subtotal)}</td>
      <td>${esc(o.tax)}</td>
      <td>${esc(o.shipping)}</td>
      <td>${esc(o.total)}</td>
      <td>USD</td>
      <td>${esc(o.status)}</td>
      <td>${o.invoice ? `<a href="${esc(o.invoice)}">Invoice PDF</a>` : ''}</td>
    </tr>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <title>Order history</title>
    <meta property="og:site_name" content="Fixture Shop">
    </head><body><main><h1>Order history</h1>
    <table>
      <thead><tr>
        <th>Order Date</th><th>Order ID</th><th>Merchant</th><th>Item Description</th>
        <th>Subtotal</th><th>Tax / VAT</th><th>Shipping</th><th>Total</th>
        <th>Currency</th><th>Status</th><th>Invoice</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
    </main></body></html>`;
}

const jsonLdPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Structured orders</title>
<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[
 {"@type":"Order","orderNumber":"ORD-J1","orderDate":"2026-03-01",
  "seller":{"@type":"Organization","name":"JSON Store"},
  "orderedItem":[{"@type":"OrderItem","orderedItem":{"name":"Thing A"}},{"@type":"OrderItem","name":"Thing B"}],
  "totalPaymentDue":{"@type":"MonetaryAmount","value":"88.50","currency":"EUR"},
  "orderStatus":"https://schema.org/OrderPaid","url":"/invoices/ORD-J1.pdf"},
 {"@type":"Invoice","identifier":"INV-J2","dateCreated":"2026-03-02",
  "provider":{"name":"JSON Store"},"description":"Annual plan",
  "price":"120.00","priceCurrency":"USD"}
]}
</script></head><body><h1>Structured orders</h1></body></html>`;

function assertOrderQuality(rows, label) {
  const problems = [];
  const allowedStatus = new Set(['Paid', 'Refunded', 'Cancelled', 'Returned', 'Pending', 'Delivered', 'Unknown']);
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const [date, id, merchant, items, sub, tax, ship, total, currency, status, invoice, source] = row;
    if (row.length !== 12) { problems.push(`row ${r} has ${row.length} cols`); continue; }
    if (!date) problems.push(`row ${r} empty date`);
    if (!id) problems.push(`row ${r} empty order id`);
    if (!merchant) problems.push(`row ${r} empty merchant`);
    if (!/^-?\d+(?:\.\d{1,2})?$/.test(total)) problems.push(`row ${r} total ${total}`);
    for (const [name, v] of [['subtotal', sub], ['tax', tax], ['shipping', ship]]) {
      if (v && !/^-?\d+(?:\.\d{1,2})?$/.test(v)) problems.push(`row ${r} ${name} ${v}`);
    }
    if (currency && !/^[A-Z]{3}$/.test(currency)) problems.push(`row ${r} currency ${currency}`);
    if (!allowedStatus.has(status)) problems.push(`row ${r} status ${status}`);
    if (invoice && !isAbsoluteUrl(invoice)) problems.push(`row ${r} invoice ${invoice}`);
    if (!isAbsoluteUrl(source)) problems.push(`row ${r} source ${source}`);
  }
  check(problems.length === 0, `Quality: ${label} (${rows.length - 1} rows)`, problems.slice(0, 4).join(' | '));
  assertCellHygiene(rows, label, check);
}

async function main() {
  const pages = {
    '/orders': makeOrderPage(buildOrders(0, 1)),
    '/orders-2': makeOrderPage(buildOrders(500, 2)),
    '/jsonld': jsonLdPage,
    '/empty': '<!doctype html><html><head><title>Empty</title></head><body><h1>No orders</h1></body></html>',
  };
  const { server, base } = await startHttpServer((req, res) => {
    const body = pages[(req.url || '').split('?')[0]] || pages['/empty'];
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  });

  try {
    await runSuite({ extDir: extSrc, prefix: 'order-ext-', title: 'Order & Invoice Exporter E2E' }, async (context) => {
      const extId = await getExtensionId(context);
      console.log(`Extension ID: ${extId}`);
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `chrome-extension://${extId}` }).catch(() => {});

      const store = await context.newPage();
      await store.goto(`${base}/orders`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(600);

      let popup = await openPopup(context, extId);
      const count = () => popup.locator('#ord-count').innerText();
      const total = () => popup.locator('#ord-total').innerText();

      // ---------- A: FREE ----------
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
      assertOrderQuality(freeRows, 'free orders');

      // ---------- B: PRO ----------
      await popup.click('#btn-pro');
      await popup.fill('#pro-input', 'WRONG-KEY');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(700);
      must((await popup.locator('#pro-status').innerText()) !== '✓ PRO Unlocked (Unlimited + Ledger)', 'B1 wrong key rejected', await popup.locator('#pro-status').innerText());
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
      must((await popup.locator('#cnt-paid').innerText()) === '15', 'C1 paid count 15', await popup.locator('#cnt-paid').innerText());
      must((await popup.locator('#cnt-ref').innerText()) === '5', 'C1 refunded count 5', await popup.locator('#cnt-ref').innerText());
      must((await popup.locator('#cnt-pdf').innerText()) === '5', 'C1 invoice-pdf count 5', await popup.locator('#cnt-pdf').innerText());

      await popup.click('#filter-ref');
      await popup.waitForTimeout(400);
      const refRows = parseCsvRows(await downloadCsv(popup));
      must(refRows.length === 6, 'C2 refund filter exports 5 rows', `got ${refRows.length - 1}`);
      must(refRows.slice(1).every(r => r[9] === 'Refunded'), 'C2 every refund row status Refunded');
      must(refRows.slice(1).every(r => Number(r[7]) < 0), 'C2 refund totals are negative');

      await popup.click('#filter-pdf');
      await popup.waitForTimeout(400);
      const pdfRows = parseCsvRows(await downloadCsv(popup));
      must(pdfRows.length === 6, 'C3 invoice filter exports 5 rows', `got ${pdfRows.length - 1}`);
      must(pdfRows.slice(1).every(r => isAbsoluteUrl(r[10])), 'C3 every invoice row has invoice URL');

      await popup.click('#filter-paid');
      await popup.waitForTimeout(400);
      const paidRows = parseCsvRows(await downloadCsv(popup));
      must(paidRows.length === 16, 'C4 paid filter exports 15 rows', `got ${paidRows.length - 1}`);
      must(paidRows.slice(1).every(r => r[9] === 'Paid' || r[9] === 'Delivered'), 'C4 paid rows are Paid or Delivered');

      await popup.click('#filter-all');
      await popup.waitForTimeout(300);
      const allRows = parseCsvRows(await downloadCsv(popup));
      const formula = allRows.find(r => r[3] && r[3].startsWith("'=CMD"));
      must(Boolean(formula), 'C4 formula item neutralized with apostrophe', allRows.map(r => r[3]).find(t => t.includes('CMD')) || 'missing');
      must(allRows.slice(1).every(r => !r[7].startsWith("'")), 'C4 numeric totals not apostrophe-escaped', allRows.slice(1).map(r => r[7]).slice(0, 3).join(','));

      // ---------- D: multi-page ----------
      await popup.click('#btn-append');
      await popup.waitForTimeout(600);
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 append label (20)', await popup.locator('#append-label').innerText());
      await popup.click('#btn-append');
      await popup.waitForTimeout(500);
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 duplicate append stays 20', await popup.locator('#append-label').innerText());

      await store.goto(`${base}/orders-2`, { waitUntil: 'domcontentloaded', timeout: 30000 });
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
      must(tsvLines.every(l => l.split('\t').length === 12), 'D3 TSV every row 12 columns');

      const proRows = parseCsvRows(await downloadCsv(popup));
      must(proRows.length === 41, 'D3 CSV 41 rows', `got ${proRows.length}`);
      must(new Set(proRows.slice(1).map(r => r[1])).size === 40, 'D3 CSV 40 unique order ids');
      assertOrderQuality(proRows, 'multi-page ledger');

      await popup.click('#btn-clear');
      await popup.waitForTimeout(700);
      must((await count()) === '20', 'D4 clear returns to page count 20', await count());

      // ---------- E: JSON-LD ----------
      await store.goto(`${base}/jsonld`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(500);
      await reloadPopup(popup);
      must((await count()) === '2', 'E1 JSON-LD orders detected', await count());
      const jRows = parseCsvRows(await downloadCsv(popup));
      assertOrderQuality(jRows, 'JSON-LD orders');
      must(jRows.slice(1).some(r => r[2] === 'JSON Store' && r[8] === 'EUR'), 'E1 JSON-LD merchant + EUR parsed', jRows.slice(1).map(r => `${r[2]}/${r[8]}`).join(' | '));

      // ---------- F: live smoke (public demo site only) ----------
      // A book catalogue has no orders: the ledger must not invent rows.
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
          must((await lp.locator('#ord-count').innerText()) === '0', 'F1 no false orders on live book catalogue', await lp.locator('#ord-count').innerText());
          must((await lp.locator('#ord-total').innerText()) === '', 'F1 live total empty');
          must(!(await lp.locator('#limit-banner').evaluate(el => el.classList.contains('visible'))), 'F1 live limit banner hidden');
          must(await lp.locator('#btn-csv').isDisabled(), 'F1 live CSV disabled with no orders');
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
