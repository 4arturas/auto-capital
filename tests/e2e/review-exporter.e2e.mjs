// Review Exporter — Playwright MV3 PRO E2E
//   node tests/e2e/review-exporter.e2e.mjs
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
const extSrc = path.join(repoRoot, 'review-exporter');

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
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function makeReviewPage(reviews, title = 'Customer reviews') {
  const cards = reviews.map(r => `
    <article class="review-card">
      <span class="review-rating" aria-label="${r.rating} out of 5 stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
      <h3 class="review-title">${esc(r.title)}</h3>
      <p class="review-body">${esc(r.body)}</p>
      <span class="author">${esc(r.author)}</span>
      <time datetime="${r.date}">${esc(r.date)}</time>
      ${r.verified ? '<span class="verified">Verified Purchase</span>' : ''}
    </article>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <title>${esc(title)}</title></head><body><main>
    <h1>Fixture Product</h1>
    <div class="reviews-list">${cards}</div>
    </main></body></html>`;
}

function buildReviews(offset, seed) {
  const reviews = [];
  const ratings = [1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5];
  ratings.forEach((rating, i) => {
    const n = offset + i + 1;
    reviews.push({
      rating,
      title: i === 0 && seed === 1 ? '=HYPERLINK("http://evil.example","x")' : `${['Great', 'Bad', 'Okay', 'Loved', 'Poor'][i % 5]} item ${seed}-${i}`,
      body: `Review body number ${n} for product ${seed}. ${['Works well and feels solid.', 'Broke after a week.', 'It is fine for the price.', 'Exceeded expectations.', 'Not what I expected.'][i % 5]}`,
      author: `User ${seed}-${i}`,
      date: `2026-0${1 + (i % 9)}-${String(10 + (i % 18)).padStart(2, '0')}`,
      verified: i % 3 === 0,
    });
  });
  return reviews;
}

const jsonLdPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Structured reviews</title>
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Product","name":"Structured Widget",
 "review":[
  {"@type":"Review","name":"Excellent","reviewBody":"Absolutely love this widget, works great.","author":{"@type":"Person","name":"Ann"},"reviewRating":{"@type":"Rating","ratingValue":"5"},"datePublished":"2026-02-01","verifiedPurchase":true},
  {"@type":"Review","name":"Mediocre","reviewBody":"It does the job but feels cheap.","author":"Bob","reviewRating":{"ratingValue":"3"},"datePublished":"2026-02-02"},
  {"@type":"Review","name":"Broken","reviewBody":"Stopped working after two days.","author":{"name":"Cara"},"reviewRating":{"ratingValue":"1"},"datePublished":"2026-02-03"}
 ]}
</script></head><body><h1>Structured Widget</h1></body></html>`;

// WooCommerce-style "no reviews yet" tab + review form (regression fixture:
// the form's 5-star control must never be exported as a 5-star review).
const emptyFormPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Empty reviews</title></head><body>
<main><h1>Bulbasaur</h1>
<div id="reviews" class="woocommerce-Reviews">
  <div id="tab-reviews" class="woocommerce-Tabs-panel woocommerce-Tabs-panel--reviews panel entry-content wc-tab">
    <div id="comments"><h2>Reviews</h2>
      <p class="woocommerce-noreviews">There are no reviews yet.</p>
    </div>
    <div id="review_form_wrapper"><div id="review_form">
      <p class="comment-notes">Your email address will not be published. Required fields are marked *</p>
      <form class="comment-form">
        <label for="rating">Your rating</label>
        <select id="rating" name="rating">
          <option value="5">5 of 5 stars</option>
          <option value="4">4 of 5 stars</option>
          <option value="1">1 of 5 stars</option>
        </select>
        <span class="star-rating" aria-label="5 out of 5 stars"></span>
        <textarea name="comment" placeholder="Be the first to review this product"></textarea>
        <button type="submit">Submit</button>
      </form>
    </div></div>
  </div>
</div>
</main></body></html>`;

function assertReviewQuality(rows, label) {
  const problems = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const [rating, title, body, author, date, verified, variant, url] = row;
    if (row.length !== 8) { problems.push(`row ${r} has ${row.length} cols`); continue; }
    if (!/^[1-5](?:\.\d)?$/.test(rating)) problems.push(`row ${r} rating ${rating}`);
    if (!(title || body)) problems.push(`row ${r} empty title/body`);
    if (!author) problems.push(`row ${r} empty author`);
    if (!/^(?:Yes|No)$/.test(verified)) problems.push(`row ${r} verified ${verified}`);
    if (!isAbsoluteUrl(url)) problems.push(`row ${r} url ${url}`);
  }
  check(problems.length === 0, `Quality: ${label} (${rows.length - 1} rows)`, problems.slice(0, 4).join(' | '));
  assertCellHygiene(rows, label, check);
}

