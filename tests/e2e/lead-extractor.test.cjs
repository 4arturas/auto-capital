const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { chromium } = require('playwright');

const extension = path.join(__dirname, '..', '..', 'lead-extractor');
const verifyUrl = 'https://api.gumroad.com/v2/licenses/verify';
const header = ['Type', 'Contact', 'Name / Context', 'Domain / Platform', 'Source Title', 'Source URL'];
let browser;
let engine;

before(async () => {
  engine = await fs.readFile(path.join(extension, 'lead-engine.js'), 'utf8');
  try {
    browser = await chromium.launch({ channel: 'msedge' });
  } catch {
    browser = await chromium.launch({ channel: 'chromium' });
  }
});
after(async () => browser?.close());

async function fixture(t) {
  const context = await browser.newContext({ locale: 'en-US' });
  t.after(() => context.close());
  await context.route('**/*', route => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(3000);
  return page;
}

async function scrape(t, html) {
  const page = await fixture(t);
  await page.route('https://leads.test/contact', route => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: '<!doctype html>' + html,
  }));
  await page.goto('https://leads.test/contact');
  return page.evaluate(engine);
}

async function popup(t, leads, { store = {}, blocked = false, installType = 'normal' } = {}) {
  const page = await fixture(t);
  for (const file of ['popup.html', 'popup.js']) {
    await page.route(`https://leads.test/${file}`, route => route.fulfill({ path: path.join(extension, file) }));
  }
  await page.addInitScript(({ leads, store, blocked, installType }) => {
    chrome.management = { getSelf: async () => ({ installType }) };
    chrome.tabs = { query: async () => [{ id: 1 }] };
    chrome.scripting = { executeScript: async () => {
      if (blocked) throw new Error('Protected tab');
      return [{ result: { leads } }];
    } };
    chrome.storage = { local: {
      get: async () => JSON.parse(sessionStorage.getItem('fixture-store')) || store,
      set: async items => {
        if (window.rejectWrite) throw new Error('Storage unavailable');
        sessionStorage.setItem('fixture-store', JSON.stringify({ ...await chrome.storage.local.get(), ...items }));
      },
      remove: async key => {
        if (window.rejectWrite) throw new Error('Storage unavailable');
        const stored = await chrome.storage.local.get();
        delete stored[key];
        sessionStorage.setItem('fixture-store', JSON.stringify(stored));
      },
    } };
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => {
      if (window.rejectCopy) throw new Error('Clipboard unavailable');
      window.copiedText = text;
    } } });
  }, { leads, store, blocked, installType });
  await page.goto('https://leads.test/popup.html');
  await page.waitForFunction(() => /^\d+$/.test(document.getElementById('lead-count').textContent));
  return page;
}

function row(contact, type = 'Email', context = '') {
  return [type, contact, context, 'leads.test', 'Contacts', 'https://leads.test/contact'];
}

async function downloadCsv(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#btn-csv').click()]);
  return fs.readFile(await download.path(), 'utf8');
}

test('scans visible contact text and links without joining separate blocks or reading hidden data', async t => {
  const result = await scrape(t, `
    <style>.inactive { display: none; }</style>
    <article><h2 hidden>Private heading</h2><h2>Sales</h2><a href="mailto:sales@leads.test">Email</a></article>
    <div>Page prefix</div><div>info@leads.<b>test</b></div><div>Following text</div>
    <div>Bookings [at] leads [dot] test</div>
    <div class="inactive">private@leads.test <a href="mailto:hidden@leads.test">Hidden</a></div>
    <div style="opacity:0">invisible@leads.test</div>
    <div style="visibility:hidden">hidden-parent@leads.test
      <span style="visibility:visible">public@leads.test</span></div>
    <details><summary>More</summary><p>closed@leads.test <a href="mailto:closed-link@leads.test">Closed</a></p></details>
    <pre>sample@leads.test</pre>`);
  assert.deepEqual(result.leads.map(r => [r[1], r[2]]), [
    ['sales@leads.test', 'Sales'], ['info@leads.test', ''], ['bookings@leads.test', ''], ['public@leads.test', ''],
  ]);
});

