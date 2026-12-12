const FREE_ROW_LIMIT = 15;
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/unptmq?wanted=true';
const GUMROAD_PRODUCT_ID = 'oonvDqnDc_DQeaC7upUTBw==';
const LICENSE_SCOPE = GUMROAD_PRODUCT_ID || 'development';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];

const I18N = {
  en: {
    rows: 'Rows detected on page',
    csvDesc: 'Download as CSV file',
    copyDesc: 'Copy for Excel / Sheets (Ctrl+V)',
    mode_google_search: 'Mode: Search Results',
    mode_table: 'Mode: HTML Table',
    mode_list: 'Mode: List / Cards',
    mode_none: 'No structured data',
    freeLimit: 'Free limit: 15 rows / export',
    proActive: '✓ PRO Unlocked (Unlimited rows)',
    invalidKey: 'Invalid license key',
    verifyError: 'Could not verify the license. Try again.',
    copyError: 'Could not copy to clipboard.',
    help: 'Help',
    licenseKey: 'License key',
    verify: 'Verify license',
    upgrade: count => `Unlock ${count} more ${count === 1 ? 'row' : 'rows'} with PRO`,
    buyBtn: '🔓 Unlock Unlimited — €9.99',
  },
  lt: {
    rows: 'Puslapyje rasta duomenų eilučių',
    csvDesc: 'Atsisiųsti CSV failą',
    copyDesc: 'Kopijuoti į Excel / Sheets (Ctrl+V)',
    mode_google_search: 'Režimas: Paieškos rezultatai',
    mode_table: 'Režimas: HTML lentelė',
    mode_list: 'Režimas: Sąrašas / Kortelės',
    mode_none: 'Struktūrizuotų duomenų nėra',
    freeLimit: 'Nemokamai: iki 15 eilučių',
    proActive: '✓ PRO aktyvuotas (Neribota)',
    invalidKey: 'Neteisingas licencijos raktas',
    verifyError: 'Nepavyko patikrinti licencijos. Bandykite dar kartą.',
    copyError: 'Nepavyko nukopijuoti į iškarpinę.',
    help: 'Pagalba',
    licenseKey: 'Licencijos raktas',
    verify: 'Patikrinti licenciją',
    upgrade: count => `Atrakinti daugiau eilučių su PRO (+${count})`,
    buyBtn: '🔓 Atrakinti neribotai — €9.99',
  },
  de: {
    rows: 'Erkannte Datenzeilen',
    csvDesc: 'Als CSV-Datei herunterladen',
    copyDesc: 'Für Excel / Sheets kopieren',
    mode_google_search: 'Modus: Suchergebnisse',
    mode_table: 'Modus: HTML-Tabelle',
    mode_list: 'Modus: Liste / Karten',
    mode_none: 'Keine Daten',
    freeLimit: 'Gratis-Limit: 15 Zeilen',
    proActive: '✓ PRO Aktiviert (Unbegrenzt)',
    invalidKey: 'Ungültiger Lizenzschlüssel',
    verifyError: 'Lizenzprüfung fehlgeschlagen. Bitte erneut versuchen.',
    copyError: 'Kopieren in die Zwischenablage fehlgeschlagen.',
    help: 'Hilfe',
    licenseKey: 'Lizenzschlüssel',
    verify: 'Lizenz prüfen',
    upgrade: count => `Weitere Zeilen mit PRO freischalten (+${count})`,
    buyBtn: '🔓 Unbegrenzt freischalten — €9.99',
  },
  es: {
    rows: 'Filas de datos detectadas',
    csvDesc: 'Descargar archivo CSV',
    copyDesc: 'Copiar para Excel / Sheets',
    mode_google_search: 'Modo: Resultados de búsqueda',
    mode_table: 'Modo: Tabla HTML',
    mode_list: 'Modo: Lista / Tarjetas',
    mode_none: 'Sin datos',
    freeLimit: 'Límite gratis: 15 filas',
    proActive: '✓ PRO Activado (Ilimitado)',
    invalidKey: 'Clave no válida',
    verifyError: 'No se pudo verificar la licencia. Inténtalo de nuevo.',
    copyError: 'No se pudo copiar al portapapeles.',
    help: 'Ayuda',
    licenseKey: 'Clave de licencia',
    verify: 'Verificar licencia',
    upgrade: count => `Desbloquear más filas con PRO (+${count})`,
    buyBtn: '🔓 Desbloquear ilimitado — €9.99',
  },
  fr: {
    rows: 'Lignes de données détectées',
    csvDesc: 'Télécharger le fichier CSV',
    copyDesc: 'Copier pour Excel / Sheets',
    mode_google_search: 'Mode : Résultats de recherche',
    mode_table: 'Mode : Tableau HTML',
    mode_list: 'Mode : Liste / Cartes',
    mode_none: 'Aucune donnée',
    freeLimit: 'Limite gratuite : 15 lignes',
    proActive: '✓ PRO Activé (Illimité)',
    invalidKey: 'Clé invalide',
    verifyError: 'Impossible de vérifier la licence. Réessayez.',
    copyError: 'Impossible de copier dans le presse-papiers.',
    help: 'Aide',
    licenseKey: 'Clé de licence',
    verify: 'Vérifier la licence',
    upgrade: count => `Débloquer plus de lignes avec PRO (+${count})`,
    buyBtn: '🔓 Débloquer illimité — €9.99',
  },
  pl: {
    rows: 'Wykryte wiersze danych',
    csvDesc: 'Pobierz plik CSV',
    copyDesc: 'Kopiuj do Excel / Sheets',
    mode_google_search: 'Tryb: Wyniki wyszukiwania',
    mode_table: 'Tryb: Tabela HTML',
    mode_list: 'Tryb: Lista / Karty',
    mode_none: 'Brak danych',
    freeLimit: 'Limit darmowy: 15 wierszy',
    proActive: '✓ PRO Aktywne (Bez limitu)',
    invalidKey: 'Nieprawidłowy klucz',
    verifyError: 'Nie udało się sprawdzić licencji. Spróbuj ponownie.',
    copyError: 'Nie udało się skopiować do schowka.',
    help: 'Pomoc',
    licenseKey: 'Klucz licencyjny',
    verify: 'Sprawdź licencję',
    upgrade: count => `Odblokuj więcej wierszy z PRO (+${count})`,
    buyBtn: '🔓 Odblokuj bez limitu — €9.99',
  },
};

