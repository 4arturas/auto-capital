const FREE_REVIEW_LIMIT = 15;
// Replace <permalink> and <internal_gumroad_product_id> right after creating the Gumroad product (see PUBLISH_GUIDE.md)
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/review-exporter-pro?wanted=true';
const GUMROAD_PRODUCT_ID = 'P0doLp32ffr9BLihwozizw==';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];
const LICENSE_SCOPE = GUMROAD_PRODUCT_ID || 'development';

const CSV_HEADER = ['Rating', 'Title', 'Review Text', 'Author', 'Date', 'Verified', 'Product / Variant', 'Source URL'];

// Keep the numeric rating column intact while neutralising spreadsheet formula triggers.
const NUMERIC_COLS = new Set([0]);
const SAFE_NUMERIC_RE = /^-?\d+(?:\.\d+)?%?$/;
const FORMULA_TRIGGER_RE = /^[\s\u0000-\u001f]*[=+\-@]/;

const I18N = {
  en: {
    all: 'ALL',
    revsDesc: 'Filter by 1-2★, 3★, or 4-5★ ratings',
    csvDesc: 'Download reviews as UTF-8 CSV file',
    copyDesc: 'Copy for Excel / AI analysis (Ctrl+V)',
    appendDesc: 'PRO: Merge reviews across pages',
    appendBtn: '+ Save Reviews',
    appendProBtn: '🔒 + Multi-Page List',
    freeLimit: 'Free limit: 15 reviews / export',
    proActive: '✓ PRO Unlocked (Unlimited + Multi-Page)',
    invalidKey: 'Invalid license key',
    verifyError: 'Could not activate PRO. Retry in a moment.',
    saveError: 'Could not save changes to the review list.',
    loadError: 'Could not load the saved review list.',
    copyError: 'Could not copy reviews.',
    buyBtn: '🔓 Unlock Unlimited — €9.99',
  },
  lt: {
    all: 'VISI',
    revsDesc: 'Filtruoti pagal 1-2★, 3★ ar 4-5★',
    csvDesc: 'Atsisiųsti atsiliepimus CSV formatu',
    copyDesc: 'Kopijuoti į Excel / DI analizei (Ctrl+V)',
    appendDesc: 'PRO: Kaupti iš kelių puslapių',
    appendBtn: '+ Į sąrašą',
    appendProBtn: '🔒 + Kelių psl. sąrašas',
    freeLimit: 'Nemokamai: iki 15 atsiliepimų',
    proActive: '✓ PRO aktyvuotas (Neribota + Sąrašas)',
    invalidKey: 'Neteisingas licencijos raktas',
    verifyError: 'Nepavyko aktyvuoti PRO. Bandykite dar kartą.',
    saveError: 'Nepavyko išsaugoti sąrašo pakeitimų.',
    loadError: 'Nepavyko įkelti išsaugoto sąrašo.',
    copyError: 'Nepavyko nukopijuoti atsiliepimų.',
    buyBtn: '🔓 Atrakinti neribotai — €9.99',
  },
  de: {
    all: 'ALLE',
    revsDesc: 'Nach 1-2★, 3★ oder 4-5★ filtern',
    csvDesc: 'Bewertungen als CSV herunterladen',
    copyDesc: 'Für Excel / KI kopieren (Strg+V)',
    appendDesc: 'PRO: Über mehrere Seiten sammeln',
    appendBtn: '+ Zur Liste',
    appendProBtn: '🔒 + Mehrseiten-Liste',
    freeLimit: 'Gratis-Limit: 15 Bewertungen',
    proActive: '✓ PRO Aktiviert (Unbegrenzt)',
    invalidKey: 'Ungültiger Lizenzschlüssel',
    verifyError: 'PRO konnte nicht aktiviert werden. Bitte erneut versuchen.',
    saveError: 'Änderungen an der Bewertungsliste konnten nicht gespeichert werden.',
    loadError: 'Die gespeicherte Bewertungsliste konnte nicht geladen werden.',
    copyError: 'Bewertungen konnten nicht kopiert werden.',
    buyBtn: '🔓 Unbegrenzt freischalten — €9.99',
  },
  es: {
    all: 'TODO',
    revsDesc: 'Filtrar por 1-2★, 3★ o 4-5★',
    csvDesc: 'Descargar reseñas en archivo CSV',
    copyDesc: 'Copiar para Excel / IA (Ctrl+V)',
    appendDesc: 'PRO: Unir reseñas de varias páginas',
    appendBtn: '+ A la lista',
    appendProBtn: '🔒 + Lista multipágina',
    freeLimit: 'Límite gratis: 15 reseñas',
    proActive: '✓ PRO Activado (Ilimitado)',
    invalidKey: 'Clave no válida',
    verifyError: 'No se pudo activar PRO. Inténtalo de nuevo.',
    saveError: 'No se pudieron guardar los cambios en la lista.',
    loadError: 'No se pudo cargar la lista guardada.',
    copyError: 'No se pudieron copiar las reseñas.',
    buyBtn: '🔓 Desbloquear ilimitado — €9.99',
  },
  fr: {
    all: 'TOUS',
    revsDesc: 'Filtrer par 1-2★, 3★ ou 4-5★',
    csvDesc: 'Télécharger les avis en CSV',
    copyDesc: 'Copier pour Excel / IA (Ctrl+V)',
    appendDesc: 'PRO : Cumuler sur plusieurs pages',
    appendBtn: '+ À la liste',
    appendProBtn: '🔒 + Liste multi-pages',
    freeLimit: 'Limite gratuite : 15 avis',
    proActive: '✓ PRO Activé (Illimité)',
    invalidKey: 'Clé invalide',
    verifyError: 'Impossible d’activer PRO. Réessayez dans un instant.',
    saveError: 'Impossible d’enregistrer les modifications de la liste.',
    loadError: 'Impossible de charger la liste enregistrée.',
    copyError: 'Impossible de copier les avis.',
    buyBtn: '🔓 Débloquer illimité — €9.99',
  },
  pl: {
    all: 'WSZ.',
    revsDesc: 'Filtruj wg ocen 1-2★, 3★ lub 4-5★',
    csvDesc: 'Pobierz opinie jako plik CSV',
    copyDesc: 'Kopiuj do Excel / analizy AI (Ctrl+V)',
    appendDesc: 'PRO: Zbieraj opinie z wielu stron',
    appendBtn: '+ Do listy',
    appendProBtn: '🔒 + Lista wielostronna',
    freeLimit: 'Limit darmowy: 15 opinii',
    proActive: '✓ PRO Aktywne (Bez limitu)',
    invalidKey: 'Nieprawidłowy klucz',
    verifyError: 'Nie udało się aktywować PRO. Spróbuj ponownie.',
    saveError: 'Nie udało się zapisać zmian na liście.',
    loadError: 'Nie udało się wczytać zapisanej listy.',
    copyError: 'Nie udało się skopiować opinii.',
    buyBtn: '🔓 Odblokuj bez limitu — €9.99',
  },
};

