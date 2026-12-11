(function () {
  const MAX_PAGE_ITEMS = 2000;

  function cleanText(str) {
    if (str === null || str === undefined) return '';
    if (typeof str === 'object') return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  // Card headings are often visually truncated ("A Light in the ...") while the
  // anchor keeps the full product name in its title attribute. Prefer the full
  // attribute whenever the visible text is truncated or clearly shorter.
  function pickFullTitle(visibleText, titleAttr) {
    const visible = cleanText(visibleText);
    const attr = cleanText(titleAttr);
    if (!attr) return visible;
    if (!visible) return attr;
    if (/(?:\.\.\.|…)\s*$/.test(visible) && attr.length >= visible.length) return attr;
    return visible;
  }

  function toAbsUrl(raw) {
    const s = cleanText(raw);
    if (!s) return '';
    try {
      const u = new URL(s, window.location.href);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      return u.href;
    } catch (_) {
      return '';
    }
  }

  // Ordered from most specific multi-char symbols to generic single-char symbols
  const CURRENCY_TOKENS = [
    ['c$', 'CAD'],
    ['ca$', 'CAD'],
    ['can$', 'CAD'],
    ['a$', 'AUD'],
    ['au$', 'AUD'],
    ['nz$', 'NZD'],
    ['hk$', 'HKD'],
    ['us$', 'USD'],
    ['r$', 'BRL'],
    ['mx$', 'MXN'],
    ['chf', 'CHF'],
    ['zł', 'PLN'],
    ['kč', 'CZK'],
    ['kr', 'SEK'],
    ['€', 'EUR'],
    ['£', 'GBP'],
    ['¥', 'JPY'],
    ['₹', 'INR'],
    ['₺', 'TRY'],
    ['$', 'USD']
  ];

  const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK', 'HUF']);
  const COMMA_DECIMAL_LANGS = new Set([
    'de', 'lt', 'fr', 'es', 'pl', 'it', 'nl', 'pt', 'sv', 'da', 'nb', 'nn', 'no',
    'fi', 'cs', 'sk', 'hu', 'ro', 'bg', 'hr', 'sl', 'et', 'lv', 'el', 'tr', 'uk'
  ]);
  const COMMA_DECIMAL_CURRENCIES = new Set(['EUR', 'PLN', 'CZK', 'SEK', 'NOK', 'DKK', 'HUF', 'RON', 'TRY', 'BRL']);

  function detectDefaultCurrency() {
    const metaCurr = document.querySelector(
      'meta[property="product:price:currency"], meta[property="og:price:currency"], [itemprop="priceCurrency"]'
    );
    const mc = cleanText(metaCurr?.getAttribute?.('content') || metaCurr?.textContent || '').toUpperCase();
    if (/^[A-Z]{3}$/.test(mc)) return mc;
    const shopifyCurr = cleanText(window.Shopify?.currency?.active || '').toUpperCase();
    if (/^[A-Z]{3}$/.test(shopifyCurr)) return shopifyCurr;
    return '';
  }

  function detectPageLang() {
    const htmlLang = cleanText(document.documentElement?.getAttribute?.('lang') || navigator.language || '');
    return htmlLang.slice(0, 2).toLowerCase();
  }

  const pageCurrency = detectDefaultCurrency();
  const pageLang = detectPageLang();

  function detectCurrencyInText(text, fallbackCurrency) {
    const isoMatch = text.match(/\b(EUR|USD|GBP|PLN|SEK|NOK|DKK|CHF|CAD|AUD|NZD|HKD|JPY|CZK|HUF|RON|INR|TRY|BRL|MXN|KRW)\b/i);
    if (isoMatch) return isoMatch[1].toUpperCase();
    const lower = text.toLowerCase();
    for (const [sym, code] of CURRENCY_TOKENS) {
      if (/^[a-z]+$/.test(sym)) {
        const wordRe = new RegExp(`(^|[^a-z])${sym}([^a-z]|$)`, 'i');
        if (wordRe.test(lower)) return code;
      } else if (lower.includes(sym)) {
        return code;
      }
    }
    return cleanText(fallbackCurrency || '').toUpperCase();
  }

  function finalizeAmount(amount, currency) {
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) return null;
    return {
      amount: Math.round(amount * 100) / 100,
      currency: cleanText(currency || pageCurrency || '').toUpperCase()
    };
  }

  // Structured values (JSON-LD, meta/data attributes): '.' is decimal unless clearly multi-dot or paired with ','
  function parseStructuredMoney(raw, fallbackCurrency) {
    if (raw === null || raw === undefined || typeof raw === 'boolean') return null;
    if (typeof raw === 'number') {
      return finalizeAmount(raw, fallbackCurrency);
    }
    const text = cleanText(raw);
    if (!text) return null;
    const currency = detectCurrencyInText(text, fallbackCurrency);

    if (/^\d+(?:\.\d+)?$/.test(text)) {
      return finalizeAmount(parseFloat(text), currency);
    }
    if (/^\d+,\d{1,2}$/.test(text)) {
      return finalizeAmount(parseFloat(text.replace(',', '.')), currency);
    }
    return parseDisplayMoney(text, currency || fallbackCurrency);
  }

  // Human-displayed DOM prices: respects locale/currency thousand-grouping rules
  function parseDisplayMoney(raw, fallbackCurrency) {
    if (raw === null || raw === undefined || typeof raw === 'boolean') return null;
    if (typeof raw === 'number') {
      return finalizeAmount(raw, fallbackCurrency);
    }
    const text = cleanText(raw);
    if (!text) return null;

    const currency = detectCurrencyInText(text, fallbackCurrency);
    const effectiveCurr = currency || pageCurrency || '';

    const numMatch = text.match(/(\d{1,3}(?:[.,'\s\u00A0\u202F]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
    if (!numMatch) return null;
    let numStr = numMatch[1].replace(/[\s\u00A0\u202F']+/g, '');
    const lastComma = numStr.lastIndexOf(',');
    const lastDot = numStr.lastIndexOf('.');

    if (lastComma > -1 && lastDot > -1) {
      if (lastComma > lastDot) {
        numStr = numStr.replace(/\./g, '').replace(',', '.');
      } else {
        numStr = numStr.replace(/,/g, '');
      }
    } else if (lastComma > -1) {
      const parts = numStr.split(',');
      const decimals = numStr.length - lastComma - 1;
      if (parts.length > 2) {
        numStr = numStr.replace(/,/g, '');
      } else if (decimals === 3) {
        const preferCommaDecimal = COMMA_DECIMAL_LANGS.has(pageLang) && !['USD', 'GBP', 'CAD', 'AUD', 'NZD', 'HKD'].includes(effectiveCurr);
        numStr = preferCommaDecimal ? numStr.replace(',', '.') : numStr.replace(/,/g, '');
      } else {
        numStr = numStr.replace(',', '.');
      }
    } else if (lastDot > -1) {
      const parts = numStr.split('.');
      const decimals = numStr.length - lastDot - 1;
      if (parts.length > 2) {
        numStr = numStr.replace(/\./g, '');
      } else if (decimals === 3) {
        const dotIsThousands =
          COMMA_DECIMAL_LANGS.has(pageLang) ||
          (COMMA_DECIMAL_CURRENCIES.has(effectiveCurr) && pageLang !== 'en');
        if (dotIsThousands) {
          numStr = numStr.replace(/\./g, '');
        }
      }
    }

    return finalizeAmount(parseFloat(numStr), currency);
  }

  function formatAmount(num) {
    if (num === null || num === undefined || !Number.isFinite(num) || num <= 0) return '';
    return num.toFixed(2);
  }

  function normalizeAvailability(raw) {
    const s = cleanText(raw).toLowerCase();
    if (!s) return '';
    if (
      s.includes('outofstock') ||
      s.includes('out_of_stock') ||
      s.includes('out of stock') ||
      s.includes('sold out') ||
      s.includes('soldout') ||
      s.includes('sold_out') ||
      s.includes('unavailable') ||
      s.includes('discontinued') ||
      s.includes('išparduota') ||
      s.includes('neturime') ||
      s.includes('ausverkauft') ||
      s.includes('nicht auf lager') ||
      s.includes('agotado') ||
      s.includes('épuisé') ||
      s.includes('rupture') ||
      s.includes('wyprzedane') ||
      s.includes('brak w magazynie')
    ) {
      return 'Out of Stock';
    }
    if (
      s.includes('preorder') ||
      s.includes('pre-order') ||
      s.includes('pre_order') ||
      s.includes('backorder') ||
      s.includes('back-order') ||
      s.includes('presale')
    ) {
      return 'Pre-Order';
    }
    if (
      s.includes('instock') ||
      s.includes('in_stock') ||
      s.includes('in stock') ||
      s.includes('instoreonly') ||
      s.includes('onlineonly') ||
      s.includes('limitedavailability') ||
      s === 'available' ||
      s.includes('add to cart') ||
      s.includes('add to bag') ||
      s.includes('add to basket') ||
      s.includes('buy now') ||
      s.includes('į krepšelį') ||
      s.includes('yra sandėlyje') ||
      s.includes('auf lager') ||
      s.includes('in den warenkorb') ||
      s.includes('en stock') ||
      s.includes('añadir al carrito') ||
      s.includes('ajouter au panier') ||
      s.includes('w magazynie') ||
      s.includes('dostępne') ||
      s.includes('dodaj do koszyka')
    ) {
      return 'In Stock';
    }
    return '';
  }

  function canonicalProductUrl(rawUrl, keepVariantParam) {
    const abs = toAbsUrl(rawUrl || window.location.href);
    if (!abs) return '';
    try {
      const u = new URL(abs);
      u.hash = '';
      let pathname = u.pathname.replace(/\/+$/, '') || '/';
      pathname = pathname.replace(/^((?:\/[a-z]{2}(?:-[a-z]{2})?)?)\/collections\/[^/]+(\/products\/[^/]+)$/i, '$1$2');
      const kept = new URLSearchParams();
      if (keepVariantParam) {
        for (const [k, v] of u.searchParams.entries()) {
          if (/^(?:variant|sku|color|size|option\d*)$/i.test(k) && v) {
            kept.set(k.toLowerCase(), v);
          }
        }
      }
      const qs = kept.toString();
      // Keep path and variant values case-sensitive: /products/Red-Shirt and
      // /products/red-shirt can be different products on case-sensitive servers.
      return `${u.origin.toLowerCase()}${pathname}${qs ? '?' + qs : ''}`;
    } catch (_) {
      return abs.split('#')[0].toLowerCase();
    }
  }

  const items = [];
  const itemIndexByKey = new Map();
  const structuredBaseUrls = new Set();
  let truncated = false;

  const siteVendor = cleanText(
    document.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ||
      window.location.hostname.replace(/^www\./i, '')
  ).slice(0, 60);

  function addItem(entry) {
    if (!entry) return false;
    const title = cleanText(entry.title).slice(0, 220);
    if (!title || title.length < 2) return false;
    if (/^(?:home|cart|checkout|search|login|account|menu|filter|sort by)$/i.test(title)) return false;

    const parseFn = entry.source === 'dom' ? parseDisplayMoney : parseStructuredMoney;
    const priceObj = typeof entry.price === 'object' && entry.price !== null
      ? entry.price
      : parseFn(entry.price, entry.currency);
    if (!priceObj || !(priceObj.amount > 0)) return false;

    let regObj = null;
    if (entry.regularPrice !== null && entry.regularPrice !== undefined && entry.regularPrice !== '') {
      regObj = typeof entry.regularPrice === 'object'
        ? entry.regularPrice
        : parseFn(entry.regularPrice, entry.regularCurrency || '');
    }

    const currency = cleanText(priceObj.currency || entry.currency || pageCurrency || '').toUpperCase();
    const regCurrency = cleanText(regObj?.currency || entry.regularCurrency || '').toUpperCase();
    const currenciesMatch = !currency || !regCurrency || currency === regCurrency;

    let regularStr = '';
    let discountStr = '';
    if (regObj && currenciesMatch && regObj.amount > priceObj.amount * 1.01) {
      regularStr = formatAmount(regObj.amount);
      const pct = Math.round(((regObj.amount - priceObj.amount) / regObj.amount) * 100);
      if (pct >= 1 && pct <= 98) {
        discountStr = `${pct}%`;
      }
    } else if (entry.discountPct && Number(entry.discountPct) >= 1 && Number(entry.discountPct) <= 98) {
      discountStr = `${Math.round(Number(entry.discountPct))}%`;
    }

    const availability = normalizeAvailability(entry.availability);
    const brand = cleanText(entry.brand || siteVendor).slice(0, 80);
    const sku = cleanText(entry.sku || '').slice(0, 90);
    const imageUrl = toAbsUrl(entry.imageUrl);
    const rawProdUrl = entry.productUrl !== undefined ? entry.productUrl : window.location.href;
    const productUrl = toAbsUrl(rawProdUrl);

    const baseCanonical = canonicalProductUrl(productUrl || window.location.href, false);
    const variantCanonical = canonicalProductUrl(productUrl || window.location.href, true);

    if (isProductPage && entry.isMainProduct !== true) {
      if (!matchesPdpMainProduct(entry.explicitUrl || '', entry.explicitBaseUrl || '', entry.baseTitle || title, Boolean(entry.inListContext))) {
        return false;
      }
    }

    if (entry.source === 'dom') {
      if (baseCanonical && structuredBaseUrls.has(baseCanonical)) {
        return false;
      }
    }

    // URL + title identify the same product even when one source (JSON-LD) lacks SKU
    // data that another source (embedded storefront JSON) provides. SKU is compared
    // separately, so genuinely distinct variants sharing a URL + title are preserved.
    const dedupeKey = `${variantCanonical}::${title.toLowerCase()}`;
    const skuLower = sku.toLowerCase();
    const candidates = itemIndexByKey.get(dedupeKey) || [];
    let mergeIdx = -1;
    for (const i of candidates) {
      const rowSku = String((items[i] && items[i][8]) || '').toLowerCase();
      if (!rowSku || !skuLower || rowSku === skuLower) {
        mergeIdx = i;
        break;
      }
    }
    if (mergeIdx > -1) {
      // Same product reached from both JSON-LD and embedded storefront JSON.
      // Keep the first row but fill in fields the first source lacked
      // (e.g. JSON-LD often has only the current price, while Shopify product
      // JSON also carries compare_at_price).
      const row = items[mergeIdx];
      if (row) {
        if (!row[4] && regObj && regObj.amount > priceObj.amount * 1.01) {
          const pct = Math.round(((regObj.amount - priceObj.amount) / regObj.amount) * 100);
          row[4] = formatAmount(regObj.amount);
          if (pct >= 1 && pct <= 98) row[5] = `${pct}%`;
          if (row[0] !== 'Out') row[0] = 'Sale';
        } else if (!row[5] && entry.discountPct && Number(entry.discountPct) >= 1 && Number(entry.discountPct) <= 98) {
          row[5] = `${Math.round(Number(entry.discountPct))}%`;
        }
        if (!row[6] && currency) row[6] = currency;
        if (!row[7] && availability) row[7] = availability;
        if (!row[8] && sku) row[8] = sku;
        if (!row[9] && imageUrl) row[9] = imageUrl;
      }
      return false;
    }

    if (items.length >= MAX_PAGE_ITEMS) {
      truncated = true;
      return false;
    }

    itemIndexByKey.set(dedupeKey, candidates.concat(items.length));
    if (entry.source === 'structured') {
      if (baseCanonical) structuredBaseUrls.add(baseCanonical);
    }
    if (isProductPage) {
      mainProductCaptured = true;
    }

    const bucket = availability === 'Out of Stock' ? 'Out' : discountStr ? 'Sale' : availability === 'In Stock' ? 'Stock' : 'Other';

    items.push([
      bucket,
      title,
      brand,
      formatAmount(priceObj.amount),
      regularStr,
      discountStr,
      currency,
      availability,
      sku,
      imageUrl,
      productUrl
    ]);
    return true;
  }

  // 1. Parse Schema.org JSON-LD Product / ProductGroup / ItemList
  function extractImageFromSchema(img) {
    if (!img) return '';
    if (typeof img === 'string') return img;
    if (Array.isArray(img)) {
      for (const item of img) {
        const found = extractImageFromSchema(item);
        if (found) return found;
      }
      return '';
    }
    if (typeof img === 'object') return cleanText(img.url || img.contentUrl || '');
    return '';
  }

  function extractSchemaOfferPrices(offer, fallbackCurrency) {
    if (!offer || typeof offer !== 'object') {
      return { price: null, regularPrice: null, currency: fallbackCurrency || '', regularCurrency: '' };
    }
    const rawType = Array.isArray(offer['@type']) ? offer['@type'].join(' ') : cleanText(offer['@type'] || '');
    const isAggregate = /\bAggregateOffer\b/i.test(rawType);
    const offerCurr = cleanText(offer.priceCurrency || fallbackCurrency || '').toUpperCase();

    let saleVal = offer.price ?? offer.lowPrice ?? null;
    let saleCurr = offerCurr;
    let regVal = null;
    let regCurr = '';

    const specs = Array.isArray(offer.priceSpecification)
      ? offer.priceSpecification
      : offer.priceSpecification && typeof offer.priceSpecification === 'object'
      ? [offer.priceSpecification]
      : [];

    for (const spec of specs) {
      if (!spec || typeof spec !== 'object') continue;
      const pType = cleanText(spec.priceType || spec['@type'] || '').toLowerCase();
      const specCurr = cleanText(spec.priceCurrency || offerCurr || '').toUpperCase();
      if (
        pType.includes('listprice') ||
        pType.includes('strikethroughprice') ||
        pType.includes('srp') ||
        pType.includes('msrp') ||
        pType.includes('regularprice')
      ) {
        if (spec.price !== undefined && spec.price !== null) {
          regVal = spec.price;
          regCurr = specCurr;
        }
      } else if ((saleVal === null || saleVal === undefined || saleVal === '') && spec.price !== undefined && spec.price !== null && !isAggregate) {
        saleVal = spec.price;
        saleCurr = specCurr || saleCurr;
      }
    }

    return {
      price: saleVal,
      regularPrice: isAggregate ? null : regVal,
      currency: saleCurr,
      regularCurrency: regCurr
    };
  }

  function buildVariantTitle(baseTitle, subName) {
    const cleanSub = cleanText(subName);
    if (!cleanSub) return baseTitle;
    if (cleanSub.toLowerCase().includes(baseTitle.toLowerCase())) return cleanSub;
    return `${baseTitle} - ${cleanSub}`;
  }

  function handleProductSchema(node, inListContext) {
    if (!node || typeof node !== 'object' || truncated) return;
    const title = cleanText(node.name);
    if (!title) return;
    const brand = typeof node.brand === 'string'
      ? cleanText(node.brand)
      : cleanText(node.brand?.name || node.manufacturer?.name || '');
    const baseImg = extractImageFromSchema(node.image);
    const rawBaseRef = cleanText(node.url || '');
    const rawIdRef = cleanText(node['@id'] || '');
    const explicitBaseUrl = rawBaseRef && !rawBaseRef.startsWith('#')
      ? rawBaseRef
      : rawIdRef && !rawIdRef.startsWith('#')
      ? rawIdRef
      : '';
    const baseUrl = toAbsUrl(explicitBaseUrl) || window.location.href;
    const baseSku = cleanText(node.sku || node.mpn || node.productID || '');
    const baseOfferCurr = cleanText(
      !Array.isArray(node.offers) && node.offers && typeof node.offers === 'object' ? node.offers.priceCurrency : ''
    );

    // ProductGroup with hasVariant
    if (Array.isArray(node.hasVariant) && node.hasVariant.length > 0) {
      for (const v of node.hasVariant) {
        if (truncated) break;
        if (!v || typeof v !== 'object') continue;
        const vOffers = Array.isArray(v.offers)
          ? v.offers.filter(o => o && typeof o === 'object')
          : v.offers && typeof v.offers === 'object'
          ? [v.offers]
          : [];
        const vOffer = vOffers[0] || null;
        const extracted = vOffer
          ? extractSchemaOfferPrices(vOffer, baseOfferCurr)
          : { price: v.price ?? null, regularPrice: null, currency: cleanText(v.priceCurrency || baseOfferCurr), regularCurrency: '' };
        const vName = cleanText(v.name);
        const rawVarRef = cleanText(v.url || vOffer?.url || '');
        const explicitVarUrl = rawVarRef && !rawVarRef.startsWith('#') ? rawVarRef : '';
        addItem({
          source: 'structured',
          inListContext: Boolean(inListContext),
          baseTitle: title,
          explicitBaseUrl: toAbsUrl(explicitBaseUrl),
          explicitUrl: toAbsUrl(explicitVarUrl || explicitBaseUrl),
          title: vName ? buildVariantTitle(title, vName) : title,
          brand,
          price: extracted.price ?? v.price,
          regularPrice: extracted.regularPrice,
          currency: extracted.currency,
          regularCurrency: extracted.regularCurrency,
          availability: vOffer?.availability ?? v.availability ?? '',
          sku: cleanText(v.sku || v.mpn || baseSku),
          imageUrl: extractImageFromSchema(v.image) || baseImg,
          productUrl: toAbsUrl(explicitVarUrl) || baseUrl
        });
      }
      return;
    }

    const rawOffers = node.offers;
    if (Array.isArray(rawOffers) && rawOffers.length > 0) {
      const validOffers = rawOffers.filter(o => o && typeof o === 'object');
      if (validOffers.length === 0) return;
      if (validOffers.length === 1) {
        const off = validOffers[0];
        const rawOffRef = cleanText(off.url || '');
        const explicitOffUrl = rawOffRef && !rawOffRef.startsWith('#') ? rawOffRef : '';
        const extracted = extractSchemaOfferPrices(off, '');
        addItem({
          source: 'structured',
          inListContext: Boolean(inListContext),
          baseTitle: title,
          explicitBaseUrl: toAbsUrl(explicitBaseUrl),
          explicitUrl: toAbsUrl(explicitOffUrl || explicitBaseUrl),
          title,
          brand,
          price: extracted.price,
          regularPrice: extracted.regularPrice,
          currency: extracted.currency,
          regularCurrency: extracted.regularCurrency,
          availability: off.availability,
          sku: cleanText(off.sku || baseSku),
          imageUrl: extractImageFromSchema(off.image) || baseImg,
          productUrl: toAbsUrl(explicitOffUrl) || baseUrl
        });
      } else {
        for (let idx = 0; idx < validOffers.length; idx++) {
          if (truncated) break;
          const off = validOffers[idx];
          const offName = cleanText(off.name);
          const offSku = cleanText(off.sku);
          const rawOffRef = cleanText(off.url || '');
          const explicitOffUrl = rawOffRef && !rawOffRef.startsWith('#') ? rawOffRef : '';
          const variantLabel = offName || offSku || `Variant ${idx + 1}`;
          const extracted = extractSchemaOfferPrices(off, '');
          addItem({
            source: 'structured',
            inListContext: Boolean(inListContext),
            baseTitle: title,
            explicitBaseUrl: toAbsUrl(explicitBaseUrl),
            explicitUrl: toAbsUrl(explicitOffUrl || explicitBaseUrl),
            title: offName && !offName.toLowerCase().includes(title.toLowerCase()) ? `${title} (${offName})` : title,
            brand,
            price: extracted.price,
            regularPrice: extracted.regularPrice,
            currency: extracted.currency,
            regularCurrency: extracted.regularCurrency,
            availability: off.availability,
            sku: offSku || `${baseSku ? baseSku + ' / ' : ''}${variantLabel}`,
            imageUrl: extractImageFromSchema(off.image) || baseImg,
            productUrl: toAbsUrl(explicitOffUrl) || baseUrl
          });
        }
      }
      return;
    }

    if (rawOffers && typeof rawOffers === 'object') {
      const rawOffRef = cleanText(rawOffers.url || '');
      const explicitOffUrl = rawOffRef && !rawOffRef.startsWith('#') ? rawOffRef : '';
      const extracted = extractSchemaOfferPrices(rawOffers, '');
      const offerCount = rawOffers.offerCount ? `${cleanText(rawOffers.offerCount)} variants` : '';
      addItem({
        source: 'structured',
        inListContext: Boolean(inListContext),
        baseTitle: title,
        explicitBaseUrl: toAbsUrl(explicitBaseUrl),
        explicitUrl: toAbsUrl(explicitOffUrl || explicitBaseUrl),
        title,
        brand,
        price: extracted.price,
        regularPrice: extracted.regularPrice,
        currency: extracted.currency,
        regularCurrency: extracted.regularCurrency,
        availability: rawOffers.availability,
        sku: baseSku || offerCount,
        imageUrl: baseImg,
        productUrl: toAbsUrl(explicitOffUrl) || baseUrl
      });
    }
  }

  function walkJsonLd(node, inListContext) {
    if (!node || truncated) return;
    if (Array.isArray(node)) {
      for (const item of node) {
        if (truncated) break;
        walkJsonLd(item, inListContext);
      }
      return;
    }
    if (typeof node !== 'object') return;
    if (node['@graph']) walkJsonLd(node['@graph'], inListContext);
    if (Array.isArray(node.itemListElement)) {
      for (const el of node.itemListElement) {
        if (truncated) break;
        walkJsonLd(el?.item || el, true);
      }
    }
    const rawType = Array.isArray(node['@type']) ? node['@type'].join(' ') : cleanText(node['@type'] || '');
    if (/\b(?:Product|ProductGroup)\b/i.test(rawType)) {
      handleProductSchema(node, inListContext);
    }
  }

  const cardSelectors = [
    '[itemtype*="schema.org/Product"]',
    '[data-product-id]',
    '[data-product-handle]',
    '[data-item-id]',
    '[data-asin]:not([data-asin=""])',
    '[data-testid*="product-card" i]',
    '[data-testid*="product-tile" i]',
    '[data-testid*="item-card" i]',
    'li.product',
    'li[class*="product-item" i]',
    '.product-card',
    '.product-tile',
    '.product-item',
    '.grid-product',
    '.card-wrapper',
    'article[class*="product" i]',
    'div[class*="product-card" i]',
    'div[class*="ProductCard"]',
    'div[class*="product-tile" i]'
  ].join(', ');

  const recommendationSectionSelector =
    '[class*="recommend" i], [class*="related" i], [class*="upsell" i], [class*="cross-sell" i], [class*="also-like" i], [class*="recently-viewed" i], [id*="recommend" i], [id*="related" i], aside';

  function isHiddenEl(el) {
    if (!el || typeof el !== 'object') return true;
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (cur.hidden === true || cur.hasAttribute?.('hidden')) return true;
      const ariaHidden = cleanText(cur.getAttribute?.('aria-hidden') || '').toLowerCase();
      if (ariaHidden === 'true') return true;
      const cls = cleanText(typeof cur.className === 'string' ? cur.className : '').toLowerCase();
      if (/\b(?:hidden|d-none|is-hidden|u-hidden|visually-hidden--none|hide)\b/.test(cls)) return true;
      const inlineStyle = cleanText(cur.getAttribute?.('style') || '').toLowerCase();
      if (/display\s*:\s*none|visibility\s*:\s*hidden/.test(inlineStyle)) return true;
      if (typeof window.getComputedStyle === 'function') {
        try {
          const cs = window.getComputedStyle(cur);
          if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return true;
        } catch (_) {}
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function isInsideRecs(el, stopRoot) {
    let cur = el;
    while (cur && cur !== stopRoot && cur.nodeType === 1) {
      if (cur.matches?.(recommendationSectionSelector)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function isInsideCardOrRecs(el, mainRoot, anchorEl) {
    let cur = el;
    while (cur && cur !== mainRoot && cur.nodeType === 1) {
      if (cur.matches?.(recommendationSectionSelector)) return true;
      if (cur.matches?.(cardSelectors)) {
        if (!anchorEl || !cur.contains?.(anchorEl)) return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function detectProductDetailPage() {
    const pathname = cleanText(window.location?.pathname || '').toLowerCase();
    const isCollectionPath = /(?:\/collections?\/|\/category\/|\/categories\/|\/catalog\/|\/search\b|\/shop\/?$)/i.test(pathname) &&
      !/(?:\/products?\/[^/]+|\/dp\/[a-z0-9]+|\/item\/[^/]+|\/p\/[^/]+)/i.test(pathname);
    if (isCollectionPath) return false;

    const ogType = cleanText(document.querySelector('meta[property="og:type"]')?.getAttribute('content') || '').toLowerCase();
    if (ogType.includes('product')) return true;

    if (/(?:\/products?\/[^/]+|\/dp\/[a-z0-9]+|\/gp\/product\/|\/item\/[^/]+|\/p\/[^/]+)/i.test(pathname)) {
      return true;
    }

    const addCartForm = document.querySelector('form[action*="/cart/add" i], [data-product-form], [id*="product-form" i]');
    const h1 = document.querySelector('main h1, [role="main"] h1, h1');
    if (addCartForm && !isInsideCardOrRecs(addCartForm, document.body, h1)) return true;

    return false;
  }

  const isProductPage = detectProductDetailPage();
  let mainProductCaptured = false;

  const pdpBaseUrls = new Set();
  if (isProductPage) {
    const pageBase = canonicalProductUrl(window.location.href, false);
    if (pageBase) pdpBaseUrls.add(pageBase);
    const canonHref = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
    const canonBase = canonHref ? canonicalProductUrl(canonHref, false) : '';
    if (canonBase) pdpBaseUrls.add(canonBase);
    const ogUrl = document.querySelector('meta[property="og:url"]')?.getAttribute('content') || '';
    const ogBase = ogUrl ? canonicalProductUrl(ogUrl, false) : '';
    if (ogBase) pdpBaseUrls.add(ogBase);
  }

  const pdpMainH1El = isProductPage
    ? Array.from(document.querySelectorAll('main h1, [role="main"] h1, h1')).find(
        el => !isHiddenEl(el) && !isInsideRecs(el, document.body) && !isInsideCardOrRecs(el, document.body, el)
      ) || null
    : null;
  const pdpAltTitleEl = isProductPage && !pdpMainH1El
    ? Array.from(document.querySelectorAll('[itemprop="name"], [class*="product-title" i], [class*="product__title" i]')).find(
        el => !isHiddenEl(el) && !isInsideRecs(el, document.body) && !isInsideCardOrRecs(el, document.body, el)
      ) || null
    : null;
  const pdpDomMainTitle = cleanText((pdpMainH1El || pdpAltTitleEl)?.textContent || '').toLowerCase();
  const ogProductTitle = cleanText(
    document.querySelector('meta[property="og:title"], meta[name="twitter:title"]')?.getAttribute('content') || ''
  ).toLowerCase();
  const pdpExactTitles = new Set();
  if (pdpDomMainTitle) {
    pdpExactTitles.add(pdpDomMainTitle);
  } else if (ogProductTitle) {
    pdpExactTitles.add(ogProductTitle);
    for (const sep of [' | ', ' — ', ' – ', ' :: ', ' - ']) {
      const idx = ogProductTitle.lastIndexOf(sep);
      if (idx > 1) {
        const stripped = cleanText(ogProductTitle.slice(0, idx)).toLowerCase();
        if (stripped) pdpExactTitles.add(stripped);
      }
    }
  }

  function matchesPdpMainProduct(explicitCandidateUrl, explicitParentUrl, candidateBaseTitle, inListContext) {
    if (!isProductPage) return true;
    const parentCanon = explicitParentUrl ? canonicalProductUrl(explicitParentUrl, false) : '';
    const candCanon = explicitCandidateUrl ? canonicalProductUrl(explicitCandidateUrl, false) : '';

    if ((parentCanon && pdpBaseUrls.has(parentCanon)) || (candCanon && pdpBaseUrls.has(candCanon))) {
      return true;
    }

    // Explicit URL pointing to another product resource on a PDP is a recommendation / cross-sell item
    if ((parentCanon || candCanon) && pdpBaseUrls.size > 0) {
      return false;
    }

    // ItemList / carousel entries without a matching main product URL on a PDP are recommendations, not the main PDP product
    if (inListContext) {
      return false;
    }

    // Structured item without any explicit URL: require an exact normalized base title match with the PDP main product
    const normCand = cleanText(candidateBaseTitle || '').toLowerCase();
    if (!normCand || pdpExactTitles.size === 0) {
      return false;
    }
    return pdpExactTitles.has(normCand);
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    if (truncated) return;
    if (isProductPage && isInsideRecs(s, document.body)) return;
    try {
      walkJsonLd(JSON.parse(s.textContent));
    } catch (_) {}
  });

  // 2. Parse embedded storefront product JSON blocks (e.g. Shopify / storefront product JSON)
  function isKnownStorefrontMinorUnitSchema(prod, validVariants, scriptEl) {
    const hasExplicitDecimalString = validVariants.some(
      v => (typeof v.price === 'string' && v.price.includes('.')) || (typeof v.compare_at_price === 'string' && v.compare_at_price.includes('.'))
    );
    if (hasExplicitDecimalString) return false;

    const allPricesIntegerNumbers = validVariants.length > 0 && validVariants.every(
      v => typeof v.price === 'number' && Number.isInteger(v.price) &&
        (v.compare_at_price === null || v.compare_at_price === undefined || v.compare_at_price === '' || (typeof v.compare_at_price === 'number' && Number.isInteger(v.compare_at_price)))
    );
    if (!allPricesIntegerNumbers) return false;

    const isShopifyContext =
      Boolean(window.Shopify) ||
      scriptEl?.hasAttribute?.('data-product-json') ||
      /productjson|shopify/i.test(cleanText(scriptEl?.id || '') + ' ' + cleanText(scriptEl?.className || '')) ||
      'handle' in prod ||
      'featured_image' in prod ||
      validVariants.some(v => 'compare_at_price' in v || 'option1' in v || 'requires_shipping' in v || 'inventory_management' in v);

    return isShopifyContext;
  }

  document.querySelectorAll('script[type="application/json"]').forEach(s => {
    if (truncated) return;
    if (isProductPage && isInsideRecs(s, document.body)) return;
    const raw = s.textContent || '';
    if (raw.length < 30 || raw.length > 1500000 || !raw.includes('price')) return;
    try {
      const parsed = JSON.parse(raw);
      const rawCandidates = Array.isArray(parsed?.products)
        ? parsed.products
        : parsed?.product && typeof parsed.product === 'object'
        ? [parsed.product]
        : parsed && typeof parsed === 'object' && parsed.title !== undefined && Array.isArray(parsed.variants)
        ? [parsed]
        : [];

      const candidates = rawCandidates.filter(p => p && typeof p === 'object' && cleanText(p.title) && Array.isArray(p.variants));
      if (candidates.length === 0) return;

      const allSampleVariants = [];
      for (const p of candidates) {
        for (const v of p.variants) {
          if (v && typeof v === 'object' && v.price !== null && v.price !== undefined && v.price !== '') {
            allSampleVariants.push(v);
          }
        }
      }
      const blockUsesMinorUnits = candidates.some(p => {
        const pv = p.variants.filter(v => v && typeof v === 'object' && v.price !== null && v.price !== undefined && v.price !== '');
        return isKnownStorefrontMinorUnitSchema(p, pv.length ? pv : allSampleVariants, s);
      });

      for (const prod of candidates) {
        if (truncated) break;
        const prodTitle = cleanText(prod.title);
        if (!prodTitle) continue;
        const vendor = cleanText(prod.vendor) || siteVendor;
        const prodHandle = cleanText(prod.handle);
        const explicitProdUrl = cleanText(prod.url) || (prodHandle ? `/products/${prodHandle}` : '');
        const handleUrl = toAbsUrl(explicitProdUrl) || window.location.href;
        const featImg = typeof prod.featured_image === 'string'
          ? prod.featured_image
          : cleanText(prod.featured_image?.src || prod.images?.[0]?.src || (typeof prod.images?.[0] === 'string' ? prod.images[0] : ''));
        const prodCurr = cleanText(prod.currency || parsed?.currency || pageCurrency || '').toUpperCase();
        const divisor = blockUsesMinorUnits && !ZERO_DECIMAL_CURRENCIES.has(prodCurr) ? 100 : 1;

        const validVariants = prod.variants.filter(v => v && typeof v === 'object');
        for (const v of validVariants) {
          if (truncated) break;
          if (v.price === null || v.price === undefined || v.price === '') continue;
          const numP = typeof v.price === 'number' ? v.price : null;
          const numComp = typeof v.compare_at_price === 'number' ? v.compare_at_price : null;

          let priceInput;
          let regInput = null;
          if (blockUsesMinorUnits && numP !== null) {
            priceInput = numP / divisor;
            if (numComp !== null && numComp > numP) regInput = numComp / divisor;
          } else {
            priceInput = parseStructuredMoney(v.price, prodCurr);
            if (v.compare_at_price !== null && v.compare_at_price !== undefined && v.compare_at_price !== '') {
              const parsedComp = parseStructuredMoney(v.compare_at_price, prodCurr);
              if (parsedComp && priceInput && parsedComp.amount > priceInput.amount) {
                regInput = parsedComp;
              }
            }
          }

          const vTitleRaw = cleanText(v.title);
          const vTitle = vTitleRaw && vTitleRaw.toLowerCase() !== 'default title'
            ? `${prodTitle} - ${vTitleRaw}`
            : prodTitle;
          const vAvail = v.available === true ? 'In Stock' : v.available === false ? 'Out of Stock' : '';
          const vImg = typeof v.featured_image === 'string'
            ? v.featured_image
            : cleanText(v.featured_image?.src || '') || featImg;
          const explicitVarUrl = cleanText(v.url || '');
          const vUrl = toAbsUrl(explicitVarUrl) || handleUrl;

          addItem({
            source: 'structured',
            inListContext: Array.isArray(parsed?.products),
            baseTitle: prodTitle,
            explicitBaseUrl: toAbsUrl(explicitProdUrl),
            explicitUrl: toAbsUrl(explicitVarUrl || explicitProdUrl),
            title: vTitle,
            brand: vendor,
            price: priceInput,
            regularPrice: regInput,
            currency: prodCurr,
            regularCurrency: prodCurr,
            availability: vAvail,
            sku: cleanText(v.sku) || (validVariants.length > 1 && v.id ? cleanText(String(v.id)) : ''),
            imageUrl: vImg,
            productUrl: vUrl
          });
        }
      }
    } catch (_) {}
  });

  // DOM helper utilities (F13, F15, F17, GC-F4)

  function textWithoutSubtree(rootEl, excludedEl) {
    if (!rootEl) return '';
    if (!excludedEl || !rootEl.contains?.(excludedEl)) {
      return cleanText(rootEl.textContent || '');
    }
    if (typeof rootEl.cloneNode === 'function') {
      try {
        const clone = rootEl.cloneNode(true);
        const toRemove = clone.querySelectorAll(
          'del, s, strike, [class*="compare" i], [class*="old-price" i], [class*="was-price" i], [class*="regular-price" i], [class*="original-price" i], [data-testid*="was-price" i]'
        );
        toRemove.forEach(n => n.remove?.());
        const cleaned = cleanText(clone.textContent || '');
        if (cleaned) return cleaned;
      } catch (_) {}
    }
    const full = rootEl.textContent || '';
    const sub = excludedEl.textContent || '';
    const idx = sub ? full.indexOf(sub) : -1;
    if (idx > -1) {
      return cleanText(full.slice(0, idx) + ' ' + full.slice(idx + sub.length));
    }
    return cleanText(full);
  }

  function extractDomDiscountBadgePct(scopeEl, excludeSubtreeCheck) {
    const badgeEls = Array.from(
      scopeEl.querySelectorAll('[class*="discount" i], [class*="sale" i], [class*="save" i], [class*="promo" i], [class*="badge" i], [class*="tag" i]')
    );
    for (const b of badgeEls) {
      if (excludeSubtreeCheck && excludeSubtreeCheck(b)) continue;
      if (isHiddenEl(b)) continue;
      const txt = cleanText(b.textContent || '');
      if (!txt || txt.length > 45) continue;
      // Skip material/composition descriptions like "50% Cotton", "100% Organic"
      if (/\b(?:cotton|wool|silk|linen|polyester|nylon|recycled|organic|viscose|elastane|spandex|leather|cashmere|bamboo|acrylic|alcohol|cocoa|fat|water)\b/i.test(txt)) {
        continue;
      }
      const cls = cleanText(typeof b.className === 'string' ? b.className : '').toLowerCase();
      const hasDiscountClass = /(?:discount|sale|save|promo|rabatt|akcij|oferta|remise)/.test(cls);
      const hasDiscountCue =
        /(?:^|\s)-\s*\d{1,2}\s*%/.test(txt) ||
        /\b(?:save|off|sale|discount|promo|rabatt|sparen|nuolaida|akcija|descuento|dto|oferta|remise|promocja|taniej)\b/i.test(txt);
      if (!hasDiscountClass && !hasDiscountCue) continue;

      const m = txt.match(/(?<!\d)-?\s*(\d{1,2})\s*%(?!\d)/);
      if (m) {
        const pct = parseInt(m[1], 10);
        if (pct >= 1 && pct <= 98) return pct;
      }
    }
    return null;
  }

  function extractDomAvailability(scopeEl, excludeSubtreeCheck) {
    // 1. Explicit schema microdata availability inside scope
    const itemPropEls = Array.from(scopeEl.querySelectorAll('[itemprop="availability"]'));
    for (const el of itemPropEls) {
      if (excludeSubtreeCheck && excludeSubtreeCheck(el)) continue;
      const rawVal = el.getAttribute?.('href') || el.getAttribute?.('content') || (!isHiddenEl(el) ? el.textContent : '');
      const norm = normalizeAvailability(rawVal);
      if (norm) return norm;
    }

    // 2. Visible dedicated stock status badges/labels belonging to this product
    const statusEls = Array.from(
      scopeEl.querySelectorAll(
        '[class*="sold-out" i], [class*="soldout" i], [class*="out-of-stock" i], [class*="outofstock" i], [class*="in-stock" i], [class*="instock" i], [class*="availability" i], [class*="stock" i], [class*="preorder" i], [class*="pre-order" i], [data-testid*="availability" i], [data-testid*="stock" i], [class*="badge" i]'
      )
    );
    for (const el of statusEls) {
      if (excludeSubtreeCheck && excludeSubtreeCheck(el)) continue;
      if (isHiddenEl(el)) continue;
      const txt = cleanText(el.textContent || '');
      if (!txt || txt.length > 60) continue;
      const norm = normalizeAvailability(txt);
      if (norm) return norm;
    }

    // 3. Dedicated purchase / add-to-cart control state for this product
    const btnEls = Array.from(
      scopeEl.querySelectorAll('button, input[type="submit"], [role="button"]')
    );
    for (const btn of btnEls) {
      if (excludeSubtreeCheck && excludeSubtreeCheck(btn)) continue;
      if (isHiddenEl(btn)) continue;
      const btnText = cleanText(btn.textContent || btn.getAttribute?.('value') || btn.getAttribute?.('aria-label') || '');
      const btnIdent = `${btnText} ${cleanText(btn.name || '')} ${cleanText(typeof btn.className === 'string' ? btn.className : '')}`.toLowerCase();
      const isPurchaseControl = /(?:add[-_\s]*to[-_\s]*(?:cart|bag|basket)|buy[-_\s]*now|purchase|sold[-_\s]*out|out[-_\s]*of[-_\s]*stock|pre[-_\s]*order|krepšel|warenkorb|carrito|panier|koszyk)/i.test(btnIdent);
      if (!isPurchaseControl) continue;

      const fromText = normalizeAvailability(btnText);
      const isDisabled = btn.disabled === true || btn.hasAttribute?.('disabled') || cleanText(btn.getAttribute?.('aria-disabled')).toLowerCase() === 'true';
      if (fromText === 'Out of Stock' || fromText === 'Pre-Order') return fromText;
      if (isDisabled) return 'Out of Stock';
      if (fromText === 'In Stock') return 'In Stock';
    }

    return '';
  }

  function extractDomPrices(scopeEl, excludeSubtreeCheck) {
    const compareCandidates = Array.from(
      scopeEl.querySelectorAll(
        'del, s, strike, [class*="compare" i], [class*="old-price" i], [class*="was-price" i], [class*="regular-price" i], [class*="original-price" i], [data-testid*="was-price" i]'
      )
    ).filter(el => !(excludeSubtreeCheck && excludeSubtreeCheck(el)) && !isHiddenEl(el));

    const compareEl = compareCandidates[0] || null;
    const compareMoney = compareEl ? parseDisplayMoney(compareEl.textContent) : null;

    const priceNodes = Array.from(
      scopeEl.querySelectorAll(
        '[itemprop="price"], ins .amount, ins, [class*="sale-price" i], [class*="price-item--sale" i], [class*="current-price" i], [class*="final-price" i], .a-price .a-offscreen, [data-testid*="price" i], [class*="product-price" i], [class*="price--large" i], [class*="price" i], .amount'
      )
    );

    let saleMoney = null;
    for (const pn of priceNodes) {
      if (excludeSubtreeCheck && excludeSubtreeCheck(pn)) continue;
      if (compareEl && (compareEl === pn || compareEl.contains?.(pn))) continue;

      const attrP = cleanText(pn.getAttribute?.('content') || pn.getAttribute?.('data-price') || '');
      if (attrP) {
        const structuredCand = parseStructuredMoney(attrP);
        if (structuredCand && structuredCand.amount > 0) {
          saleMoney = structuredCand;
          break;
        }
      }

      if (isHiddenEl(pn) && !pn.classList?.contains?.('a-offscreen')) continue;
      const rawText = compareEl && pn.contains?.(compareEl)
        ? textWithoutSubtree(pn, compareEl)
        : cleanText(pn.textContent || '');
      const cand = parseDisplayMoney(rawText, compareMoney?.currency || '');
      if (cand && cand.amount > 0) {
        saleMoney = cand;
        break;
      }
    }

    return { saleMoney, compareMoney };
  }

  // 3. Product Detail Page Main Product DOM Extraction (runs on PDP whenever the main product was not already captured by structured data)
  if (isProductPage && !mainProductCaptured && !truncated) {
    const h1El = pdpMainH1El || Array.from(document.querySelectorAll('[itemprop="name"], [class*="product-title" i], [class*="product__title" i]')).find(
      el => !isHiddenEl(el) && !isInsideRecs(el, document.body) && !isInsideCardOrRecs(el, document.body, el)
    ) || null;
    const h1Text = cleanText(h1El?.textContent || '');

    if (h1El && h1Text) {
      let pdpContainer = h1El.closest(
        '[class*="product-detail" i], [class*="product-main" i], [class*="product-info" i], [class*="product-single" i], [class*="product__info" i], [data-section-type*="product" i], main, [role="main"]'
      ) || h1El.parentElement || document.body;

      const excludeRecsAndCards = el => isInsideCardOrRecs(el, pdpContainer, h1El);
      let { saleMoney, compareMoney } = extractDomPrices(pdpContainer, excludeRecsAndCards);
      if (!saleMoney && pdpContainer !== document.body) {
        const bodyRoot = document.querySelector('main, [role="main"]') || document.body;
        ({ saleMoney, compareMoney } = extractDomPrices(bodyRoot, el => isInsideCardOrRecs(el, bodyRoot, h1El)));
        if (saleMoney) pdpContainer = bodyRoot;
      }

      if (saleMoney) {
        const finalExclude = el => isInsideCardOrRecs(el, pdpContainer, h1El);
        const avail = extractDomAvailability(pdpContainer, finalExclude);
        const badgePct = extractDomDiscountBadgePct(pdpContainer, finalExclude);

        const brandEl = Array.from(pdpContainer.querySelectorAll('[itemprop="brand"], [class*="vendor" i], [class*="brand" i]'))
          .find(el => !finalExclude(el) && !isHiddenEl(el));
        const skuEl = Array.from(pdpContainer.querySelectorAll('[itemprop="sku"], [data-sku], [class*="sku" i]'))
          .find(el => !finalExclude(el) && !isHiddenEl(el));
        const imgEl = Array.from(pdpContainer.querySelectorAll('img'))
          .find(el => !finalExclude(el) && !isHiddenEl(el));
        const ogImg = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
        const imgRaw =
          ogImg ||
          imgEl?.getAttribute?.('src') ||
          imgEl?.getAttribute?.('data-src') ||
          (imgEl?.getAttribute?.('srcset') || '').split(',')[0]?.trim().split(' ')[0] ||
          '';

        addItem({
          source: 'dom',
          isMainProduct: true,
          title: h1Text,
          brand: cleanText(brandEl?.getAttribute?.('content') || brandEl?.textContent || '') || siteVendor,
          price: saleMoney,
          regularPrice: compareMoney,
          discountPct: badgePct,
          currency: saleMoney.currency,
          availability: avail,
          sku: cleanText(skuEl?.getAttribute?.('data-sku') || skuEl?.getAttribute?.('content') || skuEl?.textContent || ''),
          imageUrl: imgRaw,
          productUrl: window.location.href
        });
      }
    }
  }

  // 4. Universal DOM Product Grid / Catalog Card Scanner (never exports recommendation/grid cards as PDP results)
  if (!isProductPage) {
    const cardEls = Array.from(document.querySelectorAll(cardSelectors));
    for (const card of cardEls) {
      if (truncated) break;
      if (isHiddenEl(card)) continue;
      if (isProductPage && card.closest?.(recommendationSectionSelector)) continue;

      const nestedCards = card.querySelectorAll(
        '[itemtype*="schema.org/Product"], [data-product-id], li.product, .product-card, .product-tile, .product-item, [data-testid*="product-card" i]'
      );
      if (nestedCards.length > 1) continue;

      const cardText = cleanText(card.innerText || card.textContent || '');
      if (cardText.length < 4 || cardText.length > 2500) continue;

      const titleEl = card.querySelector(
        '[itemprop="name"], h2 a, h3 a, h4 a, [class*="product-title" i], [class*="product__title" i], [class*="card__heading" i], [class*="ProductTitle"], [data-testid*="product-title" i], h2, h3, h4, a[title]'
      );
      const linkEl =
        card.querySelector('a[href*="/product" i], a[href*="/item" i], a[href*="/dp/" i], a[href*="/p/" i], h2 a, h3 a') ||
        card.querySelector('a[href]');
      const title = pickFullTitle(
        titleEl?.textContent || '',
        titleEl?.getAttribute?.('title') || linkEl?.getAttribute?.('title') || ''
      );
      if (!title || title.length < 2) continue;

      const { saleMoney, compareMoney } = extractDomPrices(card, null);
      if (!saleMoney) continue;

      const badgePct = extractDomDiscountBadgePct(card, null);
      const availability = extractDomAvailability(card, null);

      const brandEl = card.querySelector('[itemprop="brand"], [class*="vendor" i], [class*="brand" i]');
      const skuEl = card.querySelector('[itemprop="sku"], [data-sku], [class*="sku" i]');
      const imgEl = card.querySelector('img');
      const imgRaw =
        imgEl?.getAttribute?.('src') ||
        imgEl?.getAttribute?.('data-src') ||
        (imgEl?.getAttribute?.('srcset') || '').split(',')[0]?.trim().split(' ')[0] ||
        '';

      addItem({
        source: 'dom',
        title,
        brand: cleanText(brandEl?.getAttribute?.('content') || brandEl?.textContent || '') || siteVendor,
        price: saleMoney,
        regularPrice: compareMoney,
        discountPct: badgePct,
        currency: saleMoney.currency,
        availability,
        sku: cleanText(
          skuEl?.getAttribute?.('data-sku') ||
            skuEl?.getAttribute?.('content') ||
            skuEl?.textContent ||
            card.getAttribute('data-product-id') ||
            card.getAttribute('data-asin') ||
            ''
        ),
        imageUrl: imgRaw,
        productUrl: linkEl?.getAttribute?.('href') || window.location.href
      });
    }
  }

  // 5. Generic Single-Item Fallback when non-PDP URL still renders one clear H1 + Price and zero cards matched
  if (items.length === 0 && !truncated) {
    const h1El = document.querySelector('main h1, [role="main"] h1, h1');
    const h1 = h1El && !isHiddenEl(h1El) ? cleanText(h1El.textContent || '') : '';
    if (h1) {
      const scope = document.querySelector('main, [role="main"]') || document.body;
      const excludeCards = el => isInsideCardOrRecs(el, scope);
      const { saleMoney, compareMoney } = extractDomPrices(scope, excludeCards);
      if (saleMoney) {
        const ogImg = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
        const skuEl = Array.from(scope.querySelectorAll('[itemprop="sku"], [data-sku], [class*="sku" i]'))
          .find(el => !excludeCards(el) && !isHiddenEl(el));
        addItem({
          source: 'dom',
          title: h1,
          brand: siteVendor,
          price: saleMoney,
          regularPrice: compareMoney,
          discountPct: extractDomDiscountBadgePct(scope, excludeCards),
          currency: saleMoney.currency,
          availability: extractDomAvailability(scope, excludeCards),
          sku: cleanText(skuEl?.getAttribute?.('data-sku') || skuEl?.textContent || ''),
          imageUrl: ogImg,
          productUrl: window.location.href
        });
      }
    }
  }

  return { items, truncated };
})();