const MODE_SVGS = {
  google_search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  table: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/></svg>`,
  none: `<svg viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>`,
};

const COPY_SVG = `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`;
const CHECK_SVG = `<polyline points="20 6 9 17 4 12"/>`;

const langCode = (navigator.language || 'en').slice(0, 2).toLowerCase();
const t = I18N[langCode] || I18N.en;
document.documentElement.lang = I18N[langCode] ? langCode : 'en';

const rowCountEl = document.getElementById('row-count');
const rowTotalEl = document.getElementById('row-total');
const limitBannerEl = document.getElementById('limit-banner');
const limitTextEl = document.getElementById('limit-text');
const modeBadgeEl = document.getElementById('mode-badge');
const btnCsv = document.getElementById('btn-csv');
const btnCopy = document.getElementById('btn-copy');
const btnHelp = document.getElementById('btn-help');
const btnPro = document.getElementById('btn-pro');
const proPill = document.getElementById('pro-pill');
const proPanel = document.getElementById('pro-panel');
const proForm = document.getElementById('pro-form');
const proInput = document.getElementById('pro-input');
const btnVerify = document.getElementById('btn-verify');
const btnBuy = document.getElementById('btn-buy');
const proStatus = document.getElementById('pro-status');
const helpPanel = document.getElementById('help-panel');
const copyIcon = document.getElementById('copy-icon');
const copyStatus = document.getElementById('copy-status');

btnCsv.setAttribute('aria-label', t.csvDesc);
btnCopy.setAttribute('aria-label', t.copyDesc);
btnHelp.setAttribute('aria-label', t.help);
btnPro.setAttribute('aria-label', t.licenseKey);
proInput.setAttribute('aria-label', t.licenseKey);
btnVerify.setAttribute('aria-label', t.verify);

document.getElementById('help-rows').textContent = t.rows;
document.getElementById('help-csv').textContent = t.csvDesc;
document.getElementById('help-copy').textContent = t.copyDesc;
const helpModeEl = document.getElementById('help-mode');
const helpModeIconEl = document.getElementById('help-mode-icon');

btnBuy.href = CHECKOUT_URL;
btnBuy.textContent = t.buyBtn;

function safeLocalGet(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}
function safeLocalSet(key, val) {
  try { localStorage.setItem(key, val); } catch (_) {}
}
let isPro = safeLocalGet('easy_scraper_pro') === LICENSE_SCOPE;
let helpOpen = safeLocalGet('easy_scraper_help') === '1';
let proOpen = false;
let scannedPage = { type: 'none', rows: [], headerRowCount: 0 };
let copying = false;
let copyResetTimer;

function updateLicenseState() {
  proPill.classList.toggle('visible', isPro);
  proForm.hidden = isPro;
  btnBuy.style.display = isPro || !GUMROAD_PRODUCT_ID ? 'none' : 'flex';
  proStatus.textContent = isPro ? t.proActive : t.freeLimit;
  proStatus.style.color = isPro ? '#10b981' : '#94a3b8';
}

function updateExportState() {
  const { rows, headerRowCount } = scannedPage;
  const totalDataRows = rows.length - headerRowCount;
  const lockedCount = isPro ? 0 : Math.max(0, totalDataRows - FREE_ROW_LIMIT);
  rowCountEl.textContent = totalDataRows - lockedCount;
  rowTotalEl.textContent = lockedCount ? `/ ${totalDataRows}` : '';
  btnCsv.disabled = totalDataRows === 0;
  btnCopy.disabled = copying || totalDataRows === 0;
  limitBannerEl.classList.toggle('visible', lockedCount > 0);
  if (lockedCount) {
    limitTextEl.textContent = `🔒 +${lockedCount}`;
    limitBannerEl.setAttribute('aria-label', t.upgrade(lockedCount));
  }
}

function getExportRows() {
  const { rows, headerRowCount } = scannedPage;
  if (rows.length === headerRowCount) return [];
  return isPro ? rows : rows.slice(0, headerRowCount + FREE_ROW_LIMIT);
}

function syncPanels() {
  helpPanel.classList.toggle('visible', helpOpen);
  btnHelp.classList.toggle('active', helpOpen);
  proPanel.classList.toggle('visible', proOpen);
  btnPro.classList.toggle('active', proOpen);
  btnHelp.setAttribute('aria-expanded', String(helpOpen));
  btnPro.setAttribute('aria-expanded', String(proOpen));
  limitBannerEl.setAttribute('aria-expanded', String(proOpen));
}
syncPanels();

btnHelp.addEventListener('click', () => {
  helpOpen = !helpOpen;
  if (helpOpen) proOpen = false;
  safeLocalSet('easy_scraper_help', helpOpen ? '1' : '0');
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
  const response = await fetch('https://api.gumroad.com/v2/licenses/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({
      product_id: GUMROAD_PRODUCT_ID,
      license_key: cleanKey,
      increment_uses_count: 'true',
    }),
  });

  if (response.status === 429 || response.status >= 500) throw new Error('License service unavailable');
  if (!response.ok) return false;
  const { success, purchase } = await response.json();
  return success === true && !!purchase && typeof purchase === 'object' &&
    !Array.isArray(purchase) && !purchase.refunded && !purchase.chargebacked;
}

proForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (isPro || btnVerify.disabled) return;
  btnVerify.disabled = true;
  try {
    const ok = await verifyLicenseKey(proInput.value);
    if (ok) {
      safeLocalSet('easy_scraper_pro', LICENSE_SCOPE);
      isPro = true;
      proInput.value = '';
      if (proForm.contains(document.activeElement)) btnPro.focus();
      updateLicenseState();
      updateExportState();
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
});

function sanitizeExportCell(cell) {
  const text = String(cell ?? '');
  if (/^[+-]\d+(?:[.,]\d+)?$/.test(text)) return text;
  const leading = text.match(/^[\s\p{Cc}\p{Cf}]*/u)[0];
  return /[\t\r\n]/.test(leading) || /^[=+\-@＝＋－＠]/.test(text.slice(leading.length)) ? `'${text}` : text;
}

