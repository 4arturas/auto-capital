const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const extension = path.join(__dirname, '..', '..', 'easy-scraper');
let browser;
let engine;

before(async () => {
  engine = await fs.readFile(path.join(extension, 'scraper-engine.js'), 'utf8');
  try {
    browser = await chromium.launch({ channel: 'msedge' });
  } catch {
    browser = await chromium.launch({ channel: 'chromium' });
  }
});
after(async () => browser?.close());

async function fixture(t, routes, url = 'https://scraper.test/catalog/page', locale = 'en-US') {
  const context = await browser.newContext({ locale });
  t.after(() => context.close());
  await context.route('**/*', route => {
    const body = routes[new URL(route.request().url()).pathname];
    if (body === undefined) return route.abort();
    const contentType = route.request().resourceType() === 'script' ? 'text/javascript' : 'text/html';
    return route.fulfill({ contentType: `${contentType}; charset=utf-8`, body });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  if (url) await page.goto(url);
  return page;
}

async function scrape(t, html, url) {
  const pathname = url ? new URL(url).pathname : '/catalog/page';
  const page = await fixture(t, { [pathname]: '<!doctype html>' + html }, url);
  return page.evaluate(engine);
}

async function popup(t, data = { type: 'none', rows: [], headerRowCount: 0 }, { noTab, blocked, locale, installType = 'normal', savedPro } = {}) {
  const page = await fixture(t, {}, null, locale);
  await page.route('**/popup.html', route => route.fulfill({ path: path.join(extension, 'popup.html') }));
  await page.route('**/popup.js', route => route.fulfill({ path: path.join(extension, 'popup.js') }));
  await page.addInitScript(({ data, noTab, blocked, installType, savedPro }) => {
    if (savedPro !== undefined && localStorage.getItem('easy_scraper_pro') === null) {
      localStorage.setItem('easy_scraper_pro', savedPro);
    }
    chrome.management = { getSelf: async () => ({ installType }) };
    chrome.tabs = { query: async () => noTab ? [] : [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => {
      if (blocked) throw new Error('Protected page');
      return [{ result: data }];
    } };
  }, { data, noTab, blocked, installType, savedPro });
  await page.goto('https://scraper.test/popup.html');
  return page;
}

test('exports one rectangular table without nested or hidden data', async t => {
  const result = await scrape(t, `
    <table><tr><td>Other A</td></tr><tr><td>Other B</td></tr><tr><td>Other C</td></tr></table>
    <table>
      <thead><tr><th colspan="3">Catalog</th></tr><tr><th>Group</th><th>Name</th><th>Value</th></tr></thead>
      <tbody>
        <tr><th scope="rowgroup" rowspan="0">G</th><td><div>A<span hidden>Private</span></div>
          <div><span style="display:contents">Part 2</span><table><tr><td>Nested</td></tr><tr><td>N2</td></tr><tr><td>N3</td></tr></table></div>
        </td><td>1</td></tr>
        <tr hidden><td>Hidden row</td><td>Private</td></tr>
        <tr><td>B</td><td style="visibility:hidden">Private</td></tr>
        <tr><td>C</td><td>3</td></tr>
      </tbody>
      <tbody><tr><th scope="row">H</th><td>D</td><td>4</td></tr></tbody>
    </table>`);
  assert.deepEqual(result, { type: 'table', headerRowCount: 2, rows: [
    ['Catalog', '', ''], ['Group', 'Name', 'Value'],
    ['G', 'A Part 2', '1'], ['', 'B', ''], ['', 'C', '3'], ['H', 'D', '4'],
  ] });
});

test('recognizes a short table with headers but not a header-only table', async t => {
  const header = '<thead><tr><th>Name</th></tr></thead>';
  assert.deepEqual(await scrape(t, `<table>${header}<tr><td>One</td></tr></table>`), {
    type: 'table', headerRowCount: 1, rows: [['Name'], ['One']],
  });
  assert.deepEqual(await scrape(t, `<table>${header}</table>`), {
    type: 'none', headerRowCount: 0, rows: [],
  });
  assert.deepEqual(await scrape(t, `<table><tr><th>Label</th><th>Value</th></tr>
    <tr><th scope="row" rowspan="2">Group</th><td>A</td></tr><tr><td>B</td></tr></table>`), {
    type: 'table', headerRowCount: 1, rows: [['Label', 'Value'], ['Group', 'A'], ['', 'B']],
  });
});

test('skips navigation and card fragments, choosing the largest real list', async t => {
  const result = await scrape(t, `
    <nav><ul><li><a href="/a">Menu A</a></li><li><a href="/b">Menu B</a></li>
      <li><a href="/c">Menu C</a></li><li><a href="/d">Menu D</a></li></ul></nav>
    <main>
      <div class="card-header"><a href="/a">Fragment</a></div>
      <div class="card-body"><a href="/b">Fragment</a></div>
      <div class="card-footer"><a href="/c">Fragment</a></div>
      <ul><li>1</li><li>2</li><li>3</li><li>4</li></ul>
      <ol><li>A</li><li>B</li><li>C</li><li>D</li><li>E</li></ol>
    </main>`);
  assert.deepEqual(result.rows.slice(1), ['A', 'B', 'C', 'D', 'E'].map(title => [title, '', '']));
  assert.equal(result.headerRowCount, 1);
});

test('validates search origin, resolves relative URLs, and preserves localized prices', async t => {
  const cards = `<base href="/items/"><main>
    <article><h2><a href="one">A</a></h2><div>&euro;19,99</div></article>
    <article><h2><a href="#details">B</a></h2><div>1 299,00 &euro;</div></article>
    <article><h2><a href="mailto:test@example.test">C</a></h2><div>&euro;1.299,00</div></article>
  </main>`;
  const result = await scrape(t, '<h3><a href="/noise">Unrelated</a></h3>' + cards,
    'https://scraper.test/catalog/page?ref=https://google.com/search');
  assert.equal(result.type, 'list');
  assert.deepEqual(result.rows.slice(1), [
    ['A', 'https://scraper.test/items/one', '€19,99'],
    ['B', '', '1 299,00 €'],
    ['C', '', '€1.299,00'],
  ]);
  const search = await scrape(t, `
    <div id="search">
      <a href="https://www.google.com/search?q=more"><h3>More</h3></a>
      <a href="https://result.test/?q=https://google.com/search"><h3>Result</h3></a>
    </div>`, 'https://www.google.com/search?q=fixture');
  assert.equal(search.type, 'google_search');
  assert.equal(search.rows.length, 2);
  assert.equal(search.rows[1][0], 'Result');
});

test('counts and exports 15 free data rows with or without headers', async t => {
  for (const headerRowCount of [0, 2]) {
    for (const count of [0, 15, 16]) {
      const headers = Array.from({ length: headerRowCount }, (_, index) => [`Header ${index}`]);
      const records = Array.from({ length: count }, (_, index) => [`Record ${index}`]);
      const page = await popup(t, { type: 'table', headerRowCount, rows: [...headers, ...records] });
      assert.equal(await page.locator('#row-count').textContent(), String(Math.min(15, count)));
      assert.equal(await page.locator('#limit-banner').isVisible(), count > 15);
      if (!count) {
        assert(await page.locator('#btn-csv').isDisabled());
        continue;
      }
      if (count > 15) {
        assert.match(await page.locator('#row-total').textContent(), /\/\s*16/);
        assert.match(await page.locator('#limit-banner').textContent(), /\+1/);
      }
      const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-csv').click()]);
      assert.equal(await fs.readFile(await download.path(), 'utf8'),
        '\uFEFF' + [...headers, ...records.slice(0, 15)].join('\r\n'));
      await page.close();
    }
  }
});

test('neutralizes formula-like text in CSV and TSV without changing signed numbers', async t => {
  const page = await popup(t, { type: 'table', headerRowCount: 0, rows: [[' =1+1', '-12.50', 'A,"B"']] });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copiedText = text; } } });
  });
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-csv').click()]);
  assert.equal(await fs.readFile(await download.path(), 'utf8'), '\uFEFF\' =1+1,-12.50,"A,""B"""');
  await page.locator('#btn-copy').click();
  await page.waitForFunction(() => window.copiedText);
  assert.equal(await page.evaluate(() => window.copiedText), '\' =1+1\t-12.50\tA,"B"');
});

