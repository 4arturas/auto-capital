const FREE_LEAD_LIMIT = 15;
// Replace <permalink> and <internal_gumroad_product_id> right after creating the Gumroad product (see OPENCODE_TASK.md)
const CHECKOUT_URL = 'https://arturian534.gumroad.com/l/lead-extractor-pro?wanted=true';
const GUMROAD_PRODUCT_ID = 'v6GdedvLfG2IGyvfyx43NQ==';
const MASTER_DEV_KEYS = ['PRO-2026', 'SILENT-PRO'];

const CSV_HEADER = ['Type', 'Contact', 'Name / Context', 'Domain / Platform', 'Source Title', 'Source URL'];

const I18N = {
  en: {
    all: 'ALL',
    leadsDesc: 'Emails, phones & social profiles found',
    csvDesc: 'Download leads as UTF-8 CSV file',
    copyDesc: 'Copy for Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Merge leads across multiple pages',
    appendBtn: '+ Save to List',
    appendProBtn: '🔒 + Multi-Page List',
    freeLimit: 'Free limit: 15 leads / export',
    proActive: '✓ PRO Unlocked (Unlimited + Multi-Page)',
    invalidKey: 'Invalid license key',
    buyBtn: '🔓 Unlock Unlimited — €9.99',
  },
  lt: {
    all: 'VISI',
    leadsDesc: 'Rasti el. paštai, telefonai ir profiliai',
    csvDesc: 'Atsisiųsti kontaktus CSV formatu',
    copyDesc: 'Kopijuoti į Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Kaupti kontaktus iš kelių puslapių',
    appendBtn: '+ Į sąrašą',
    appendProBtn: '🔒 + Kelių psl. sąrašas',
    freeLimit: 'Nemokamai: iki 15 kontaktų',
    proActive: '✓ PRO aktyvuotas (Neribota + Sąrašas)',
    invalidKey: 'Neteisingas licencijos raktas',
    buyBtn: '🔓 Atrakinti neribotai — €9.99',
  },
  de: {
    all: 'ALLE',
    leadsDesc: 'E-Mails, Telefonnummern & Profile',
    csvDesc: 'Kontakte als CSV herunterladen',
    copyDesc: 'Für Excel / Sheets kopieren (Strg+V)',
    appendDesc: 'PRO: Kontakte über Seiten sammeln',
    appendBtn: '+ Zur Liste',
    appendProBtn: '🔒 + Mehrseiten-Liste',
    freeLimit: 'Gratis-Limit: 15 Kontakte',
    proActive: '✓ PRO Aktiviert (Unbegrenzt)',
    invalidKey: 'Ungültiger Lizenzschlüssel',
    buyBtn: '🔓 Unbegrenzt freischalten — €9.99',
  },
  es: {
    all: 'TODO',
    leadsDesc: 'Correos, teléfonos y perfiles sociales',
    csvDesc: 'Descargar contactos en CSV',
    copyDesc: 'Copiar para Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Acumular contactos de varias páginas',
    appendBtn: '+ A la lista',
    appendProBtn: '🔒 + Lista multipágina',
    freeLimit: 'Límite gratis: 15 contactos',
    proActive: '✓ PRO Activado (Ilimitado)',
    invalidKey: 'Clave no válida',
    buyBtn: '🔓 Desbloquear ilimitado — €9.99',
  },
  fr: {
    all: 'TOUS',
    leadsDesc: 'E-mails, téléphones et profils sociaux',
    csvDesc: 'Télécharger les contacts en CSV',
    copyDesc: 'Copier pour Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO : Cumuler sur plusieurs pages',
    appendBtn: '+ À la liste',
    appendProBtn: '🔒 + Liste multi-pages',
    freeLimit: 'Limite gratuite : 15 contacts',
    proActive: '✓ PRO Activé (Illimité)',
    invalidKey: 'Clé invalide',
    buyBtn: '🔓 Débloquer illimité — €9.99',
  },
  pl: {
    all: 'WSZ.',
    leadsDesc: 'Wykryte e-maile, telefony i profile',
    csvDesc: 'Pobierz kontakty jako plik CSV',
    copyDesc: 'Kopiuj do Excel / Sheets (Ctrl+V)',
    appendDesc: 'PRO: Zbieraj kontakty z wielu stron',
    appendBtn: '+ Do listy',
    appendProBtn: '🔒 + Lista wielostronna',
    freeLimit: 'Limit darmowy: 15 kontaktów',
    proActive: '✓ PRO Aktywne (Bez limitu)',
    invalidKey: 'Nieprawidłowy klucz',
    buyBtn: '🔓 Odblokuj bez limitu — €9.99',
  },
};

const COPY_SVG = `<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`;
const CHECK_SVG = `<polyline points="20 6 9 17 4 12"/>`;

