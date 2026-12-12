#!/usr/bin/env node
/**
 * Cross-platform Release Readiness Auditor & Store ZIP Packager for `auto-capital`.
 *
 * Builds both Chromium (<slug>/<slug>.zip for Chrome Web Store & Microsoft Edge Add-ons)
 * and Mozilla Firefox (<slug>/<slug>-firefox.zip for addons.mozilla.org / AMO)
 * with ZERO external npm or Python dependencies (deterministic PKZIP Deflate via `node:zlib`).
 *
 * Usage:
 *   node scripts/release-prep.mjs                              # Audit & build Chromium + Firefox .zip for all 6
 *   node scripts/release-prep.mjs catalog-exporter             # Audit & build Chromium + Firefox .zip for one
 *   node scripts/release-prep.mjs --target firefox             # Build only <slug>-firefox.zip packages
 *   node scripts/release-prep.mjs --target chromium            # Build only Chromium <slug>.zip packages
 *   node scripts/release-prep.mjs --check-only                 # Audit without writing .zip files
 *   node scripts/release-prep.mjs catalog-exporter --set-gumroad <product_id> [--permalink <slug>]
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const FIREFOX_MIN_VERSION = '140.0';
const GECKO_ID_RE = /^[a-zA-Z0-9-._]{1,40}@[a-zA-Z0-9-._]{1,39}$/;

const EXTENSIONS = [
  { slug: 'easy-scraper', engine: 'scraper-engine.js', mode: 'update', geckoId: 'easy-scraper@silentsoftware.dev' },
  { slug: 'lead-extractor', engine: 'lead-engine.js', mode: 'update', geckoId: 'lead-extractor@silentsoftware.dev' },
  { slug: 'catalog-exporter', engine: 'catalog-engine.js', mode: 'new', geckoId: 'catalog-exporter@silentsoftware.dev' },
  { slug: 'property-exporter', engine: 'property-engine.js', mode: 'new', geckoId: 'property-exporter@silentsoftware.dev' },
  { slug: 'review-exporter', engine: 'review-engine.js', mode: 'new', geckoId: 'review-exporter@silentsoftware.dev' },
  { slug: 'order-exporter', engine: 'order-engine.js', mode: 'new', geckoId: 'order-exporter@silentsoftware.dev' },
];

const BANNED_STORE_BRANDS_RE =
  /\b(Amazon|Booking\.com|Zillow|LinkedIn|Shopify|WooCommerce|Etsy|eBay|Airbnb|TripAdvisor|Trustpilot|Yelp|Rightmove|Realtor|Redfin|Stripe|PayPal|TikTok|Instagram|Facebook|YouTube|Telegram)\b/gi;

// --- Standard CRC-32 & PKZIP writer (pure Node.js) ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  // Fixed clean DOS timestamp (2026-01-01 00:00:00) for deterministic builds
  const dosTime = 0x0000;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    if (name.includes('/') || name.includes('\\')) {
      throw new Error(`ZIP entry must be at archive root, got: ${name}`);
    }
    const crc = crc32(data);
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const compData = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;

    const localHdr = Buffer.alloc(30);
    localHdr.writeUInt32LE(0x04034b50, 0);
    localHdr.writeUInt16LE(20, 4);
    localHdr.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHdr.writeUInt16LE(method, 8);
    localHdr.writeUInt16LE(dosTime, 10);
    localHdr.writeUInt16LE(dosDate, 12);
    localHdr.writeUInt32LE(crc, 14);
    localHdr.writeUInt32LE(compData.length, 18);
    localHdr.writeUInt32LE(data.length, 22);
    localHdr.writeUInt16LE(nameBuf.length, 26);
    localHdr.writeUInt16LE(0, 28);

    localParts.push(localHdr, nameBuf, compData);

    const centHdr = Buffer.alloc(46);
    centHdr.writeUInt32LE(0x02014b50, 0);
    centHdr.writeUInt16LE(20, 4);
    centHdr.writeUInt16LE(20, 6);
    centHdr.writeUInt16LE(0x0800, 8);
    centHdr.writeUInt16LE(method, 10);
    centHdr.writeUInt16LE(dosTime, 12);
    centHdr.writeUInt16LE(dosDate, 14);
    centHdr.writeUInt32LE(crc, 16);
    centHdr.writeUInt32LE(compData.length, 20);
    centHdr.writeUInt32LE(data.length, 24);
    centHdr.writeUInt16LE(nameBuf.length, 28);
    centHdr.writeUInt16LE(0, 30);
    centHdr.writeUInt16LE(0, 32);
    centHdr.writeUInt16LE(0, 34);
    centHdr.writeUInt16LE(0, 36);
    centHdr.writeUInt32LE(0, 38);
    centHdr.writeUInt32LE(offset, 42);

    centralParts.push(centHdr, nameBuf);
    offset += localHdr.length + nameBuf.length + compData.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function readZipEntryNames(buf) {
  const eocdOffset = buf.length - 22;
  if (eocdOffset < 0 || buf.readUInt32LE(eocdOffset) !== 0x06054b50) {
    throw new Error('Invalid EOCD signature in generated ZIP');
  }
  const count = buf.readUInt16LE(eocdOffset + 8);
  let ptr = buf.readUInt32LE(eocdOffset + 16);
  const names = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) throw new Error('Invalid Central Directory signature');
    const method = buf.readUInt16LE(ptr + 10);
    const crcExpected = buf.readUInt32LE(ptr + 16);
    const compLen = buf.readUInt32LE(ptr + 20);
    const uncompLen = buf.readUInt32LE(ptr + 24);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localOffset = buf.readUInt32LE(ptr + 42);
    const name = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8');

    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const compSlice = buf.subarray(dataStart, dataStart + compLen);
    const raw = method === 8 ? zlib.inflateRawSync(compSlice) : compSlice;
    if (raw.length !== uncompLen || crc32(raw) !== crcExpected) {
      throw new Error(`ZIP integrity check failed for ${name}`);
    }
    names.push(name);
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return names;
}

function verifyZipExternally(zipOut, expectedFiles, errors) {
  let extVerified = false;
  for (const pyCmd of ['python3', 'python']) {
    const pyRes = spawnSync(
      pyCmd,
      ['-c', 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print("|".join(z.namelist()))', zipOut],
      { encoding: 'utf8' }
    );
    if (pyRes.status === 0) {
      if (pyRes.stdout.trim() !== expectedFiles.join('|')) {
        errors.push(`External python zipfile namelist mismatch for ${path.basename(zipOut)}: ${pyRes.stdout.trim()}`);
      }
      extVerified = true;
      break;
    }
  }
  if (!extVerified) {
    const tarRes = spawnSync('tar', ['-tf', zipOut], { encoding: 'utf8' });
    if (tarRes.status === 0) {
      const listed = tarRes.stdout.trim().split(/\r?\n/).map(s => s.trim());
      if (JSON.stringify(listed) !== JSON.stringify(expectedFiles)) {
        errors.push(`External tar -tf namelist mismatch for ${path.basename(zipOut)}: ${listed.join(',')}`);
      }
      extVerified = true;
    }
  }
  if (!extVerified) {
    const unzipRes = spawnSync('unzip', ['-t', zipOut], { encoding: 'utf8' });
    if (unzipRes.status === 0) extVerified = true;
  }
  if (!extVerified) {
    errors.push('No external ZIP verifier available (python3/python/tar/unzip)');
  }
}

function buildFirefoxManifest(manifest, geckoId, gumroadReady) {
  return {
    ...manifest,
    browser_specific_settings: {
      gecko: {
        id: geckoId,
        strict_min_version: FIREFOX_MIN_VERSION,
        data_collection_permissions: {
          required: ['none'],
          ...(gumroadReady ? { optional: ['authenticationInfo'] } : {}),
        },
      },
    },
  };
}

function inspectPng(filePath) {
  if (!fs.existsSync(filePath)) return { exists: false };
  const buf = fs.readFileSync(filePath);
  if (buf.length < 26 || buf.readUInt32BE(0) !== 0x89504e47) return { exists: true, valid: false };
  return {
    exists: true,
    valid: true,
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bitDepth: buf[24],
    colorType: buf[25], // 2 = 24-bit RGB (no alpha), 6 = RGBA
  };
}

function updateGumroadConfig(extSlug, productId, permalink) {
  if (!/^[A-Za-z0-9_-]{8,}={0,2}$/.test(productId)) {
    throw new Error('Invalid Gumroad internal product_id');
  }
  if (permalink !== undefined && !/^[A-Za-z0-9_-]+$/.test(permalink)) {
    throw new Error('Invalid Gumroad permalink');
  }
  const popupPath = path.join(ROOT, extSlug, 'popup.js');
  let src = fs.readFileSync(popupPath, 'utf8');
  const productIdDecl = /const\s+GUMROAD_PRODUCT_ID\s*=\s*['"][^'"]*['"];/;
  if (!productIdDecl.test(src)) {
    throw new Error(`Could not find GUMROAD_PRODUCT_ID constant in ${extSlug}/popup.js`);
  }
  src = src.replace(productIdDecl, `const GUMROAD_PRODUCT_ID = '${productId}';`);
  if (permalink) {
    const checkoutDecl = /const\s+CHECKOUT_URL\s*=\s*['"][^'"]*['"];/;
    if (!checkoutDecl.test(src)) {
      throw new Error(`Could not find CHECKOUT_URL constant in ${extSlug}/popup.js`);
    }
    src = src.replace(
      checkoutDecl,
      `const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/${permalink}?wanted=true';`
    );
  }
  fs.writeFileSync(popupPath, src, 'utf8');
  console.log(`[UPDATED] ${extSlug}/popup.js -> GUMROAD_PRODUCT_ID='${productId}'${permalink ? `, permalink='${permalink}'` : ''}`);
}

function writeAndVerifyArchive(outPath, entries, expectedNames, errors) {
  const zipBuf = buildZipBuffer(entries);
  const verifiedNames = readZipEntryNames(zipBuf);
  if (JSON.stringify(verifiedNames) !== JSON.stringify(expectedNames)) {
    errors.push(`ZIP entry mismatch (${path.basename(outPath)}): ${verifiedNames.join(',')}`);
    return 0;
  }
  fs.writeFileSync(outPath, zipBuf);
  verifyZipExternally(outPath, expectedNames, errors);
  return zipBuf.length;
}

function auditAndPackage(extCfg, { checkOnly = false, target = 'all' } = {}) {
  const { slug, engine, mode, geckoId } = extCfg;
  const dir = path.join(ROOT, slug);
  const errors = [];
  const warnings = [];

  // 1. Manifest checks (Chromium + Mozilla AMO rules)
  const manifestPath = path.join(dir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.manifest_version !== 3) errors.push('manifest_version must be 3');
  if (!manifest.name || manifest.name.length < 2 || manifest.name.length > 45) {
    errors.push(`name length ${manifest.name?.length} must be 2..45 chars for Mozilla AMO compatibility`);
  }
  if (!manifest.description || manifest.description.length > 132) {
    errors.push(`description length ${manifest.description?.length} exceeds 132 chars`);
  }
  if (manifest.host_permissions?.length) errors.push('production manifest must NOT have host_permissions');
  if (manifest.background) errors.push('production manifest must NOT have background service_worker');
  if ((manifest.permissions || []).includes('tabs')) errors.push('production manifest must NOT request tabs permission');
  if (manifest.browser_specific_settings) {
    errors.push('source manifest.json must stay Chromium-clean; Firefox gecko settings are injected into <slug>-firefox.zip');
  }
  if (!GECKO_ID_RE.test(geckoId) || geckoId.length > 80) {
    errors.push(`Invalid Firefox gecko.id: ${geckoId}`);
  }

  // 2. JS syntax + clean staging marker + Firefox popup compatibility check
  for (const jsFile of ['popup.js', engine]) {
    const full = path.join(dir, jsFile);
    const code = fs.readFileSync(full, 'utf8');
    if (code.includes('INJECTED ONLY IN TEMP STAGED COPY')) {
      errors.push(`${jsFile} contains E2E staging injection marker!`);
    }
    try {
      new vm.Script(code, { filename: `${slug}/${jsFile}` });
    } catch (err) {
      errors.push(`Syntax error in ${jsFile}: ${err.message}`);
    }
  }

  // 3. Gumroad & Firefox download/storage readiness check
  const popupCode = fs.readFileSync(path.join(dir, 'popup.js'), 'utf8');
  const pid = (popupCode.match(/GUMROAD_PRODUCT_ID\s*=\s*['"]([^'"]*)['"]/) || [])[1] ?? '';
  const checkout = (popupCode.match(/CHECKOUT_URL\s*=\s*['"]([^'"]*)['"]/) || [])[1] ?? '';
  if (!checkout.endsWith('?wanted=true')) {
    errors.push(`CHECKOUT_URL must end with ?wanted=true (got ${checkout})`);
  }
  if (/^\s*URL\.revokeObjectURL\(/m.test(popupCode)) {
    errors.push('popup.js calls synchronous URL.revokeObjectURL(); use setTimeout(() => URL.revokeObjectURL(url), 1000) for Firefox');
  }
  if (/\blocalStorage\.(getItem|setItem)\(/.test(popupCode.replace(/function safeLocal[\s\S]*?\n\}/g, ''))) {
    errors.push('popup.js accesses localStorage directly outside safeLocalGet/safeLocalSet wrapper');
  }
  if (!popupCode.includes('return localStorage.getItem(key);') || !popupCode.includes('localStorage.setItem(key, val);')) {
    errors.push('popup.js missing working safeLocalGet/safeLocalSet localStorage implementation');
  }
  if (!pid) {
    warnings.push('GUMROAD_PRODUCT_ID is empty (FREE-only until Gumroad product is created & set via --set-gumroad)');
  } else if (!/browser\.permissions\.request\(\{\s*data_collection:\s*\['authenticationInfo'\]/.test(popupCode)) {
    // The Firefox package declares this as an optional data collection permission (see buildFirefoxManifest),
    // so the popup must ask for it before any license key leaves the browser (Mozilla AMO policy).
    errors.push("popup.js must call browser.permissions.request({ data_collection: ['authenticationInfo'] }) before license verification");
  }

  // 4. Package icons & Store PNG assets
  const iconSpecs = [
    ['icon16.png', 16, 16],
    ['icon48.png', 48, 48],
    ['icon128.png', 128, 128],
  ];
  for (const [f, w, h] of iconSpecs) {
    const info = inspectPng(path.join(dir, f));
    if (!info.valid || info.width !== w || info.height !== h) {
      errors.push(`${f} invalid dimensions (${info.width}x${info.height}, expected ${w}x${h})`);
    }
  }

  const storeRgbSpecs = [
    ['img/store_screenshot_1_1280x800.png', 1280, 800, true],
    ['img/store_screenshot_2_1280x800.png', 1280, 800, true],
    ['img/small_promo_440x280.png', 440, 280, true],
    ['img/marquee_promo_1400x560.png', 1400, 560, true],
    ['img/gumroad_cover_1280x720.png', 1280, 720, false],
    ['img/gumroad_thumbnail_800x800.png', 800, 800, false],
    ['img/store_icon_128x128.png', 128, 128, false],
  ];
  for (const [rel, w, h, mustBeRgbNoAlpha] of storeRgbSpecs) {
    const info = inspectPng(path.join(dir, rel));
    if (!info.valid || info.width !== w || info.height !== h) {
      errors.push(`${rel} invalid (${info.width}x${info.height}, expected ${w}x${h})`);
    } else if (mustBeRgbNoAlpha && info.colorType !== 2) {
      errors.push(`${rel} must be 24-bit RGB without alpha (colorType=2), got colorType=${info.colorType}`);
    }
  }

  // 5. Store-facing trademark hygiene check (manifest.json + popup.html + popup.js I18N + README.md)
  for (const storeFacingFile of ['manifest.json', 'popup.html', 'popup.js', 'README.md']) {
    const fullStorePath = path.join(dir, storeFacingFile);
    if (!fs.existsSync(fullStorePath)) {
      errors.push(`${storeFacingFile} missing`);
      continue;
    }
    const text = fs.readFileSync(fullStorePath, 'utf8');
    const brandHits = Array.from(new Set(text.match(BANNED_STORE_BRANDS_RE) || []));
    if (brandHits.length > 0) {
      errors.push(`${storeFacingFile} contains CWS-risky third-party brand names: ${brandHits.join(', ')}`);
    }
  }

  // 6. Build deterministic 7-file root .zip packages (Chromium + Firefox AMO)
  const zipFiles = ['manifest.json', 'popup.html', 'popup.js', engine, 'icon16.png', 'icon48.png', 'icon128.png'];
  let chromiumZipRel = '(not built)';
  let chromiumZipBytes = 0;
  let firefoxZipRel = '(not built)';
  let firefoxZipBytes = 0;

  if (errors.length === 0 && !checkOnly) {
    const buildChromium = target === 'all' || target === 'chromium';
    const buildFirefox = target === 'all' || target === 'firefox';

    if (buildChromium) {
      const entries = zipFiles.map(f => ({
        name: f,
        data: fs.readFileSync(path.join(dir, f)),
      }));
      const zipOut = path.join(dir, `${slug}.zip`);
      chromiumZipBytes = writeAndVerifyArchive(zipOut, entries, zipFiles, errors);
      if (chromiumZipBytes > 0) chromiumZipRel = `${slug}/${slug}.zip`;
    }

    if (buildFirefox) {
      const ffManifestJson = JSON.stringify(buildFirefoxManifest(manifest, geckoId, Boolean(pid)), null, 2) + '\n';
      const ffEntries = zipFiles.map(f => ({
        name: f,
        data: f === 'manifest.json' ? Buffer.from(ffManifestJson, 'utf8') : fs.readFileSync(path.join(dir, f)),
      }));
      const ffZipOut = path.join(dir, `${slug}-firefox.zip`);
      firefoxZipBytes = writeAndVerifyArchive(ffZipOut, ffEntries, zipFiles, errors);
      if (firefoxZipBytes > 0) firefoxZipRel = `${slug}/${slug}-firefox.zip`;
    }
  }

  return {
    slug,
    version: manifest.version,
    mode,
    geckoId,
    gumroadReady: Boolean(pid),
    gumroadProductId: pid || '(empty)',
    zipPath: chromiumZipRel,
    zipBytes: chromiumZipBytes,
    firefoxZipPath: firefoxZipRel,
    firefoxZipBytes,
    errors,
    warnings,
  };
}

// --- CLI Entrypoint ---
function releaseOptions() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      'check-only': { type: 'boolean', default: false },
      'set-gumroad': { type: 'string' },
      permalink: { type: 'string' },
      target: { type: 'string', default: 'all' },
    },
  });
  const { target, permalink, 'check-only': checkOnly, 'set-gumroad': productId } = values;
  if (!['all', 'chromium', 'firefox'].includes(target)) {
    throw new Error(`Invalid --target value '${target}'. Expected: all | chromium | firefox`);
  }
  const unknownSlugs = positionals.filter(slug => !EXTENSIONS.some(ext => ext.slug === slug));
  if (unknownSlugs.length) throw new Error(`Unknown extension(s): ${unknownSlugs.join(', ')}`);
  const selected = positionals.length
    ? EXTENSIONS.filter(ext => positionals.includes(ext.slug))
    : EXTENSIONS;

  if (productId !== undefined) {
    if (checkOnly) throw new Error('--check-only cannot be combined with --set-gumroad');
    if (selected.length !== 1) throw new Error('--set-gumroad requires specifying exactly ONE extension slug.');
    updateGumroadConfig(selected[0].slug, productId, permalink);
  } else if (permalink !== undefined) {
    throw new Error('--permalink requires --set-gumroad');
  }
  return { selected, checkOnly, target };
}

const { selected, checkOnly, target } = (() => {
  try {
    return releaseOptions();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();

let anyError = false;
console.log(`=== auto-capital Store Release Readiness & Packaging (target: ${target}) ===`);
for (const cfg of selected) {
  const res = auditAndPackage(cfg, { checkOnly, target });
  const status = res.errors.length ? 'FAIL' : res.gumroadReady ? 'READY (PRO+STORE)' : 'READY (AWAITING GUMROAD ID)';
  const zipSummary = [
    res.zipBytes ? `${res.zipPath} (${res.zipBytes} B)` : null,
    res.firefoxZipBytes ? `${res.firefoxZipPath} (${res.firefoxZipBytes} B)` : null,
  ].filter(Boolean).join(' + ') || '(not built)';
  console.log(
    `[${status}] ${res.slug} v${res.version} (${res.mode}) | Gumroad ID: ${res.gumroadProductId} | ZIP: ${zipSummary}`
  );
  for (const w of res.warnings) console.log(`   WARN: ${w}`);
  for (const err of res.errors) {
    anyError = true;
    console.error(`   ERROR: ${err}`);
  }
}

if (anyError) process.exit(1);