test('shows no-data state on unavailable tabs and feedback on clipboard failure', async t => {
  for (const options of [{ noTab: true }, { blocked: true }]) {
    const page = await popup(t, undefined, options);
    assert.equal(await page.locator('#row-count').textContent(), '0');
    assert(await page.locator('#btn-csv').isDisabled());
    assert(await page.locator('#btn-copy').isDisabled());
  }
  const page = await popup(t, { type: 'table', rows: [['Data']], headerRowCount: 0 });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('Denied'); } } });
  });
  await page.locator('#btn-copy').click();
  await page.getByText('Could not copy to clipboard.').waitFor();
  assert(await page.locator('#btn-copy').isEnabled());
});

test('activates from the keyboard, sends one request, and fails closed on bad HTTP responses', async t => {
  const records = Array.from({ length: 16 }, (_, index) => [`Record ${index}`]);
  const page = await popup(t, { type: 'table', rows: records, headerRowCount: 0 });
  const url = 'https://api.gumroad.com/v2/licenses/verify';
  const results = [
    { status: 502, body: 'Bad gateway' },
    { status: 200, body: 'Not JSON' },
    { status: 404, json: { success: false } },
    { json: { success: true, purchase: { refunded: true } } },
    { json: { success: true, purchase: { chargebacked: true } } },
    { json: { success: true, purchase: { refunded: false, chargebacked: false } } },
  ];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let requests = 0;
  await page.route(url, async route => {
    const index = requests++;
    if (index === 0) await gate;
    return route.fulfill(results[index]);
  });
  const upgrade = page.getByRole('button', { name: /Unlock 1 more row/ });
  const field = page.getByRole('textbox', { name: 'License key' });
  await upgrade.press('Enter');
  assert(await field.evaluate(el => el === document.activeElement));
  assert.equal(await page.locator('#btn-pro').getAttribute('aria-expanded'), 'true');
  await field.fill('test-key');
  const verify = page.getByRole('button', { name: 'Verify license' });
  try {
    const [request] = await Promise.all([page.waitForRequest(url), field.press('Enter')]);
    const form = new URLSearchParams(request.postData());
    assert.equal(form.get('increment_uses_count'), 'true');
    assert.deepEqual([...form.keys()].sort(), ['increment_uses_count', 'license_key', 'product_id']);
    await field.press('Enter');
    assert(await verify.isDisabled());
  } finally {
    release();
  }
  await page.getByText('Could not verify the license. Try again.').waitFor();
  assert.equal(requests, 1);

  for (let index = 1; index < results.length - 1; index++) {
    await Promise.all([page.waitForResponse(url), field.press('Enter')]);
    await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
    assert(!(await page.locator('#pro-pill').isVisible()));
    assert.equal(await page.locator('#pro-status').textContent(), index === 1
      ? 'Could not verify the license. Try again.' : 'Invalid license key');
  }
  await field.press('Enter');
  await page.locator('#pro-pill').waitFor();
  assert.equal(requests, results.length);
  assert(!(await field.isVisible()));
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-csv').click()]);
  assert.equal(await fs.readFile(await download.path(), 'utf8'), '\uFEFF' + records.join('\r\n'));
});