const langCode = (navigator.language || 'en').slice(0, 2).toLowerCase();
const t = I18N[langCode] || I18N.en;

const leadCountEl = document.getElementById('lead-count');
const leadTotalEl = document.getElementById('lead-total');
const cntEmailEl = document.getElementById('cnt-email');
const cntPhoneEl = document.getElementById('cnt-phone');
const cntSocialEl = document.getElementById('cnt-social');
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
document.getElementById('help-leads').textContent = t.leadsDesc;
document.getElementById('help-csv').textContent = t.csvDesc;
document.getElementById('help-copy').textContent = t.copyDesc;
document.getElementById('help-append').textContent = t.appendDesc;

btnBuy.href = CHECKOUT_URL;
btnBuy.textContent = t.buyBtn;

let isPro = localStorage.getItem('lead_extractor_pro') === '1';
let helpOpen = localStorage.getItem('lead_extractor_help') === '1';
let proOpen = false;
let activeFilter = 'all';
let pageLeads = [];
let savedLeads = [];

function getSourcePool() {
  if (isPro && savedLeads.length > 0) {
    return mergeUniqueLeads(savedLeads, pageLeads);
  }
  return pageLeads;
}

function mergeUniqueLeads(listA, listB) {
  const map = new Map();
  for (const row of [...listA, ...listB]) {
    const key = `${row[0]}::${String(row[1] || '').toLowerCase()}`;
    if (!map.has(key)) map.set(key, row);
  }
  return Array.from(map.values());
}

function getFilteredLeads() {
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
  const emailCount = pool.filter(r => r[0] === 'Email').length;
  const phoneCount = pool.filter(r => r[0] === 'Phone').length;
  const socialCount = pool.filter(r => r[0] === 'Social').length;

  cntEmailEl.textContent = String(emailCount);
  cntPhoneEl.textContent = String(phoneCount);
  cntSocialEl.textContent = String(socialCount);

  if (isPro) {
    btnAppend.classList.remove('pro-locked');
    appendLabel.textContent = `${t.appendBtn} (${savedLeads.length})`;
    btnClear.classList.toggle('visible', savedLeads.length > 0);
  } else {
    btnAppend.classList.add('pro-locked');
    appendLabel.textContent = t.appendProBtn;
    btnClear.classList.remove('visible');
  }

  const filtered = getFilteredLeads();
  const totalFiltered = filtered.length;

  if (totalFiltered === 0) {
    leadCountEl.textContent = '0';
    leadTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
    btnCsv.disabled = true;
    btnCopy.disabled = true;
    return;
  }

  btnCsv.disabled = false;
  btnCopy.disabled = false;

  if (!isPro && totalFiltered > FREE_LEAD_LIMIT) {
    leadCountEl.textContent = String(FREE_LEAD_LIMIT);
    leadTotalEl.textContent = `/ ${totalFiltered}`;
    const lockedCount = totalFiltered - FREE_LEAD_LIMIT;
    limitTextEl.textContent = `🔒 +${lockedCount}`;
    limitBannerEl.classList.add('visible');
  } else {
    leadCountEl.textContent = String(totalFiltered);
    leadTotalEl.textContent = '';
    limitBannerEl.classList.remove('visible');
  }
}

function getExportRows() {
  const filtered = getFilteredLeads();
  const rows = !isPro && filtered.length > FREE_LEAD_LIMIT
    ? filtered.slice(0, FREE_LEAD_LIMIT)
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
  localStorage.setItem('lead_extractor_help', helpOpen ? '1' : '0');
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
  if (!pageLeads.length) return;
  savedLeads = mergeUniqueLeads(savedLeads, pageLeads);
  try {
    await chrome.storage.local.set({ lead_extractor_saved: savedLeads });
  } catch (_) {}
  updateUIState();
});

btnClear.addEventListener('click', async () => {
  savedLeads = [];
  try {
    await chrome.storage.local.remove('lead_extractor_saved');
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
      localStorage.setItem('lead_extractor_pro', '1');
      try {
        await chrome.storage.local.set({ lead_extractor_pro: true });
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
    const store = await chrome.storage.local.get(['lead_extractor_saved', 'lead_extractor_pro']);
    if (store?.lead_extractor_pro && !isPro) {
      isPro = true;
      localStorage.setItem('lead_extractor_pro', '1');
    }
    if (Array.isArray(store?.lead_extractor_saved)) {
      savedLeads = store.lead_extractor_saved;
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
      files: ['lead-engine.js'],
    });

    const data = results?.[0]?.result;
    pageLeads = Array.isArray(data?.leads) ? data.leads : [];
    updateUIState();
  } catch (_) {
    pageLeads = [];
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
  a.download = `leads-${timestamp}.csv`;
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