async function main() {
  const pages = {
    '/reviews': makeReviewPage(buildReviews(0, 1)),
    '/reviews-2': makeReviewPage(buildReviews(100, 2)),
    '/jsonld': jsonLdPage,
    '/empty-form': emptyFormPage,
    '/empty': '<!doctype html><html><head><title>Empty</title></head><body><h1>No reviews</h1></body></html>',
  };
  const { server, base } = await startHttpServer((req, res) => {
    const body = pages[(req.url || '').split('?')[0]] || pages['/empty'];
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(body);
  });

  try {
    await runSuite({ extDir: extSrc, prefix: 'review-ext-', title: 'Review Exporter E2E' }, async (context) => {
      const extId = await getExtensionId(context);
      console.log(`Extension ID: ${extId}`);
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: `chrome-extension://${extId}` }).catch(() => {});

      const store = await context.newPage();
      await store.goto(`${base}/reviews`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(600);

      let popup = await openPopup(context, extId);
      const count = () => popup.locator('#rev-count').innerText();
      const total = () => popup.locator('#rev-total').innerText();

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
      assertReviewQuality(freeRows, 'free reviews');
      must(freeRows.slice(1).some(r => r[0] === '4' || r[0] === '5'), 'A1 ratings are not formula-escaped', freeRows.slice(1).map(r => r[0]).slice(0, 5).join(','));

      // ---------- B: PRO ----------
      await popup.click('#btn-pro');
      await popup.fill('#pro-input', 'WRONG-KEY');
      await popup.click('#btn-verify');
      await popup.waitForTimeout(700);
      must((await popup.locator('#pro-status').innerText()) !== '✓ PRO Unlocked (Unlimited + Multi-Page)', 'B1 wrong key rejected', await popup.locator('#pro-status').innerText());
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
      must((await popup.locator('#cnt-low').innerText()) === '5', 'C1 low (1-2★) count 5', await popup.locator('#cnt-low').innerText());
      must((await popup.locator('#cnt-mid').innerText()) === '6', 'C1 mid (3★) count 6', await popup.locator('#cnt-mid').innerText());
      must((await popup.locator('#cnt-pos').innerText()) === '9', 'C1 positive (4-5★) count 9', await popup.locator('#cnt-pos').innerText());

      await popup.click('#filter-low');
      await popup.waitForTimeout(400);
      const lowRows = parseCsvRows(await downloadCsv(popup));
      must(lowRows.length === 6, 'C2 low filter exports 5 rows', `got ${lowRows.length - 1}`);
      must(lowRows.slice(1).every(r => r[0] === '1' || r[0] === '2'), 'C2 low rows only 1-2★');

      await popup.click('#filter-pos');
      await popup.waitForTimeout(400);
      const posRows = parseCsvRows(await downloadCsv(popup));
      must(posRows.length === 10, 'C3 positive filter exports 9 rows', `got ${posRows.length - 1}`);
      must(posRows.slice(1).every(r => r[0] === '4' || r[0] === '5'), 'C3 positive rows only 4-5★');

      await popup.click('#filter-all');
      await popup.waitForTimeout(300);

      // ---------- D: multi-page ----------
      await popup.click('#btn-append');
      await popup.waitForTimeout(600);
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 append label (20)', await popup.locator('#append-label').innerText());
      await popup.click('#btn-append');
      await popup.waitForTimeout(500);
      must((await popup.locator('#append-label').innerText()).includes('(20)'), 'D1 duplicate append stays 20', await popup.locator('#append-label').innerText());

      await store.goto(`${base}/reviews-2`, { waitUntil: 'domcontentloaded', timeout: 30000 });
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
      must(new Set(proRows.slice(1).map(r => r[3])).size === 40, 'D3 CSV 40 unique authors');
      assertReviewQuality(proRows, 'multi-page reviews');

      const formula = proRows.find(r => r[1] && r[1].startsWith("'=HYPERLINK"));
      must(Boolean(formula), 'D3 formula review title neutralized', proRows.map(r => r[1]).find(t => t.includes('HYPERLINK')) || 'missing');

      await popup.click('#btn-clear');
      await popup.waitForTimeout(700);
      must((await count()) === '20', 'D4 clear returns to page count 20', await count());

      // ---------- E: JSON-LD ----------
      await store.goto(`${base}/jsonld`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(500);
      await reloadPopup(popup);
      must((await count()) === '3', 'E1 JSON-LD reviews detected', await count());
      const jRows = parseCsvRows(await downloadCsv(popup));
      assertReviewQuality(jRows, 'JSON-LD reviews');
      must(jRows.slice(1).some(r => r[0] === '5' && r[3] === 'Ann'), 'E1 JSON-LD rating + author parsed', jRows.slice(1).map(r => `${r[0]}/${r[3]}`).join(' | '));

      // ---------- E2: empty-state form regression (local fixture) ----------
      await store.goto(`${base}/empty-form`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await store.waitForTimeout(500);
      await reloadPopup(popup);
      must((await count()) === '0', 'E2 "no reviews yet" + review form yields 0 reviews', await count());
      must(await popup.locator('#btn-csv').isDisabled(), 'E2 export disabled when no reviews');

      // ---------- F: live smoke (public demo sites only) ----------
      // Regression: WooCommerce "There are no reviews yet" + review form must
      // not be exported as a 5-star review (rating was read from the form).
      const liveTargets = [
        { name: 'scrapeme.live empty WooCommerce reviews', url: 'https://scrapeme.live/shop/Bulbasaur/' },
        { name: 'books.toscrape (no reviews)', url: 'https://books.toscrape.com/catalogue/page-1.html' },
      ];
      for (const target of liveTargets) {
        const live = await context.newPage();
        try {
          const resp = await live.goto(target.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
          const status = resp ? resp.status() : 0;
          check(status > 0 && status < 400, `F1 ${target.name} loads`, `HTTP ${status}`);
          if (!(status > 0 && status < 400)) continue;
          await live.waitForTimeout(1200);
          const lp = await openPopup(context, extId);
          must((await lp.locator('#rev-count').innerText()) === '0', `F1 ${target.name}: no false reviews`, await lp.locator('#rev-count').innerText());
          must(await lp.locator('#btn-csv').isDisabled(), `F1 ${target.name}: CSV disabled with no reviews`);
          await lp.close();
        } catch (err) {
          check(false, `F1 ${target.name}`, err.message.slice(0, 160));
        } finally {
          await live.close().catch(() => {});
        }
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