test('recovers truncated card titles from title attributes and extracts quote/microdata cards', async t => {
  const books = await scrape(t, `<main><ol class="row">
    <li><article class="product_pod"><h3><a href="a-light/index.html" title="A Light in the Attic">A Light in the ...</a></h3><p class="price_color">&pound;51.77</p></article></li>
    <li><article class="product_pod"><h3><a href="tipping/index.html" title="Tipping the Velvet">Tipping the Velvet</a></h3><p class="price_color">&pound;53.74</p></article></li>
    <li><article class="product_pod"><h3><a href="soumission/index.html" title="Soumission">Soumission</a></h3><p class="price_color">&pound;50.10</p></article></li>
  </ol></main>`, 'https://books.toscrape.com/catalogue/page-1.html');
  assert.equal(books.type, 'list');
  assert.equal(books.rows[1][0], 'A Light in the Attic');
  assert.equal(books.rows[1][1], 'https://books.toscrape.com/catalogue/a-light/index.html');
  assert.equal(books.rows[1][2], '£51.77');

  const quotes = await scrape(t, `<main>
    <div class="quote" itemscope itemtype="http://schema.org/CreativeWork"><span class="text" itemprop="text">“Quote one”</span><span>by <small class="author" itemprop="author">Albert Einstein</small> <a href="/author/Albert-Einstein">(about)</a></span></div>
    <div class="quote" itemscope itemtype="http://schema.org/CreativeWork"><span class="text" itemprop="text">“Quote two”</span><span>by <small class="author" itemprop="author">J.K. Rowling</small> <a href="/author/J-K-Rowling">(about)</a></span></div>
    <div class="quote" itemscope itemtype="http://schema.org/CreativeWork"><span class="text" itemprop="text">“Quote three”</span><span>by <small class="author" itemprop="author">Jane Austen</small> <a href="/author/Jane-Austen">(about)</a></span></div>
  </main>`, 'https://quotes.toscrape.com/');
  assert.equal(quotes.type, 'list');
  assert.equal(quotes.rows.length, 4);
  assert.equal(quotes.rows[1][0], '“Quote one”');
  assert.equal(quotes.rows[1][1], 'https://quotes.toscrape.com/author/Albert-Einstein');
  assert.match(quotes.rows[1][2], /Albert Einstein/);

  const breadcrumbsOnly = await scrape(t, `<main>
    <ol itemscope itemtype="https://schema.org/BreadcrumbList">
      <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a href="/"><span itemprop="name">Home</span></a></li>
      <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a href="/b"><span itemprop="name">Books</span></a></li>
      <li itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem"><a href="/c"><span itemprop="name">Poetry</span></a></li>
    </ol><h1>Single Article</h1><p>Body text.</p></main>`);
  assert.equal(breadcrumbsOnly.type, 'none');
});

