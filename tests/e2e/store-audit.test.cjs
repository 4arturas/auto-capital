const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { test } = require('node:test');

const auditUrl = pathToFileURL(path.resolve(__dirname, '../../scripts/store-audit.mjs')).href;

function profileHtml(products, nested = true) {
  const payload = nested
    ? { component: 'Users/Show', props: { sections: [{ search_results: { products } }] } }
    : { component: 'Users/Show', props: { products } };
  const encoded = JSON.stringify(payload)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return `<html><body><div id="app" data-page="${encoded}"></div></body></html>`;
}

function product(permalink, extra = {}) {
  return { permalink, name: `${permalink} PRO`, price_cents: 999, tags_data: ['a', 'b', 'c', 'd', 'e'], ...extra };
}

test('reads Gumroad products from the current nested profile markup', async () => {
  const { parseGumroadProfile } = await import(auditUrl);
  const products = parseGumroadProfile(profileHtml([product('unptmq'), product('xsdcnd')]));
  assert.deepEqual(products.map(item => item.permalink), ['unptmq', 'xsdcnd']);
});

test('reads Gumroad products from the older flat profile markup', async () => {
  const { parseGumroadProfile } = await import(auditUrl);
  const products = parseGumroadProfile(profileHtml([product('unptmq')], false));
  assert.equal(products.length, 1);
});

test('fails loudly when the Gumroad profile markup changes again', async () => {
  const { parseGumroadProfile } = await import(auditUrl);
  assert.throws(() => parseGumroadProfile('<html></html>'), /no data-page/);
  assert.throws(() => parseGumroadProfile(profileHtml([])), /no products/);
});

test('flags missing tags, wrong price and leftover profile products', async () => {
  const { auditGumroad, GUMROAD_PRODUCTS } = await import(auditUrl);
  const complete = GUMROAD_PRODUCTS.map(([, permalink]) => product(permalink));
  assert.ok(auditGumroad(complete).every(item => item.level === 'PASS'));

  const broken = [
    ...complete.filter(item => item.permalink !== 'unptmq').map(item => ({ ...item })),
    product('unptmq', { tags_data: [] }),
    product('oovusf', { price_cents: 0 }),
  ];
  const results = auditGumroad(broken);
  assert.equal(results.find(item => item.slug === 'easy-scraper').level, 'FAIL');
  assert.match(results.find(item => item.slug === 'easy-scraper').problems.join(), /Discover tags 0\/5/);
  assert.equal(results.find(item => item.slug === 'oovusf').level, 'FAIL');
});

test('does not fail on tags when Gumroad hides them from the public payload', async () => {
  const { auditGumroad, GUMROAD_PRODUCTS } = await import(auditUrl);
  const products = GUMROAD_PRODUCTS.map(([, permalink]) => ({
    permalink,
    name: `${permalink} PRO`,
    price_cents: 999,
  }));
  const results = auditGumroad(products);
  assert.ok(results.every(item => item.level === 'PASS'));
  assert.ok(results.every(item => item.tags === null));
});

test('treats an unpublished AMO add-on as WARN and a published one as PASS', async () => {
  const { auditAmo } = await import(auditUrl);
  assert.equal(auditAmo('easy-scraper', 404, null).level, 'WARN');
  assert.equal(auditAmo('easy-scraper', 401, null).level, 'WARN');
  const published = auditAmo('easy-scraper', 200, { guid: 'easy-scraper@silentsoftware.dev', current_version: { version: '1.1.1' } });
  assert.equal(published.level, 'PASS');
  assert.equal(published.version, '1.1.1');
  assert.equal(auditAmo('easy-scraper', 200, { guid: '' }).level, 'FAIL');
  assert.equal(auditAmo('easy-scraper', 500, null).level, 'FAIL');
});

test('requires 7 Edge search terms, 2 screenshots and a large promo tile', async () => {
  const { auditEdge } = await import(auditUrl);
  const good = {
    version: '1.0.0',
    searchKeywords: 'a, b, c, d, e, f, g',
    screenshots: [{}, {}],
    largePromotionImage: { uri: 'x' },
  };
  assert.equal(auditEdge('catalog-exporter', good).level, 'PASS');

  const missingFirst = { ...good, searchKeywords: 'b, c, d, e, f, g' };
  const edgeResult = auditEdge('catalog-exporter', missingFirst);
  assert.equal(edgeResult.level, 'FAIL');
  assert.equal(edgeResult.firstKeyword, 'b');
  assert.match(edgeResult.problems.join(), /search terms 6\/7/);

  assert.equal(auditEdge('property-exporter', { ...good, largePromotionImage: null }).level, 'FAIL');
  assert.equal(auditEdge('property-exporter', { ...good, screenshots: [{}] }).level, 'FAIL');
});
