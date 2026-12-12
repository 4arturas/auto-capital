const FREE_ITEM_LIMIT = 15;
// Replace <permalink> and <internal_gumroad_product_id> right after creating the Gumroad product (see PUBLISH_GUIDE.md)
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/catalog-exporter-pro?wanted=true';
const GUMROAD_PRODUCT_ID = 'd4TaZvW7ywyhpoOoCJ-rJg==';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];
const LICENSE_SCOPE = GUMROAD_PRODUCT_ID || 'development';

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

const NUMERIC_COLS = new Set([2, 3, 4]);
const SAFE_NUMERIC_RE = /^-?\d+(?:\.\d+)?%?$/;
const FORMULA_TRIGGER_RE = /^[\s\u0000-\u001f]*[=+\-@]/;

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
    verifyError: 'Could not activate PRO. Retry in a moment.',
    buyBtn: '🔓 Unlock Unlimited — €9.99',
    partialScan: 'Partial scan: safety cap reached (2,000 rows)',
    storageError: 'Storage error: could not update saved items',
    copyError: 'Clipboard error: could not copy items',
    ariaPro: 'PRO license settings',
    ariaHelp: 'Toggle help legend',
    ariaClear: 'Clear saved catalog items',
    ariaVerify: 'Verify PRO license key',
    ariaKeyInput: 'PRO license key',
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
    verifyError: 'Nepavyko aktyvuoti PRO. Bandykite dar kartą.',
    buyBtn: '🔓 Atrakinti neribotai — €9.99',
    partialScan: 'Dalinis nuskaitymas: pasiekta 2000 eilučių saugos riba',
    storageError: 'Saugyklos klaida: nepavyko atnaujinti sąrašo',
    copyError: 'Iškarpinės klaida: nepavyko nukopijuoti',
    ariaPro: 'PRO licencijos nustatymai',
    ariaHelp: 'Perjungti pagalbos atmintinę',
    ariaClear: 'Išvalyti išsaugotas prekes',
    ariaVerify: 'Patikrinti PRO licencijos raktą',
    ariaKeyInput: 'PRO licencijos raktas',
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
    verifyError: 'PRO konnte nicht aktiviert werden. Bitte erneut versuchen.',
    buyBtn: '🔓 Unbegrenzt freischalten — €9.99',
    partialScan: 'Teilscan: Sicherheitslimit erreicht (2.000 Zeilen)',
    storageError: 'Speicherfehler: Liste nicht aktualisiert',
    copyError: 'Zwischenablage-Fehler beim Kopieren',
    ariaPro: 'PRO-Lizenzeinstellungen',
    ariaHelp: 'Hilfe ein- oder ausblenden',
    ariaClear: 'Gespeicherte Produkte löschen',
    ariaVerify: 'PRO-Lizenzschlüssel prüfen',
    ariaKeyInput: 'PRO-Lizenzschlüssel',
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
    verifyError: 'No se pudo activar PRO. Inténtalo de nuevo.',
    buyBtn: '🔓 Desbloquear ilimitado — €9.99',
    partialScan: 'Escaneo parcial: límite de seguridad (2000 filas)',
    storageError: 'Error de almacenamiento al actualizar la lista',
    copyError: 'Error al copiar al portapapeles',
    ariaPro: 'Ajustes de licencia PRO',
    ariaHelp: 'Mostrar u ocultar ayuda',
    ariaClear: 'Borrar productos guardados',
    ariaVerify: 'Verificar clave de licencia PRO',
    ariaKeyInput: 'Clave de licencia PRO',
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
    verifyError: 'Impossible d’activer PRO. Réessayez dans un instant.',
    buyBtn: '🔓 Débloquer illimité — €9.99',
    partialScan: 'Analyse partielle : limite atteinte (2 000 lignes)',
    storageError: 'Erreur de stockage : liste non mise à jour',
    copyError: 'Erreur de copie dans le presse-papiers',
    ariaPro: 'Paramètres de licence PRO',
    ariaHelp: 'Afficher ou masquer l’aide',
    ariaClear: 'Effacer les produits enregistrés',
    ariaVerify: 'Vérifier la clé de licence PRO',
    ariaKeyInput: 'Clé de licence PRO',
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
    verifyError: 'Nie udało się aktywować PRO. Spróbuj ponownie.',
    buyBtn: '🔓 Odblokuj bez limitu — €9.99',
    partialScan: 'Skan częściowy: limit bezpieczeństwa (2000 wierszy)',
    storageError: 'Błąd pamięci: nie zaktualizowano listy',
    copyError: 'Błąd kopiowania do schowka',
    ariaPro: 'Ustawienia licencji PRO',
    ariaHelp: 'Przełącz pomoc',
    ariaClear: 'Wyczyść zapisane produkty',
    ariaVerify: 'Zweryfikuj klucz licencyjny PRO',
    ariaKeyInput: 'Klucz licencyjny PRO',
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
const statusMsgEl = document.getElementById('status-msg');
const helpPanel = document.getElementById('help-panel');
const copyIcon = document.getElementById('copy-icon');

