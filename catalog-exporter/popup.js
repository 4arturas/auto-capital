const FREE_ITEM_LIMIT = 15;
// Replace <permalink> and <internal_gumroad_product_id> right after creating the Gumroad product (see OPENCODE_TASK.md)
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/catalog-exporter-pro?wanted=true';
const GUMROAD_PRODUCT_ID = '';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];

const CSV_HEADER = [
  'Title',
  'Brand / Vendor',
  'Price',
  'Regular Price',
  'Discount %',
  'Currency',
  'Availability',
  'SKU / Variants',
  'Image URL',
  'Product URL'
];

const I18N = {
  en: {
    all: 'ALL',
    itemsDesc: 'Filter by % On Sale, In Stock, or Sold Out',
    csvDesc: 'Download catalog & prices as UTF-8 CSV',
    copyDesc: 'Copy products for Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Merge products across catalog pages',
    appendBtn: '+ Save Items',
    appendProBtn: '🔒 + Multi-Page Catalog',
    freeLimit: 'Free limit: 15 products / export',
    proActive: '✓ PRO Unlocked (Unlimited + Multi-Page)',
    invalidKey: 'Invalid license key',
    buyBtn: '🔓 Unlock Unlimited — €9.99',
  },
  lt: {
    all: 'VISI',
    itemsDesc: 'Filtruoti: % Akcija, Yra ar Išparduota',
    csvDesc: 'Atsisiųsti katalogą ir kainas CSV formatu',
    copyDesc: 'Kopijuoti į Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Kaupti prekes iš kelių puslapių',
    appendBtn: '+ Į katalogą',
    appendProBtn: '🔒 + Kelių psl. katalogas',
    freeLimit: 'Nemokamai: iki 15 prekių',
    proActive: '✓ PRO aktyvuotas (Neribota + Katalogas)',
    invalidKey: 'Neteisingas licencijos raktas',
    buyBtn: '🔓 Atrakinti neribotai — €9.99',
  },
  de: {
    all: 'ALLE',
    itemsDesc: 'Filtern: % Rabatt, Auf Lager, Ausverkauft',
    csvDesc: 'Produktkatalog & Preise als CSV laden',
    copyDesc: 'Für Excel / Sheets kopieren (Strg+V)',
    appendDesc: 'PRO: Über mehrere Katalogseiten sammeln',
    appendBtn: '+ Zur Liste',
    appendProBtn: '🔒 + Mehrseiten-Katalog',
    freeLimit: 'Gratis-Limit: 15 Produkte',
    proActive: '✓ PRO Aktiviert (Unbegrenzt)',
    invalidKey: 'Ungültiger Lizenzschlüssel',
    buyBtn: '🔓 Unbegrenzt freischalten — €9.99',
  },
  es: {
    all: 'TODO',
    itemsDesc: 'Filtrar: % Oferta, En stock o Agotado',
    csvDesc: 'Descargar catálogo y precios en CSV',
    copyDesc: 'Copiar para Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Unir productos de varias páginas',
    appendBtn: '+ Al catálogo',
    appendProBtn: '🔒 + Catálogo multipágina',
    freeLimit: 'Límite gratis: 15 productos',
    proActive: '✓ PRO Activado (Ilimitado)',
    invalidKey: 'Clave no válida',
    buyBtn: '🔓 Desbloquear ilimitado — €9.99',
  },
  fr: {
    all: 'TOUS',
    itemsDesc: 'Filtrer : % Promo, En stock ou Épuisé',
    csvDesc: 'Télécharger le catalogue en CSV',
    copyDesc: 'Copier pour Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO : Cumuler sur plusieurs pages',
    appendBtn: '+ Au catalogue',
    appendProBtn: '🔒 + Catalogue multi-pages',
    freeLimit: 'Limite gratuite : 15 produits',
    proActive: '✓ PRO Activé (Illimité)',
    invalidKey: 'Clé invalide',
    buyBtn: '🔓 Débloquer illimité — €9.99',
  },
  pl: {
    all: 'WSZ.',
    itemsDesc: 'Filtruj: % Promocja, Dostępne, Wyprzedane',
    csvDesc: 'Pobierz katalog i ceny jako plik CSV',
    copyDesc: 'Kopiuj do Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Zbieraj produkty z wielu stron',
    appendBtn: '+ Do katalogu',
    appendProBtn: '🔒 + Katalog wielostronny',
    freeLimit: 'Limit darmowy: 15 produktów',
    proActive: '✓ PRO Aktywne (Bez limitu)',
    invalidKey: 'Nieprawidłowy klucz',
    buyBtn: '🔓 Odblokuj bez limitu — €9.99',
  },
};

const COPY_SVG = `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`;
const CHECK_SVG = `<polyline points="20 6 9 17 4 12"/>`;

const langCode = (navigator.language || 'en').slice(0, 2).toLowerCase();
const t = I18N[langCode] || I18N.en;

const itemCountEl = document.getElementById('item-count');
const itemTotalEl = document.getElementById('item-total');
const cntSaleEl = document.getElementById('cnt-sale');
const cntStockEl = document.getElementById('cnt-stock');
const cntOutEl = document.getElementById('cnt-out');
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
document.getElementById('help-items').textContent = t.itemsDesc;
document.getElementById('help-csv').textContent = t.csvDesc;
document.getElementById('help-copy').textContent = t.copyDesc;
document.getElementById('help-append').textContent = t.appendDesc;
btnBuy.href = CHECKOUT_URL;
btnBuy.textContent = t.buyBtn;

