const FREE_PROPERTY_LIMIT = 15;
// Replace <permalink> and <internal_gumroad_product_id> right after creating the Gumroad product (see OPENCODE_TASK.md)
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/property-exporter-pro?wanted=true';
const GUMROAD_PRODUCT_ID = '';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];

const CSV_HEADER = ['Status', 'Address / Title', 'Price', 'Beds', 'Baths', 'Area', 'Price / Unit', 'Listing URL'];

// Keep numeric columns intact while neutralising spreadsheet formula triggers.
const NUMERIC_COLS = new Set([3, 4]);
const SAFE_NUMERIC_RE = /^-?\d+(?:\.\d+)?%?$/;
const FORMULA_TRIGGER_RE = /^[\s\u0000-\u001f]*[=+\-@]/;

const I18N = {
  en: {
    all: 'ALL',
    propsDesc: 'Sale ($), Rent (R) & Sold (✓) comps',
    csvDesc: 'Download comps as UTF-8 CSV file',
    copyDesc: 'Copy for Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Merge comps across search pages',
    appendBtn: '+ Save to Comps',
    appendProBtn: '🔒 + Multi-Page Comps',
    freeLimit: 'Free limit: 15 listings / export',
    proActive: '✓ PRO Unlocked (Unlimited + Comps List)',
    invalidKey: 'Invalid license key',
    buyBtn: '🔓 Unlock Unlimited — €9.99',
  },
  lt: {
    all: 'VISI',
    propsDesc: 'Pardavimo ($), nuomos (R) ir parduoti (✓)',
    csvDesc: 'Atsisiųsti skelbimus CSV formatu',
    copyDesc: 'Kopijuoti į Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Sujungti kelis paieškos puslapius',
    appendBtn: '+ Į palyginimą',
    appendProBtn: '🔒 + Kelių psl. sąrašas',
    freeLimit: 'Nemokamai: iki 15 skelbimų',
    proActive: '✓ PRO aktyvuotas (Neribota + Sąrašas)',
    invalidKey: 'Neteisingas licencijos raktas',
    buyBtn: '🔓 Atrakinti neribotai — €9.99',
  },
  de: {
    all: 'ALLE',
    propsDesc: 'Kauf ($), Miete (R) & Verkauft (✓)',
    csvDesc: 'Immobilien als CSV herunterladen',
    copyDesc: 'Für Excel / Sheets kopieren (Strg+V)',
    appendDesc: 'PRO: Inserate über Seiten sammeln',
    appendBtn: '+ Zur Liste',
    appendProBtn: '🔒 + Mehrseiten-Liste',
    freeLimit: 'Gratis-Limit: 15 Inserate',
    proActive: '✓ PRO Aktiviert (Unbegrenzt)',
    invalidKey: 'Ungültiger Lizenzschlüssel',
    buyBtn: '🔓 Unbegrenzt freischalten — €9.99',
  },
  es: {
    all: 'TODO',
    propsDesc: 'Venta ($), Alquiler (R) y Vendidos (✓)',
    csvDesc: 'Descargar propiedades en CSV',
    copyDesc: 'Copiar para Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Unir anuncios de varias páginas',
    appendBtn: '+ A la lista',
    appendProBtn: '🔒 + Lista multipágina',
    freeLimit: 'Límite gratis: 15 anuncios',
    proActive: '✓ PRO Activado (Ilimitado)',
    invalidKey: 'Clave no válida',
    buyBtn: '🔓 Desbloquear ilimitado — €9.99',
  },
  fr: {
    all: 'TOUS',
    propsDesc: 'Vente ($), Location (R) et Vendus (✓)',
    csvDesc: 'Télécharger les annonces en CSV',
    copyDesc: 'Copier pour Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO : Cumuler sur plusieurs pages',
    appendBtn: '+ À la liste',
    appendProBtn: '🔒 + Liste multi-pages',
    freeLimit: 'Limite gratuite : 15 annonces',
    proActive: '✓ PRO Activé (Illimité)',
    invalidKey: 'Clé invalide',
    buyBtn: '🔓 Débloquer illimité — €9.99',
  },
  pl: {
    all: 'WSZ.',
    propsDesc: 'Sprzedaż ($), Wynajem (R) i Sprzedane (✓)',
    csvDesc: 'Pobierz ogłoszenia jako plik CSV',
    copyDesc: 'Kopiuj do Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Zbieraj oferty z wielu stron',
    appendBtn: '+ Do listy',
    appendProBtn: '🔒 + Lista wielostronna',
    freeLimit: 'Limit darmowy: 15 ogłoszeń',
    proActive: '✓ PRO Aktywne (Bez limitu)',
    invalidKey: 'Nieprawidłowy klucz',
    buyBtn: '🔓 Odblokuj bez limitu — €9.99',
  },
};