filterAllBtn.textContent = t.all;
document.getElementById('help-items').textContent = t.itemsDesc;
document.getElementById('help-csv').textContent = t.csvDesc;
document.getElementById('help-copy').textContent = t.copyDesc;
document.getElementById('help-append').textContent = t.appendDesc;
btnBuy.href = CHECKOUT_URL;
btnBuy.textContent = t.buyBtn;

btnPro.setAttribute('aria-label', t.ariaPro);
btnHelp.setAttribute('aria-label', t.ariaHelp);
btnClear.setAttribute('aria-label', t.ariaClear);
btnVerify.setAttribute('aria-label', t.ariaVerify);
proInput.setAttribute('aria-label', t.ariaKeyInput);

function safeLocalGet(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}
function safeLocalSet(key, val) {
  try { localStorage.setItem(key, val); } catch (_) {}
}
let isPro = false;
let helpOpen = safeLocalGet('catalog_exporter_help') === '1';
let proOpen = false;
let activeFilter = 'all';
let pageItems = [];
let savedItems = [];
let pageTruncated = false;
let transientError = '';
let copyTimer = null;

function normalizeRowUrlKey(rawUrl) {
  const raw = String(rawUrl || '').trim();
  if (!raw) return '';
  const noHash = raw.split('#')[0];
  try {
    const u = new URL(noHash);
    let pathname = u.pathname.replace(/\/+$/, '') || '/';
    pathname = pathname.replace(/^(?:\/[a-z]{2}(?:-[a-z]{2})?)?\/collections\/[^/]+(\/products\/[^/]+)$/i, '$1');
    const keepParams = new URLSearchParams();
    for (const [k, v] of u.searchParams.entries()) {
      if (/^(?:variant|sku|color|size|option\d*)$/i.test(k) && v) {
        keepParams.set(k.toLowerCase(), v);
      }
    }
    const qs = keepParams.toString();
    // Keep path case: /products/Red-Shirt and /products/red-shirt differ on
    // case-sensitive servers, so lowercasing them would merge distinct products.
    return `${u.origin.toLowerCase()}${pathname}${qs ? '?' + qs : ''}`;
  } catch (_) {
    return noHash.toLowerCase();
  }
}

function getRowDedupeKey(row) {
  const urlKey = normalizeRowUrlKey(row[10]);
  const titleKey = String(row[1] || '').trim().toLowerCase();
  const skuKey = String(row[8] || '').trim().toLowerCase();
  return `${urlKey}::${titleKey}::${skuKey}`;
}

function validCatalogRows(rows) {
  return Array.isArray(rows) ? rows.filter(row =>
    Array.isArray(row) && row.length === CSV_HEADER.length + 1 && row.every(cell => typeof cell === 'string')) : [];
}

function matchesFilter(row, filter) {
  if (filter === 'all') return true;
  const discount = String(row[5] || '').trim();
  const avail = String(row[7] || '').trim().toLowerCase();
  if (filter === 'Sale') return Boolean(discount && discount !== '0%');
  if (filter === 'Out') return avail === 'out of stock' || avail.includes('out') || avail.includes('sold');
  if (filter === 'Stock') return avail === 'in stock';
  return true;
}

function mergeUniqueItems(listA, listB) {
  const map = new Map();
  for (const row of listA) {
    map.set(getRowDedupeKey(row), row);
  }
  for (const row of listB) {
    map.set(getRowDedupeKey(row), row);
  }
  return Array.from(map.values());
}

function renderStatusBanner() {
  if (!statusMsgEl) return;
  if (transientError) {
    statusMsgEl.textContent = transientError;
    statusMsgEl.classList.add('visible', 'error');
  } else if (pageTruncated) {
    statusMsgEl.textContent = t.partialScan;
    statusMsgEl.classList.remove('error');
    statusMsgEl.classList.add('visible');
  } else {
    statusMsgEl.textContent = '';
    statusMsgEl.classList.remove('visible', 'error');
  }
}