test('extracts encoded email recipients, full phone numbers and canonical profile links', async t => {
  const result = await scrape(t, `
    <a href="mailto:hello%2Bdesk%40leads.test,press@leads.test?subject=Hello">Mail</a>
    <a href="tel:+1-202-555-0148;ext=92">US</a>
    <a href="tel:+44-20-2555-0148">UK</a>
    <a href="tel:+12025550148">Same US</a>
    <a href="https://api.whatsapp.com/send?text=Hello&amp;phone=%2B33698765432">WhatsApp</a>
    <a href="https://www.youtube.com/@lead-desk/videos">Videos</a>
    <a href="https://youtube.com/@lead-desk">Channel</a>`);
  assert.deepEqual(result.leads.map(r => r.slice(0, 2)), [
    ['Email', 'hello+desk@leads.test'],
    ['Email', 'press@leads.test'],
    ['Phone', '+1-202-555-0148'],
    ['Phone', '+44-20-2555-0148'],
    ['Phone', '+33698765432'],
    ['Social', 'https://youtube.com/@lead-desk'],
  ]);
  assert.deepEqual(result.counts, { emails: 2, phones: 3, socials: 1, total: 6 });
});

test('extracts full multi-group international phone numbers without truncating or absorbing trailing prose', async t => {
  const result = await scrape(t, `
    <div>UK desk: +44 20 7946 0958</div>
    <div>LT landline: +370 5 212 3456 - 24/7 support</div>
    <div>FR office: +33 1 42 68 53 00. 2026 copyright</div>
    <div>DE support: +49 (0) 30 123456-0</div>
  `);
  assert.deepEqual(
    result.leads.filter(r => r[0] === 'Phone').map(r => r[1]),
    ['+44 20 7946 0958', '+370 5 212 3456', '+33 1 42 68 53 00', '+49 (0) 30 123456-0']
  );
});

test('keeps spreadsheet cells as text and preserves CSV quoting and TSV column structure', async t => {
  const page = await popup(t, [row('+12025550148', 'Phone', '  @Reception'), row('mail@leads.test', 'Email', '"Sales,\tteam"')]);
  assert.equal(await downloadCsv(page), '\uFEFF' + header.join(',') + '\r\n' +
    "Phone,'+12025550148,'  @Reception,leads.test,Contacts,https://leads.test/contact\r\n" +
    'Email,mail@leads.test,"""Sales,\tteam""",leads.test,Contacts,https://leads.test/contact');
  await page.locator('#btn-copy').click();
  await page.waitForFunction(() => window.copiedText);
  assert.equal(await page.evaluate(() => window.copiedText), header.join('\t') + '\n' +
    "Phone\t'+12025550148\t'  @Reception\tleads.test\tContacts\thttps://leads.test/contact\n" +
    'Email\tmail@leads.test\t\'"Sales, team"\tleads.test\tContacts\thttps://leads.test/contact');
});

test('keeps the free limit at 15 data rows and filters before exporting', async t => {
  const emails = Array.from({ length: 16 }, (_, i) => row(`email${i}@leads.test`));
  const phone = row('202-555-0148', 'Phone');
  const page = await popup(t, [...emails, phone]);
  assert.equal(await page.locator('#lead-count').textContent(), '15');
  assert.equal(await page.locator('#lead-total').textContent(), '/ 17');
  assert.equal(await downloadCsv(page), '\uFEFF' + [header, ...emails.slice(0, 15)].map(r => r.join(',')).join('\r\n'));
  await page.locator('#filter-phone').click();
  assert.equal(await page.locator('#lead-count').textContent(), '1');
  assert(!(await page.locator('#limit-banner').isVisible()));
  await page.locator('#btn-copy').click();
  await page.waitForFunction(() => window.copiedText);
  assert.equal(await page.evaluate(() => window.copiedText), [header, phone].map(r => r.join('\t')).join('\n'));
});

