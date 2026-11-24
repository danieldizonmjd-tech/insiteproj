// Apply the saved theme or use light mode from 6 a.m. to 6 p.m. local time.
// Load before the stylesheets to avoid a flash of the wrong theme.
(function () {
  'use strict';

  const STORAGE_KEY = 'insite-theme-preference';
  const DARK_META = '#0c1017';
  const LIGHT_META = '#f8fafc';

  function getTimeBasedTheme() {
    const hour = new Date().getHours();
    return (hour >= 6 && hour < 18) ? 'light' : 'dark';
  }

  function resolveTheme() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
    return getTimeBasedTheme();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? LIGHT_META : DARK_META);
    }

    const icon = document.getElementById('themeIcon');
    if (icon) {
      icon.className = theme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }

    const select = document.getElementById('themeSetting');
    if (select) {
      const stored = localStorage.getItem(STORAGE_KEY);
      select.value = stored || 'auto';
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
  }

  function setTheme(value) {
    if (value === 'auto') {
      localStorage.removeItem(STORAGE_KEY);
      applyTheme(getTimeBasedTheme());
    } else if (value === 'light' || value === 'dark') {
      localStorage.setItem(STORAGE_KEY, value);
      applyTheme(value);
    }
  }

  applyTheme(resolveTheme());

  // Sync the controls once the rest of the page is available.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      applyTheme(resolveTheme());
    });
  }

  window.toggleTheme = toggleTheme;
  window.setTheme = setTheme;
  window.applyThemeSetting = setTheme;
})();
