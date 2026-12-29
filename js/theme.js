/**
 * theme.js — Light / Dark mode manager with LocalStorage persistence
 * Namespace: window.MLP.Theme
 */
(function (MLP) {
  'use strict';

  const { Storage, Utils } = MLP;

  let currentTheme = 'light';
  let themeBtn = null;

  function applyTheme(theme, persist = true) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);

    if (themeBtn) {
      const next = currentTheme === 'dark' ? 'Light' : 'Dark';
      themeBtn.setAttribute('aria-label', `Switch to ${next} Mode`);
      themeBtn.setAttribute('title', `Switch to ${next} Mode`);
    }

    if (persist) {
      Storage.saveTheme(currentTheme);
    }
  }

  function toggle() {
    const next = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    Utils.showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'info', 2000);
  }

  function getTheme() {
    return currentTheme;
  }

  function init() {
    themeBtn = document.getElementById('btn-theme');
    const saved = Storage.loadTheme();
    const systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (systemDark ? 'dark' : 'light'), false);

    if (themeBtn) {
      themeBtn.addEventListener('click', toggle);
    }

    // Respect OS theme changes only if user has not manually chosen a theme
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (e) => {
        if (!Storage.loadTheme()) {
          applyTheme(e.matches ? 'dark' : 'light', false);
        }
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onChange);
      }
    }
  }

  MLP.Theme = {
    init,
    toggle,
    applyTheme,
    getTheme
  };
})((window.MLP = window.MLP || {}));