const COPY_SVG = `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`;
const CHECK_SVG = `<polyline points="20 6 9 17 4 12"/>`;

const langCode = (navigator.language || 'en').slice(0, 2).toLowerCase();
const t = I18N[langCode] || I18N.en;

const propCountEl = document.getElementById('prop-count');
const propTotalEl = document.getElementById('prop-total');
const cntSaleEl = document.getElementById('cnt-sale');
const cntRentEl = document.getElementById('cnt-rent');
const cntSoldEl = document.getElementById('cnt-sold');
const filterAllBtn = document.getElementById('filter-all');
const filterBtns = Array.from(document.querySelectorAll('.pill-btn'));
const limitBannerEl = document.getElementById('limit-banner');
const limitTextEl = document.getElementById('limit-text');
const btnCsv = document.getElementById('btn-csv');
const btnCopy = document.getElementById('btn-copy');
const btnAppend = document.getElementById('btn-append');
const appendLabel = document.getElementById('append-label');
const btnClear = document.getElementById('btn-clear');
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
document.getElementById('help-props').textContent = t.propsDesc;
document.getElementById('help-csv').textContent = t.csvDesc;
document.getElementById('help-copy').textContent = t.copyDesc;
document.getElementById('help-append').textContent = t.appendDesc;

btnBuy.href = CHECKOUT_URL;
btnBuy.textContent = t.buyBtn;

let isPro = localStorage.getItem('property_exporter_pro') === '1';
let helpOpen = localStorage.getItem('property_exporter_help') === '1';
let proOpen = false;
let activeFilter = 'all';
let pageListings = [];
let savedListings = [];

function mergeUniqueListings(listA, listB) {
  const map = new Map();
  for (const row of [...listA, ...listB]) {
    const key = `${String(row[1] || '').toLowerCase()}::${String(row[2] || '').toLowerCase()}::${String(row[7] || '').split('?')[0].toLowerCase()}`;
    if (!map.has(key)) map.set(key, row);
  }
  return Array.from(map.values());
}

function getSourcePool() {
  if (isPro && savedListings.length > 0) {
    return mergeUniqueListings(savedListings, pageListings);
  }
  return pageListings;
}

function getFilteredListings() {
  const pool = getSourcePool();
  if (activeFilter === 'all') return pool;
  return pool.filter(r => r[0] === activeFilter);
}

function updateUIState() {
  proPill.classList.toggle('visible', isPro);
  btnBuy.style.display = isPro ? 'none' : 'flex';
  proStatus.textContent = isPro ? t.proActive : t.freeLimit;
  proStatus.style.color = isPro ? '#10b981' : '#94a3b8';

  const pool = getSourcePool();
  cntSaleEl.textContent = String(pool.filter(r => r[0] === 'Sale').length);
  cntRentEl.textContent = String(pool.filter(r => r[0] === 'Rent').length);
  cntSoldEl.textContent = String(pool.filter(r => r[0] === 'Sold').length);

  if (isPro) {
    btnAppend.classList.remove('pro-locked');
    appendLabel.textContent = `${t.appendBtn} (${savedListings.length})`;
    btnClear.classList.toggle('visible', savedListings.length > 0);
  } else {
    btnAppend.classList.add('pro-locked');
    appendLabel.textContent = t.appendProBtn;
    btnClear.classList.remove('visible');
  }

  const filtered = getFilteredListings();
  const totalFiltered = filtered.length;

  if (totalFiltered === 0) {
    propCountEl.textContent = '0';
    propTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
    btnCsv.disabled = true;
    btnCopy.disabled = true;
    return;
  }

  btnCsv.disabled = false;
  btnCopy.disabled = false;

  if (!isPro && totalFiltered > FREE_PROPERTY_LIMIT) {
    propCountEl.textContent = String(FREE_PROPERTY_LIMIT);
    propTotalEl.textContent = `/ ${totalFiltered}`; 
    const lockedCount = totalFiltered - FREE_PROPERTY_LIMIT;
    limitTextEl.textContent = `🔒 +${lockedCount}`;
    limitBannerEl.classList.add('visible');
  } else {
    propCountEl.textContent = String(totalFiltered);
    propTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
  }
}

