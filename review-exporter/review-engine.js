(function () {
  function cleanText(str) {
    if (!str) return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  function normalizeRating(raw) {
    if (raw === null || raw === undefined) return null;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0 && raw <= 5) {
      return Math.round(raw * 10) / 10;
    }
    const s = String(raw).trim();
    if (!s) return null;

    // Match '4.5 out of 5', '5/5', '4,0 von 5', 'Rated 2 out of 5'
    const outOf = s.match(/([1-5](?:[.,]\d)?)\s*(?:out\s+of|von|sur|de|na|iš|\/)\s*5\b/i);
    if (outOf) {
      const val = parseFloat(outOf[1].replace(',', '.'));
      if (val >= 1 && val <= 5) return Math.round(val * 10) / 10;
    }

    // Match '5 stars', '1 star', '3 Sterne'
    const starWord = s.match(/\b([1-5](?:[.,]\d)?)\s*(?:stars?|sterne?|étoiles?|estrellas?|gwiazd\w*|žvaigžd\w*)\b/i);
    if (starWord) {
      const val = parseFloat(starWord[1].replace(',', '.'));
      if (val >= 1 && val <= 5) return Math.round(val * 10) / 10;
    }

    // Match CSS class patterns like a-star-4, star-rating-2, rating-5
    const clsMatch = s.match(/(?:star|rating|score)[-_\s]*([1-5])(?:[-_\s]*([05]))?\b/i);
    if (clsMatch) {
      const whole = parseInt(clsMatch[1], 10);
      const frac = clsMatch[2] === '5' ? 0.5 : 0;
      const val = Math.min(5, whole + frac);
      if (val >= 1 && val <= 5) return val;
    }

    // Count literal filled stars ★
    const filledStars = (s.match(/★/g) || []).length;
    if (filledStars >= 1 && filledStars <= 5) return filledStars;

    if (/^[1-5](?:[.,]\d)?$/.test(s)) {
      const val = parseFloat(s.replace(',', '.'));
      if (val >= 1 && val <= 5) return Math.round(val * 10) / 10;
    }
    return null;
  }

  function ratingBucket(rating) {
    const r = Number(rating) || 0;
    if (r > 0 && r < 2.5) return 'Low';
    if (r >= 2.5 && r < 3.8) return 'Mid';
    return 'Pos';
  }

  // UI copy shown instead of actual reviews ("There are no reviews yet",
  // "Be the first to review...") must never be exported as a review.
  const EMPTY_REVIEW_RE =
    /(?:there\s+are\s+no\s+reviews|no\s+reviews?\s+(?:yet|found|available)|be\s+the\s+first\s+to\s+(?:review|leave)|no\s+customer\s+reviews|not\s+yet\s+reviewed|nobody\s+has\s+reviewed|still\s+no\s+reviews|noch\s+keine\s+bewertung|es\s+gibt\s+noch\s+keine|sei\s+der\s+erste|sé\s+el\s+primero|soyez\s+le\s+premier|sê\s+o\s+primeiro|seja\s+o\s+primeiro|bądź\s+pierwsz\w*)/i;

  function isInsideFormOrControl(node) {
    if (!node || node.nodeType !== 1) return false;
    if (/^(?:FORM|SELECT|OPTION|INPUT|TEXTAREA|BUTTON|LABEL)$/i.test(node.tagName)) return true;
    return Boolean(node.closest?.('form'));
  }

  function extractRatingFromElement(el) {
    if (!el) return null;
    const attrCandidates = [
      el.getAttribute?.('data-rating'),
      el.getAttribute?.('data-score'),
      el.getAttribute?.('data-star-rating'),
      el.getAttribute?.('aria-label'),
      el.className
    ];
    for (const c of attrCandidates) {
      const r = normalizeRating(c);
      if (r) return r;
    }

    const starNodes = el.querySelectorAll(
      '[data-hook*="review-star-rating"], [data-hook*="cmps-review-star-rating"], [data-service-review-rating], [data-rating], [data-score], [aria-label*="star" i], [aria-label*="out of 5" i], [class*="a-star-"], [class*="star-rating"], [class*="rating"], [itemprop="ratingValue"]'
    );
    for (const node of starNodes) {
      if (isInsideFormOrControl(node)) continue;
      const cands = [
        node.getAttribute?.('data-service-review-rating'),
        node.getAttribute?.('data-rating'),
        node.getAttribute?.('data-score'),
        node.getAttribute?.('content'),
        node.getAttribute?.('aria-label'),
        node.textContent,
        node.className
      ];
      for (const c of cands) {
        const r = normalizeRating(c);
        if (r) return r;
      }
    }

    // Count filled star SVGs inside small star containers
    const starContainer = el.querySelector('[class*="star" i], [class*="rating" i]');
    if (starContainer && !isInsideFormOrControl(starContainer)) {
      const filled = starContainer.querySelectorAll('svg[fill]:not([fill="none"]), .filled, .active, [class*="full" i]');
      if (filled.length >= 1 && filled.length <= 5) return filled.length;
    }
    return null;
  }

  function cleanReviewDate(raw) {
    if (!raw) return '';
    let s = cleanText(raw);
    // Strip prefixes like 'Reviewed in the United States on '
    s = s.replace(/^reviewed\s+in\s+.+?\s+on\s+/i, '');
    s = s.replace(/^(?:posted|published|date of experience)[:\s]+/i, '');
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);
    return s.slice(0, 40);
  }

  const pageUrl = window.location.href;
  const productTitle = cleanText(
    document.querySelector('#productTitle, h1[data-buy-box-listing-title], h1')?.textContent || document.title
  ).slice(0, 100);

  const reviews = [];
  const seenKeys = new Set();

  function addReview(item) {
    if (!item) return;
    const body = cleanText(item.body).slice(0, 2000);
    let title = cleanText(item.title).slice(0, 160);
    if (title && body && body.toLowerCase().startsWith(title.toLowerCase()) && body.length > title.length + 10) {
      // Keep title concise
    }
    // Strip leading '5.0 out of 5 stars ' sometimes prepended inside review titles
    title = title.replace(/^[1-5](?:[.,]\d)?\s+out\s+of\s+5\s+stars?\s*/i, '').trim();
    if (!body && !title) return;
    const textLen = (body || title).length;
    if (textLen < 6) return;
    if (EMPTY_REVIEW_RE.test(body || title)) return;

    const rating = normalizeRating(item.rating);
    if (!rating) return;

    const author = cleanText(item.author || 'Customer').slice(0, 60);
    const date = cleanReviewDate(item.date);
    const verified = item.verified ? 'Yes' : 'No';
    const variant = cleanText(item.variant || '').slice(0, 80);

    const dedupeKey = `${rating}::${author.toLowerCase()}::${(body || title).slice(0, 90).toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);

    reviews.push([
      ratingBucket(rating),
      String(rating),
      title,
      body || title,
      author,
      date,
      verified,
      variant || productTitle,
      pageUrl
    ]);
  }

  // 1. Parse JSON-LD structured Review arrays
  function walkJsonLd(node) {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(walkJsonLd);
      return;
    }
    if (typeof node !== 'object') return;
    if (node['@graph']) walkJsonLd(node['@graph']);
    if (node.review) walkJsonLd(node.review);
    if (node.reviews) walkJsonLd(node.reviews);

    const rawType = Array.isArray(node['@type']) ? node['@type'].join(' ') : String(node['@type'] || '');
    if (/\bReview\b/i.test(rawType)) {
      const rVal = node.reviewRating?.ratingValue ?? node.ratingValue;
      const authorName = typeof node.author === 'string' ? node.author : (node.author?.name || '');
      addReview({
        rating: rVal,
        title: node.name || node.headline || '',
        body: node.reviewBody || node.description || '',
        author: authorName,
        date: node.datePublished || node.dateCreated || '',
        verified: Boolean(node.verifiedPurchase || /verified/i.test(String(node.publisher?.name || ''))),
        variant: node.itemReviewed?.name || productTitle
      });
    }
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try {
      walkJsonLd(JSON.parse(s.textContent));
    } catch (_) {}
  });

  // 2. Universal E-Commerce & Review Platform DOM Scanner
  const reviewSelectors = [
    '[data-hook="review"]',
    '[id^="customer_review-"]',
    '[data-review-region]',
    'article[data-service-review-card-paper]',
    '[itemprop="review"]',
    '[itemtype*="schema.org/Review"]',
    '.jdgm-rev',
    '.spr-review',
    '.yotpo-review',
    '.stamped-review',
    '.loox-review',
    '[data-testid*="review-card"]',
    '[data-testid*="review"]',
    '[class*="review-card"]',
    '[class*="ReviewCard"]',
    '[class*="review-item"]',
    '[class*="customer-review"]',
    'article[class*="review" i]',
    'div[class*="review" i]'
  ].join(', ');

  const candidates = Array.from(document.querySelectorAll(reviewSelectors));
  for (const el of candidates) {
    if (reviews.length >= 500) break;
    if (el.closest('form')) continue;

    // Skip wrapper containers holding multiple child reviews
    const childReviews = el.querySelectorAll('[data-hook="review"], [itemprop="review"], .jdgm-rev, .spr-review, [class*="review-card"], [class*="review-item"]');
    if (childReviews.length > 1) continue;

    const fullText = cleanText(el.innerText || el.textContent || '');
    if (fullText.length < 15 || fullText.length > 5000) continue;
    if (EMPTY_REVIEW_RE.test(fullText)) continue;

    const rating = extractRatingFromElement(el);
    if (!rating) continue;

    const titleEl = el.querySelector(
      '[data-hook="review-title"], [itemprop="name"], .jdgm-rev__title, .spr-review-header-title, [class*="review-title" i], [class*="ReviewTitle"], h3, h4'
    );
    const bodyEl = el.querySelector(
      '[data-hook="review-body"], [data-service-review-text-typography], [itemprop="reviewBody"], [data-review-text-toggle-wrapper], .jdgm-rev__body, .spr-review-content-body, [class*="review-body" i], [class*="review-text" i], [class*="review-content" i], p'
    );
    const authorEl = el.querySelector(
      '.a-profile-name, [data-service-review-name-typography], [itemprop="author"], .jdgm-rev__author, [class*="reviewer" i], [class*="author" i]'
    );
    const dateEl = el.querySelector(
      '[data-hook="review-date"], time, [itemprop="datePublished"], .jdgm-rev__timestamp, [class*="review-date" i], [class*="date" i]'
    );
    const variantEl = el.querySelector(
      '[data-hook="format-strip"], [class*="variant" i], [class*="variation" i]'
    );

    let body = cleanText(bodyEl?.innerText || bodyEl?.textContent || '');
    const title = cleanText(titleEl?.textContent || '');
    if (!body || body.length < 6) {
      // Fallback: pick longest paragraph/div line inside card
      const lines = (el.innerText || '')
        .split(/\n+/)
        .map(cleanText)
        .filter(l => l.length >= 12 && !/^(?:verified|helpful|report|read more|\d+\s+people)/i.test(l) && l !== title);
      lines.sort((a, b) => b.length - a.length);
      body = lines[0] || '';
    }
    if (!body && !title) continue;

    const isVerified = Boolean(
      el.querySelector('[data-hook="avp-badge"], [class*="verified" i]') ||
      /\b(?:verified\s+purchase|verified\s+buyer|verified\s+order|verified\s+customer|patvirtintas\s+pirkimas|verifizierter\s+kauf|achat\s+vérifié|compra\s+verificada)\b/i.test(fullText)
    );

    const dateRaw = dateEl?.getAttribute?.('datetime') || dateEl?.textContent || '';

    addReview({
      rating,
      title,
      body,
      author: authorEl?.textContent || 'Customer',
      date: dateRaw,
      verified: isVerified,
      variant: variantEl?.textContent || productTitle
    });
  }

  return { reviews };
})();
