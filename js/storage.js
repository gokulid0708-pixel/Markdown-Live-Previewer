/**
 * storage.js — Safe LocalStorage persistence for documents, metadata & settings
 * Namespace: window.MLP.Storage
 */
(function (MLP) {
  'use strict';

  const KEYS = {
    DOCUMENT: 'mlp_document_v1',
    SETTINGS: 'mlp_settings_v1',
    THEME: 'mlp_theme'
  };

  const DEFAULT_SETTINGS = {
    editorFontSize: 14,
    previewFontSize: 15,
    wordWrap: true,
    syntaxHighlight: true,
    syncScroll: true,
    autoSave: true,
    tabSize: 2,
    previewWidth: 'comfortable',
    splitRatio: 50,
    viewMode: 'split'
  };

  function isAvailable() {
    try {
      const probe = '__mlp_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return true;
    } catch {
      return false;
    }
  }

  function loadDocument() {
    try {
      const raw = window.localStorage.getItem(KEYS.DOCUMENT);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.content !== 'string') return null;
      return {
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'untitled.md',
        content: parsed.content,
        createdAt: parsed.createdAt || Date.now(),
        updatedAt: parsed.updatedAt || Date.now()
      };
    } catch {
      return null;
    }
  }

  function saveDocument(doc) {
    try {
      const payload = {
        name: doc.name || 'untitled.md',
        content: typeof doc.content === 'string' ? doc.content : '',
        createdAt: doc.createdAt || Date.now(),
        updatedAt: Date.now()
      };
      window.localStorage.setItem(KEYS.DOCUMENT, JSON.stringify(payload));
      return { ok: true, updatedAt: payload.updatedAt };
    } catch (err) {
      return {
        ok: false,
        error: err && err.name === 'QuotaExceededError'
          ? 'Browser storage quota exceeded. Download your file to avoid losing work.'
          : 'Unable to save to browser LocalStorage.'
      };
    }
  }

  function loadSettings() {
    try {
      const raw = window.localStorage.getItem(KEYS.SETTINGS);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_SETTINGS };
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(settings) {
    try {
      window.localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }

  function loadTheme() {
    try {
      const value = window.localStorage.getItem(KEYS.THEME);
      return value === 'dark' || value === 'light' ? value : null;
    } catch {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(KEYS.THEME, theme);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }

  MLP.Storage = {
    DEFAULT_SETTINGS,
    isAvailable,
    loadDocument,
    saveDocument,
    loadSettings,
    saveSettings,
    loadTheme,
    saveTheme
  };
})((window.MLP = window.MLP || {}));
