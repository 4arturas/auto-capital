(function () {
  function cleanText(str) {
    if (!str) return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  function toAbsUrl(raw) {
    if (!raw) return '';
    const s = String(raw).trim();
    if (!s || s.startsWith('#')) return '';
    try {
      const url = new URL(s, document.baseURI);
      return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch (_) {
      return '';
    }
  }

  const CURRENCY_MAP = {
    '€': 'EUR',
    '$': 'USD',
    '£': 'GBP',
    '¥': 'JPY',
    'zł': 'PLN',
    'kr': 'SEK',
    'kč': 'CZK',
    '₹': 'INR',
    'c$': 'CAD',
    'a$': 'AUD'
  };

  const CURRENCY_CODES = 'EUR|USD|GBP|PLN|SEK|NOK|DKK|CHF|CAD|AUD|JPY|CZK|HUF|RON|INR';
  const ISO_CURRENCY = new RegExp(`^(?:${CURRENCY_CODES})$`, 'i');
  const CURRENCY_TOKEN = String.raw`${CURRENCY_CODES}|[ca]\$|[$€£¥₹]|zł|kr|kč`;
  const MONEY_TOKEN = new RegExp(
    String.raw`^(?<open>\()?\s*(?<sign>[-+\u2212])?\s*(?<prefix>${CURRENCY_TOKEN})?\s*(?<innerSign>[-+\u2212])?\s*` +
    String.raw`(?<digits>\d+(?:[., ]\d+)*)(?:\s*(?<suffix>${CURRENCY_TOKEN})(?!\p{L}))?(?:\s*(?<close>\)))?(?=$|\s)`,
    'iu'
  );

  function parseMoney(raw, fallbackCurrency = '', allowTrailingText = false) {
    const currencyHint = typeof fallbackCurrency === 'string' && ISO_CURRENCY.test(fallbackCurrency)
      ? fallbackCurrency.toUpperCase() : '';
    if (typeof raw === 'number') {
      return Number.isFinite(raw) && Math.abs(raw) <= 100000000
        ? { amount: Math.round(raw * 100) / 100, currency: currencyHint }
        : null;
    }
    if (typeof raw !== 'string') return null;
    const text = cleanText(raw);
    const match = text.match(MONEY_TOKEN);
    if (!match) return null;
    const trailing = text.slice(match[0].length).trim();
    if (trailing && (!allowTrailingText || /^[%.,)]/.test(trailing))) return null;

    const { open, close, sign, innerSign, prefix, suffix, digits } = match.groups;
    if (Boolean(open) !== Boolean(close) || (sign && innerSign) || (open && (sign || innerSign))) return null;
    const fraction = digits.match(/([.,])(\d{1,2})$/);
    const whole = fraction ? digits.slice(0, fraction.index) : digits;
    if (!/^(?:\d+|\d{1,3}([., ])\d{3}(?:\1\d{3})*)$/.test(whole) || (fraction && whole.includes(fraction[1]))) {
      return null;
    }
    const amount = Number(whole.replace(/[., ]/g, '') + (fraction ? `.${fraction[2]}` : ''));
    if (!Number.isFinite(amount) || amount > 100000000) return null;

    const tokens = [prefix, suffix].filter(Boolean);
    const iso = tokens.find(token => ISO_CURRENCY.test(token));
    const symbol = tokens.map(token => token.toLowerCase()).find(token => CURRENCY_MAP[token]);
    const symbolCurrency = CURRENCY_MAP[symbol] || '';
    const currency = iso?.toUpperCase() ||
      (symbol === '$' || symbol === 'kr' ? currencyHint || symbolCurrency : symbolCurrency || currencyHint);
    const negative = open || /^[-\u2212]$/.test(sign || innerSign || '');
    return { amount: negative ? -amount : amount, currency };
  }

  function fmtMoney(obj) {
    if (!obj || typeof obj.amount !== 'number' || !Number.isFinite(obj.amount)) return '';
    return obj.amount.toFixed(2);
  }

  const DATE_REGEX =
    /\b(\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4})\b/i;

  const ORDER_ID_REGEX =
    /(?:(?:#|No\.?|Nr\.?|Order\s*#?|Invoice\s*#?|Receipt\s*#?|Ref\s*#?)\s*([A-Z0-9][A-Z0-9-_]{2,28})|\b(INV-[A-Z0-9-]{3,24}|ORD-[A-Z0-9-]{3,24}|\d{3}-\d{7}-\d{7})\b)/i;

  function extractDate(text) {
    const s = cleanText(text);
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);
    const m = s.match(DATE_REGEX);
    return m ? cleanText(m[1]) : '';
  }

  function extractOrderId(text) {
    const s = cleanText(text);
    if (!s) return '';
    const m = s.match(ORDER_ID_REGEX);
    if (!m) return '';
    return cleanText(m[1] || m[2] || '');
  }

  function normalizeStatus(raw) {
    const s = cleanText(raw).toLowerCase();
    if (s.includes('refund') || s.includes('grąžin') || s.includes('erstattet') || s.includes('rembours') || s.includes('reembols') || s.includes('zwrot')) {
      return 'Refunded';
    }
    if (s.includes('cancel') || s.includes('atšauk') || s.includes('storniert') || s.includes('annulé') || s.includes('anulow')) {
      return 'Cancelled';
    }
    if (s.includes('return') || s.includes('retour')) {
      return 'Returned';
    }
    if (s.includes('pending') || s.includes('unpaid') || s.includes('not paid') || s.includes('open') || s.includes('due') || s.includes('processing') || s.includes('laukiama') || /\bpartial(?:ly)? (?:paid|payment)\b/.test(s)) {
      return 'Pending';
    }
    if (s.includes('deliver') || s.includes('shipped') || s.includes('pristatyta') || s.includes('geliefert')) {
      return 'Delivered';
    }
    if (/\b(?:paid|(?:order|payment)paid|payment\s*completed?|settled|apmokėta|bezahlt|pagado|payé|opłacono)\b/i.test(s)) {
      return 'Paid';
    }
    return 'Unknown';
  }

  function findInvoiceLink(rootEl) {
    if (!rootEl) return '';
    let invoice = '';
    for (const a of rootEl.querySelectorAll('a[href]')) {
      const abs = toAbsUrl(a.getAttribute('href'));
      if (!abs) continue;
      const pathname = new URL(abs).pathname;
      if (/\.pdf$/i.test(pathname)) return abs;
      const label = `${cleanText(a.textContent)} ${a.getAttribute('aria-label') || ''} ${a.getAttribute('title') || ''} ${pathname}`;
      if (!invoice && /\b(?:invoices?|receipts?|bill|pdf|statement|tax\s+document|sąskait\p{L}*|kvitas|rechnung|beleg|facture|reçu|faktura|paragon)\b/iu.test(label)) {
        invoice = abs;
      }
    }
    return invoice;
  }

  const pageUrl = window.location.href;
  const defaultMerchant = cleanText(
    document.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ||
      window.location.hostname.replace(/^(?:www|app|billing|account|my|shop|store)\./i, '') ||
      'Merchant'
  ).slice(0, 60);

  const orders = [];
  const seenKeys = new Set();

  function addOrder(entry) {
    if (!entry) return;
    const totalObj = typeof entry.total === 'object' && entry.total !== null
      ? entry.total
      : parseMoney(entry.total, entry.currency);
    if (!Number.isFinite(totalObj?.amount)) return;

    const date = cleanText(entry.date || '').slice(0, 32);
    const orderId = cleanText(entry.orderId || '').slice(0, 60);
    if (!date && !orderId) return;

    const currency = cleanText(totalObj.currency || entry.currency || '').toUpperCase();
    const asMoney = raw => raw && typeof raw === 'object' ? raw : parseMoney(raw, currency);
    const inOrderCurrency = money => money && (!money.currency || money.currency === currency) ? money : null;
    const subObj = asMoney(entry.subtotal);
    const taxObj = inOrderCurrency(asMoney(entry.tax));
    const shipObj = asMoney(entry.shipping);
    const shipping = inOrderCurrency(shipObj);

    // Compute missing subtotal automatically when Total and Tax are both present
    let finalSub = inOrderCurrency(subObj);
    if (!subObj && taxObj && (!shipObj || shipping) && totalObj.amount >= 0 && totalObj.amount >= taxObj.amount) {
      const shipVal = shipping?.amount ?? 0;
      const calc = Math.round((totalObj.amount - taxObj.amount - shipVal) * 100) / 100;
      if (calc >= 0) finalSub = { amount: calc, currency };
    }

    const merchant = cleanText(entry.merchant || defaultMerchant).slice(0, 70);
    const itemsDesc = cleanText(entry.items || '').slice(0, 220);
    const parsedStatus = normalizeStatus(entry.status);
    const status = parsedStatus === 'Unknown' && totalObj.amount < 0 ? 'Refunded' : parsedStatus;
    const invoiceUrl = toAbsUrl(entry.invoiceUrl || '');

    const dedupeKey = JSON.stringify([merchant.toLowerCase(), orderId.toLowerCase(), date.toLowerCase(), fmtMoney(totalObj), currency]);
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const bucket = status === 'Refunded' || status === 'Cancelled' || status === 'Returned'
      ? 'Ref'
      : invoiceUrl
      ? 'Pdf'
      : status;

    orders.push([
      bucket,
      date,
      orderId,
      merchant,
      itemsDesc,
      fmtMoney(finalSub),
      fmtMoney(taxObj),
      fmtMoney(shipping),
      fmtMoney(totalObj),
      currency,
      status,
      invoiceUrl,
      pageUrl
    ]);
  }

  // 1. Parse JSON-LD Order / Invoice objects
  function walkJsonLd(node) {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(walkJsonLd);
      return;
    }
    if (typeof node !== 'object') return;
    if (node['@graph']) walkJsonLd(node['@graph']);

    const rawType = Array.isArray(node['@type']) ? node['@type'].join(' ') : String(node['@type'] || '');
    if (/\b(?:Order|Invoice)\b/i.test(rawType)) {
      const sellerName = typeof node.seller === 'string'
        ? node.seller
        : (node.seller?.name || node.broker?.name || node.provider?.name || defaultMerchant);
      const itemsArr = Array.isArray(node.orderedItem)
        ? node.orderedItem.map(it => cleanText(it?.orderedItem?.name || it?.name || '')).filter(Boolean)
        : [];
      const totalVal = node.totalPaymentDue?.value ?? node.totalPaymentDue ?? node.price ?? node.amount;
      const curr = node.priceCurrency || node.totalPaymentDue?.currency || '';
      addOrder({
        date: extractDate(node.orderDate || node.paymentDueDate || node.dateCreated || ''),
        orderId: node.orderNumber || node.confirmationNumber || node.identifier || '',
        merchant: sellerName,
        items: itemsArr.join('; ') || cleanText(node.description || ''),
        total: totalVal,
        currency: curr,
        status: node.orderStatus || node.paymentStatus,
        invoiceUrl: node.url || node.paymentUrl || ''
      });
    }
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try {
      walkJsonLd(JSON.parse(s.textContent));
    } catch (_) {}
  });

  // 2. Scan Billing / Invoice / Order History HTML Tables & ARIA Grids
  const tables = Array.from(document.querySelectorAll('table, [role="table"], [role="grid"]'));
  for (const tbl of tables) {
    if (orders.length >= 600) break;
    const rows = Array.from(tbl.querySelectorAll('tr, [role="row"]'));
    if (rows.length < 2) continue;

    const headerCells = Array.from(rows[0].querySelectorAll('th, td, [role="columnheader"], [role="gridcell"], [role="cell"]')).map(c =>
      cleanText(c.textContent).toLowerCase()
    );
    const headerJoined = headerCells.join(' | ');
    const looksLikeOrderTable =
      /\b(?:invoice|order|receipt|date|billing|amount|total|status|payment|transaction|sąskait|užsakym|rechnung|bestellung|facture|commande|faktura|zamówien)\b/i.test(
        headerJoined
      );
    if (!looksLikeOrderTable && headerCells.length < 3) continue;

    const findCol = regex => headerCells.findIndex(h => regex.test(h));
    const idxDate = findCol(/\b(?:date|issued|created|time|data|datum|fecha)\b/i);
    let idxId = findCol(/\b(?:id|number|reference|ref|no|nr|numer)\b|#/i);
    if (idxId < 0) {
      idxId = findCol(/^(?:order|invoice|receipt|transaction|rechnung|facture|faktura)$/i);
    }
    const idxMerchant = findCol(/\b(?:merchant|vendor|seller|store|supplier|payee|pardavėj|tiekėj|händler)\b/i);
    const idxDesc = findCol(/\b(?:item|product|description|plan|service|summary|detail|prek|aprašym|beschreibung)\b/i);
    const idxSub = findCol(/\b(?:subtotal|net|netto|be\s+pvm|excl)\b/i);
    const idxTax = findCol(/\b(?:tax|vat|gst|hst|mwst|ust|tva|iva|pvm)\b/i);
    const idxShip = findCol(/\b(?:shipping|delivery|freight|postage|pristatym|versand)\b/i);
    const idxStatus = findCol(/\b(?:status|state|būsena|zustand|statut)\b|^payment$/i);
    const idxCurrency = findCol(/\b(?:currency|valiuta|währung|moneda|devise|waluta)\b/i);
    const otherCols = new Set([idxDate, idxId, idxMerchant, idxDesc, idxSub, idxTax, idxShip, idxStatus, idxCurrency]);
    const findTotalCol = regex => headerCells.findIndex((h, i) => !otherCols.has(i) && regex.test(h));
    let idxTotal = findTotalCol(/\b(?:total|gesamt)\b/i);
    if (idxTotal < 0) idxTotal = findTotalCol(/\b(?:amount|paid|price|charge|sum|suma|betrag|montant|kwota)\b/i);

    for (let r = 1; r < rows.length; r++) {
      const rowEl = rows[r];
      const cells = Array.from(rowEl.querySelectorAll('td, th, [role="cell"], [role="gridcell"], [role="rowheader"]'));
      if (cells.length < 2) continue;
      const cellTexts = cells.map(c => cleanText(c.innerText || c.textContent || ''));
      const rowJoined = cellTexts.join(' | ');

      const dateVal = (idxDate >= 0 ? extractDate(cellTexts[idxDate]) : '') || extractDate(rowJoined);
      let idVal = idxId >= 0 ? cleanText(cellTexts[idxId]) : '';
      if (idVal && idVal.length > 36) idVal = extractOrderId(idVal);
      if (!idVal) idVal = extractOrderId(rowJoined);

      const currency = cellTexts[idxCurrency];
      let totalMoney = parseMoney(cellTexts[idxTotal], currency);
      if (idxTotal < 0) {
        for (let ci = cellTexts.length - 1; ci >= 0; ci--) {
          if (otherCols.has(ci)) continue;
          if (parseMoney(cellTexts[ci])?.currency) {
            totalMoney = parseMoney(cellTexts[ci], currency);
            break;
          }
        }
      }
      if (!totalMoney) continue;

      const subMoney = idxSub >= 0 && cellTexts[idxSub] ? parseMoney(cellTexts[idxSub], totalMoney.currency) : null;
      const taxMoney = idxTax >= 0 && cellTexts[idxTax] ? parseMoney(cellTexts[idxTax], totalMoney.currency) : null;
      const shipMoney = idxShip >= 0 && cellTexts[idxShip] ? parseMoney(cellTexts[idxShip], totalMoney.currency) : null;
      const statusRaw = cellTexts[idxStatus];
      const descVal = idxDesc >= 0 && cellTexts[idxDesc] ? cellTexts[idxDesc] : '';
      const merchVal = idxMerchant >= 0 && cellTexts[idxMerchant] ? cellTexts[idxMerchant] : defaultMerchant;
      const invLink = findInvoiceLink(rowEl);

      addOrder({
        date: dateVal,
        orderId: idVal,
        merchant: merchVal,
        items: descVal,
        subtotal: subMoney,
        tax: taxMoney,
        shipping: shipMoney,
        total: totalMoney,
        currency: totalMoney.currency,
        status: statusRaw,
        invoiceUrl: invLink
      });
    }
  }

  // 3. Scan E-Commerce & SaaS Order History Cards
  const cardSelectors = [
    '[data-order-id]',
    '[data-invoice-id]',
    '[data-testid*="order-card" i]',
    '[data-testid*="order-item" i]',
    '[data-testid*="invoice-row" i]',
    '.order-card',
    '.js-order-card',
    '.order-box',
    '.order-item',
    '.invoice-card',
    '.billing-row',
    '[class*="OrderCard"]',
    '[class*="order-card" i]',
    '[class*="order-history-item" i]',
    '[class*="invoice-item" i]',
    'article[class*="order" i]',
    'section[class*="order-card" i]'
  ].join(', ');

  const cards = Array.from(document.querySelectorAll(cardSelectors));
  for (const card of cards) {
    if (orders.length >= 600) break;
    const nested = card.querySelectorAll('[data-order-id], .order-card, .js-order-card, [data-testid*="order-card" i], [class*="OrderCard"]');
    if (nested.length > 1) continue;

    const fullText = cleanText(card.innerText || card.textContent || '');
    if (fullText.length < 15 || fullText.length > 4000) continue;

    const dateNode = card.querySelector('time, [class*="order-date" i], [class*="date" i]');
    const dateVal = extractDate(dateNode?.getAttribute('datetime')) || extractDate(dateNode?.textContent) || extractDate(fullText);
    const orderId =
      cleanText(card.getAttribute('data-order-id') || card.getAttribute('data-invoice-id') || '') ||
      extractOrderId(card.querySelector('[class*="order-id" i], [class*="order-number" i], [class*="invoice-number" i]')?.textContent || fullText);

    const readAmount = (label, currency) => {
      const match = label.exec(fullText);
      return match && parseMoney(fullText.slice(match.index + match[0].length), currency, true);
    };
    const totalNode = card.querySelector('[class*="order-total" i], [class*="invoice-total" i], [class*="total-amount" i], [class*="grand-total" i]');
    const totalMoney = readAmount(/\b(?:order total|grand total|total amount|amount paid)\b[:\s]*/i) ||
      parseMoney(totalNode?.textContent) ||
      readAmount(/(?:^|[\s|])total\b[:\s]*/i);
    if (!totalMoney) continue;

    const itemTitles = Array.from(
      card.querySelectorAll('[class*="item-title" i], [class*="product-title" i], [class*="product-name" i], h3, h4, a[href*="/product" i], a[href*="/dp/" i]')
    )
      .map(el => cleanText(el.textContent))
      .filter(t => t.length >= 3 && !/^(?:invoice|order details|view order|track package|buy again)$/i.test(t));

    const uniqueTitles = Array.from(new Set(itemTitles)).slice(0, 4);
    const statusNode = card.querySelector('[class*="status" i], [class*="delivery" i], [class*="badge" i]');

    addOrder({
      date: dateVal,
      orderId,
      merchant: defaultMerchant,
      items: uniqueTitles.join('; '),
      subtotal: readAmount(/\b(?:subtotal|net)\b[:\s]*/i, totalMoney.currency),
      tax: readAmount(/\b(?:vat|tax|gst|mwst|pvm|tva|iva)\b[:\s]*/i, totalMoney.currency),
      shipping: readAmount(/\b(?:shipping|delivery|postage)\b[:\s]*/i, totalMoney.currency),
      total: totalMoney,
      currency: totalMoney.currency,
      status: statusNode?.textContent,
      invoiceUrl: findInvoiceLink(card)
    });
  }

  return { orders };
})();