const COPY_SVG = `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`;
const CHECK_SVG = `<polyline points="20 6 9 17 4 12"/>`;

const langCode = (navigator.language || 'en').slice(0, 2).toLowerCase();
const t = I18N[langCode] || I18N.en;

const revCountEl = document.getElementById('rev-count');
const revTotalEl = document.getElementById('rev-total');
const cntLowEl = document.getElementById('cnt-low');
const cntMidEl = document.getElementById('cnt-mid');
const cntPosEl = document.getElementById('cnt-pos');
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
const actionStatus = document.getElementById('action-status');
const helpPanel = document.getElementById('help-panel');
const copyIcon = document.getElementById('copy-icon');

filterAllBtn.textContent = t.all;
document.getElementById('help-revs').textContent = t.revsDesc;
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
let helpOpen = safeLocalGet('review_exporter_help') === '1';
let proOpen = false;
let activeFilter = 'all';
let pageReviews = [];
let savedReviews = [];
let ready = false;
let storageReady = false;
let savingReviews = false;

function mergeUniqueReviews(listA, listB = []) {
  const map = new Map();
  for (const list of [listA, listB]) {
    for (const row of list) {
      if (!Array.isArray(row) || row.length !== CSV_HEADER.length + 1) continue;
      const key = JSON.stringify([row[1], row[2], row[3], row[4], row[5], row[7]]);
      const match = map.get(key);
      if (!match || (match[6] !== 'Yes' && row[6] === 'Yes')) map.set(key, row);
    }
  }
  return Array.from(map.values());
}

function getSourcePool() {
  if (isPro && savedReviews.length > 0) {
    return mergeUniqueReviews(savedReviews, pageReviews);
  }
  return pageReviews;
}

function getFilteredReviews(pool = getSourcePool()) {
  if (activeFilter === 'all') return pool;
  return pool.filter(r => r[0] === activeFilter);
}

