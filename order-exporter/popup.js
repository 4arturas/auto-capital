const FREE_ORDER_LIMIT = 15;
// Replace <permalink> and <internal_gumroad_product_id> right after creating the Gumroad product (see PUBLISH_GUIDE.md)
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/order-exporter-pro?wanted=true';
const GUMROAD_PRODUCT_ID = '7CFbGQB_lHEadDKx9zBZyQ==';
const LICENSE_SCOPE = GUMROAD_PRODUCT_ID || 'development';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];

const CSV_HEADER = [
  'Order Date',
  'Order / Invoice ID',
  'Merchant',
  'Items / Description',
  'Subtotal',
  'Tax / VAT',
  'Shipping',
  'Total Amount',
  'Currency',
  'Status',
  'Invoice URL',
  'Source Page'
];

// Keep monetary columns intact while neutralising spreadsheet formula triggers.
const NUMERIC_COLS = new Set([4, 5, 6, 7]);
const SAFE_NUMERIC_RE = /^-?\d+(?:\.\d+)?%?$/;
const FORMULA_TRIGGER_RE = /^[\s\u0000-\u001f]*[=+\-@]/;

const I18N = {
  en: {
    all: 'ALL',
    ordsDesc: 'Filter by Paid, Refunded, or Invoice Link',
    csvDesc: 'Download orders & VAT ledger as UTF-8 CSV',
    copyDesc: 'Copy for Excel / bookkeeping (Ctrl+V)',
    appendDesc: 'PRO: Merge orders across pages & vendors',
    appendBtn: '+ Save Orders',
    appendProBtn: '🔒 + Multi-Page Ledger',
    ledgerError: 'Could not update the saved ledger. Try again.',
    copyError: 'Could not copy orders to clipboard. Try again.',
    verifyError: 'Could not verify license. Check connection and try again.',
    freeLimit: 'Free limit: 15 orders / export',
    proActive: '✓ PRO Unlocked (Unlimited + Ledger)',
    invalidKey: 'Invalid license key',
    buyBtn: '🔓 Unlock Unlimited — €9.99',
  },
  lt: {
    all: 'VISI',
    ordsDesc: 'Filtruoti: Apmokėta, Grąžinta ar Sąskaita',
    csvDesc: 'Atsisiųsti užsakymus ir PVM CSV formatu',
    copyDesc: 'Kopijuoti buhalterijai / Excel (Ctrl+V)',
    appendDesc: 'PRO: Kaupti iš kelių puslapių ir tiekėjų',
    appendBtn: '+ Į žurnalą',
    appendProBtn: '🔒 + Kelių psl. žurnalas',
    ledgerError: 'Nepavyko atnaujinti žurnalo. Bandykite dar kartą.',
    copyError: 'Nepavyko nukopijuoti į iškarpinę. Bandykite dar kartą.',
    verifyError: 'Nepavyko patvirtinti licencijos. Bandykite dar kartą.',
    freeLimit: 'Nemokamai: iki 15 užsakymų',
    proActive: '✓ PRO aktyvuotas (Neribota + Žurnalas)',
    invalidKey: 'Neteisingas licencijos raktas',
    buyBtn: '🔓 Atrakinti neribotai — €9.99',
  },
  de: {
    all: 'ALLE',
    ordsDesc: 'Filtern: Bezahlt, Erstattet oder PDF-Link',
    csvDesc: 'Bestellungen & MwSt als CSV herunterladen',
    copyDesc: 'Für Excel / Buchhaltung kopieren (Strg+V)',
    appendDesc: 'PRO: Über Seiten & Händler sammeln',
    appendBtn: '+ Zum Journal',
    appendProBtn: '🔒 + Mehrseiten-Journal',
    ledgerError: 'Journal konnte nicht aktualisiert werden. Bitte erneut versuchen.',
    copyError: 'Kopieren fehlgeschlagen. Bitte erneut versuchen.',
    verifyError: 'Lizenzprüfung fehlgeschlagen. Bitte erneut versuchen.',
    freeLimit: 'Gratis-Limit: 15 Bestellungen',
    proActive: '✓ PRO Aktiviert (Unbegrenzt)',
    invalidKey: 'Ungültiger Lizenzschlüssel',
    buyBtn: '🔓 Unbegrenzt freischalten — €9.99',
  },
  es: {
    all: 'TODO',
    ordsDesc: 'Filtrar: Pagado, Reembolsado o Factura PDF',
    csvDesc: 'Descargar pedidos e IVA en archivo CSV',
    copyDesc: 'Copiar para Excel / contabilidad (Ctrl+V)',
    appendDesc: 'PRO: Unir pedidos de varias páginas',
    appendBtn: '+ Al libro',
    appendProBtn: '🔒 + Libro multipágina',
    ledgerError: 'No se pudo actualizar el libro. Inténtalo de nuevo.',
    copyError: 'No se pudo copiar al portapapeles. Inténtalo de nuevo.',
    verifyError: 'No se pudo verificar la licencia. Inténtalo de nuevo.',
    freeLimit: 'Límite gratis: 15 pedidos',
    proActive: '✓ PRO Activado (Ilimitado)',
    invalidKey: 'Clave no válida',
    buyBtn: '🔓 Desbloquear ilimitado — €9.99',
  },
  fr: {
    all: 'TOUS',
    ordsDesc: 'Filtrer : Payé, Remboursé ou Facture PDF',
    csvDesc: 'Télécharger commandes et TVA en CSV',
    copyDesc: 'Copier pour Excel / comptabilité (Ctrl+V)',
    appendDesc: 'PRO : Cumuler sur plusieurs pages',
    appendBtn: '+ Au journal',
    appendProBtn: '🔒 + Journal multi-pages',
    ledgerError: 'Impossible de mettre à jour le journal. Réessayez.',
    copyError: 'Impossible de copier dans le presse-papiers. Réessayez.',
    verifyError: 'Impossible de vérifier la licence. Réessayez.',
    freeLimit: 'Limite gratuite : 15 commandes',
    proActive: '✓ PRO Activé (Illimité)',
    invalidKey: 'Clé invalide',
    buyBtn: '🔓 Débloquer illimité — €9.99',
  },
  pl: {
    all: 'WSZ.',
    ordsDesc: 'Filtruj: Opłacone, Zwrot lub Faktura PDF',
    csvDesc: 'Pobierz zamówienia i VAT jako plik CSV',
    copyDesc: 'Kopiuj do Excel / księgowości (Ctrl+V)',
    appendDesc: 'PRO: Zbieraj zamówienia z wielu stron',
    appendBtn: '+ Do rejestru',
    appendProBtn: '🔒 + Rejestr wielostronny',
    ledgerError: 'Nie udało się zaktualizować rejestru. Spróbuj ponownie.',
    copyError: 'Nie udało się skopiować do schowka. Spróbuj ponownie.',
    verifyError: 'Nie udało się zweryfikować licencji. Spróbuj ponownie.',
    freeLimit: 'Limit darmowy: 15 zamówień',
    proActive: '✓ PRO Aktywne (Bez limitu)',
    invalidKey: 'Nieprawidłowy klucz',
    buyBtn: '🔓 Odblokuj bez limitu — €9.99',
  },
};

