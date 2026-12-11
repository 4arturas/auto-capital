(function() {
  function cleanText(text) {
    if (!text) return '';
    return text.replace(/\s+/g, ' ').trim();
  }

  function isVisible(el) {
    return el.getClientRects().length > 0 &&
      (el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ??
        getComputedStyle(el).visibility === 'visible');
  }

  function extractUrl(link) {
    const href = link?.getAttribute('href')?.trim();
    if (!href || href.startsWith('#')) return '';
    try {
      const url = new URL(href, document.baseURI);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch (_) {
      return '';
    }
  }

  // --- 1. Google Search organic results (Anchor-outwards resilient approach) ---
  function isGoogleSearch({ hostname, pathname }) {
    return /^(?:www\.)?google\.(?:com|[a-z]{2}|(?:co|com)\.[a-z]{2})$/.test(hostname) && pathname === '/search';
  }

  function extractGoogleSearch() {
    const rows = [['Title', 'URL', 'Description']];
    const seenUrls = new Set();

    // Find all H3 headings inside #search or #rso (main results area)
    const searchRoot = document.querySelector('#rso, #search') || document.body;
    const headings = searchRoot.querySelectorAll('h3');

    headings.forEach(h3 => {
      const title = cleanText(h3.textContent);
      if (!title) return;

      // In Google Search, <a> wraps <h3> (so h3.closest('a') finds it), or <a> is inside/adjacent
      const linkEl = h3.closest('a[href]') || h3.parentElement?.querySelector('a[href]') || h3.querySelector('a[href]');
      if (!linkEl) return;

      const url = extractUrl(linkEl);
      if (!url || isGoogleSearch(new URL(url)) || seenUrls.has(url)) return;
      seenUrls.add(url);

      // Walk up to the result card container to extract description snippet
      const card =
          h3.closest('div.MjjYbeb, div.g, div[data-hveid], div.tF2Cxc, div.srKDX') ||
          linkEl.parentElement?.parentElement?.parentElement;

      let description = '';
      if (card) {
        const descEl = card.querySelector('.VwiC3b, .yXK7lf, [data-sncf="1"], [data-sncf], .MUxGbd, .ITZIwc');
        if (descEl) {
          description = cleanText(descEl.textContent);
        } else {
          // Fallback: take card text minus title and link URL text
          const clone = card.cloneNode(true);
          clone.querySelectorAll('h3, cite, script, style, svg, button').forEach(el => el.remove());
          description = cleanText(clone.textContent).slice(0, 350);
        }
      }

      rows.push([title, url, description]);
    });

    return rows.length > 1 ? rows : null;
  }

  function textWithoutTables(el) {
    if (el.matches('table, script, style, template')) return '';
    const display = getComputedStyle(el).display;
    if (display !== 'contents' && !isVisible(el)) return '';
    if (el.matches('br')) return ' ';
    const text = display !== 'contents' && !el.querySelector('table') ? el.innerText :
      Array.from(el.childNodes, node => {
        if (node.nodeType === Node.ELEMENT_NODE) return textWithoutTables(node);
        return node.nodeType === Node.TEXT_NODE ? node.textContent : '';
      }).join('');
    return display === 'contents' || display.startsWith('inline') ? text : ` ${text} `;
  }

  // --- 2. Standard table extraction (Wikipedia, Yahoo Finance, etc.) ---
  function readTable(table) {
    const rows = [];
    let headerRowCount = 0;
    let width = 0;
    let group;
    let spanEnds = [];
    let leadingHeaders = true;
    const sourceRows = Array.from(table.rows).filter(row => row.getClientRects().length > 0);

    sourceRows.forEach((sourceRow, index) => {
      if (sourceRow.parentElement !== group) {
        group = sourceRow.parentElement;
        spanEnds = [];
      }
      const cells = Array.from(sourceRow.cells);
      const visible = isVisible(sourceRow);
      const row = [];
      let column = 0;
      for (const cell of cells) {
        while (spanEnds[column] > index) column++;
        const end = column + cell.colSpan;
        row[column] = visible ? cleanText(textWithoutTables(cell)) : '';
        row.length = end;
        // A zero rowspan extends to the end of its row group, not the table.
        const spanEnd = cell.rowSpan === 0 ? Infinity : index + cell.rowSpan;
        for (; column < end; column++) {
          spanEnds[column] = Math.max(spanEnds[column] || 0, spanEnd);
        }
      }
      if (!row.some(Boolean)) return;

      const header = group === table.tHead ||
        (!table.tHead && leadingHeaders && cells.every(cell => cell.matches('th:not([scope="row" i], [scope="rowgroup" i])')));
      if (header) headerRowCount++;
      else leadingHeaders = false;
      rows.push(row);
      width = Math.max(width, row.length);
    });

    return { rows, headerRowCount, width };
  }

  function extractTable() {
    let best;
    let largest = 0;
    for (const table of document.querySelectorAll('table')) {
      if (table.parentElement.closest('table') || !isVisible(table)) continue;
      const candidate = readTable(table);
      const dataCount = candidate.rows.length - candidate.headerRowCount;
      if (dataCount <= largest || (candidate.rows.length < 3 && !candidate.headerRowCount)) continue;
      best = candidate;
      largest = dataCount;
    }
    if (!best) return null;
    return {
      rows: best.rows.map(row => Array.from({ length: best.width }, (_, column) => row[column] ?? '')),
      headerRowCount: best.headerRowCount,
    };
  }

  // --- 3. General repeating list fallback (e-commerce, directories, blogs) ---
  function pickFullTitle(visibleText, ...attrs) {
    const visible = cleanText(visibleText);
    if (/(?:\.\.\.|…)\s*$/.test(visible)) {
      const stem = visible.replace(/(?:\.\.\.|…)\s*$/, '').trim().toLowerCase();
      for (const raw of attrs) {
        const attr = cleanText(raw);
        if (!/(?:\.\.\.|…)\s*$/.test(attr) &&
            (stem ? attr.length > stem.length && attr.toLowerCase().startsWith(stem) : attr.length > visible.length)) {
          return attr;
        }
      }
    }
    return visible;
  }

  function extractLists() {
    const selectors = ['.product-card', '.item-card', '.result-item', '.search-result',
      'article', '.card', '.list-item', '.entry', '.post', '.quote', '[itemscope][itemtype]'];
    const chrome = 'nav, header, footer, aside, [role="navigation"], [aria-label*="breadcrumb" i], .breadcrumb, .breadcrumbs, [itemtype*="BreadcrumbList" i], [itemtype*="SiteNavigationElement" i]';
    const eligible = el => !el.closest(chrome) && isVisible(el);
    let best = [];
    function consider(group, minimum) {
      if (group.length < minimum || group.length <= best.length) return;
      const rows = group.map(extractListRow).filter(Boolean);
      if (rows.length >= minimum && rows.length > best.length) best = rows;
    }

    for (const selector of selectors) {
      const groups = new Map();
      for (const el of document.querySelectorAll(selector)) {
        if (!eligible(el)) continue;
        let parent = el.parentElement;
        if (parent && parent.children.length === 1 && parent.parentElement && eligible(parent)) {
          parent = parent.parentElement;
        }
        if (!groups.has(parent)) groups.set(parent, []);
        groups.get(parent).push(el);
      }
      for (const group of groups.values()) consider(group, 3);
      if (best.length) return best;
    }

    for (const list of document.querySelectorAll('ul, ol')) {
      if (eligible(list)) consider(Array.from(list.querySelectorAll(':scope > li')).filter(eligible), 4);
    }
    return best;
  }

  const amountPattern = String.raw`(?:\d{1,3}(?:[., \u00a0\u202f]\d{3})+|\d+)(?:[.,]\d{2})?`;
  const pricePattern = new RegExp(String.raw`[$€£]\s*${amountPattern}(?![\d.,]\d|\d)|(?<![\d.,])${amountPattern}\s*[$€£]`);

  function extractListRow(container) {
    const headerEl = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6')).find(isVisible) ||
      Array.from(container.querySelectorAll('[itemprop="name"], [itemprop="headline"], [itemprop="text"], .title, .text, blockquote')).find(isVisible);
    const linkEl = [headerEl?.closest('a[href]'), headerEl?.querySelector('a[href]')].find(el => el && isVisible(el)) ||
      Array.from(container.querySelectorAll('a[href]')).find(isVisible);
    const rawTitle = headerEl?.innerText || linkEl?.innerText || (container.matches('li') ? container.innerText : '');
    const title = pickFullTitle(rawTitle, linkEl?.getAttribute('title'), headerEl?.getAttribute('title'));
    const link = extractUrl(linkEl);
    if (!title && !link) return null;

    const price = cleanText(container.innerText.match(pricePattern)?.[0]);
    const descEl = Array.from(container.querySelectorAll('p, .description, .details, .author, [itemprop="author"], [itemprop="description"]'))
      .find(el => isVisible(el) && !headerEl?.contains(el) && !el.contains(headerEl));
    const description = cleanText(descEl?.innerText);
    const details = [price, description !== price ? description : ''].filter(Boolean).join(' | ');
    return [title, link, details];
  }

  // --- Dispatch: Google Search -> Tables -> Repeating Lists ---
  if (isGoogleSearch(window.location)) {
    const googleRows = extractGoogleSearch();
    if (googleRows) return { type: 'google_search', rows: googleRows, headerRowCount: 1 };
  }

  const table = extractTable();
  if (table) return { type: 'table', ...table };

  const listRows = extractLists();
  if (listRows.length) return { type: 'list', rows: [['Title', 'Link', 'Details'], ...listRows], headerRowCount: 1 };

  return { type: 'none', rows: [], headerRowCount: 0 };
})();