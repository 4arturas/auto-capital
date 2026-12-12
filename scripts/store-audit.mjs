#!/usr/bin/env node
/**
 * Public store audit for `auto-capital` (no login, no browser needed).
 *
 * Checks what shoppers really see:
 * - Microsoft Edge Add-ons metadata per CRX ID: version, 7 search terms, 2 screenshots, large promo tile.
 * - Gumroad profile: the 6 paid products, EUR 9.99 price, no leftover free product.
 *   Discover tags are checked only when Gumroad exposes them; from 2026-12 the public
 *   profile payload has no `tags` field, so they must be checked in the editor while logged in.
 * - Mozilla AMO API per gecko ID: public listing exists after review (`WARN` before that).
 *
 * Usage:
 *   node scripts/store-audit.mjs            # human report, exit 1 on any FAIL
 *   node scripts/store-audit.mjs --json     # machine report on stdout
 *
 * WARN means "store item is not public yet" (for example Edge `In review`).
 * FAIL means "item is public but the metadata is wrong" - always exit 1.
 */
import { pathToFileURL } from 'node:url';

export const EDGE_PRODUCTS = [
  ['easy-scraper', 'hdilpjcejfdghgdnlpaknefhgfmikdpk'],
  ['lead-extractor', 'ahdcbggnondfjpogamnnhmhbmimhcflf'],
  ['catalog-exporter', 'jheniolgmdfhlopjojihmnamonameaib'],
  ['property-exporter', 'aoomejnmlpkhgdmlpejlngdbnlkconog'],
  ['review-exporter', 'ahfokfkdepolgampponklecnndljjplm'],
  ['order-exporter', 'geomfndbkgkefapbfohbfbjblohcjkpa'],
];

export const GUMROAD_PRODUCTS = [
  ['easy-scraper', 'unptmq'],
  ['lead-extractor', 'xsdcnd'],
  ['catalog-exporter', 'bizboq'],
  ['property-exporter', 'jzffq'],
  ['review-exporter', 'gebdu'],
  ['order-exporter', 'hildeq'],
];

export const AMO_PRODUCTS = [
  ['easy-scraper', 'easy-scraper@silentsoftware.dev'],
  ['lead-extractor', 'lead-extractor@silentsoftware.dev'],
  ['catalog-exporter', 'catalog-exporter@silentsoftware.dev'],
  ['property-exporter', 'property-exporter@silentsoftware.dev'],
  ['review-exporter', 'review-exporter@silentsoftware.dev'],
  ['order-exporter', 'order-exporter@silentsoftware.dev'],
];

export const EXPECTED_SEARCH_TERMS = 7;
export const EXPECTED_TAGS = 5;
export const EXPECTED_PRICE_CENTS = 999;
const GUMROAD_PROFILE_URL = 'https://arturian534.gumroad.com/';

function decodeEntities(text) {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Read the Inertia `data-page` JSON that Gumroad puts on every page. */
export function parseDataPage(html) {
  const match = String(html).match(/data-page="([^"]+)"/);
  if (!match) throw new Error('Gumroad page has no data-page payload');
  return JSON.parse(decodeEntities(match[1]));
}

/**
 * Products of a public Gumroad profile page.
 * Gumroad moved them from `props.products` to `props.sections[].search_results.products`,
 * so read both shapes and throw instead of returning an empty list.
 */
export function parseGumroadProfile(html) {
  const page = parseDataPage(html);
  const props = page.props || {};
  const flat = Array.isArray(props.products) ? props.products : [];
  const nested = (props.sections || []).flatMap(section => section?.search_results?.products || []);
  const products = [...flat, ...nested];
  if (!products.length) throw new Error('Gumroad profile returned no products; page markup changed again');
  return products;
}

/** Edge `searchKeywords` is one comma separated string. */
export function parseEdgeDetails(details) {
  const keywords = String(details.searchKeywords || '')
    .split(',')
    .map(word => word.trim())
    .filter(Boolean);
  return {
    version: details.version || '',
    keywords,
    screenshots: (details.screenshots || []).length,
    largePromo: Boolean(details.largePromotionImage?.uri),
  };
}

export function auditEdge(slug, details) {
  const info = parseEdgeDetails(details);
  const problems = [];
  if (info.keywords.length !== EXPECTED_SEARCH_TERMS) {
    problems.push(`search terms ${info.keywords.length}/${EXPECTED_SEARCH_TERMS}`);
  }
  if (info.screenshots < 2) problems.push(`screenshots ${info.screenshots}/2`);
  if (!info.largePromo) problems.push('missing large promotion tile 1400x560');
  return { slug, level: problems.length ? 'FAIL' : 'PASS', version: info.version, firstKeyword: info.keywords[0] || '(none)', problems };
}

