(function () {
  function cleanText(str) {
    if (!str) return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  function toAbsUrl(raw) {
    if (!raw) return '';
    const s = String(raw).trim();
    if (!s || s.startsWith('data:') || s.startsWith('javascript:') || s === '#') return '';
    try {
      return new URL(s, window.location.href).href;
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
    'chf': 'CHF',
    'c$': 'CAD',
    'a$': 'AUD'
  };

  function parseMoney(raw, fallbackCurrency) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
      return { amount: Math.round(raw * 100) / 100, currency: fallbackCurrency || '' };
    }
    const text = cleanText(raw);
    if (!text) return null;

    let currency = fallbackCurrency || '';
    const isoMatch = text.match(/\b(EUR|USD|GBP|PLN|SEK|NOK|DKK|CHF|CAD|AUD|JPY|CZK|HUF|RON|INR)\b/i);
    if (isoMatch) {
      currency = isoMatch[1].toUpperCase();
    } else {
      for (const [sym, code] of Object.entries(CURRENCY_MAP)) {
        if (text.toLowerCase().includes(sym)) {
          currency = code;
          break;
        }
      }
    }

    const neg = /(?:^-|\(\s*[$€£]|refund)/i.test(text) ? -1 : 1;
    const numMatch = text.match(/(\d{1,3}(?:[.,\s]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
    if (!numMatch) return null;
    let numStr = numMatch[1].replace(/\s+/g, '');
    const lastComma = numStr.lastIndexOf(',');
    const lastDot = numStr.lastIndexOf('.');
    if (lastComma > -1 && lastDot > -1) {
      if (lastComma > lastDot) {
        numStr = numStr.replace(/\./g, '').replace(',', '.');
      } else {
        numStr = numStr.replace(/,/g, '');
      }
    } else if (lastComma > -1) {
      const decimals = numStr.length - lastComma - 1;
      numStr = decimals === 3 ? numStr.replace(/,/g, '') : numStr.replace(',', '.');
    }

    const amount = parseFloat(numStr);
    if (!Number.isFinite(amount) || amount < 0 || amount > 100000000) return null;
    return {
      amount: Math.round(amount * neg * 100) / 100,
      currency
    };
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
    if (!s) return 'Paid';
    if (s.includes('refund') || s.includes('grąžin') || s.includes('erstattet') || s.includes('rembours') || s.includes('reembols') || s.includes('zwrot')) {
      return 'Refunded';
    }
    if (s.includes('cancel') || s.includes('atšauk') || s.includes('storniert') || s.includes('annulé') || s.includes('anulow')) {
      return 'Cancelled';
    }
    if (s.includes('return') || s.includes('retour')) {
      return 'Returned';
    }
    if (s.includes('pending') || s.includes('unpaid') || s.includes('open') || s.includes('due') || s.includes('processing') || s.includes('laukiama')) {
      return 'Pending';
    }
    if (s.includes('deliver') || s.includes('shipped') || s.includes('pristatyta') || s.includes('geliefert')) {
      return 'Delivered';
    }
    return 'Paid';
  }

  function findInvoiceLink(rootEl) {
    if (!rootEl) return '';
    const links = Array.from(rootEl.querySelectorAll('a[href]'));
    for (const a of links) {
      const href = a.getAttribute('href') || '';
      const label = `${cleanText(a.textContent)} ${a.getAttribute('aria-label') || ''} ${a.getAttribute('title') || ''} ${href}`.toLowerCase();
      if (
        href.toLowerCase().endsWith('.pdf') ||
        a.hasAttribute('download') ||
        /\b(?:invoice|receipt|bill|pdf|statement|download|tax\s+document|sąskait|kvitas|rechnung|beleg|facture|reçu|faktura|paragon)\b/i.test(label)
      ) {
        const abs = toAbsUrl(href);
        if (abs) return abs;
      }
    }
    return '';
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
    if (!totalObj) return;

    const date = cleanText(entry.date || '').slice(0, 32);
    const orderId = cleanText(entry.orderId || '').slice(0, 60);
    if (!date && !orderId) return;

    const currency = cleanText(totalObj.currency || entry.currency || '').toUpperCase();
    const subObj = typeof entry.subtotal === 'object' && entry.subtotal !== null
      ? entry.subtotal
      : parseMoney(entry.subtotal, currency);
    const taxObj = typeof entry.tax === 'object' && entry.tax !== null
      ? entry.tax
      : parseMoney(entry.tax, currency);
    const shipObj = typeof entry.shipping === 'object' && entry.shipping !== null
      ? entry.shipping
      : parseMoney(entry.shipping, currency);

    // Compute missing subtotal automatically when Total and Tax are both present
    let finalSub = subObj;
    if (!finalSub && taxObj && totalObj.amount >= taxObj.amount) {
      const shipVal = shipObj ? shipObj.amount : 0;
      const calc = Math.round((totalObj.amount - taxObj.amount - shipVal) * 100) / 100;
      if (calc >= 0) finalSub = { amount: calc, currency };
    }

    const merchant = cleanText(entry.merchant || defaultMerchant).slice(0, 70);
    const itemsDesc = cleanText(entry.items || '').slice(0, 220);
    const status = normalizeStatus(entry.status || (totalObj.amount < 0 ? 'Refunded' : 'Paid'));
    const invoiceUrl = toAbsUrl(entry.invoiceUrl || '');

    const dedupeKey = `${merchant.toLowerCase()}::${orderId.toLowerCase()}::${date.toLowerCase()}::${fmtMoney(totalObj)}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const bucket = status === 'Refunded' || status === 'Cancelled' || status === 'Returned'
      ? 'Ref'
      : invoiceUrl
      ? 'Pdf'
      : 'Paid';

    orders.push([
      bucket,
      date,
      orderId,
      merchant,
      itemsDesc,
      fmtMoney(finalSub),
      fmtMoney(taxObj),
      fmtMoney(shipObj),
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
        status: node.orderStatus || node.paymentStatus || 'Paid',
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

    const headerCells = Array.from(rows[0].querySelectorAll('th, td, [role="columnheader"], [role="gridcell"]')).map(c =>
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
    // Prefer an ID-like column, but never a date/time column such as "Order Date".
    let idxId = headerCells.findIndex(
      h =>
        /(?:order|invoice|receipt|transaction|number|\bid\b|\bref\b|\bnr\b|#|numer|rechnung|facture|faktura)/i.test(h) &&
        !/\b(?:date|time|datum|data|fecha|created|issued)\b/i.test(h)
    );
    if (idxId < 0) {
      idxId = headerCells.findIndex(
        h =>
          /(?:order|invoice|receipt|number|id|ref|nr|#|numer|rechnung|facture|faktura)/i.test(h) &&
          !/\b(?:date|time|datum|data|fecha|created|issued)\b/i.test(h)
      );
    }
    const idxMerchant = findCol(/\b(?:merchant|vendor|seller|store|supplier|payee|pardavėj|tiekėj|händler)\b/i);
    const idxDesc = findCol(/\b(?:item|product|description|plan|service|summary|detail|prek|aprašym|beschreibung)\b/i);
    const idxSub = findCol(/\b(?:subtotal|net|netto|be\s+pvm|excl)\b/i);
    const idxTax = findCol(/\b(?:tax|vat|gst|hst|mwst|ust|tva|iva|pvm)\b/i);
    const idxShip = findCol(/\b(?:shipping|delivery|freight|postage|pristatym|versand)\b/i);
    const idxTotal = findCol(/\b(?:total|amount|paid|price|charge|sum|suma|betrag|gesamt|montant|kwota)\b/i);
    const idxStatus = findCol(/\b(?:status|state|payment|būsena|zustand|statut)\b/i);

    for (let r = 1; r < rows.length; r++) {
      const rowEl = rows[r];
      const cells = Array.from(rowEl.querySelectorAll('td, [role="cell"], [role="gridcell"]'));
      if (cells.length < 2) continue;
      const cellTexts = cells.map(c => cleanText(c.innerText || c.textContent || ''));
      const rowJoined = cellTexts.join(' | ');

      const dateVal = (idxDate >= 0 ? extractDate(cellTexts[idxDate]) : '') || extractDate(rowJoined);
      let idVal = idxId >= 0 ? cleanText(cellTexts[idxId]) : '';
      if (idVal && idVal.length > 36) idVal = extractOrderId(idVal);
      if (!idVal) idVal = extractOrderId(rowJoined);

      // Determine Total Amount
      let totalMoney = idxTotal >= 0 && cells[idxTotal] ? parseMoney(cellTexts[idxTotal]) : null;
      if (!totalMoney) {
        // Fallback: pick last monetary cell that is not tax/shipping
        const moneyCols = [];
        cellTexts.forEach((txt, ci) => {
          if (ci === idxTax || ci === idxShip || ci === idxSub) return;
          if (/[€$£¥]|\b(?:EUR|USD|GBP|PLN|SEK|CHF|CAD|AUD)\b/i.test(txt)) {
            const pm = parseMoney(txt);
            if (pm) moneyCols.push(pm);
          }
        });
        if (moneyCols.length > 0) totalMoney = moneyCols[moneyCols.length - 1];
      }
      if (!totalMoney) continue;

      const subMoney = idxSub >= 0 && cellTexts[idxSub] ? parseMoney(cellTexts[idxSub], totalMoney.currency) : null;
      const taxMoney = idxTax >= 0 && cellTexts[idxTax] ? parseMoney(cellTexts[idxTax], totalMoney.currency) : null;
      const shipMoney = idxShip >= 0 && cellTexts[idxShip] ? parseMoney(cellTexts[idxShip], totalMoney.currency) : null;
      const statusRaw = idxStatus >= 0 && cellTexts[idxStatus] ? cellTexts[idxStatus] : rowJoined;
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

    const dateVal = extractDate(
      card.querySelector('time, [class*="order-date" i], [class*="date" i]')?.textContent || fullText
    );
    const orderId =
      cleanText(card.getAttribute('data-order-id') || card.getAttribute('data-invoice-id') || '') ||
      extractOrderId(card.querySelector('[class*="order-id" i], [class*="order-number" i], [class*="invoice-number" i]')?.textContent || fullText);

    // Extract labeled amounts inside card text (Total, Tax/VAT, Shipping, Subtotal)
    let totalMoney = null;
    const totalLabelMatch = fullText.match(
      /(?:order\s+total|grand\s+total|total\s+amount|amount\s+paid|total)[:\s]*([€$£¥]?\s*\d[\d.,\s]*(?:\s*(?:EUR|USD|GBP|PLN|SEK|CHF|CAD|AUD))?)/i
    );
    if (totalLabelMatch) totalMoney = parseMoney(totalLabelMatch[1]);
    if (!totalMoney) {
      const totalNode = card.querySelector('[class*="order-total" i], [class*="total-amount" i], [class*="grand-total" i], [class*="amount" i], [class*="price" i]');
      if (totalNode) totalMoney = parseMoney(totalNode.textContent);
    }
    if (!totalMoney) continue;

    const taxMatch = fullText.match(/(?:vat|tax|gst|mwst|pvm|tva|iva)[:\s]*([€$£¥]?\s*\d[\d.,]*)/i);
    const shipMatch = fullText.match(/(?:shipping|delivery|postage)[:\s]*([€$£¥]?\s*\d[\d.,]*)/i);
    const subMatch = fullText.match(/(?:subtotal|net)[:\s]*([€$£¥]?\s*\d[\d.,]*)/i);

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
      subtotal: subMatch ? parseMoney(subMatch[1], totalMoney.currency) : null,
      tax: taxMatch ? parseMoney(taxMatch[1], totalMoney.currency) : null,
      shipping: shipMatch ? parseMoney(shipMatch[1], totalMoney.currency) : null,
      total: totalMoney,
      currency: totalMoney.currency,
      status: statusNode?.textContent || fullText,
      invoiceUrl: findInvoiceLink(card)
    });
  }

  return { orders };
})();
