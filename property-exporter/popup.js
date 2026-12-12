const FREE_PROPERTY_LIMIT = 15;
// Replace <permalink> and <internal_gumroad_product_id> right after creating the Gumroad product (see PUBLISH_GUIDE.md)
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/property-exporter-pro?wanted=true';
const GUMROAD_PRODUCT_ID = 'I1j5QviaVHPxCXEbuA0kqw==';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];
const LICENSE_SCOPE = GUMROAD_PRODUCT_ID || 'development';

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
    verifyError: 'Could not verify or save the license. Try again.',
    saveError: 'Could not update saved comps.',
    loadError: 'Could not load saved comps. Reopen Property Exporter.',
    copyError: 'Could not copy. Download CSV instead.',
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
    verifyError: 'Nepavyko patikrinti arba išsaugoti licencijos. Bandykite dar kartą.',
    saveError: 'Nepavyko atnaujinti išsaugoto sąrašo.',
    loadError: 'Nepavyko įkelti sąrašo. Iš naujo atidarykite įskiepį.',
    copyError: 'Nepavyko nukopijuoti. Atsisiųskite CSV.',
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
    verifyError: 'Lizenz konnte nicht geprüft oder gespeichert werden. Erneut versuchen.',
    saveError: 'Gespeicherte Liste konnte nicht aktualisiert werden.',
    loadError: 'Liste konnte nicht geladen werden. Erweiterung erneut öffnen.',
    copyError: 'Kopieren fehlgeschlagen. Stattdessen CSV herunterladen.',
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
    verifyError: 'No se pudo verificar o guardar la licencia. Inténtalo de nuevo.',
    saveError: 'No se pudo actualizar la lista guardada.',
    loadError: 'No se pudo cargar la lista. Vuelve a abrir la extensión.',
    copyError: 'No se pudo copiar. Descarga el CSV.',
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
    verifyError: 'Impossible de vérifier ou d’enregistrer la licence. Réessayez.',
    saveError: 'Impossible de mettre à jour la liste enregistrée.',
    loadError: 'Impossible de charger la liste. Rouvrez l’extension.',
    copyError: 'Copie impossible. Téléchargez le CSV à la place.',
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
    verifyError: 'Nie udało się zweryfikować lub zapisać licencji. Spróbuj ponownie.',
    saveError: 'Nie udało się zaktualizować zapisanej listy.',
    loadError: 'Nie udało się wczytać listy. Otwórz ponownie rozszerzenie.',
    copyError: 'Nie udało się skopiować. Zamiast tego pobierz CSV.',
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
const actionStatus = document.getElementById('action-status');

filterAllBtn.textContent = t.all;
document.getElementById('help-props').textContent = t.propsDesc;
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
let helpOpen = safeLocalGet('property_exporter_help') === '1';
let proOpen = false;
let activeFilter = 'all';
let pageListings = [];
let savedListings = [];
let ready = false;
let storageReady = false;
let savingComps = false;

function mergeUniqueListings(listA, listB) {
  const map = new Map();
  for (const row of [...listA, ...listB]) {
    const key = JSON.stringify([row[0], row[1].toLowerCase(), row[2].toLowerCase(), row[7]]);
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

function getFilteredListings(pool = getSourcePool()) {
  if (activeFilter === 'all') return pool;
  return pool.filter(r => r[0] === activeFilter);
}

function updateUIState() {
  if (!ready) return;
  proPill.classList.toggle('visible', isPro);
  btnBuy.style.display = !isPro && GUMROAD_PRODUCT_ID ? 'flex' : 'none';
  proStatus.textContent = isPro ? t.proActive : t.freeLimit;
  proStatus.style.color = isPro ? '#10b981' : '#94a3b8';

  const pool = getSourcePool();
  cntSaleEl.textContent = String(pool.filter(r => r[0] === 'Sale').length);
  cntRentEl.textContent = String(pool.filter(r => r[0] === 'Rent').length);
  cntSoldEl.textContent = String(pool.filter(r => r[0] === 'Sold').length);
  btnAppend.disabled = isPro && (!storageReady || savingComps || !pageListings.length);
  btnClear.disabled = !storageReady || savingComps;

  if (isPro) {
    btnAppend.classList.remove('pro-locked');
    appendLabel.textContent = `${t.appendBtn} (${savedListings.length})`;
    btnClear.classList.toggle('visible', savedListings.length > 0);
  } else {
    btnAppend.classList.add('pro-locked');
    appendLabel.textContent = t.appendProBtn;
    btnClear.classList.remove('visible');
  }

  const filtered = getFilteredListings(pool);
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
  safeLocalSet('property_exporter_help', helpOpen ? '1' : '0');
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
  if (pageListings.length) await saveComps(mergeUniqueListings(savedListings, pageListings));
});

btnClear.addEventListener('click', () => saveComps([]));

async function saveComps(next) {
  if (!isPro || !storageReady || savingComps) return;
  savingComps = true;
  actionStatus.textContent = '';
  updateUIState();
  try {
    if (next.length) await chrome.storage.local.set({ property_exporter_saved: next });
    else await chrome.storage.local.remove('property_exporter_saved');
    savedListings = next;
  } catch (_) {
    actionStatus.textContent = t.saveError;
  } finally {
    savingComps = false;
    updateUIState();
  }
}

async function verifyLicenseKey(key) {
  const cleanKey = key.trim();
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
    body: new URLSearchParams({ product_id: GUMROAD_PRODUCT_ID, license_key: cleanKey, increment_uses_count: 'true' }),
    signal: AbortSignal.timeout(10000),
  });
  if (resp.status >= 500 || resp.status === 429) throw new Error('License service unavailable');
  const json = await resp.json();
  const { success, purchase } = json;
  return resp.ok && success === true && Boolean(purchase && typeof purchase === 'object' &&
    !Array.isArray(purchase) && !purchase.refunded && !purchase.chargebacked);
}

async function handleVerify() {
  if (!ready || isPro || btnVerify.disabled) return;
  btnVerify.disabled = true;
  try {
    const ok = await verifyLicenseKey(proInput.value);
    if (ok) {
      await chrome.storage.local.set({ property_exporter_pro: LICENSE_SCOPE });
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
    isPro = store?.property_exporter_pro === LICENSE_SCOPE;
    if (Array.isArray(store?.property_exporter_saved)) {
      savedListings = store.property_exporter_saved.filter(row =>
        Array.isArray(row) && row.length === CSV_HEADER.length && row.every(cell => typeof cell === 'string'));
    }
    storageReady = true;
  } catch (_) {
    actionStatus.textContent = t.loadError;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['property-engine.js'],
    });

    const data = results?.[0]?.result;
    pageListings = Array.isArray(data?.listings) ? data.listings : [];
  } catch (_) {
    // Protected browser tabs cannot be scanned.
    pageListings = [];
  } finally {
    ready = true;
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
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

btnCopy.addEventListener('click', async () => {
  const rowsToExport = getExportRows();
  if (rowsToExport.length <= 1) return;
  try {
    await navigator.clipboard.writeText(toTsv(rowsToExport));
  } catch (_) {
    actionStatus.textContent = t.copyError;
    return;
  }
  if (actionStatus.textContent === t.copyError) actionStatus.textContent = '';
  copyIcon.innerHTML = CHECK_SVG;
  copyIcon.style.stroke = '#10b981';

  setTimeout(() => {
    copyIcon.innerHTML = COPY_SVG;
    copyIcon.style.stroke = 'currentColor';
  }, 1200);
});

loadSavedStateAndScan();
