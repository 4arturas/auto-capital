(function () {
  function cleanText(str) {
    if (!str) return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  function toAbsUrl(raw) {
    if (!raw) return '';
    const s = String(raw).trim();
    if (!s || s.startsWith('data:') || s.startsWith('javascript:')) return '';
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
    '₺': 'TRY',
    'c$': 'CAD',
    'a$': 'AUD',
    'chf': 'CHF'
  };

  function detectDefaultCurrency() {
    const metaCurr = document.querySelector(
      'meta[property="product:price:currency"], meta[property="og:price:currency"], [itemprop="priceCurrency"]'
    );
    const mc = cleanText(metaCurr?.getAttribute?.('content') || metaCurr?.textContent || '').toUpperCase();
    if (/^[A-Z]{3}$/.test(mc)) return mc;
    return '';
  }

  const pageCurrency = detectDefaultCurrency();

  function parseMoney(raw, fallbackCurrency) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
      return { amount: Math.round(raw * 100) / 100, currency: fallbackCurrency || pageCurrency || '' };
    }
    const text = cleanText(raw);
    if (!text) return null;

    let currency = fallbackCurrency || '';
    const isoMatch = text.match(/\b(EUR|USD|GBP|PLN|SEK|NOK|DKK|CHF|CAD|AUD|JPY|CZK|HUF|RON|INR|BRL|MXN)\b/i);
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
    } else if (lastDot > -1) {
      const decimals = numStr.length - lastDot - 1;
      if (decimals === 3 && numStr.split('.').length > 2) {
        numStr = numStr.replace(/\./g, '');
      }
    }

    const amount = parseFloat(numStr);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) return null;
    return {
      amount: Math.round(amount * 100) / 100,
      currency: currency || pageCurrency || ''
    };
  }

  function formatAmount(num) {
    if (num === null || num === undefined || !Number.isFinite(num) || num <= 0) return '';
    return num.toFixed(2);
  }

  function normalizeAvailability(raw) {
    const s = cleanText(raw).toLowerCase();
    if (!s) return 'In Stock';
    if (
      s.includes('outofstock') ||
      s.includes('out of stock') ||
      s.includes('sold out') ||
      s.includes('soldout') ||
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
    if (s.includes('preorder') || s.includes('pre-order') || s.includes('backorder')) {
      return 'Pre-Order';
    }
    return 'In Stock';
  }

  const items = [];
  const seenKeys = new Set();

  const siteVendor = cleanText(
    document.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ||
      window.location.hostname.replace(/^www\./i, '')
  ).slice(0, 60);

  function addItem(entry) {
    if (!entry) return;
    const title = cleanText(entry.title).slice(0, 220);
    if (!title || title.length < 2) return;
    if (/^(?:home|cart|checkout|search|login|account|menu|filter|sort by)$/i.test(title)) return;

    const priceObj = typeof entry.price === 'object' && entry.price !== null
      ? entry.price
      : parseMoney(entry.price, entry.currency);
    if (!priceObj || !(priceObj.amount > 0)) return;

    let regObj = typeof entry.regularPrice === 'object' && entry.regularPrice !== null
      ? entry.regularPrice
      : parseMoney(entry.regularPrice, priceObj.currency);

    let regularStr = '';
    let discountStr = '';
    if (regObj && regObj.amount > priceObj.amount * 1.01) {
      regularStr = formatAmount(regObj.amount);
      const pct = Math.round(((regObj.amount - priceObj.amount) / regObj.amount) * 100);
      if (pct >= 1 && pct <= 98) {
        discountStr = `-${pct}%`;
      }
    } else if (entry.discountPct && Number(entry.discountPct) >= 1 && Number(entry.discountPct) <= 98) {
      discountStr = `-${Math.round(Number(entry.discountPct))}%`;
    }

    const availability = normalizeAvailability(entry.availability);
    const brand = cleanText(entry.brand || siteVendor).slice(0, 80);
    const sku = cleanText(entry.sku || '').slice(0, 90);
    const imageUrl = toAbsUrl(entry.imageUrl);
    const productUrl = toAbsUrl(entry.productUrl || window.location.href);
    const currency = cleanText(priceObj.currency || entry.currency || pageCurrency || '').toUpperCase();

    const dedupeKey = `${productUrl.split('#')[0].toLowerCase()}::${title.toLowerCase()}::${sku.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const bucket = availability === 'Out of Stock' ? 'Out' : discountStr ? 'Sale' : 'Stock';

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
  }

  // 1. Parse Schema.org JSON-LD Product / ProductGroup / ItemList
  function extractImageFromSchema(img) {
    if (!img) return '';
    if (typeof img === 'string') return img;
    if (Array.isArray(img)) return extractImageFromSchema(img[0]);
    if (typeof img === 'object') return img.url || img.contentUrl || '';
    return '';
  }

  function handleProductSchema(node) {
    const title = cleanText(node.name || '');
    if (!title) return;
    const brand = typeof node.brand === 'string' ? node.brand : (node.brand?.name || node.manufacturer?.name || '');
    const baseImg = extractImageFromSchema(node.image);
    const baseUrl = node.url || window.location.href;
    const baseSku = node.sku || node.mpn || node.productID || '';

    // ProductGroup with hasVariant
    if (Array.isArray(node.hasVariant) && node.hasVariant.length > 0) {
      for (const v of node.hasVariant) {
        const vOffer = Array.isArray(v.offers) ? v.offers[0] : v.offers;
        const vPrice = vOffer?.price ?? vOffer?.lowPrice ?? v.price;
        const vCurr = vOffer?.priceCurrency || node.offers?.priceCurrency || '';
        addItem({
          title: v.name && !v.name.toLowerCase().includes(title.toLowerCase()) ? `${title} - ${v.name}` : (v.name || title),
          brand,
          price: vPrice,
          regularPrice: vOffer?.highPrice,
          currency: vCurr,
          availability: vOffer?.availability || '',
          sku: v.sku || v.mpn || baseSku,
          imageUrl: extractImageFromSchema(v.image) || baseImg,
          productUrl: v.url || vOffer?.url || baseUrl
        });
      }
      return;
    }

    const rawOffers = node.offers;
    if (Array.isArray(rawOffers) && rawOffers.length > 0) {
      if (rawOffers.length === 1) {
        const off = rawOffers[0];
        addItem({
          title,
          brand,
          price: off.price ?? off.lowPrice,
          regularPrice: off.highPrice,
          currency: off.priceCurrency,
          availability: off.availability,
          sku: off.sku || baseSku,
          imageUrl: baseImg,
          productUrl: off.url || baseUrl
        });
      } else {
        rawOffers.slice(0, 60).forEach((off, idx) => {
          const variantLabel = cleanText(off.name || off.sku || `Variant ${idx + 1}`);
          addItem({
            title: off.name && !off.name.toLowerCase().includes(title.toLowerCase()) ? `${title} (${off.name})` : title,
            brand,
            price: off.price ?? off.lowPrice,
            regularPrice: off.highPrice,
            currency: off.priceCurrency,
            availability: off.availability,
            sku: off.sku || `${baseSku ? baseSku + ' / ' : ''}${variantLabel}`,
            imageUrl: extractImageFromSchema(off.image) || baseImg,
            productUrl: off.url || baseUrl
          });
        });
      }
      return;
    }

    if (rawOffers && typeof rawOffers === 'object') {
      const pVal = rawOffers.price ?? rawOffers.lowPrice;
      const highVal = rawOffers.highPrice;
      const offerCount = rawOffers.offerCount ? `${rawOffers.offerCount} variants` : '';
      addItem({
        title,
        brand,
        price: pVal,
        regularPrice: highVal,
        currency: rawOffers.priceCurrency,
        availability: rawOffers.availability,
        sku: baseSku || offerCount,
        imageUrl: baseImg,
        productUrl: rawOffers.url || baseUrl
      });
    }
  }

  function walkJsonLd(node) {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(walkJsonLd);
      return;
    }
    if (typeof node !== 'object') return;
    if (node['@graph']) walkJsonLd(node['@graph']);
    if (Array.isArray(node.itemListElement)) {
      node.itemListElement.forEach(el => walkJsonLd(el?.item || el));
    }
    const rawType = Array.isArray(node['@type']) ? node['@type'].join(' ') : String(node['@type'] || '');
    if (/\b(?:Product|ProductGroup)\b/i.test(rawType)) {
      handleProductSchema(node);
    }
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try {
      walkJsonLd(JSON.parse(s.textContent));
    } catch (_) {}
  });

  // 2. Parse embedded storefront product JSON blocks (e.g. script[type="application/json"][data-product-json])
  document.querySelectorAll('script[type="application/json"]').forEach(s => {
    if (items.length >= 600) return;
    const raw = s.textContent || '';
    if (raw.length < 40 || raw.length > 600000 || !raw.includes('price')) return;
    try {
      const parsed = JSON.parse(raw);
      const candidates = Array.isArray(parsed?.products)
        ? parsed.products
        : parsed?.product
        ? [parsed.product]
        : parsed?.title && Array.isArray(parsed?.variants)
        ? [parsed]
        : [];
      for (const prod of candidates) {
        if (!prod?.title || !Array.isArray(prod.variants)) continue;
        const vendor = prod.vendor || siteVendor;
        const handleUrl = prod.url || (prod.handle ? `/products/${prod.handle}` : window.location.href);
        const featImg = typeof prod.featured_image === 'string' ? prod.featured_image : (prod.images?.[0]?.src || prod.images?.[0] || '');
        for (const v of prod.variants.slice(0, 50)) {
          let rawP = Number(v.price);
          let rawComp = Number(v.compare_at_price);
          // Many storefront JSONs store cents as integers when no decimal dot is present in source
          if (Number.isInteger(rawP) && String(v.price).indexOf('.') === -1 && rawP >= 100) {
            rawP = rawP / 100;
            if (Number.isFinite(rawComp) && rawComp > 0) rawComp = rawComp / 100;
          }
          const vTitle = v.title && v.title !== 'Default Title' ? `${prod.title} - ${v.title}` : prod.title;
          addItem({
            title: vTitle,
            brand: vendor,
            price: rawP,
            regularPrice: rawComp > rawP ? rawComp : null,
            currency: pageCurrency,
            availability: v.available === false ? 'Out of Stock' : 'In Stock',
            sku: v.sku || (prod.variants.length > 1 ? `${prod.variants.length} variants` : ''),
            imageUrl: v.featured_image?.src || featImg,
            productUrl: handleUrl
          });
        }
      }
    } catch (_) {}
  });

  // 3. Universal DOM Product Grid / Catalog Card Scanner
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

  const cardEls = Array.from(document.querySelectorAll(cardSelectors));
  for (const card of cardEls) {
    if (items.length >= 600) break;
    // Skip outer grid wrappers containing multiple product cards
    const nestedCards = card.querySelectorAll(
      '[itemtype*="schema.org/Product"], [data-product-id], li.product, .product-card, .product-tile, .product-item, [data-testid*="product-card" i]'
    );
    if (nestedCards.length > 1) continue;

    const cardText = cleanText(card.innerText || card.textContent || '');
    if (cardText.length < 6 || cardText.length > 2500) continue;

    const titleEl = card.querySelector(
      '[itemprop="name"], h2 a, h3 a, h4 a, [class*="product-title" i], [class*="product__title" i], [class*="card__heading" i], [class*="ProductTitle"], [data-testid*="product-title" i], h2, h3, h4, a[title]'
    );
    const linkEl =
      card.querySelector('a[href*="/product" i], a[href*="/item" i], a[href*="/dp/" i], a[href*="/p/" i], h2 a, h3 a') ||
      card.querySelector('a[href]');
    const title = cleanText(titleEl?.textContent || titleEl?.getAttribute?.('title') || linkEl?.getAttribute?.('title') || '');
    if (!title || title.length < 2) continue;

    // Extract regular/compare-at price first so we don't confuse it with sale price
    const compareEl = card.querySelector(
      'del, s, strike, [class*="compare" i], [class*="old-price" i], [class*="was-price" i], [class*="regular-price" i], [class*="original-price" i], [data-testid*="was-price" i]'
    );
    const compareMoney = compareEl ? parseMoney(compareEl.textContent) : null;

    // Extract current selling price
    let saleMoney = null;
    const priceNodes = Array.from(
      card.querySelectorAll(
        '[itemprop="price"], ins .amount, [class*="sale-price" i], [class*="price-item--sale" i], [class*="current-price" i], [class*="final-price" i], .a-price .a-offscreen, [data-testid*="price" i], [class*="price" i], .amount'
      )
    );
    for (const pn of priceNodes) {
      if (compareEl && (compareEl === pn || compareEl.contains(pn))) continue;
      const attrP = pn.getAttribute?.('content') || pn.getAttribute?.('data-price');
      const cand = parseMoney(attrP || pn.textContent);
      if (cand && cand.amount > 0) {
        // If the element wraps both sale and compare prices, pick the lower number when two currencies appear
        if (compareMoney && pn.contains(compareEl)) {
          const allMatches = (pn.textContent || '').match(/\d+(?:[.,]\d{1,2})?/g) || [];
          const parsedNums = allMatches.map(m => parseMoney(m, cand.currency)).filter(Boolean);
          if (parsedNums.length >= 2) {
            parsedNums.sort((a, b) => a.amount - b.amount);
            saleMoney = parsedNums[0];
            break;
          }
        }
        saleMoney = cand;
        break;
      }
    }
    if (!saleMoney) continue;

    const discountBadgeEl = card.querySelector('[class*="discount" i], [class*="badge" i], [class*="save" i], [class*="sale" i]');
    let badgePct = null;
    if (discountBadgeEl) {
      const pctMatch = cleanText(discountBadgeEl.textContent).match(/-?\s*(\d{1,2})\s*%/);
      if (pctMatch) badgePct = parseInt(pctMatch[1], 10);
    }

    const brandEl = card.querySelector('[itemprop="brand"], [class*="vendor" i], [class*="brand" i]');
    const skuEl = card.querySelector('[itemprop="sku"], [data-sku], [class*="sku" i]');
    const imgEl = card.querySelector('img');
    const imgRaw =
      imgEl?.getAttribute?.('src') ||
      imgEl?.getAttribute?.('data-src') ||
      (imgEl?.getAttribute?.('srcset') || '').split(',')[0]?.trim().split(' ')[0] ||
      '';

    const stockSignal =
      card.querySelector('[class*="sold-out" i], [class*="out-of-stock" i], [disabled]')?.textContent || cardText;

    addItem({
      title,
      brand: brandEl?.textContent || siteVendor,
      price: saleMoney,
      regularPrice: compareMoney,
      discountPct: badgePct,
      currency: saleMoney.currency,
      availability: normalizeAvailability(stockSignal),
      sku: skuEl?.getAttribute?.('data-sku') || skuEl?.textContent || card.getAttribute('data-product-id') || card.getAttribute('data-asin') || '',
      imageUrl: imgRaw,
      productUrl: linkEl?.getAttribute?.('href') || window.location.href
    });
  }

  // 4. Single Product Detail Page Fallback (when no grid/schema items were found)
  if (items.length === 0) {
    const h1 = cleanText(document.querySelector('h1')?.textContent || '');
    const mainPriceEl = document.querySelector(
      '[itemprop="price"], [data-testid*="price" i], [class*="product-price" i], [class*="price--large" i], .price'
    );
    const pObj = mainPriceEl ? parseMoney(mainPriceEl.getAttribute?.('content') || mainPriceEl.textContent) : null;
    if (h1 && pObj) {
      const compEl = document.querySelector('del, s, [class*="compare" i], [class*="was-price" i]');
      const ogImg = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
      addItem({
        title: h1,
        brand: siteVendor,
        price: pObj,
        regularPrice: compEl ? parseMoney(compEl.textContent, pObj.currency) : null,
        currency: pObj.currency,
        availability: document.body?.innerText?.slice(0, 3000) || 'In Stock',
        sku: cleanText(document.querySelector('[itemprop="sku"], [class*="sku" i]')?.textContent || ''),
        imageUrl: ogImg,
        productUrl: window.location.href
      });
    }
  }

  return { items };
})();