function toCsv(rows) {
  return rows
      .map(row =>
          row.map(cell => {
            const str = sanitizeExportCell(cell).replace(/"/g, '""');
            return /[",\n\r]/.test(str) ? `"${str}"` : str;
          }).join(',')
      )
      .join('\r\n');
}

function toTsv(rows) {
  return rows
      .map(row => row.map(cell => {
        const text = sanitizeExportCell(cell).replace(/[\t\r\n\u0085\u2028\u2029]+/g, ' ');
        return text.trimStart().startsWith('"') ? `'${text}` : text;
      }).join('\t'))
      .join('\n');
}

async function scanActivePage() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (Number.isInteger(tab?.id)) {
      const [injection] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['scraper-engine.js'],
      });
      const { type, rows, headerRowCount } = injection?.result || {};
      if (Object.hasOwn(MODE_SVGS, type) && Array.isArray(rows) &&
          Number.isInteger(headerRowCount) && headerRowCount >= 0 && headerRowCount <= rows.length) {
        scannedPage = { type, rows, headerRowCount };
      }
    }
  } catch (_) {
    // Protected browser tabs cannot be scanned.
  }
  const modeSvg = MODE_SVGS[scannedPage.type] || MODE_SVGS.none;
  modeBadgeEl.innerHTML = modeSvg;
  helpModeIconEl.innerHTML = modeSvg;
  helpModeEl.textContent = t[`mode_${scannedPage.type}`] || t.mode_none;
  updateExportState();
}

btnCsv.addEventListener('click', () => {
  const rowsToExport = getExportRows();
  if (!rowsToExport.length) return;
  const csvContent = '\uFEFF' + toCsv(rowsToExport);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

  const a = document.createElement('a');
  a.href = url;
  a.download = `easy-scraper-${timestamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

btnCopy.addEventListener('click', async () => {
  const rowsToExport = getExportRows();
  if (!rowsToExport.length || copying) return;
  copying = true;
  btnCopy.disabled = true;
  copyStatus.textContent = '';
  clearTimeout(copyResetTimer);
  resetCopyIcon();
  try {
    await navigator.clipboard.writeText(toTsv(rowsToExport));
    copyIcon.innerHTML = CHECK_SVG;
    copyIcon.style.stroke = '#10b981';
    copyResetTimer = setTimeout(resetCopyIcon, 1200);
  } catch (_) {
    copyStatus.textContent = t.copyError;
  } finally {
    copying = false;
    btnCopy.disabled = false;
  }
});

function resetCopyIcon() {
  copyIcon.innerHTML = COPY_SVG;
  copyIcon.style.stroke = 'currentColor';
}

updateLicenseState();
scanActivePage();