const COPY_SVG = `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`;
const CHECK_SVG = `<polyline points="20 6 9 17 4 12"/>`;

const langCode = (navigator.language || 'en').slice(0, 2).toLowerCase();
const t = I18N[langCode] || I18N.en;

const ordCountEl = document.getElementById('ord-count');
const ordTotalEl = document.getElementById('ord-total');
const cntPaidEl = document.getElementById('cnt-paid');
const cntRefEl = document.getElementById('cnt-ref');
const cntPdfEl = document.getElementById('cnt-pdf');
const filterAllBtn = document.getElementById('filter-all');
const filterBtns = Array.from(document.querySelectorAll('.pill-btn'));
const limitBannerEl = document.getElementById('limit-banner');
const limitTextEl = document.getElementById('limit-text');
const btnCsv = document.getElementById('btn-csv');
const btnCopy = document.getElementById('btn-copy');
const btnAppend = document.getElementById('btn-append');
const appendLabel = document.getElementById('append-label');
const btnClear = document.getElementById('btn-clear');
const ledgerStatus = document.getElementById('ledger-status');
const btnHelp = document.getElementById('btn-help');
const btnPro = document.getElementById('btn-pro');
const proPill = document.getElementById('pro-pill');
const proPanel = document.getElementById('pro-panel');
const proInput = document.getElementById('pro-input');
const btnVerify = document.getElementById('btn-verify');
const btnBuy = document.getElementById('btn-buy');
const proStatus = document.getElementById('pro-status');
const helpPanel = document.getElementById('help-panel');
const copyIcon = document.getElementById('copy-icon');

