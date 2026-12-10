(function () {
  function cleanText(str) {
    if (!str) return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  function toAbsUrl(href) {
    if (!href) return '';
    try {
      const u = new URL(href, window.location.origin);
      if (!/^https?:$/i.test(u.protocol)) return '';
      return u.href;
    } catch (_) {
      return '';
    }
  }

  function parseNumber(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    let s = String(raw).trim();
    if (!s) return null;
    const multMatch = s.match(/([0-9]+(?:[.,][0-9]+)?)\s*([kKmM])\b/);
    if (multMatch) {
      const base = parseFloat(multMatch[1].replace(',', '.'));
      const mult = multMatch[2].toLowerCase() === 'm' ? 1000000 : 1000;
      return Number.isFinite(base) ? Math.round(base * mult) : null;
    }
    const digitsOnly = s.replace(/[^0-9.,]/g, '');
    if (!digitsOnly) return null;
    let normalized = digitsOnly;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(digitsOnly)) {
      normalized = digitsOnly.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(digitsOnly)) {
      normalized = digitsOnly.replace(/,/g, '');
    } else if (digitsOnly.includes(',') && !digitsOnly.includes('.')) {
      const parts = digitsOnly.split(',');
      normalized = parts[parts.length - 1].length === 3 ? digitsOnly.replace(/,/g, '') : digitsOnly.replace(',', '.');
    } else {
      normalized = digitsOnly.replace(/,/g, '');
    }
    const val = parseFloat(normalized);
    return Number.isFinite(val) ? val : null;
  }

  function detectCurrency(text) {
    const s = String(text || '');
    if (s.includes('€') || /\bEUR\b/i.test(s)) return '€';
    if (s.includes('£') || /\bGBP\b/i.test(s)) return '£';
    if (s.includes('$') || /\b(?:USD|CAD|AUD)\b/i.test(s)) return '$';
    if (/\bPLN\b|zł/i.test(s)) return 'PLN ';
    return '$';
  }

  function formatPrice(num, currencySymbol, rawDisplay) {
    if (rawDisplay && /[€£$]|\b(?:EUR|USD|GBP|PLN)\b/i.test(rawDisplay) && rawDisplay.length <= 26) {
      return cleanText(rawDisplay);
    }
    if (!Number.isFinite(num) || num <= 0) return '';
    const rounded = Math.round(num);
    const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${currencySymbol || '$'}${formatted}`;
  }

  function detectStatus(text, urlStr) {
    const combined = `${text || ''} ${urlStr || ''}`.toLowerCase();
    if (/\b(?:recently\s+sold|sold\s+on|sold\s+for|status[:\s]*sold|closed\s+sale|parduota|verkauft|vendido|vendu)\b/.test(combined) || /\/sold\b/.test(combined)) {
      return 'Sold';
    }
    if (/\/(?:mo|month|wk|week)\b|\b(?:per\s+month|for\s+rent|rental|to\s+rent|lease|nuoma|nuomai|miete|alquiler|location|wynajem)\b/.test(combined) || /\/(?:rent|apartments-for-rent|to-rent)\b/.test(combined)) {
      return 'Rent';
    }
    return 'Sale';
  }

  function parsePriceFromText(text) {
    if (!text) return null;
    const CURRENCY = '(?:€|£|\\$|USD|EUR|GBP|PLN|CHF|CAD|AUD|zł)';
    // Thousands groups must be exactly 3 digits, so a price never swallows the
    // following bed/bath count (e.g. "$1,101,000 2 beds" must end at the price).
    const AMOUNT = '(?:\\d{1,3}(?:[\\s,.\\u00a0]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
    const re = new RegExp(
      `(?:${CURRENCY}\\s*${AMOUNT}(?:\\s*[kKmM])?|${AMOUNT}(?:\\s*[kKmM])?\\s*${CURRENCY})(?:\\s*\\/?\\s*(?:mo|month|pcm|wk|week))?`,
      'gi'
    );
    let match;
    while ((match = re.exec(text)) !== null) {
      const raw = cleanText(match[0]);
      if (/\/(?:sqft|sq\s*ft|m2|m²|sqm)/i.test(text.slice(match.index, match.index + raw.length + 10))) continue;
      const num = parseNumber(raw);
      if (num && num >= 150 && num <= 250000000) {
        return { num, currency: detectCurrency(raw), display: raw };
      }
    }
    return null;
  }

  function parseSpecsFromText(text) {
    const s = String(text || '');
    let beds = '';
    let baths = '';
    let areaNum = null;
    let areaUnit = '';

    const studioMatch = /\b(?:studio|studija)\b/i.test(s);
    const bedMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:bd|bds|bed|beds|bedroom|bedrooms|br|kamb\.?|zimmer|hab\.?|ch\.?|pok\.?)\b/i);
    if (bedMatch) beds = bedMatch[1];
    else if (studioMatch) beds = 'Studio';

    const bathMatch = s.match(/(\d+(?:[.,]\d+)?)\s*(?:ba|bas|bath|baths|bathroom|bathrooms|wc|sdb)\b/i);
    if (bathMatch) baths = bathMatch[1].replace(',', '.');

    const sqftMatch = s.match(/(\d[\d,.]*)\s*(?:sq\.?\s*ft\.?|sqft|sf)\b/i);
    const sqmMatch = s.match(/(\d[\d,.]*)\s*(?:m²|m2|sq\.?\s*m|sqm|kv\.?\s*m)\b/i);
    if (sqftMatch) {
      const n = parseNumber(sqftMatch[1]);
      if (n && n >= 80 && n <= 200000) {
        areaNum = n;
        areaUnit = 'sqft';
      }
    } else if (sqmMatch) {
      const n = parseNumber(sqmMatch[1]);
      if (n && n >= 8 && n <= 50000) {
        areaNum = n;
        areaUnit = 'm2';
      }
    }

    return { beds, baths, areaNum, areaUnit };
  }

  function calcPricePerUnit(priceNum, currency, areaNum, areaUnit, status) {
    if (!Number.isFinite(priceNum) || !Number.isFinite(areaNum) || priceNum <= 0 || areaNum <= 0) return '';
    if (status === 'Rent' && priceNum < 50000) {
      const ratio = priceNum / areaNum;
      return `${currency || '$'}${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(2)}/${areaUnit || 'unit'}`;
    }
    const unitPrice = Math.round(priceNum / areaNum);
    if (unitPrice <= 0) return '';
    const formatted = unitPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${currency || '$'}${formatted}/${areaUnit || 'sqft'}`;
  }

  const pageUrl = window.location.href;
  const seenKeys = new Set();
  const listings = [];

  function addListing(item) {
    if (!item) return;
    const address = cleanText(item.address).slice(0, 140);
    const priceDisplay = cleanText(item.priceDisplay);
    if (!address && !priceDisplay) return;
    if (!item.priceNum || item.priceNum < 150) return;

    const url = toAbsUrl(item.url) || pageUrl;
    const dedupeKey = `${address.toLowerCase()}::${Math.round(item.priceNum)}::${url.split('?')[0].toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const status = item.status || detectStatus(`${priceDisplay} ${item.rawText || ''}`, url);
    const areaDisplay = item.areaNum ? `${Math.round(item.areaNum * 10) / 10} ${item.areaUnit || 'sqft'}` : '';
    const pricePerUnit = calcPricePerUnit(item.priceNum, item.currency, item.areaNum, item.areaUnit, status);

    listings.push([
      status,
      address || cleanText(document.title).slice(0, 90),
      priceDisplay,
      item.beds ? String(item.beds) : '',
      item.baths ? String(item.baths) : '',
      areaDisplay,
      pricePerUnit,
      url
    ]);
  }

  // 1. Parse JSON-LD structured property data
  function walkJsonLd(node) {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(walkJsonLd);
      return;
    }
    if (typeof node !== 'object') return;
    if (node['@graph']) walkJsonLd(node['@graph']);
    if (node.itemListElement) walkJsonLd(node.itemListElement);
    if (node.item && typeof node.item === 'object') walkJsonLd(node.item);

    const rawType = Array.isArray(node['@type']) ? node['@type'].join(' ') : String(node['@type'] || '');
    const isPropertyType = /(?:Residence|Apartment|House|RealEstateListing|Accommodation|SingleFamily|Condominium|Product|Offer)/i.test(rawType);
    if (isPropertyType) {
      const offer = Array.isArray(node.offers) ? node.offers[0] : (node.offers || node);
      const rawPrice = offer?.price ?? offer?.lowPrice ?? node.price;
      const priceNum = parseNumber(rawPrice);
      const currencyCode = offer?.priceCurrency || node.priceCurrency || '';
      const currency = detectCurrency(currencyCode || String(rawPrice || ''));

      let addr = '';
      const a = node.address || node.location?.address;
      if (typeof a === 'string') addr = a;
      else if (a && typeof a === 'object') {
        addr = [a.streetAddress, a.addressLocality, a.addressRegion, a.postalCode].filter(Boolean).join(', ');
      }
      if (!addr) addr = node.name || '';

      const beds = node.numberOfBedrooms ?? node.numberOfRooms ?? '';
      const baths = node.numberOfBathroomsTotal ?? node.numberOfFullBathrooms ?? '';
      let areaNum = null;
      let areaUnit = '';
      if (node.floorSize) {
        areaNum = parseNumber(node.floorSize.value ?? node.floorSize);
        const uCode = String(node.floorSize.unitCode || node.floorSize.unitText || '').toUpperCase();
        areaUnit = (uCode === 'MTK' || /M2|SQM|M²/.test(uCode)) ? 'm2' : 'sqft';
      }
      if (priceNum && addr) {
        addListing({
          address: addr,
          priceNum,
          currency,
          priceDisplay: formatPrice(priceNum, currency, ''),
          beds,
          baths,
          areaNum,
          areaUnit,
          url: node.url || offer?.url || pageUrl,
          rawText: `${node.description || ''} ${offer?.businessFunction || ''}`
        });
      }
    }
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try {
      walkJsonLd(JSON.parse(s.textContent));
    } catch (_) {}
  });

  // 2. Parse Next.js / Hydration JSON blobs for modern property portals
  const nextDataEl = document.getElementById('__NEXT_DATA__');
  if (nextDataEl && listings.length < 5) {
    try {
      const parsed = JSON.parse(nextDataEl.textContent);
      const visited = new WeakSet();
      function walkHydration(obj, depth) {
        if (!obj || typeof obj !== 'object' || depth > 11 || visited.has(obj)) return;
        visited.add(obj);
        if (Array.isArray(obj)) {
          for (let i = 0; i < Math.min(obj.length, 250); i++) walkHydration(obj[i], depth + 1);
          return;
        }
        const addr = obj.address && typeof obj.address === 'string'
          ? obj.address
          : (obj.streetAddress ? [obj.streetAddress, obj.city, obj.state, obj.zipcode].filter(Boolean).join(', ') : '');
        const rawPrice = obj.unformattedPrice ?? obj.price ?? obj.listPrice;
        const priceNum = parseNumber(rawPrice);
        if (addr && priceNum && priceNum >= 200 && (obj.beds !== undefined || obj.bedrooms !== undefined || obj.livingArea !== undefined || obj.area !== undefined || obj.detailUrl || obj.hdpUrl)) {
          const currency = detectCurrency(String(obj.price || obj.currency || '$'));
          const areaVal = parseNumber(obj.livingArea ?? obj.area ?? obj.sqft);
          addListing({
            address: addr,
            priceNum,
            currency,
            priceDisplay: typeof obj.price === 'string' && /[$€£]/.test(obj.price) ? obj.price : formatPrice(priceNum, currency, ''),
            beds: obj.beds ?? obj.bedrooms ?? '',
            baths: obj.baths ?? obj.bathrooms ?? '',
            areaNum: areaVal,
            areaUnit: obj.areaUnit || 'sqft',
            url: obj.detailUrl || obj.hdpUrl || obj.url || pageUrl,
            status: detectStatus(`${obj.statusType || ''} ${obj.statusText || ''} ${obj.homeStatus || ''}`, obj.detailUrl || ''),
            rawText: `${obj.statusText || ''}`
          });
        }
        for (const k of Object.keys(obj)) {
          if (typeof obj[k] === 'object') walkHydration(obj[k], depth + 1);
        }
      }
      walkHydration(parsed, 0);
    } catch (_) {}
  }

  // 3. Universal DOM Property Card & Table Scanner
  const cardSelector = [
    'article',
    '[data-test*="property"]',
    '[data-testid*="property"]',
    '[data-testid*="listing"]',
    '[class*="property-card"]',
    '[class*="PropertyCard"]',
    '[class*="listing-card"]',
    '[class*="ListingCard"]',
    '[class*="placard"]',
    '[class*="result-item"]',
    'li[class*="item"]',
    'div[class*="card"]'
  ].join(', ');

  const candidateCards = Array.from(document.querySelectorAll(cardSelector));
  for (const card of candidateCards) {
    if (listings.length >= 500) break;
    const text = cleanText(card.innerText || card.textContent || '');
    if (text.length < 18 || text.length > 1600) continue;

    // Skip parent containers that wrap multiple property cards
    const nestedPriceCards = card.querySelectorAll('article, [class*="property-card"], [class*="listing-card"]');
    if (nestedPriceCards.length > 1) continue;

    const priceInfo = parsePriceFromText(text);
    if (!priceInfo) continue;

    const specs = parseSpecsFromText(text);
    const hasPropertySignal = Boolean(specs.beds || specs.baths || specs.areaNum || /\b(?:avenue|ave|street|st|road|rd|blvd|drive|dr|lane|ln|way|court|ct|apt|suite|g\.|gatvė|str\.|ul\.)\b/i.test(text));
    if (!hasPropertySignal) continue;

    const addrEl = card.querySelector('address, [data-test*="address"], [data-testid*="address"], [class*="address"], h2, h3, h4, a[href]');
    let address = cleanText(addrEl?.textContent || '');
    if (!address || address.length < 4 || address === priceInfo.display) {
      const lines = (card.innerText || '').split(/\n+/).map(cleanText).filter(l => l.length >= 5 && l.length <= 120 && !l.includes(priceInfo.display));
      address = lines[0] || '';
    }
    if (!address) continue;

    const linkEl = card.querySelector('a[href*="homedetails"], a[href*="property"], a[href*="listing"], a[href*="skelbim"], a[href*="oferta"], a[href]') || card.closest('a[href]');
    const linkUrl = linkEl ? toAbsUrl(linkEl.getAttribute('href')) : pageUrl;

    addListing({
      address,
      priceNum: priceInfo.num,
      currency: priceInfo.currency,
      priceDisplay: priceInfo.display,
      beds: specs.beds,
      baths: specs.baths,
      areaNum: specs.areaNum,
      areaUnit: specs.areaUnit,
      url: linkUrl,
      rawText: text
    });
  }

  // 4. Single Property Detail Page fallback
  if (listings.length === 0) {
    const mainText = cleanText((document.querySelector('main, article, body')?.innerText || '').slice(0, 6000));
    const priceInfo = parsePriceFromText(mainText);
    const h1 = cleanText(document.querySelector('h1, address')?.textContent || '');
    if (priceInfo && h1) {
      const specs = parseSpecsFromText(mainText);
      if (specs.beds || specs.baths || specs.areaNum) {
        addListing({
          address: h1,
          priceNum: priceInfo.num,
          currency: priceInfo.currency,
          priceDisplay: priceInfo.display,
          beds: specs.beds,
          baths: specs.baths,
          areaNum: specs.areaNum,
          areaUnit: specs.areaUnit,
          url: pageUrl,
          rawText: mainText.slice(0, 1000)
        });
      }
    }
  }

  return { listings };
})();
