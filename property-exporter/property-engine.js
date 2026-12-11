(function () {
  const MAX_LISTINGS = 500;
  const AMOUNT = String.raw`(?:\d{1,3}(?:[., ]\d{3})+|\d+)(?:[.,]\d{1,2})?`;
  const CURRENCY = String.raw`(?:EUR|USD|GBP|PLN|CHF|CAD|AUD|[€£$]|zł)`;
  const METRIC_UNIT = String.raw`(?:m[²2]|sq\.?\s*m\.?|sqm|kv\.?\s*m\.?|square met(?:er|re)s?|MTK)`;
  const IMPERIAL_UNIT = String.raw`(?:sq\.?\s*ft\.?|sqft|sf|ft[²2]|square (?:feet|foot)|FTK)`;
  const UNIT = `${METRIC_UNIT}|${IMPERIAL_UNIT}`;
  const UNIT_END = String.raw`(?![\p{L}\d])`;
  const RENT_PERIOD = String.raw`(?:\s*(?:\/\s*)?(?:monthly|weekly|pcm)\b|\s*(?:\/\s*|per\s+)(?:month|week|mo|wk)\b)`;
  const HAS_RENT_PERIOD = new RegExp(RENT_PERIOD, 'i');
  const HSP = String.raw`[^\S\r\n]`;
  const SCALED_AMOUNT = String.raw`${AMOUNT}(?:${HSP}*[km]\b)?`;
  const PRICE_TOKEN = new RegExp(
    String.raw`(?:(${CURRENCY})${HSP}*(${SCALED_AMOUNT})|(?<![\d.,+\-\u2212])(${SCALED_AMOUNT})${HSP}*(${CURRENCY})(?!${HSP}*\d))${RENT_PERIOD}?`,
    'giu'
  );
  const PER_AREA = new RegExp(String.raw`^\s*(?:\/\s*|per\s+)(?:${UNIT})${UNIT_END}`, 'iu');
  const AREA_TOKEN = new RegExp(String.raw`(?<![\d.,])(${AMOUNT})\s*(${UNIT})${UNIT_END}`, 'iu');
  const IS_METRIC = new RegExp(`^${METRIC_UNIT}$`, 'iu');

  function cleanText(str) {
    if (!str) return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  function toAbsUrl(href) {
    if (typeof href !== 'string' || !href.trim() || href.trim() === '#') return '';
    try {
      const u = new URL(href, document.baseURI);
      if (!/^https?:$/.test(u.protocol) || u.username || u.password) return '';
      for (const key of [...u.searchParams.keys()]) {
        if (/^(?:utm_.+|fbclid|gclid)$/i.test(key)) u.searchParams.delete(key);
      }
      return u.href;
    } catch (_) {
      return '';
    }
  }

  function parseNumber(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
    if (typeof raw !== 'string') return null;
    const match = cleanText(raw).match(/^(\d+(?:[., ]\d+)*)\s*([km])?$/i);
    if (!match) return null;
    const [, digits, suffix] = match;
    const fraction = digits.match(/([.,])(\d{1,2})$/);
    const whole = fraction ? digits.slice(0, fraction.index) : digits;
    if (!/^(?:\d+|\d{1,3}([., ])\d{3}(?:\1\d{3})*)$/.test(whole) || (fraction && whole.includes(fraction[1]))) {
      return null;
    }
    const scale = suffix ? (suffix.toLowerCase() === 'm' ? 1e6 : 1e3) : 1;
    const amount = scale * Number(whole.replace(/[., ]/g, '') + (fraction ? `.${fraction[2]}` : ''));
    return Number.isFinite(amount) ? amount : null;
  }

  function detectCurrency(text) {
    const s = String(text || '');
    if (s.includes('€') || /\bEUR\b/i.test(s)) return '€';
    if (s.includes('£') || /\bGBP\b/i.test(s)) return '£';
    if (/\bPLN\b|zł/i.test(s)) return 'PLN ';
    const code = s.match(/\b(?:CAD|AUD|CHF)\b/i)?.[0];
    if (code) return `${code.toUpperCase()} `;
    return '$';
  }

  function formatPrice(num, currency) {
    return currency + num.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(num) ? 0 : 2, maximumFractionDigits: 2 });
  }

  function detectStatus(text, urlStr) {
    const label = cleanText(text).toLowerCase().replace(/_/g, ' ');
    const url = String(urlStr || '').toLowerCase();
    if (label === 'sold' || /\b(?:recently\s+sold|sold\s+on|sold\s+for|status[:\s]*sold|closed\s+sale|parduota|verkauft|vendido|vendu)\b/.test(label) || /\/sold\b/.test(url)) {
      return 'Sold';
    }
    if (/^(?:rent|location)$/.test(label) ||
        /\b(?:for\s+rent|rental|to\s+rent|lease|leaseout|nuoma|nuomai|miete|alquiler|wynajem)\b|à louer/.test(label) ||
        HAS_RENT_PERIOD.test(label) || /\/(?:rent|apartments-for-rent|to-rent|location)\b/.test(url)) {
      return 'Rent';
    }
    return 'Sale';
  }

  function parsePriceFromText(text) {
    for (const match of text.matchAll(PRICE_TOKEN)) {
      const tail = text.slice(match.index + match[0].length);
      if (PER_AREA.test(tail) || /^(?:\d|[.,]\d)/.test(tail) || /[-+\u2212]/.test(text[match.index - 1] || '')) continue;
      const num = parseNumber(match[2] ?? match[3]);
      if (validPrice(num)) {
        return { num, currency: detectCurrency(match[1] ?? match[4]), display: cleanText(match[0]) };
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

    const area = s.match(AREA_TOKEN);
    if (area) {
      const n = parseNumber(area[1]);
      const metric = IS_METRIC.test(area[2]);
      if (n && n >= (metric ? 8 : 80) && n <= (metric ? 50000 : 200000)) {
        areaNum = n;
        areaUnit = metric ? 'm2' : 'sqft';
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

  const pageUrl = toAbsUrl(window.location.href) || window.location.href;
  const seenKeys = new Set();
  const listings = [];

  function validPrice(amount) {
    return Number.isFinite(amount) && amount >= 150 && amount <= 250000000;
  }

  function propertyCount(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return '';
    const text = cleanText(value === 0 ? '0' : value).replace(',', '.');
    return /^(?:\d+(?:\.\d+)?|Studio)$/i.test(text) ? text : '';
  }

  function addListing(item) {
    if (listings.length >= MAX_LISTINGS || !validPrice(item.priceNum)) return;
    const address = cleanText(item.address).slice(0, 140);
    const priceDisplay = cleanText(item.priceDisplay);
    if (!address && !priceDisplay) return;

    const url = toAbsUrl(item.url) || pageUrl;
    const status = item.status || [item.rawText, priceDisplay, '']
      .map(value => detectStatus(value, url)).find(value => value !== 'Sale') || 'Sale';
    const dedupeKey = JSON.stringify([status, url, address.toLowerCase(), item.priceNum, item.currency]);
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    const areaUnit = IS_METRIC.test(cleanText(item.areaUnit)) ? 'm2' : 'sqft';
    const areaDisplay = item.areaNum > 0 ? `${Math.round(item.areaNum * 10) / 10} ${areaUnit}` : '';
    const pricePerUnit = calcPricePerUnit(item.priceNum, item.currency, item.areaNum, areaUnit, status);

    listings.push([
      status,
      address || cleanText(document.title).slice(0, 90),
      priceDisplay,
      propertyCount(item.beds),
      propertyCount(item.baths),
      areaDisplay,
      pricePerUnit,
      url
    ]);
  }

  // 1. Parse JSON-LD structured property data
  function walkJsonLd(node, depth = 0) {
    if (!node || depth > 30 || listings.length >= MAX_LISTINGS) return;
    if (Array.isArray(node)) {
      for (const item of node) {
        walkJsonLd(item, depth + 1);
        if (listings.length >= MAX_LISTINGS) break;
      }
      return;
    }
    if (typeof node !== 'object') return;
    for (const child of [node['@graph'], node.itemListElement, node.item]) walkJsonLd(child, depth + 1);

    const properties = /(?:^|[/\s])(?:Residence|Apartment|ApartmentComplex|House|RealEstateListing|Accommodation|SingleFamilyResidence|Condominium)(?=$|\s)/i;
    const subject = node.mainEntity || node.itemOffered || node;
    const isProperty = value => properties.test([value?.['@type']].flat().join(' '));
    if (!isProperty(node) && !isProperty(subject)) return;

    const a = subject.address || subject.location?.address || node.address || node.location?.address;
    const address = typeof a === 'string' ? a : a && typeof a === 'object'
      ? [a.streetAddress, a.addressLocality, a.addressRegion, a.postalCode].filter(v => typeof v === 'string').join(', ')
      : '';
    const title = address || [subject.name, node.name].find(v => typeof v === 'string');
    if (!title) return;

    const offers = node.offers ?? subject.offers ?? node;
    for (const offer of Array.isArray(offers) ? offers : [offers]) {
      const rawPrice = offer?.price ?? offer?.lowPrice ?? node.price;
      const priceInfo = parsePriceFromText(cleanText(rawPrice));
      const priceNum = parseNumber(rawPrice) ?? priceInfo?.num;
      if (!validPrice(priceNum)) continue;
      const currencyCode = offer?.priceCurrency || node.priceCurrency;
      const currency = currencyCode ? detectCurrency(currencyCode) : priceInfo?.currency || '$';
      const floorSize = subject.floorSize ?? node.floorSize;
      addListing({
        address: title,
        priceNum,
        currency,
        priceDisplay: formatPrice(priceNum, currency),
        beds: subject.numberOfBedrooms ?? node.numberOfBedrooms,
        baths: subject.numberOfBathroomsTotal ?? subject.numberOfFullBathrooms ?? node.numberOfBathroomsTotal,
        areaNum: parseNumber(floorSize?.value ?? floorSize),
        areaUnit: floorSize?.unitCode || floorSize?.unitText,
        url: node.url || subject.url || offer?.url,
        status: [offer?.businessFunction, node.description, priceInfo?.display]
          .map(value => detectStatus(value, '')).find(value => value !== 'Sale')
      });
    }
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try {
      walkJsonLd(JSON.parse(s.textContent));
    } catch (_) {}
  });

  // 2. Parse Next.js / Hydration JSON blobs for modern property portals
  const nextDataEl = document.getElementById('__NEXT_DATA__');
  if (nextDataEl && listings.length < MAX_LISTINGS) {
    try {
      const parsed = JSON.parse(nextDataEl.textContent);
      function walkHydration(obj, depth) {
        if (!obj || typeof obj !== 'object' || depth > 11 || listings.length >= MAX_LISTINGS) return;
        if (Array.isArray(obj)) {
          for (let i = 0; i < Math.min(obj.length, 250); i++) walkHydration(obj[i], depth + 1);
          return;
        }
        const addr = obj.address && typeof obj.address === 'string'
          ? obj.address
          : (obj.streetAddress ? [obj.streetAddress, obj.city, obj.state, obj.zipcode].filter(Boolean).join(', ') : '');
        const rawPrice = obj.unformattedPrice ?? obj.price ?? obj.listPrice;
        const priceInfo = parsePriceFromText(cleanText(obj.price));
        const priceNum = parseNumber(rawPrice) ?? priceInfo?.num;
        if (addr && validPrice(priceNum) && (obj.beds !== undefined || obj.bedrooms !== undefined || obj.livingArea !== undefined || obj.area !== undefined || obj.detailUrl || obj.hdpUrl)) {
          const currency = obj.priceCurrency || obj.currency ? detectCurrency(obj.priceCurrency || obj.currency) : priceInfo?.currency || '$';
          const areaVal = parseNumber(obj.livingArea ?? obj.area ?? obj.sqft);
          const url = obj.detailUrl || obj.hdpUrl || obj.url;
          const status = [obj.statusType, obj.statusText, obj.homeStatus]
            .map(value => detectStatus(value, '')).find(value => value !== 'Sale');
          addListing({
            address: addr,
            priceNum,
            currency,
            priceDisplay: priceInfo?.num === priceNum && priceInfo.currency === currency ? priceInfo.display : formatPrice(priceNum, currency),
            beds: obj.beds ?? obj.bedrooms ?? '',
            baths: obj.baths ?? obj.bathrooms ?? '',
            areaNum: areaVal,
            areaUnit: obj.areaUnit || 'sqft',
            url,
            status
          });
        }
        for (const k of Object.keys(obj)) {
          if (typeof obj[k] === 'object') walkHydration(obj[k], depth + 1);
        }
      }
      walkHydration(parsed, 0);
    } catch (_) {}
  }

  // 3. Universal DOM property cards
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
    if (listings.length >= MAX_LISTINGS) break;
    const text = (card.innerText || card.textContent || '').replace(/[^\S\r\n]/g, ' ').trim();
    if (text.length < 18 || text.length > 1600) continue;

    // Skip parent containers that wrap multiple property cards
    const nestedPriceCards = card.querySelectorAll('article, [class*="property-card"], [class*="listing-card"]');
    if (nestedPriceCards.length > 1) continue;

    const priceInfo = parsePriceFromText(text);
    if (!priceInfo) continue;

    const specs = parseSpecsFromText(text);
    const hasPropertySignal = Boolean(specs.beds || specs.baths || specs.areaNum || /\b(?:avenue|ave|street|st|road|rd|blvd|drive|dr|lane|ln|way|court|ct|apt|suite|g\.|gatvė|str\.|ul\.)\b/i.test(text));
    if (!hasPropertySignal) continue;

    const addrEl = card.querySelector('address, [data-test*="address"], [data-testid*="address"], [class*="address"]') ||
      card.querySelector('h2, h3, h4') || card.querySelector('a[href]');
    let address = cleanText(addrEl?.textContent || '');
    if (!address || address.length < 4 || address === priceInfo.display) {
      const lines = (card.innerText || '').split(/\n+/).map(cleanText).filter(l => l.length >= 5 && l.length <= 120 && !l.includes(priceInfo.display));
      address = lines[0] || '';
    }
    if (!address) continue;

    const links = Array.from(card.querySelectorAll('a[href]'), el => toAbsUrl(el.getAttribute('href'))).filter(Boolean);
    const linkUrl = links.find(url => /\/(?:homedetails|propert(?:y|ies)|listing|skelbim|oferta)/i.test(new URL(url).pathname)) ||
      toAbsUrl(card.closest('a[href]')?.getAttribute('href')) || links[0];
    const statusEl = card.querySelector('[data-test*="status"], [data-testid*="status"], [class*="status"]');
    const status = detectStatus(statusEl?.textContent, '');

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
      status: status !== 'Sale' ? status : undefined,
      rawText: text
    });
  }

  // 4. Single Property Detail Page fallback
  if (listings.length === 0) {
    const content = document.querySelector('main, article') || document.body;
    const mainText = (content?.innerText || '').slice(0, 6000).replace(/[^\S\r\n]/g, ' ');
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
