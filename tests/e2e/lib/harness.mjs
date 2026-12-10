// Shared Playwright MV3 E2E helpers.
//
// The production extension is NEVER modified. Every test copies the extension
// into os.tmpdir(), adds a throwaway service worker (to discover the extension
// id), grants <all_urls> + tabs, and routes chrome.tabs.query to the last open
// http(s) tab so the popup-as-a-tab scans a real page.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');

export const BAD_CELL_RE = /\[object Object\]|undefined|\bnull\b|\bNaN\b|<div|<span|<p\b|<a\b/i;
export const PRICE_RE = /^\d+(?:\.\d{1,2})?$/;

export function createReporter() {
  const results = [];
  function log(ok, name, detail = '') {
    results.push({ ok, name, detail });
    console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' :: ' + detail : ''}`);
  }
  function check(cond, name, detail = '') {
    log(Boolean(cond), name, detail);
    return Boolean(cond);
  }
  function must(cond, name, detail = '') {
    if (!check(cond, name, detail)) {
      throw new Error(`Assertion failed: ${name}${detail ? ' :: ' + detail : ''}`);
    }
  }
  function summary() {
    const failed = results.filter(r => !r.ok);
    console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
    if (failed.length) {
      console.log('FAILED CHECKS:');
      for (const f of failed) console.log(` - ${f.name}${f.detail ? ' :: ' + f.detail : ''}`);
    }
    return failed;
  }
  return { results, log, check, must, summary };
}

export function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

export function stageExtension(extSrc, prefix) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  copyDir(extSrc, tmp);

  fs.writeFileSync(path.join(tmp, '__test_sw.js'), 'self.__e2e = true;\n');

  const manifestPath = path.join(tmp, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.background = { service_worker: '__test_sw.js' };
  manifest.permissions = Array.from(new Set([...(manifest.permissions || []), 'tabs']));
  manifest.host_permissions = ['<all_urls>'];
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

  const popupJsPath = path.join(tmp, 'popup.js');
  const popupJs = fs.readFileSync(popupJsPath, 'utf8');
  const marker = '// INJECTED ONLY IN TEMP STAGED COPY FOR PLAYWRIGHT E2E';
  if (!popupJs.startsWith(marker)) {
    const injected = `${marker}
(() => {
  const origQuery = chrome.tabs.query.bind(chrome.tabs);
  chrome.tabs.query = async (queryInfo) => {
    const allTabs = await origQuery({});
    const target = allTabs.filter(t => /^https?:\\/\\//i.test(t.url || '')).pop();
    return target ? [target] : origQuery(queryInfo);
  };
})();
`;
    fs.writeFileSync(popupJsPath, injected + popupJs);
  }
  return tmp;
}

export async function getExtensionId(context) {
  let sw = context.serviceWorkers()[0];
  if (!sw) sw = await context.waitForEvent('serviceworker', { timeout: 20000 });
  const m = sw.url().match(/^chrome-extension:\/\/([a-p]{32})\//);
  if (!m) throw new Error(`Could not parse extension id from ${sw.url()}`);
  return m[1];
}

export async function openPopup(context, extId) {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extId}/popup.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  return page;
}

export async function reloadPopup(popupPage) {
  await popupPage.reload({ waitUntil: 'domcontentloaded' });
  await popupPage.waitForTimeout(1800);
}

export async function downloadCsv(popupPage, selector = '#btn-csv') {
  const [download] = await Promise.all([
    popupPage.waitForEvent('download', { timeout: 20000 }),
    popupPage.click(selector),
  ]);
  const filePath = await download.path();
  if (!filePath) throw new Error('Download produced no path');
  return fs.readFileSync(filePath, 'utf8');
}

export function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQ = false;
  const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQ) {
      if (ch === '"' && s[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\r') { /* skip */ }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur.length > 0 || row.length > 0) { row.push(cur); rows.push(row); }
  while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
  return rows;
}

export async function launchContext(stagedExt, userDataDir) {
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: 'chromium',
    headless: true,
    acceptDownloads: true,
    viewport: { width: 1400, height: 900 },
    locale: 'en-US',
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
    permissions: ['clipboard-read', 'clipboard-write'],
    args: [
      `--disable-extensions-except=${stagedExt}`,
      `--load-extension=${stagedExt}`,
      '--no-first-run',
    ],
  });
  return context;
}

export function startHttpServer(handler) {
  const server = http.createServer(handler);
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port, base: `http://127.0.0.1:${port}` });
    });
  });
}

// Verify every data cell has no obvious serialization garbage.
export function assertCellHygiene(rows, label, check) {
  const problems = [];
  for (let r = 1; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (BAD_CELL_RE.test(rows[r][c])) {
        problems.push(`row ${r} col ${c}: ${rows[r][c].slice(0, 60)}`);
      }
    }
  }
  check(problems.length === 0, `Hygiene: ${label}`, problems.slice(0, 4).join(' | '));
}

export function isAbsoluteUrl(v) {
  return /^https?:\/\//.test(v || '');
}

// Common lifecycle wrapper: stage, launch, run, clean up.
export async function runSuite({ extDir, prefix, title }, body) {
  const stagedExt = stageExtension(extDir, prefix);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}profile-`));
  console.log(`== ${title} ==`);
  console.log(`Staged extension: ${stagedExt}`);
  const context = await launchContext(stagedExt, userDataDir);
  try {
    await body(context);
  } finally {
    await context.close().catch(() => {});
    try { fs.rmSync(stagedExt, { recursive: true, force: true }); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}
