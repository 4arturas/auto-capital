(function () {
  const SKIPPED_CONTENT = 'script, style, noscript, template, svg, code, pre';

  function cleanText(str) {
    if (!str) return '';
    return String(str).replace(/\s+/g, ' ').trim();
  }

  function decodeCfEmail(hex) {
    if (!/^(?:[a-f0-9]{2}){2,}$/i.test(hex || '')) return '';
    const key = parseInt(hex.slice(0, 2), 16);
    let out = '';
    for (let i = 2; i < hex.length; i += 2) {
      out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
    }
    return out;
  }

  function decodeUriPart(value) {
    try {
      return decodeURIComponent(value);
    } catch (_) {
      return value;
    }
  }

  const IGNORED_EMAIL_EXTS = new Set([
    'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'avif', 'bmp',
    'css', 'js', 'mjs', 'cjs', 'map', 'json', 'xml', 'woff', 'woff2', 'ttf', 'eot', 'mp4', 'mp3', 'pdf'
  ]);

  const IGNORED_EMAIL_DOMAINS = new Set([
    'example.com', 'example.org', 'example.net', 'domain.com', 'yourdomain.com',
    'email.com', 'test.com', 'sentry.io', 'sentry.wixpress.com', 'wixpress.com'
  ]);

  function normalizeEmail(raw) {
    if (!raw) return '';
    const s = String(raw)
      .trim()
      .replace(/^[<>("'\[{]+|[<>)"'\]}.,;:!?]+$/g, '')
      .toLowerCase();

    const m = s.match(/^[a-z0-9._%+\-]+@([a-z0-9\-]+(?:\.[a-z0-9\-]+)+)$/i);
    if (!m) return '';
    const domain = m[1].toLowerCase();
    const tld = domain.split('.').pop();
    if (!tld || tld.length < 2 || tld.length > 18 || /^\d+$/.test(tld)) return '';
    if (IGNORED_EMAIL_EXTS.has(tld)) return '';
    if (IGNORED_EMAIL_DOMAINS.has(domain)) return '';
    if (s.length > 120 || s.startsWith('noreply@') && domain.includes('github.com')) return '';
    return s;
  }

  function deobfuscateText(text) {
    if (!text) return '';
    return text
      .replace(/([a-zA-Z0-9._%+\-]+)\s*(?:\[at\]|\(at\)|\{at\}|\s+at\s+)\s*([a-zA-Z0-9.\-]+)\s*(?:\[dot\]|\(dot\)|\{dot\}|\s+dot\s+)\s*([a-zA-Z]{2,12})/gi, '$1@$2.$3')
      .replace(/([a-zA-Z0-9._%+\-]+)\s*(?:\[at\]|\(at\)|\{at\})\s*([a-zA-Z0-9\-]+(?:\.[a-zA-Z0-9\-]+)+)/gi, '$1@$2');
  }

  function normalizePhone(raw, fromHref) {
    if (!raw) return null;
    const cleaned = decodeUriPart(String(raw).replace(/^tel:/i, '').split(/[?#]/, 1)[0])
      .replace(/(?:;\s*ext\s*=|ext\.?|extension|x)\s*\d+$/i, '')
      .trim();
    if (!/^\+?[\d()\s.-]+$/.test(cleaned)) return null;

    const hasPlus = cleaned.trim().startsWith('+');
    const digits = cleaned.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) return null;
    if (!fromHref && digits.length < 8) return null;

    // Reject monotonous or sequential fake numbers
    if (/^(\d)\1+$/.test(digits)) return null;
    if ('0123456789012345'.includes(digits) || '9876543210987654'.includes(digits)) return null;

    // Reject date ranges (e.g. 2024-2026 or 2025-12-09) and decimal/version patterns
    if (/^(19|20)\d{2}[\-/.](19|20)\d{2}$/.test(cleaned)) return null;
    if (/^(19|20)\d{2}[\-/.]\d{1,2}[\-/.]\d{1,2}$/.test(cleaned)) return null;
    if (/^\d+\.\d+\.\d+/.test(cleaned)) return null;

    // If from plain text without '+' or parentheses, require clean phone separators
    if (!fromHref && !hasPlus && !/[()]/.test(cleaned)) {
      if (digits.length < 9 || digits.length > 12) return null;
      if (!/[\s\-.]/.test(cleaned)) return null;
    }

    return { key: digits, display: cleanText(cleaned) };
  }

  const SOCIAL_PLATFORMS = [
    { name: 'LinkedIn', hostRe: /(?:^|\.)linkedin\.com$/i, badPathRe: /^\/(?:feed|login|signup|uas|share|sharing|help|legal|learning|jobs|pulse\/?$)/i, keepDepth: 2 },
    { name: 'X / Twitter', hostRe: /(?:^|\.)(?:twitter\.com|x\.com)$/i, badPathRe: /^\/(?:intent|share|home|explore|search|i|login|signup|hashtag|settings|privacy|tos)(?:\/|$)/i, keepDepth: 1 },
    { name: 'Instagram', hostRe: /(?:^|\.)instagram\.com$/i, badPathRe: /^\/(?:p|reel|reels|stories|explore|accounts|about|legal|direct)(?:\/|$)/i, keepDepth: 1 },
    { name: 'Facebook', hostRe: /(?:^|\.)facebook\.com$/i, badPathRe: /^\/(?:sharer|share\.php|dialog|login|watch|marketplace|events|groups\/?$|pages\/?$|policies|help)(?:\/|$)/i, keepDepth: 2 },
    { name: 'GitHub', hostRe: /(?:^|\.)github\.com$/i, badPathRe: /^\/(?:login|signup|features|pricing|marketplace|topics|trending|collections|orgs\/?$|about|security|settings|site)(?:\/|$)/i, keepDepth: 1 },
    { name: 'YouTube', hostRe: /(?:^|\.)youtube\.com$/i, badPathRe: /^\/(?:watch|shorts|playlist|results|feed|gaming|music|about|t)(?:\/|$)/i, keepDepth: 2 },
    { name: 'TikTok', hostRe: /(?:^|\.)tiktok\.com$/i, badPathRe: /^\/(?:foryou|explore|upload|login|about|legal|tag|music)(?:\/|$)/i, keepDepth: 1 },
    { name: 'Telegram', hostRe: /^(?:t\.me|telegram\.me)$/i, badPathRe: /^\/(?:share|iv|joinchat\/?$|addstickers)(?:\/|$)/i, keepDepth: 1 }
  ];

  function parseSocialUrl(host, pathname) {
    const spec = SOCIAL_PLATFORMS.find(p => p.hostRe.test(host));
    if (!spec) return null;

    const cleanPath = pathname.replace(/\/+$/, '');
    if (!cleanPath || cleanPath === '/') return null;
    if (spec.badPathRe.test(cleanPath)) return null;

    const parts = cleanPath.split('/').filter(Boolean);
    if (parts.length === 0) return null;

    // LinkedIn requires /in/<slug>, /company/<slug>, or /school/<slug>
    if (spec.name === 'LinkedIn') {
      if (!['in', 'company', 'school', 'showcase'].includes(parts[0].toLowerCase()) || !parts[1]) return null;
    }
    if (spec.name === 'YouTube') {
      const p0 = parts[0].toLowerCase();
      if (!p0.startsWith('@') && !['c', 'channel', 'user'].includes(p0)) return null;
      if (['c', 'channel', 'user'].includes(p0) && !parts[1]) return null;
    }
    if (spec.name === 'TikTok' && !parts[0].startsWith('@')) return null;

    const depth = spec.name === 'YouTube' && parts[0].startsWith('@') ? 1 : spec.keepDepth;
    const kept = parts.slice(0, depth).join('/');
    const canonical = `https://${host}/${kept}`;
    return { platform: spec.name, url: canonical, key: canonical.toLowerCase() };
  }

  function isVisible(el) {
    return !el.closest(SKIPPED_CONTENT) &&
      (el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ??
        (el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible'));
  }

  function readVisibleText(root) {
    const chunks = [];
    function visit(el) {
      if (el.matches(SKIPPED_CONTENT)) return;
      const { display, visibility, opacity, contentVisibility } = getComputedStyle(el);
      if (display === 'none' || opacity === '0' || contentVisibility === 'hidden') return;
      const separatesText = el.localName === 'br' || (display !== 'contents' && !display.startsWith('inline'));
      if (separatesText) chunks.push('\n');
      if (el.localName === 'details' && !el.open) {
        const summary = el.querySelector(':scope > summary');
        if (summary) visit(summary);
      } else {
        for (const node of el.childNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) visit(node);
          if (node.nodeType === Node.TEXT_NODE && visibility === 'visible') {
            chunks.push(node.data.replace(/[\r\n\f]+/g, ' '));
          }
        }
      }
      if (separatesText) chunks.push('\n');
    }
    visit(root);
    return chunks.join('');
  }

  function findContextLabel(el, fallbackValue) {
    if (!el) return '';
    const ownText = cleanText(readVisibleText(el) || el.getAttribute('aria-label'));
    const card = el.closest('tr, li, article, address, section, [class*="card"], [class*="team"], [class*="member"], [class*="contact"], [class*="author"], [class*="profile"]') || el.parentElement;
    if (card) {
      for (const heading of card.querySelectorAll('h1, h2, h3, h4, h5, strong, b, td:first-child')) {
        if (!isVisible(heading)) continue;
        const hText = cleanText(readVisibleText(heading));
        if (hText.length >= 2 && hText.length <= 70 && hText.toLowerCase() !== fallbackValue.toLowerCase()) return hText;
      }
    }
    if (ownText && ownText.length >= 2 && ownText.length <= 70 && ownText.toLowerCase() !== String(fallbackValue).toLowerCase() && !ownText.includes('@')) {
      return ownText;
    }
    return cleanText(document.title).slice(0, 70);
  }

  const pageTitle = cleanText(document.title).slice(0, 90);
  const pageUrl = window.location.href;
  const leads = [];
  const seenEmails = new Set();
  const seenPhones = new Set();
  const seenSocials = new Set();

  function addEmail(raw, contextEl) {
    const email = normalizeEmail(raw);
    if (!email || seenEmails.has(email)) return;
    seenEmails.add(email);
    const domain = email.split('@')[1] || '';
    const label = findContextLabel(contextEl, email);
    leads.push(['Email', email, label, domain, pageTitle, pageUrl]);
  }

  function addPhone(raw, fromHref, contextEl) {
    const parsed = normalizePhone(raw, fromHref);
    if (!parsed || seenPhones.has(parsed.key)) return;
    seenPhones.add(parsed.key);
    const label = findContextLabel(contextEl, parsed.display);
    leads.push(['Phone', parsed.display, label, window.location.hostname.replace(/^www\./, ''), pageTitle, pageUrl]);
  }

  function addSocial(host, pathname, contextEl) {
    const parsed = parseSocialUrl(host, pathname);
    if (!parsed || seenSocials.has(parsed.key)) return;
    seenSocials.add(parsed.key);
    const label = findContextLabel(contextEl, parsed.url);
    leads.push(['Social', parsed.url, label, parsed.platform, pageTitle, pageUrl]);
  }

  // 1. Cloudflare email placeholders in the rendered page
  document.querySelectorAll('[data-cfemail]').forEach(el => {
    if (!isVisible(el)) return;
    const decoded = decodeCfEmail(el.getAttribute('data-cfemail'));
    if (decoded) addEmail(decoded, el);
  });

  // 2. Anchor links (mailto:, tel:, whatsapp, social links)
  document.querySelectorAll('a[href]').forEach(a => {
    const rawHref = a.getAttribute('href').trim();
    if (!rawHref || !isVisible(a)) return;
    if (/^mailto:/i.test(rawHref)) {
      for (const recipient of rawHref.slice(7).split(/[?#]/, 1)[0].split(',')) {
        addEmail(decodeUriPart(recipient), a);
      }
      return;
    }
    if (/^tel:/i.test(rawHref)) {
      addPhone(rawHref, true, a);
      return;
    }
    let url;
    try {
      url = new URL(rawHref, document.baseURI);
    } catch (_) {
      return;
    }
    if (!/^https?:$/.test(url.protocol)) return;
    const { origin, pathname, hash, searchParams } = url;
    if (origin === window.location.origin && pathname === '/cdn-cgi/l/email-protection') {
      addEmail(decodeCfEmail(hash.slice(1)), a);
      return;
    }
    const host = url.hostname.replace(/^www\./, '');
    const whatsappNumber = host === 'wa.me' ? pathname.replace(/^\/|\/$/g, '') :
      /^(?:api|web)\.whatsapp\.com$/.test(host) && pathname === '/send' ? searchParams.get('phone') : null;
    if (whatsappNumber && /^\+?\d{7,15}$/.test(whatsappNumber)) {
      addPhone('+' + whatsappNumber.replace(/^\+/, ''), true, a);
      return;
    }
    addSocial(host, pathname, a);
  });

  // 3. Visible text scan (emails, obfuscated [at]/[dot] emails, and phone numbers)
  const rawText = document.body ? readVisibleText(document.body) : '';
  const emailRe = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9\-]+(?:\.[a-zA-Z0-9\-]+)+/g;
  const phoneRe = /(?<![\w+])(?:\+\d{1,3}(?:[ \t\u00A0.\-]*\(\d{1,4}\)(?:[.\-]|[ \t\u00A0]+)?|(?:[.\-]|[ \t\u00A0]+))\d{1,8}(?:(?:[.\-]|[ \t\u00A0]+)\(?\d{1,8}\)?){0,4}|(?:\+\d{1,3}(?:[.\-]|[ \t\u00A0]+)?)?(?:\(\d{2,4}\)(?:[.\-]|[ \t\u00A0]+)?|\d{2,4}(?:[.\-]|[ \t\u00A0]+))\d{3,4}(?:[.\-]|[ \t\u00A0]+)\d{2,4}(?:(?:[.\-]|[ \t\u00A0]+)\d{2,4})?)(?!\d)/g;
  const lines = rawText.split('\n');
  for (const line of lines) {
    for (const [email] of deobfuscateText(line).matchAll(emailRe)) addEmail(email, null);
  }
  for (const line of lines) {
    for (const [phone] of line.matchAll(phoneRe)) addPhone(phone, false, null);
  }

  const counts = {
    emails: seenEmails.size,
    phones: seenPhones.size,
    socials: seenSocials.size,
    total: leads.length,
  };

  return {
    header: ['Type', 'Contact', 'Name / Context', 'Domain / Platform', 'Source Title', 'Source URL'],
    leads,
    counts,
  };
})();
