/**
 * Brain Trainer — loading.js
 * Manages the loading screen animation and transition.
 * This module can be used independently on pages that need a loader.
 */

const LoadingManager = (() => {

  function show(options = {}) {
    const { steps = ['Loading…'], minDuration = 800 } = options;
    const screen = document.getElementById('loading-screen');
    if (!screen) return Promise.resolve();

    screen.classList.remove('hidden');
    const bar    = screen.querySelector('.loading-screen__bar');
    const status = screen.querySelector('.loading-screen__status');
    const start  = Date.now();

    return new Promise(resolve => {
      let i = 0;
      const advance = () => {
        if (i >= steps.length) {
          const elapsed = Date.now() - start;
          const remaining = Math.max(0, minDuration - elapsed);
          setTimeout(() => { hide(); resolve(); }, remaining);
          return;
        }
        const pct = Math.round(((i + 1) / steps.length) * 100);
        if (bar)    bar.style.width    = pct + '%';
        if (status) status.textContent = steps[i];
        i++;
        setTimeout(advance, 200 + Math.random() * 150);
      };
      advance();
    });
  }

  function hide() {
    const screen = document.getElementById('loading-screen');
    if (!screen) return;
    screen.classList.add('hidden');
    setTimeout(() => { if (screen.parentNode) screen.parentNode.removeChild(screen); }, 700);
  }

  return { show, hide };
})();

window.LoadingManager = LoadingManager;

/* ============================================================
   seo.js — dynamic SEO helpers
   ============================================================ */
const SEOManager = (() => {

  /* Update document title dynamically (e.g. during game) */
  function setTitle(title) {
    document.title = title ? `${title} — Brain Trainer` : 'Brain Trainer — Free Brain Training Games';
  }

  /* Update meta description */
  function setDescription(desc) {
    const meta = document.querySelector('meta[name="description"]');
    if (meta && desc) meta.content = desc;
  }

  /* Inject JSON-LD schema */
  function injectSchema(schema) {
    const existing = document.getElementById('dynamic-schema');
    if (existing) existing.remove();
    const script = document.createElement('script');
    script.id   = 'dynamic-schema';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }

  /* Game schema for game pages */
  function injectGameSchema({ name, description, url }) {
    injectSchema({
      "@context": "https://schema.org",
      "@type": "VideoGame",
      "name": name,
      "description": description,
      "url": url,
      "applicationCategory": "BrainTrainingGame",
      "operatingSystem": "Any",
      "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
      "publisher": { "@type": "Organization", "name": "Brain Trainer", "url": "https://braintrainer.pages.dev" },
      "gamePlatform": ["Web Browser", "Mobile", "Desktop"],
      "isAccessibleForFree": true,
    });
  }

  return { setTitle, setDescription, injectSchema, injectGameSchema };
})();

window.SEOManager = SEOManager;

/* ============================================================
   utilities.js — shared helper functions
   ============================================================ */
const Utils = (() => {

  /* Debounce a function */
  function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  /* Throttle a function */
  function throttle(fn, limit = 100) {
    let last = 0;
    return (...args) => {
      const now = Date.now();
      if (now - last >= limit) { last = now; fn(...args); }
    };
  }

  /* Shuffle an array (Fisher-Yates) */
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Random integer in [min, max] */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /* Clamp a number */
  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  /* Format a number with commas */
  function formatNumber(n) {
    return Number(n).toLocaleString();
  }

  /* Format seconds as human-readable duration */
  function formatDuration(seconds) {
    if (seconds < 60)   return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds/60)}m ${seconds%60}s`;
    const h = Math.floor(seconds/3600);
    const m = Math.floor((seconds%3600)/60);
    return `${h}h ${m}m`;
  }

  /* Get ordinal suffix (1st, 2nd, 3rd…) */
  function ordinal(n) {
    const s = ['th','st','nd','rd'];
    const v = n % 100;
    return n + (s[(v-20)%10] || s[v] || s[0]);
  }

  /* Linear interpolation */
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* Ease out cubic */
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  /* Check if element is in viewport */
  function inViewport(el, threshold = 0) {
    const rect = el.getBoundingClientRect();
    return (
      rect.top <= (window.innerHeight || document.documentElement.clientHeight) * (1 - threshold) &&
      rect.bottom >= 0
    );
  }

  /* Wait for n milliseconds */
  function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

  /* Copy text to clipboard */
  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback for older browsers
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity  = '0';
      document.body.appendChild(el);
      el.select();
      const success = document.execCommand('copy');
      document.body.removeChild(el);
      return success;
    }
  }

  /* Generate a unique ID */
  function uid(prefix = 'bt') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
  }

  /* Sanitise HTML (basic, for display only) */
  function sanitise(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /* Get date string in YYYY-MM-DD format */
  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  /* Pluralise a word */
  function pluralise(n, singular, plural) {
    return `${n} ${n === 1 ? singular : (plural || singular + 's')}`;
  }

  return {
    debounce, throttle, shuffle, randInt, clamp,
    formatNumber, formatDuration, ordinal, lerp, easeOutCubic,
    inViewport, wait, copyToClipboard, uid, sanitise, todayStr, pluralise,
  };
})();

window.Utils = Utils;

/* ============================================================
   navigation.js — shared navigation helpers
   ============================================================ */
const NavigationManager = (() => {

  function init() {
    // Highlight active nav link
    const path = location.pathname;
    document.querySelectorAll('.nav__link, .nav__mobile-link, .footer__link').forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;
      // Simple match: if the path ends with the href
      const hrefBase = href.split('/').pop();
      const pathBase = path.split('/').pop() || 'index.html';
      if (hrefBase === pathBase || (pathBase === '' && hrefBase === 'index.html')) {
        link.classList.add('active');
      }
    });

    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', e => {
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) {
          e.preventDefault();
          const offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 72;
          window.scrollTo({ top: target.offsetTop - offset, behavior: 'smooth' });
        }
      });
    });

    // Back to top on double-tap of logo
    let logoTapCount = 0;
    document.querySelectorAll('.nav__logo, .footer__logo').forEach(logo => {
      logo.addEventListener('click', e => {
        logoTapCount++;
        if (logoTapCount >= 2) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          logoTapCount = 0;
        }
        setTimeout(() => { logoTapCount = 0; }, 500);
      });
    });
  }

  /* Navigate to a page with a gentle fade */
  function navigate(url) {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.2s';
    setTimeout(() => { window.location.href = url; }, 200);
  }

  return { init, navigate };
})();

window.NavigationManager = NavigationManager;

/* ── Auto-init navigation on DOM ready ── */
document.addEventListener('DOMContentLoaded', () => {
  NavigationManager.init();
});