filterAllBtn.textContent = t.all;
document.getElementById('help-ords').textContent = t.ordsDesc;
document.getElementById('help-csv').textContent = t.csvDesc;
document.getElementById('help-copy').textContent = t.copyDesc;
document.getElementById('help-append').textContent = t.appendDesc;
btnBuy.href = CHECKOUT_URL;
btnBuy.textContent = t.buyBtn;

function safeLocalGet(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}
function safeLocalSet(key, val) {
  try { localStorage.setItem(key, val); } catch (_) {}
}
let isPro = false;
let helpOpen = safeLocalGet('order_exporter_help') === '1';
let proOpen = false;
let activeFilter = 'all';
let pageOrders = [];
let savedOrders = [];
let ledgerReady = false;
let ledgerBusy = false;

function matchesFilter(row, filter) {
  if (filter === 'all') return true;
  const status = row[10];
  const invUrl = String(row[11] || '').trim();
  if (filter === 'Pdf') return Boolean(invUrl);
  if (filter === 'Ref') return status === 'Refunded' || status === 'Cancelled' || status === 'Returned';
  if (filter === 'Paid') return status === 'Paid' || status === 'Delivered';
  return true;
}

function mergeUniqueOrders(listA, listB) {
  const map = new Map();
  for (const row of [...listA, ...listB]) {
    const key = JSON.stringify([3, 2, 1, 8, 9].map(i => String(row[i] ?? '').toLowerCase()));
    if (!map.has(key)) map.set(key, row);
  }
  return Array.from(map.values());
}

function getSourcePool() {
  if (isPro && savedOrders.length > 0) {
    return mergeUniqueOrders(savedOrders, pageOrders);
  }
  return pageOrders;
}

function getFilteredOrders(pool = getSourcePool()) {
  return pool.filter(r => matchesFilter(r, activeFilter));
}

function updateUIState() {
  proPill.classList.toggle('visible', isPro);
  btnBuy.style.display = !isPro && GUMROAD_PRODUCT_ID ? 'flex' : 'none';
  proStatus.textContent = isPro ? t.proActive : t.freeLimit;
  proStatus.style.color = isPro ? '#10b981' : '#94a3b8';

  const pool = getSourcePool();
  cntPaidEl.textContent = String(pool.filter(r => matchesFilter(r, 'Paid')).length);
  cntRefEl.textContent = String(pool.filter(r => matchesFilter(r, 'Ref')).length);
  cntPdfEl.textContent = String(pool.filter(r => matchesFilter(r, 'Pdf')).length);
  btnAppend.disabled = isPro && (!ledgerReady || ledgerBusy || !pageOrders.length);
  btnClear.disabled = !ledgerReady || ledgerBusy;

  if (isPro) {
    btnAppend.classList.remove('pro-locked');
    appendLabel.textContent = `${t.appendBtn} (${savedOrders.length})`;
    btnClear.classList.toggle('visible', savedOrders.length > 0);
  } else {
    btnAppend.classList.add('pro-locked');
    appendLabel.textContent = t.appendProBtn;
    btnClear.classList.remove('visible');
  }

  const filtered = getFilteredOrders(pool);
  const totalFiltered = filtered.length;

  if (totalFiltered === 0) {
    ordCountEl.textContent = '0';
    ordTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
    btnCsv.disabled = true;
    btnCopy.disabled = true;
    return;
  }

  btnCsv.disabled = false;
  btnCopy.disabled = false;

  if (!isPro && totalFiltered > FREE_ORDER_LIMIT) {
    ordCountEl.textContent = String(FREE_ORDER_LIMIT);
    ordTotalEl.textContent = `/ ${totalFiltered}`;
    const lockedCount = totalFiltered - FREE_ORDER_LIMIT;
    limitTextEl.textContent = `🔒 +${lockedCount}`;
    limitBannerEl.classList.add('visible');
  } else {
    ordCountEl.textContent = String(totalFiltered);
    ordTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
  }
}