function updateUIState() {
  if (!ready) return;
  proPill.classList.toggle('visible', isPro);
  btnBuy.hidden = isPro || !GUMROAD_PRODUCT_ID;
  btnAppend.disabled = isPro && (!storageReady || savingReviews || !pageReviews.length);
  btnClear.disabled = !storageReady || savingReviews;

  const pool = getSourcePool();
  cntLowEl.textContent = String(pool.filter(r => r[0] === 'Low').length);
  cntMidEl.textContent = String(pool.filter(r => r[0] === 'Mid').length);
  cntPosEl.textContent = String(pool.filter(r => r[0] === 'Pos').length);

  if (isPro) {
    btnAppend.classList.remove('pro-locked');
    appendLabel.textContent = `${t.appendBtn} (${savedReviews.length})`;
    btnClear.classList.toggle('visible', savedReviews.length > 0);
  } else {
    btnAppend.classList.add('pro-locked');
    appendLabel.textContent = t.appendProBtn;
    btnClear.classList.remove('visible');
  }

  const filtered = getFilteredReviews(pool);
  const totalFiltered = filtered.length;

  if (totalFiltered === 0) {
    revCountEl.textContent = '0';
    revTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
    btnCsv.disabled = true;
    btnCopy.disabled = true;
    return;
  }

  btnCsv.disabled = false;
  btnCopy.disabled = false;

  if (!isPro && totalFiltered > FREE_REVIEW_LIMIT) {
    revCountEl.textContent = String(FREE_REVIEW_LIMIT);
    revTotalEl.textContent = `/ ${totalFiltered}`;
    const lockedCount = totalFiltered - FREE_REVIEW_LIMIT;
    limitTextEl.textContent = `🔒 +${lockedCount}`;
    limitBannerEl.classList.add('visible');
  } else {
    revCountEl.textContent = String(totalFiltered);
    revTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
  }
}

function getExportRows() {
  const filtered = getFilteredReviews();
  const sliced = !isPro && filtered.length > FREE_REVIEW_LIMIT
    ? filtered.slice(0, FREE_REVIEW_LIMIT)
    : filtered;
  // Strip internal bucket element r[0], export columns r[1..8]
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
  safeLocalSet('review_exporter_help', helpOpen ? '1' : '0');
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

btnAppend.addEventListener('click', () => {
  if (!isPro) {
    proOpen = true;
    helpOpen = false;
    syncPanels();
    proInput.focus();
    return;
  }
  if (pageReviews.length) return saveReviews(mergeUniqueReviews(savedReviews, pageReviews));
});

btnClear.addEventListener('click', () => saveReviews([]));

async function saveReviews(next) {
  if (!isPro || !storageReady || savingReviews) return;
  savingReviews = true;
  actionStatus.textContent = '';
  updateUIState();
  try {
    if (next.length) await chrome.storage.local.set({ review_exporter_saved: next });
    else await chrome.storage.local.remove('review_exporter_saved');
    savedReviews = next;
  } catch (_) {
    actionStatus.textContent = t.saveError;
  } finally {
    savingReviews = false;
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
    body: new URLSearchParams({
      product_id: GUMROAD_PRODUCT_ID,
      license_key: cleanKey,
      increment_uses_count: 'true',
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (resp.status >= 500 || resp.status === 429) throw new Error('License service unavailable');
  if (!resp.ok) return false;
  const { success, purchase } = await resp.json().catch(() => ({}));
  return success === true && Boolean(purchase && typeof purchase === 'object' &&
    !Array.isArray(purchase) && !purchase.refunded && !purchase.chargebacked);
}

async function handleVerify() {
  if (!ready || isPro || btnVerify.disabled) return;
  btnVerify.disabled = true;
  try {
    const ok = await verifyLicenseKey(proInput.value);
    if (ok) {
      await chrome.storage.local.set({ review_exporter_pro: LICENSE_SCOPE });
      isPro = true;
      proInput.value = '';
      proStatus.textContent = t.proActive;
      proStatus.style.color = '#10b981';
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
    const store = await chrome.storage.local.get(['review_exporter_saved', 'review_exporter_pro']);
    isPro = store?.review_exporter_pro === LICENSE_SCOPE;
    if (Array.isArray(store?.review_exporter_saved)) {
      savedReviews = mergeUniqueReviews(store.review_exporter_saved);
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
      files: ['review-engine.js'],
    });

    const data = results?.[0]?.result;
    if (Array.isArray(data?.reviews)) pageReviews = mergeUniqueReviews(data.reviews);
  } catch (_) {
    // Protected browser tabs cannot be scanned; saved reviews are still available.
    pageReviews = [];
  } finally {
    ready = true;
    btnVerify.disabled = isPro;
    proStatus.textContent = isPro ? t.proActive : t.freeLimit;
    proStatus.style.color = isPro ? '#10b981' : '#94a3b8';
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
  a.download = `product-reviews-${timestamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

btnCopy.addEventListener('click', async () => {
  const rowsToExport = getExportRows();
  if (rowsToExport.length <= 1) return;
  if (actionStatus.textContent === t.copyError) actionStatus.textContent = '';
  try {
    await navigator.clipboard.writeText(toTsv(rowsToExport));
  } catch (_) {
    actionStatus.textContent = t.copyError;
    return;
  }
  copyIcon.innerHTML = CHECK_SVG;
  copyIcon.style.stroke = '#10b981';

  setTimeout(() => {
    copyIcon.innerHTML = COPY_SVG;
    copyIcon.style.stroke = 'currentColor';
  }, 1200);
});

loadSavedStateAndScan();
