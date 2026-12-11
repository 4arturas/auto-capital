(function () {
  function cleanText(str) {
    return typeof str === 'string' ? str.replace(/\s+/g, ' ').trim() : '';
  }

  function decimal(raw) {
    const text = typeof raw === 'number' ? String(raw) : cleanText(raw);
    return /^[+-]?\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
  }

  function fiveStarRating(raw) {
    const n = decimal(raw);
    return n >= 1 && n <= 5 ? Math.round(n * 10) / 10 : null;
  }

  function normalizeRating(raw) {
    if (typeof raw === 'number') return fiveStarRating(raw);
    const s = cleanText(raw);
    if (!s) return null;

    const outOf = s.match(/(?:^|[^\w.,+-])([+-]?\d+(?:[.,]\d+)?)\s*(?:out\s+of|von|sur|de|na|iš|\/)\s*([+-]?\d+(?:[.,]\d+)?)(?!\d|[.,]\d)/i);
    if (outOf) return decimal(outOf[2]) === 5 ? fiveStarRating(outOf[1]) : null;

    const starWord = s.match(/(?:^|[^\w.,+-])([+-]?\d+(?:[.,]\d+)?)\s*(?:stars?|sterne?|étoiles?|estrellas?|gwiazd\p{L}*|žvaigžd\p{L}*)(?!\p{L})/iu);
    if (starWord) return fiveStarRating(starWord[1]);

    const clsMatch = s.match(/\b(?:star|rating|score)[-_]([1-5])(?:[-_]([05]))?(?=\s|$)/i);
    if (clsMatch) {
      return fiveStarRating(`${clsMatch[1]}.${clsMatch[2] || '0'}`);
    }

    const filledStars = (s.match(/★/g) || []).length;
    return filledStars ? fiveStarRating(filledStars) : fiveStarRating(s);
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
    /^(?:there\s+are\s+no\s+reviews|no\s+reviews?\s+(?:yet|found|available)|be\s+the\s+first\s+to\s+(?:review|leave)|no\s+customer\s+reviews|not\s+yet\s+reviewed|nobody\s+has\s+reviewed|still\s+no\s+reviews|noch\s+keine\s+bewertung|es\s+gibt\s+noch\s+keine|sei\s+der\s+erste|sé\s+el\s+primero|soyez\s+le\s+premier|sê\s+o\s+primeiro|seja\s+o\s+primeiro|bądź\s+pierwsz\w*)/i;
  const VERIFIED_BADGE_RE = /^(?:verified(?:\s+(?:purchase|buyer|order|customer))?|patvirtintas\s+pirkimas|verifizierter\s+kauf|achat\s+vérifié|compra\s+verificada)$/i;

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
      el.getAttribute?.('data-service-review-rating'),
      el.getAttribute?.('aria-label'),
      el.className
    ];
    for (const c of attrCandidates) {
      const r = normalizeRating(c);
      if (r) return r;
    }

    const starNodes = el.querySelectorAll(
      '[data-hook*="review-star-rating"], [data-service-review-rating], [data-rating], [data-score], [data-star-rating], [aria-label*="star" i], [aria-label*="out of 5" i], [class*="a-star-"], [class*="star-rating"], [class*="rating"], [itemprop="ratingValue"]'
    );
    for (const node of starNodes) {
      if (isInsideFormOrControl(node) || node.closest('[hidden], [aria-hidden="true"]')) continue;
      const cands = [
        node.getAttribute?.('data-service-review-rating'),
        node.getAttribute?.('data-rating'),
        node.getAttribute?.('data-score'),
        node.getAttribute?.('data-star-rating'),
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
    (document.querySelector('#productTitle, h1[data-buy-box-listing-title]') || document.querySelector('h1'))?.textContent || document.title
  );

  const reviews = [];

  function reviewRow({ rating, title, body, author, date, verified, variant }) {
    title = cleanText(title).replace(/^[1-5](?:[.,]\d+)?\s+out\s+of\s+5\s+stars?\s*/i, '');
    body = cleanText(body) || title;
    if (!rating || !body || EMPTY_REVIEW_RE.test(body)) return null;
    return [
      ratingBucket(rating), String(rating),
      title,
      body,
      cleanText(author) || 'Customer',
      cleanReviewDate(date),
      verified ? 'Yes' : 'No',
      cleanText(variant) || productTitle,
      pageUrl
    ];
  }

  function hasType(node, type) {
    return [node['@type']].flat().some(value => [type, `https://schema.org/${type}`, `http://schema.org/${type}`].includes(value));
  }

  function walkJsonLd(node, product = productTitle) {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(item => walkJsonLd(item, product));
      return;
    }
    if (typeof node !== 'object') return;
    if (hasType(node, 'Product')) product = cleanText(node.name) || product;
    if (node['@graph']) walkJsonLd(node['@graph'], product);
    if (node.review) walkJsonLd(node.review, product);
    if (node.reviews) walkJsonLd(node.reviews, product);
    if (!hasType(node, 'Review')) return;

    const rating = node.reviewRating;
    if (decimal(rating?.worstRating ?? 1) !== 1 || decimal(rating?.bestRating ?? 5) !== 5) return;
    const row = reviewRow({
      rating: fiveStarRating(rating?.ratingValue ?? node.ratingValue),
      title: cleanText(node.name) || node.headline,
      body: cleanText(node.reviewBody) || node.description,
      author: [node.author].flat().map(author => cleanText(author?.name ?? author)).filter(Boolean).join(', '),
      date: node.datePublished || node.dateCreated,
      verified: node.verifiedPurchase === true,
      variant: cleanText(node.itemReviewed?.name) || product
    });
    if (row) reviews.push(row);
  }

  document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
    try {
      walkJsonLd(JSON.parse(s.textContent));
    } catch (_) {}
  });

  // 2. Universal E-Commerce & Review Platform DOM Scanner
  const cardSelectors = [
    '[data-hook="review"]',
    '[id^="customer_review-"]',
    '[data-review-region]',
    'article[data-service-review-card-paper]',
    '[itemprop="review"]',
    '[itemtype$="schema.org/Review"]',
    '.jdgm-rev',
    '.spr-review',
    '.yotpo-review',
    '.stamped-review',
    '.loox-review',
    '.woocommerce-Reviews li.review',
    '[data-testid="review-card"]',
    '.review-card',
    '.ReviewCard',
    '.review-item',
    '.customer-review'
  ].join(', ');

  const candidates = document.querySelectorAll(`${cardSelectors}, [data-testid*="review"], [class*="review-card"], [class*="ReviewCard"], [class*="review-item"], [class*="customer-review"], article[class*="review" i], div[class*="review" i]`);
  const cardAncestors = new Set();
  const domReviews = [];
  for (let i = candidates.length - 1; i >= 0; i--) {
    const el = candidates[i];
    if (cardAncestors.has(el) || el.closest('form, [hidden], [aria-hidden="true"]') || !el.getClientRects().length ||
        getComputedStyle(el).visibility !== 'visible') continue;
    const isCard = el.matches(cardSelectors);
    if ((!isCard && el.parentElement?.closest(cardSelectors)) || el.querySelector(cardSelectors)) continue;

    const rating = extractRatingFromElement(el);
    if (!rating) continue;

    const titleEl = el.querySelector(
      '[data-hook="review-title"], [itemprop="name"], .jdgm-rev__title, .spr-review-header-title, [class*="review-title" i], [class*="ReviewTitle"], h3, h4'
    );
    const bodyEl = el.querySelector(
      '[data-hook="review-body"], [data-service-review-text-typography], [itemprop="reviewBody"], [data-review-text-toggle-wrapper], .jdgm-rev__body, .spr-review-content-body, [class*="review-body" i], [class*="review-text" i], [class*="review-content" i], .woocommerce-Reviews li.review .description'
    ) || el.querySelector('p');
    const authorEl = el.querySelector(
      '.a-profile-name, [data-service-review-name-typography], [itemprop="author"], .jdgm-rev__author, [class*="reviewer" i], [class*="author" i]'
    );
    const dateEl = el.querySelector(
      '[data-hook="review-date"], time, [itemprop="datePublished"], .jdgm-rev__timestamp, [class*="review-date" i], [class*="date" i]'
    );
    const variantEl = el.querySelector(
      '[data-hook="format-strip"], [class*="variant" i], [class*="variation" i]'
    );

    if (!bodyEl && !isCard) continue;
    const verified = Boolean(
      el.querySelector('[data-hook="avp-badge"], [data-verified-purchase="true"]') ||
      Array.from(el.querySelectorAll('[class*="verified" i]')).some(badge =>
        VERIFIED_BADGE_RE.test(cleanText(badge.textContent)))
    );

    const row = reviewRow({
      rating,
      title: titleEl?.getAttribute('content') || titleEl?.textContent,
      body: bodyEl?.getAttribute('content') || bodyEl?.innerText || bodyEl?.textContent,
      author: authorEl?.getAttribute('content') || authorEl?.textContent,
      date: dateEl?.getAttribute('datetime') || dateEl?.getAttribute('content') || dateEl?.textContent,
      verified,
      variant: variantEl?.textContent
    });
    if (!row) continue;
    domReviews.push(row);
    for (let ancestor = el.parentElement; ancestor && !cardAncestors.has(ancestor); ancestor = ancestor.parentElement) {
      cardAncestors.add(ancestor);
    }
  }

  return { reviews: reviews.concat(domReviews.reverse()) };
})();