function getExportRows() {
  const filtered = getFilteredOrders();
  const sliced = !isPro && filtered.length > FREE_ORDER_LIMIT
    ? filtered.slice(0, FREE_ORDER_LIMIT)
    : filtered;
  const cleanRows = sliced.map(r => r.slice(1));
  return [CSV_HEADER, ...cleanRows];
}

function syncPanels() {
  helpPanel.classList.toggle('visible', helpOpen);
  btnHelp.classList.toggle('active', helpOpen);
  proPanel.classList.toggle('visible', proOpen);
  btnPro.classList.toggle('active', proOpen);
}

syncPanels();

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter || 'all';
    filterBtns.forEach(b => b.classList.toggle('active', b === btn));
    updateUIState();
  });
});

btnHelp.addEventListener('click', () => {
  helpOpen = !helpOpen;
  if (helpOpen) proOpen = false;
  safeLocalSet('order_exporter_help', helpOpen ? '1' : '0');
  syncPanels();
});

btnPro.addEventListener('click', () => {
  proOpen = !proOpen;
  if (proOpen) helpOpen = false;
  syncPanels();
});

limitBannerEl.addEventListener('click', () => {
  proOpen = true;
  helpOpen = false;
  syncPanels();
  proInput.focus();
});

async function updateLedger(clear) {
  if (!isPro || !ledgerReady || ledgerBusy || (!clear && !pageOrders.length)) return;
  const next = clear ? [] : mergeUniqueOrders(savedOrders, pageOrders);
  ledgerBusy = true;
  ledgerStatus.textContent = '';
  updateUIState();
  try {
    if (clear) await chrome.storage.local.remove('order_exporter_saved');
    else await chrome.storage.local.set({ order_exporter_saved: next });
    savedOrders = next;
  } catch (_) {
    ledgerStatus.textContent = t.ledgerError;
  } finally {
    ledgerBusy = false;
    updateUIState();
  }
}

btnAppend.addEventListener('click', () => {
  if (!isPro) {
    proOpen = true;
    helpOpen = false;
    syncPanels();
    proInput.focus();
    return;
  }
  updateLedger(false);
});

btnClear.addEventListener('click', () => updateLedger(true));

async function isDevInstall() {
  try {
    return (await chrome.management?.getSelf?.())?.installType === 'development';
  } catch (_) {
    return false;
  }
}

async function verifyLicenseKey(key, isRevalidation = false) {
  const cleanKey = key.trim();
  if (!cleanKey) return { ok: false, error: t.invalidKey };
  if (MASTER_DEV_KEYS.includes(cleanKey.toUpperCase())) {
    return !GUMROAD_PRODUCT_ID || await isDevInstall() ? { ok: true } : { ok: false, error: t.invalidKey };
  }
  if (!GUMROAD_PRODUCT_ID) return { ok: false, error: t.invalidKey };

  let response;
  try {
    const gecko = globalThis.browser?.runtime?.getManifest?.()?.browser_specific_settings?.gecko;
    if (gecko && !await browser.permissions.request({ data_collection: ['authenticationInfo'] })) {
      return { ok: false, error: t.verifyError };
    }
    response = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        product_id: GUMROAD_PRODUCT_ID,
        license_key: cleanKey,
        increment_uses_count: isRevalidation ? 'false' : 'true',
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (_) {
    return { ok: false, error: t.verifyError };
  }

  if (response.status === 429 || response.status >= 500) {
    return { ok: false, error: t.verifyError };
  }
  if (!response.ok) return { ok: false, error: t.invalidKey };
  const json = await response.json().catch(() => null);
  if (!json) return { ok: false, error: t.verifyError };
  const purchase = json.purchase;
  const valid =
    json.success === true &&
    Boolean(purchase) &&
    typeof purchase === 'object' &&
    !Array.isArray(purchase) &&
    !purchase.refunded &&
    !purchase.chargebacked;
  return valid ? { ok: true } : { ok: false, error: t.invalidKey };
}

async function handleVerify() {
  if (btnVerify.disabled || isPro) return;
  btnVerify.disabled = true;
  proStatus.textContent = '';
  try {
    const res = await verifyLicenseKey(proInput.value);
    if (res.ok) {
      try {
        await chrome.storage.local.set({ order_exporter_pro: LICENSE_SCOPE });
        isPro = true;
        proInput.value = '';
        proStatus.textContent = '';
        updateUIState();
      } catch (_) {
        proStatus.textContent = t.verifyError;
        proStatus.style.color = '#ef4444';
      }
    } else {
      proStatus.textContent = res.error || t.invalidKey;
      proStatus.style.color = '#ef4444';
    }
  } finally {
    btnVerify.disabled = false;
  }
}

btnVerify.addEventListener('click', handleVerify);
proInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleVerify();
});