test('rejects offline format-matching keys, non-dev master keys, and legacy unscoped activations', async t => {
  const records = Array.from({ length: 16 }, (_, index) => [`Record ${index}`]);
  const page = await popup(t, { type: 'table', rows: records, headerRowCount: 0 }, { installType: 'normal', savedPro: '1' });
  assert(!(await page.locator('#pro-pill').isVisible()));
  assert.equal(await page.locator('#row-count').textContent(), '15');

  await page.locator('#btn-pro').click();
  const field = page.getByRole('textbox', { name: 'License key' });

  // Network failure (aborted by fixture) must NOT unlock format-matching key
  await field.fill('AAAAAAAA-BBBBBBBB-CCCCCCCC-DDDDDDDD');
  await field.press('Enter');
  await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
  assert(!(await page.locator('#pro-pill').isVisible()));
  assert.equal(await page.locator('#pro-status').textContent(), 'Could not verify the license. Try again.');

  // Developer master key must be rejected in non-development installs
  await page.route('https://api.gumroad.com/v2/licenses/verify', route => route.fulfill({ status: 404, json: { success: false } }));
  await field.fill('PRO-2026');
  await field.press('Enter');
  await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
  assert(!(await page.locator('#pro-pill').isVisible()));
  assert.equal(await page.locator('#pro-status').textContent(), 'Invalid license key');

  // Developer master key works in unpacked development install
  const devPage = await popup(t, { type: 'table', rows: records, headerRowCount: 0 }, { installType: 'development' });
  await devPage.locator('#btn-pro').click();
  await devPage.getByRole('textbox', { name: 'License key' }).fill('PRO-2026');
  await devPage.getByRole('textbox', { name: 'License key' }).press('Enter');
  await devPage.locator('#pro-pill').waitFor();
  assert.equal(await devPage.locator('#row-count').textContent(), '16');
});
