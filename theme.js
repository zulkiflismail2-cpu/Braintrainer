/**
 * Brain Trainer — theme.js
 * Dark / light mode with OS preference detection and manual toggle.
 */

const ThemeManager = (() => {

  const ATTR  = 'data-theme';
  const root  = document.documentElement;
  const mq    = window.matchMedia('(prefers-color-scheme: dark)');

  let current = 'dark'; // resolved theme ('dark' | 'light')

  /* ── Resolve ── */
  function resolveTheme(preference) {
    if (preference === 'dark')  return 'dark';
    if (preference === 'light') return 'light';
    return mq.matches ? 'dark' : 'light'; // system
  }

  /* ── Apply ── */
  function apply(theme) {
    current = theme;
    root.setAttribute(ATTR, theme);
    // Update meta theme-color
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#0D0A1A' : '#F5F3FF';
    // Update all toggle buttons
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
      btn.innerHTML = theme === 'dark' ? '☀️' : '🌙';
      btn.title     = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    });
  }

  /* ── Init ── */
  function init() {
    const stored = Storage.theme.get();
    const resolved = resolveTheme(stored);
    apply(resolved);

    // Listen for OS-level change
    mq.addEventListener('change', () => {
      const pref = Storage.theme.get();
      if (pref === 'system') apply(resolveTheme('system'));
    });
  }

  /* ── Toggle ── */
  function toggle() {
    const next = current === 'dark' ? 'light' : 'dark';
    Storage.theme.set(next);
    apply(next);
    return next;
  }

  /* ── Set Explicit ── */
  function set(preference) {
    Storage.theme.set(preference);
    apply(resolveTheme(preference));
  }

  /* ── Get Current ── */
  function getCurrent() { return current; }

  return { init, toggle, set, getCurrent };
})();

// Expose globally
window.ThemeManager = ThemeManager;

// Init immediately on script load (before DOMContentLoaded)
// so there is no flash of wrong theme
if (window.Storage) ThemeManager.init();