function sanitizeExportCell(cell, colIdx, isHeader) {
  const str = String(cell ?? '');
  if (isHeader || !str) return str;
  if (NUMERIC_COLS.has(colIdx) && SAFE_NUMERIC_RE.test(str.trim())) {
    return str.trim();
  }
  if (FORMULA_TRIGGER_RE.test(str)) {
    return `'${str}`;
  }
  return str;
}

function toCsv(rows) {
  return rows
    .map((row, rowIdx) =>
      row
        .map((cell, colIdx) => {
          const safe = sanitizeExportCell(cell, colIdx, rowIdx === 0).replace(/"/g, '""');
          return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
        })
        .join(',')
    )
    .join('\r\n');
}

function toTsv(rows) {
  return rows
    .map((row, rowIdx) =>
      row
        .map((cell, colIdx) => {
          const clean = String(cell ?? '').replace(/[\t\r\n]+/g, ' ');
          return sanitizeExportCell(clean, colIdx, rowIdx === 0);
        })
        .join('\t')
    )
    .join('\n');
}

function validOrderRows(rows) {
  return Array.isArray(rows) ? rows.filter(row =>
    Array.isArray(row) && row.length === CSV_HEADER.length + 1 && row.every(cell => typeof cell === 'string')) : [];
}

async function loadSavedStateAndScan() {
  try {
    const store = await chrome.storage.local.get(['order_exporter_saved', 'order_exporter_pro']);
    isPro = store?.order_exporter_pro === LICENSE_SCOPE;
    savedOrders = validOrderRows(store.order_exporter_saved);
    ledgerReady = true;
  } catch (_) {
    ledgerStatus.textContent = t.ledgerError;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      updateUIState();
      return;
    }
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['order-engine.js'],
    });
    const data = results?.[0]?.result;
    pageOrders = Array.isArray(data?.orders) ? data.orders : [];
    updateUIState();
  } catch (_) {
    pageOrders = [];
    updateUIState();
  }
}

btnCsv.addEventListener('click', () => {
  const rowsToExport = getExportRows();
  if (rowsToExport.length <= 1) return;
  const csvContent = '\uFEFF' + toCsv(rowsToExport);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const a = document.createElement('a');
  a.href = url;
  a.download = `orders-invoices-${timestamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

btnCopy.addEventListener('click', async () => {
  const rowsToExport = getExportRows();
  if (rowsToExport.length <= 1) return;
  ledgerStatus.textContent = '';
  try {
    await navigator.clipboard.writeText(toTsv(rowsToExport));
    copyIcon.innerHTML = CHECK_SVG;
    copyIcon.style.stroke = '#10b981';
    setTimeout(() => {
      copyIcon.innerHTML = COPY_SVG;
      copyIcon.style.stroke = 'currentColor';
    }, 1200);
  } catch (_) {
    ledgerStatus.textContent = t.copyError;
  }
});

loadSavedStateAndScan();