test('does not activate PRO when license verification is unavailable or unconfirmed', async t => {
  const page = await popup(t, []);
  const responses = [
    null,
    { status: 503, body: 'Unavailable' },
    { json: { success: true } },
    { status: 404, json: { success: false } },
    { json: { success: true, purchase: { refunded: true } } },
    { json: { success: true, purchase: { chargebacked: true } } },
    { json: { success: true, purchase: { refunded: false, chargebacked: false } } },
  ];
  let requests = 0;
  await page.route(verifyUrl, async route => {
    const response = responses[requests++];
    if (response === null) await route.abort();
    else await route.fulfill(response);
  });
  await page.locator('#btn-pro').click();
  const input = page.locator('#pro-input');
  await input.fill('fixture-not-a-license');
  for (const status of [
    'Could not verify the license. Try again.',
    'Could not verify the license. Try again.',
    'Invalid license key',
    'Invalid license key',
    'Invalid license key',
    'Invalid license key',
    '✓ PRO Unlocked (Unlimited + Multi-Page)',
  ]) {
    await input.press('Enter');
    await page.waitForFunction(() => !document.getElementById('btn-verify').disabled);
    assert.equal(await page.locator('#pro-status').textContent(), status);
  }
  assert.equal(requests, responses.length);
  assert(await page.locator('#pro-pill').isVisible());
  await page.reload();
  await page.locator('#pro-pill').waitFor();
});

test('opens the upgrade from the keyboard and only submits one license request at a time', async t => {
  const page = await popup(t, Array.from({ length: 16 }, (_, i) => row(`email${i}@leads.test`)));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let requests = 0;
  await page.route(verifyUrl, async route => {
    requests++;
    await gate;
    await route.fulfill({ json: { success: true, purchase: { refunded: false, chargebacked: false } } });
  });
  const banner = page.getByRole('button', { name: /PRO/ }).filter({ hasText: '+1' });
  const input = page.getByRole('textbox', { name: 'License key' });
  try {
    await banner.press('Enter');
    assert(await input.evaluate(el => el === document.activeElement));
    await input.fill(' Fixture-key ');
    const [request] = await Promise.all([page.waitForRequest(verifyUrl), input.press('Enter')]);
    const body = new URLSearchParams(request.postData());
    assert.equal(request.method(), 'POST');
    assert.deepEqual([...body.keys()].sort(), ['increment_uses_count', 'license_key', 'product_id']);
    assert.equal(body.get('license_key'), 'Fixture-key');
    assert.equal(body.get('increment_uses_count'), 'true');
    await input.press('Enter');
    assert(await page.getByRole('button', { name: 'Verify license' }).isDisabled());
  } finally {
    release();
  }
  await page.locator('#pro-pill').waitFor();
  assert.equal(requests, 1);
  assert.equal(await page.locator('#lead-count').textContent(), '16');
  assert(!(await input.isVisible()));
});

test('deduplicates equivalent phone formatting across pages and reports failed writes without losing the list', async t => {
  const saved = row('+1 (202) 555-0148', 'Phone');
  const page = await popup(t, [row('+12025550148', 'Phone'), row('desk@leads.test')], {
    store: { lead_extractor_pro: true, lead_extractor_saved: [saved] },
  });
  assert.equal(await page.locator('#lead-count').textContent(), '2');
  await page.evaluate(() => { window.rejectWrite = true; });
  await page.locator('#btn-append').click();
  await page.getByText('Could not update the saved list. Try again.').waitFor();
  assert.equal(await page.locator('#append-label').textContent(), '+ Save to List (1)');
  await page.evaluate(() => { window.rejectWrite = false; });
  await page.locator('#btn-append').click();
  await page.getByText('+ Save to List (2)').waitFor();
  await page.reload();
  await page.getByText('+ Save to List (2)').waitFor();
  await page.evaluate(() => { window.rejectWrite = true; });
  await page.locator('#btn-clear').click();
  await page.getByText('Could not update the saved list. Try again.').waitFor();
  assert.equal(await page.locator('#append-label').textContent(), '+ Save to List (2)');
  await page.evaluate(() => { window.rejectWrite = false; });
  await page.locator('#btn-clear').click();
  await page.getByText('+ Save to List (0)').waitFor();
});

test('recovers from clipboard errors and disables exports on protected tabs', async t => {
  const blocked = await popup(t, [row('desk@leads.test')], { blocked: true });
  assert(await blocked.locator('#btn-copy').isDisabled());
  assert(await blocked.locator('#btn-csv').isDisabled());
  const page = await popup(t, [row('desk@leads.test')]);
  await page.evaluate(() => { window.rejectCopy = true; });
  await page.locator('#btn-copy').click();
  await page.getByText('Could not copy to clipboard.').waitFor();
  await page.evaluate(() => { window.rejectCopy = false; });
  await page.locator('#btn-copy').click();
  await page.waitForFunction(() => window.copiedText);
  assert(!(await page.getByText('Could not copy to clipboard.').isVisible()));
});