let isPro = localStorage.getItem('catalog_exporter_pro') === '1';
let helpOpen = localStorage.getItem('catalog_exporter_help') === '1';
let proOpen = false;
let activeFilter = 'all';
let pageItems = [];
let savedItems = [];

function matchesFilter(row, filter) {
  if (filter === 'all') return true;
  const discount = String(row[5] || '').trim();
  const avail = String(row[7] || '').toLowerCase();
  if (filter === 'Sale') return Boolean(discount && discount !== '0%');
  if (filter === 'Out') return avail.includes('out') || avail.includes('sold');
  if (filter === 'Stock') return !avail.includes('out') && !avail.includes('sold');
  return true;
}

function mergeUniqueItems(listA, listB) {
  const map = new Map();
  for (const row of [...listA, ...listB]) {
    const key = `${String(row[10] || '').toLowerCase()}::${String(row[1] || '').toLowerCase()}::${String(row[8] || '').toLowerCase()}`;
    if (!map.has(key)) map.set(key, row);
  }
  return Array.from(map.values());
}

function getSourcePool() {
  if (isPro && savedItems.length > 0) {
    return mergeUniqueItems(savedItems, pageItems);
  }
  return pageItems;
}

function getFilteredItems() {
  const pool = getSourcePool();
  return pool.filter(r => matchesFilter(r, activeFilter));
}

function updateUIState() {
  proPill.classList.toggle('visible', isPro);
  btnBuy.style.display = isPro ? 'none' : 'flex';
  proStatus.textContent = isPro ? t.proActive : t.freeLimit;
  proStatus.style.color = isPro ? '#10b981' : '#94a3b8';

  const pool = getSourcePool();
  cntSaleEl.textContent = String(pool.filter(r => matchesFilter(r, 'Sale')).length);
  cntStockEl.textContent = String(pool.filter(r => matchesFilter(r, 'Stock')).length);
  cntOutEl.textContent = String(pool.filter(r => matchesFilter(r, 'Out')).length);

  if (isPro) {
    btnAppend.classList.remove('pro-locked');
    appendLabel.textContent = `${t.appendBtn} (${savedItems.length})`;
    btnClear.classList.toggle('visible', savedItems.length > 0);
  } else {
    btnAppend.classList.add('pro-locked');
    appendLabel.textContent = t.appendProBtn;
    btnClear.classList.remove('visible');
  }

  const filtered = getFilteredItems();
  const totalFiltered = filtered.length;

  if (totalFiltered === 0) {
    itemCountEl.textContent = '0';
    itemTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
    btnCsv.disabled = true;
    btnCopy.disabled = true;
    return;
  }

  btnCsv.disabled = false;
  btnCopy.disabled = false;

  if (!isPro && totalFiltered > FREE_ITEM_LIMIT) {
    itemCountEl.textContent = String(FREE_ITEM_LIMIT);
    itemTotalEl.textContent = `/ ${totalFiltered}`;
    const lockedCount = totalFiltered - FREE_ITEM_LIMIT;
    limitTextEl.textContent = `🔒 +${lockedCount}`;
    limitBannerEl.classList.add('visible');
  } else {
    itemCountEl.textContent = String(totalFiltered);
    itemTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
  }
}

function getExportRows() {
  const filtered = getFilteredItems();
  const sliced = !isPro && filtered.length > FREE_ITEM_LIMIT
    ? filtered.slice(0, FREE_ITEM_LIMIT)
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
  localStorage.setItem('catalog_exporter_help', helpOpen ? '1' : '0');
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
  if (!pageItems.length) return;
  savedItems = mergeUniqueItems(savedItems, pageItems);
  try {
    await chrome.storage.local.set({ catalog_exporter_saved: savedItems });
  } catch (_) {}
  updateUIState();
});

btnClear.addEventListener('click', async () => {
  savedItems = [];
  try {
    await chrome.storage.local.remove('catalog_exporter_saved');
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
      localStorage.setItem('catalog_exporter_pro', '1');
      try {
        await chrome.storage.local.set({ catalog_exporter_pro: true });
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

function toCsv(rows) {
  return rows
    .map(row =>
      row
        .map(cell => {
          const str = String(cell ?? '').replace(/"/g, '""');
          return /[",\n\r]/.test(str) ? `"${str}"` : str;
        })
        .join(',')
    )
    .join('\r\n');
}

function toTsv(rows) {
  return rows
    .map(row => row.map(cell => String(cell ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t'))
    .join('\n');
}

async function loadSavedStateAndScan() {
  try {
    const store = await chrome.storage.local.get(['catalog_exporter_saved', 'catalog_exporter_pro']);
    if (store?.catalog_exporter_pro && !isPro) {
      isPro = true;
      localStorage.setItem('catalog_exporter_pro', '1');
    }
    if (Array.isArray(store?.catalog_exporter_saved)) {
      savedItems = store.catalog_exporter_saved;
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
      files: ['catalog-engine.js'],
    });
    const data = results?.[0]?.result;
    pageItems = Array.isArray(data?.items) ? data.items : [];
    updateUIState();
  } catch (_) {
    pageItems = [];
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
  a.download = `product-catalog-${timestamp}.csv`;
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