/** AMO lists an add-on only after review, so 401/404 mean `WARN`, not `FAIL`. */
export function auditAmo(slug, status, addon) {
  // AMO answers 401 while the add-on waits in review, 404 if it is gone.
  if (status === 401 || status === 403 || status === 404) {
    return { slug, level: 'WARN', problems: [`not public yet (AMO HTTP ${status})`] };
  }
  if (status !== 200 || !addon) return { slug, level: 'FAIL', problems: [`AMO HTTP ${status}`] };
  const problems = [];
  if (!addon.guid) problems.push('response has no guid');
  return { slug, level: problems.length ? 'FAIL' : 'PASS', version: addon.current_version?.version || '', problems };
}

export function auditGumroad(products) {
  const byPermalink = new Map(products.map(product => [product.permalink, product]));
  const results = [];
  for (const [slug, permalink] of GUMROAD_PRODUCTS) {
    const product = byPermalink.get(permalink);
    if (!product) {
      results.push({ slug, permalink, level: 'FAIL', problems: ['product not shown on the public profile'] });
      continue;
    }
    // Gumroad stopped exposing tags in the public payload (2026-12). Check them only when present.
    const tagList = Array.isArray(product.tags_data) ? product.tags_data : Array.isArray(product.tags) ? product.tags : null;
    const tags = tagList ? tagList.length : null;
    const problems = [];
    if (tags !== null && tags !== EXPECTED_TAGS) problems.push(`Discover tags ${tags}/${EXPECTED_TAGS}`);
    if (product.price_cents !== EXPECTED_PRICE_CENTS) problems.push(`price ${product.price_cents}c, expected ${EXPECTED_PRICE_CENTS}c`);
    results.push({ slug, permalink, level: problems.length ? 'FAIL' : 'PASS', tags, problems });
    byPermalink.delete(permalink);
  }
  for (const leftover of byPermalink.values()) {
    results.push({ slug: leftover.permalink, permalink: leftover.permalink, level: 'FAIL', problems: [`extra product still visible on the profile: ${leftover.name}`] });
  }
  return results;
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131 Safari/537.36' } });
  return response;
}

export async function runAudit() {
  const report = { edge: [], gumroad: [], amo: [], errors: [] };

  for (const [slug, crxId] of EDGE_PRODUCTS) {
    try {
      const response = await fetchJson(`https://microsoftedge.microsoft.com/addons/getproductdetailsbycrxid/${crxId}?hl=en-US&gl=US`);
      if (response.status === 404) {
        report.edge.push({ slug, level: 'WARN', problems: ['not public yet (in review or not listed)'] });
        continue;
      }
      if (!response.ok) {
        report.edge.push({ slug, level: 'FAIL', problems: [`Edge HTTP ${response.status}`] });
        continue;
      }
      report.edge.push(auditEdge(slug, await response.json()));
    } catch (error) {
      report.errors.push(`Edge ${slug}: ${error.message}`);
      report.edge.push({ slug, level: 'FAIL', problems: [error.message] });
    }
  }

  for (const [slug, guid] of AMO_PRODUCTS) {
    try {
      const response = await fetchJson(`https://addons.mozilla.org/api/v5/addons/addon/${guid}/`);
      const addon = response.ok ? await response.json() : null;
      report.amo.push(auditAmo(slug, response.status, addon));
    } catch (error) {
      report.errors.push(`AMO ${slug}: ${error.message}`);
      report.amo.push({ slug, level: 'FAIL', problems: [error.message] });
    }
  }

  try {
    const response = await fetchJson(GUMROAD_PROFILE_URL);
    if (!response.ok) throw new Error(`Gumroad HTTP ${response.status}`);
    report.gumroad = auditGumroad(parseGumroadProfile(await response.text()));
  } catch (error) {
    report.errors.push(`Gumroad: ${error.message}`);
    report.gumroad.push({ slug: 'profile', level: 'FAIL', problems: [error.message] });
  }

  return report;
}

export function exitCodeFor(report) {
  return [...report.edge, ...report.gumroad, ...report.amo].some(item => item.level === 'FAIL') || report.errors.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = await runAudit();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('=== auto-capital public store audit ===');
    for (const item of report.edge) {
      const extra = item.version ? ` v${item.version} | ${item.problems.length ? item.problems.join('; ') : 'ok'}` : ` | ${item.problems.join('; ')}`;
      console.log(`[${item.level}] Edge ${item.slug}${extra}`);
    }
    for (const item of report.gumroad) {
      console.log(`[${item.level}] Gumroad ${item.slug}${item.problems.length ? ` | ${item.problems.join('; ')}` : ' | ok'}`);
    }
    for (const item of report.amo) {
      const extra = item.version ? ` v${item.version} | ${item.problems.length ? item.problems.join('; ') : 'ok'}` : ` | ${item.problems.join('; ')}`;
      console.log(`[${item.level}] AMO ${item.slug}${extra}`);
    }
    console.log(report.errors.length ? `FAIL: ${report.errors.length} request error(s)` : 'No request errors.');
  }
  process.exit(exitCodeFor(report));
}