function getExportRows() {
  const filtered = getFilteredListings();
  const rows = !isPro && filtered.length > FREE_PROPERTY_LIMIT
    ? filtered.slice(0, FREE_PROPERTY_LIMIT)
    : filtered;
  return [CSV_HEADER, ...rows];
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
  localStorage.setItem('property_exporter_help', helpOpen ? '1' : '0');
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

btnAppend.addEventListener('click', async () => {
  if (!isPro) {
    proOpen = true;
    helpOpen = false;
    syncPanels();
    proInput.focus();
    return;
  }
  if (!pageListings.length) return;
  savedListings = mergeUniqueListings(savedListings, pageListings);
  try {
    await chrome.storage.local.set({ property_exporter_saved: savedListings });
  } catch (_) {}
  updateUIState();
});

btnClear.addEventListener('click', async () => {
  savedListings = [];
  try {
    await chrome.storage.local.remove('property_exporter_saved');
  } catch (_) {}
  updateUIState();
});

async function verifyLicenseKey(key, isRevalidation = false) {
  const cleanKey = key.trim().toUpperCase();
  if (!cleanKey) return false;

  if (MASTER_DEV_KEYS.includes(cleanKey)) {
    return true;
  }

  if (GUMROAD_PRODUCT_ID) {
    try {
      const resp = await fetch('https://api.gumroad.com/v2/licenses/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          product_id: GUMROAD_PRODUCT_ID,
          license_key: cleanKey,
          increment_uses_count: isRevalidation ? 'false' : 'true',
        }),
      });
      const json = await resp.json();
      return Boolean(json.success && !json.purchase?.refunded && !json.purchase?.chargebacked);
    } catch (_) {
      // Fallback to format check only when offline or blocked by firewall
    }
  }

  return /^[A-Z0-9]{8}(-[A-Z0-9]{4,8}){3}$/.test(cleanKey);
}

async function handleVerify() {
  btnVerify.disabled = true;
  try {
    const ok = await verifyLicenseKey(proInput.value);
    if (ok) {
      isPro = true;
      localStorage.setItem('property_exporter_pro', '1');
      try {
        await chrome.storage.local.set({ property_exporter_pro: true });
      } catch (_) {}
      proInput.value = '';
      updateUIState();
    } else {
      proStatus.textContent = t.invalidKey;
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

async function loadSavedStateAndScan() {
  try {
    const store = await chrome.storage.local.get(['property_exporter_saved', 'property_exporter_pro']);
    if (store?.property_exporter_pro && !isPro) {
      isPro = true;
      localStorage.setItem('property_exporter_pro', '1');
    }
    if (Array.isArray(store?.property_exporter_saved)) {
      savedListings = store.property_exporter_saved;
    }
  } catch (_) {}

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      updateUIState();
      return;
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['property-engine.js'],
    });

    const data = results?.[0]?.result;
    pageListings = Array.isArray(data?.listings) ? data.listings : [];
    updateUIState();
  } catch (_) {
    pageListings = [];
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
  a.download = `property-comps-${timestamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

btnCopy.addEventListener('click', async () => {
  const rowsToExport = getExportRows();
  if (rowsToExport.length <= 1) return;
  await navigator.clipboard.writeText(toTsv(rowsToExport));
  copyIcon.innerHTML = CHECK_SVG;
  copyIcon.style.stroke = '#10b981';

  setTimeout(() => {
    copyIcon.innerHTML = COPY_SVG;
    copyIcon.style.stroke = 'currentColor';
  }, 1200);
});

loadSavedStateAndScan();
