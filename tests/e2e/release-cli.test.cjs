const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');

const root = path.resolve(__dirname, '../..');

test('rejects invalid release arguments before auditing or modifying files', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-capital-release-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  fs.mkdirSync(path.join(tmp, 'scripts'));
  fs.mkdirSync(path.join(tmp, 'catalog-exporter'));
  const script = path.join(tmp, 'scripts', 'release-prep.mjs');
  fs.copyFileSync(path.join(root, 'scripts', 'release-prep.mjs'), script);
  const popup = path.join(tmp, 'catalog-exporter', 'popup.js');
  const source = "const GUMROAD_PRODUCT_ID = 'original-id==';\nconst CHECKOUT_URL = 'https://example.test/l/original?wanted=true';\n";
  fs.writeFileSync(popup, source);

  const cases = [
    [['--check-ony'], /Unknown option.*--check-ony/],
    [['--check-only', 'catalog-exporter', 'catalog-exporte'], /Unknown extension.*catalog-exporte/],
    [['catalog-exporter', '--target', '--check-only'], /--target.*argument/],
    [['catalog-exporter', '--permalink', 'updated'], /--permalink requires --set-gumroad/],
    [['catalog-exporter', '--check-only', '--set-gumroad', 'updated-id=='], /--check-only cannot be combined with --set-gumroad/],
    [['catalog-exporter', '--set-gumroad', 'invalid id=='], /Invalid Gumroad internal product_id/],
    [['catalog-exporter', '--set-gumroad', 'updated-id==', '--permalink', 'other/product'], /Invalid Gumroad permalink/],
  ];

  for (const [args, error] of cases) {
    const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 1, args.join(' '));
    assert.equal(fs.readFileSync(popup, 'utf8'), source, args.join(' '));
    assert.match(result.stderr, error);
    assert.equal(result.stdout, '');
  }
});