function setTransientError(msg) {
  transientError = msg || '';
  renderStatusBanner();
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
  btnBuy.style.display = isPro || !GUMROAD_PRODUCT_ID ? 'none' : 'flex';
  proStatus.textContent = isPro ? t.proActive : t.freeLimit;
  proStatus.style.color = isPro ? '#10b981' : '#94a3b8';
  renderStatusBanner();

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
  safeLocalSet('catalog_exporter_help', helpOpen ? '1' : '0');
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
  const nextSaved = mergeUniqueItems(savedItems, pageItems);
  try {
    await chrome.storage.local.set({ catalog_exporter_saved: nextSaved });
    savedItems = nextSaved;
    setTransientError('');
    updateUIState();
  } catch (_) {
    setTransientError(t.storageError);
    updateUIState();
  }
});

btnClear.addEventListener('click', async () => {
  try {
    await chrome.storage.local.remove('catalog_exporter_saved');
    savedItems = [];
    setTransientError('');
    updateUIState();
  } catch (_) {
    setTransientError(t.storageError);
    updateUIState();
  }
});

async function verifyLicenseKey(key) {
  const cleanKey = String(key || '').trim();
  if (!cleanKey) return false;
  if (MASTER_DEV_KEYS.includes(cleanKey.toUpperCase())) {
    const self = await chrome.management?.getSelf?.().catch(() => null);
    return !GUMROAD_PRODUCT_ID || self?.installType === 'development';
  }
  if (!GUMROAD_PRODUCT_ID) return false;
  const gecko = globalThis.browser?.runtime?.getManifest?.()?.browser_specific_settings?.gecko;
  if (gecko && !await browser.permissions.request({ data_collection: ['authenticationInfo'] })) {
    throw new Error('License transmission permission denied');
  }

  const resp = await fetch('https://api.gumroad.com/v2/licenses/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      product_id: GUMROAD_PRODUCT_ID,
      license_key: cleanKey,
      increment_uses_count: 'true',
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (resp.status >= 500 || resp.status === 429) throw new Error('License service unavailable');
  const { success, purchase } = await resp.json();
  return resp.ok && success === true && Boolean(purchase && typeof purchase === 'object' &&
    !Array.isArray(purchase) && !purchase.refunded && !purchase.chargebacked);
}

async function handleVerify() {
  if (isPro || btnVerify.disabled) return;
  btnVerify.disabled = true;
  try {
    const ok = await verifyLicenseKey(proInput.value);
    if (ok) {
      await chrome.storage.local.set({ catalog_exporter_pro: LICENSE_SCOPE });
      isPro = true;
      proInput.value = '';
      updateUIState();
    } else {
      proStatus.textContent = t.invalidKey;
      proStatus.style.color = '#ef4444';
    }
  } catch (_) {
    proStatus.textContent = t.verifyError;
    proStatus.style.color = '#ef4444';
  } finally {
    btnVerify.disabled = isPro;
  }
}

btnVerify.addEventListener('click', handleVerify);
proInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleVerify();
});

function sanitizeExportCell(cell, colIdx, isHeader) {
  const str = String(cell ?? '');
  if (isHeader || ! str) return str;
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
    const store = await chrome.storage.local.get(['catalog_exporter_saved', 'catalog_exporter_pro']);
    isPro = store?.catalog_exporter_pro === LICENSE_SCOPE;
    if (Array.isArray(store?.catalog_exporter_saved)) {
      savedItems = validCatalogRows(store.catalog_exporter_saved);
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
    pageTruncated = Boolean(data?.truncated);
    updateUIState();
  } catch (_) {
    pageItems = [];
    pageTruncated = false;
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
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

btnCopy.addEventListener('click', async () => {
  const rowsToExport = getExportRows();
  if (rowsToExport.length <= 1) return;
  try {
    await navigator.clipboard.writeText(toTsv(rowsToExport));
    setTransientError('');
    if (copyTimer) {
      clearTimeout(copyTimer);
      copyTimer = null;
    }
    copyIcon.innerHTML = CHECK_SVG;
    copyIcon.style.stroke = '#10b981';
    copyTimer = setTimeout(() => {
      copyIcon.innerHTML = COPY_SVG;
      copyIcon.style.stroke = 'currentColor';
      copyTimer = null;
    }, 1200);
  } catch (_) {
    setTransientError(t.copyError);
  }
});

loadSavedStateAndScan();
