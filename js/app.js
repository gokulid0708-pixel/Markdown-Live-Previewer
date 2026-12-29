/**
 * app.js — Main application controller & event wiring
 * Project: Markdown Live Previewer
 * Student: GOKUL M (25BCS112), KG College of Arts and Science
 * Trainer In-charge: Mr. Moses
 */
(function (MLP) {
  'use strict';

  const {
    Utils,
    Storage,
    Theme,
    Stats,
    Editor,
    Preview,
    Toolbar,
    Templates,
    FileManager
  } = MLP;

  let settings = { ...Storage.DEFAULT_SETTINGS };
  let appShell = null;
  let workspace = null;
  let resizer = null;

  /* --------------------------------------------------------------------------
     Dropdown Management
     -------------------------------------------------------------------------- */
  function closeAllDropdowns() {
    document.querySelectorAll('.dropdown.is-open').forEach((dd) => {
      dd.classList.remove('is-open');
      const trigger = dd.querySelector('.dropdown-trigger');
      if (trigger) trigger.setAttribute('aria-expanded', 'false');
      const menu = dd.querySelector('.dropdown-menu');
      if (menu && dd.classList.contains('toolbar-dropdown')) {
        menu.style.position = '';
        menu.style.top = '';
        menu.style.left = '';
      }
    });
  }

  function setupDropdowns() {
    document.querySelectorAll('.dropdown').forEach((dd) => {
      const trigger = dd.querySelector('.dropdown-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !dd.classList.contains('is-open');
        closeAllDropdowns();
        if (willOpen) {
          dd.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
          // Prevent clipped heading menu when toolbar scrolls horizontally on tablet/mobile
          if (dd.classList.contains('toolbar-dropdown') && window.innerWidth <= 1024) {
            const menu = dd.querySelector('.dropdown-menu');
            const rect = trigger.getBoundingClientRect();
            if (menu) {
              menu.style.position = 'fixed';
              menu.style.top = `${Math.round(rect.bottom + 6)}px`;
              menu.style.left = `${Math.max(8, Math.round(rect.left))}px`;
            }
          }
        }
      });
    });

    const toolbar = document.getElementById('formatting-toolbar');
    if (toolbar) {
      toolbar.addEventListener('scroll', closeAllDropdowns);
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.dropdown')) {
        closeAllDropdowns();
      }
    });
  }

  /* --------------------------------------------------------------------------
     View Mode & Mobile Tabs
     -------------------------------------------------------------------------- */
  function setViewMode(mode, persist = true) {
    const valid = ['editor', 'split', 'preview'];
    const next = valid.includes(mode) ? mode : 'split';
    if (appShell) {
      appShell.setAttribute('data-view', next);
    }
    settings.viewMode = next;

    document.querySelectorAll('.view-switcher [data-view-mode]').forEach((btn) => {
      const active = btn.getAttribute('data-view-mode') === next;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const expandEditor = document.getElementById('btn-expand-editor');
    const expandPreview = document.getElementById('btn-expand-preview');
    if (expandEditor) {
      expandEditor.classList.toggle('is-active', next === 'editor');
      expandEditor.title = next === 'editor' ? 'Return to Split View' : 'Expand Editor';
    }
    if (expandPreview) {
      expandPreview.classList.toggle('is-active', next === 'preview');
      expandPreview.title = next === 'preview' ? 'Return to Split View' : 'Expand Preview';
    }

    if (persist) Storage.saveSettings(settings);
    requestAnimationFrame(() => Editor.refreshLayout());
  }

  function setMobileTab(tab) {
    const next = tab === 'preview' ? 'preview' : 'editor';
    if (appShell) {
      appShell.setAttribute('data-mobile-tab', next);
    }
    document.querySelectorAll('[data-mobile-tab-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-mobile-tab-btn') === next;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (next === 'editor') {
      requestAnimationFrame(() => Editor.refreshLayout());
    } else {
      Preview.render(Editor.getValue());
    }
  }

  /* --------------------------------------------------------------------------
     Resizable Split Pane
     -------------------------------------------------------------------------- */
  function applySplitRatio(ratio, persist = false) {
    const clamped = Math.min(75, Math.max(25, Number(ratio) || 50));
    settings.splitRatio = clamped;
    document.documentElement.style.setProperty('--split-ratio', `${clamped}%`);
    if (resizer) {
      resizer.setAttribute('aria-valuenow', String(Math.round(clamped)));
    }
    if (persist) Storage.saveSettings(settings);
  }

  function setupResizer() {
    if (!resizer || !workspace) return;

    let dragging = false;

    const onPointerMove = (e) => {
      if (!dragging) return;
      const rect = workspace.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      applySplitRatio(pct, false);
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      resizer.classList.remove('is-dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      Storage.saveSettings(settings);
      Editor.refreshLayout();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    resizer.addEventListener('pointerdown', (e) => {
      if (window.innerWidth <= 768) return;
      e.preventDefault();
      dragging = true;
      resizer.classList.add('is-dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    });

    resizer.addEventListener('dblclick', () => {
      applySplitRatio(50, true);
      Editor.refreshLayout();
    });

    resizer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        applySplitRatio(settings.splitRatio - 3, true);
        Editor.refreshLayout();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        applySplitRatio(settings.splitRatio + 3, true);
        Editor.refreshLayout();
      } else if (e.key === 'Home') {
        e.preventDefault();
        applySplitRatio(50, true);
        Editor.refreshLayout();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Settings Modal
     -------------------------------------------------------------------------- */
  function syncSettingsUI() {
    const editorFont = document.getElementById('setting-editor-font');
    const editorFontVal = document.getElementById('setting-editor-font-val');
    const previewFont = document.getElementById('setting-preview-font');
    const previewFontVal = document.getElementById('setting-preview-font-val');
    const wrap = document.getElementById('setting-word-wrap');
    const highlight = document.getElementById('setting-highlight');
    const syncScroll = document.getElementById('setting-sync-scroll');
    const autoSave = document.getElementById('setting-autosave');
    const tabSize = document.getElementById('setting-tab-size');

    if (editorFont) editorFont.value = String(settings.editorFontSize);
    if (editorFontVal) editorFontVal.textContent = `${settings.editorFontSize}px`;
    if (previewFont) previewFont.value = String(settings.previewFontSize);
    if (previewFontVal) previewFontVal.textContent = `${settings.previewFontSize}px`;
    if (wrap) wrap.checked = Boolean(settings.wordWrap);
    if (highlight) highlight.checked = Boolean(settings.syntaxHighlight);
    if (syncScroll) syncScroll.checked = Boolean(settings.syncScroll);
    if (autoSave) autoSave.checked = Boolean(settings.autoSave);
    if (tabSize) tabSize.value = String(settings.tabSize);
  }

  function persistAndApplySettings() {
    Storage.saveSettings(settings);
    Editor.applySettings(settings);
    Preview.setFontSize(settings.previewFontSize);
    Preview.setSyncEnabled(settings.syncScroll);
  }

  function setupSettingsModal() {
    const openBtn = document.getElementById('btn-settings');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        syncSettingsUI();
        Utils.openModal('settings-modal');
      });
    }

    const editorFont = document.getElementById('setting-editor-font');
    const editorFontVal = document.getElementById('setting-editor-font-val');
    if (editorFont) {
      editorFont.addEventListener('input', () => {
        settings.editorFontSize = Number(editorFont.value);
        if (editorFontVal) editorFontVal.textContent = `${settings.editorFontSize}px`;
        persistAndApplySettings();
      });
    }

    const previewFont = document.getElementById('setting-preview-font');
    const previewFontVal = document.getElementById('setting-preview-font-val');
    if (previewFont) {
      previewFont.addEventListener('input', () => {
        settings.previewFontSize = Number(previewFont.value);
        if (previewFontVal) previewFontVal.textContent = `${settings.previewFontSize}px`;
        persistAndApplySettings();
      });
    }

    const bindToggle = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', () => {
        settings[key] = el.checked;
        persistAndApplySettings();
      });
    };

    bindToggle('setting-word-wrap', 'wordWrap');
    bindToggle('setting-highlight', 'syntaxHighlight');
    bindToggle('setting-sync-scroll', 'syncScroll');
    bindToggle('setting-autosave', 'autoSave');

    const tabSize = document.getElementById('setting-tab-size');
    if (tabSize) {
      tabSize.addEventListener('change', () => {
        settings.tabSize = Number(tabSize.value) === 4 ? 4 : 2;
        persistAndApplySettings();
      });
    }

    const resetBtn = document.getElementById('btn-reset-settings');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        const ok = await Utils.confirmDialog({
          title: 'Reset Settings?',
          message: 'Restore all editor and preview settings back to their default values?',
          confirmText: 'Reset Defaults',
          danger: false
        });
        if (!ok) return;
        settings = { ...Storage.DEFAULT_SETTINGS };
        syncSettingsUI();
        persistAndApplySettings();
        applySplitRatio(settings.splitRatio, true);
        Preview.setWidth(settings.previewWidth);
        setViewMode(settings.viewMode, true);
        Utils.showToast('Settings restored to defaults.', 'info', 2200);
      });
    }

    // Generic modal close triggers & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Utils.closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      if (backdrop.id === 'confirm-modal') return; // Handled by confirmDialog Promise
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          Utils.closeModal(backdrop.id);
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     Keyboard Shortcuts
     -------------------------------------------------------------------------- */
  function setupShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Escape closes dropdowns, fullscreen preview, or open modals
      if (e.key === 'Escape') {
        closeAllDropdowns();
        if (Preview.getIsFullscreen()) {
          Preview.toggleFullscreen(false);
          return;
        }
        const openModalEl = document.querySelector('.modal-backdrop:not([hidden])');
        if (openModalEl && openModalEl.id !== 'confirm-modal') {
          Utils.closeModal(openModalEl.id);
          return;
        }
        Preview.toggleOutline(false);
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;

      const key = e.key.toLowerCase();
      const editorFocused = document.activeElement === Editor.getElement();

      // Formatting shortcuts apply when editing inside the Markdown textarea
      if (editorFocused && !e.shiftKey) {
        if (key === 'b') {
          e.preventDefault();
          Toolbar.run('bold');
          return;
        }
        if (key === 'i') {
          e.preventDefault();
          Toolbar.run('italic');
          return;
        }
        if (key === 'k') {
          e.preventDefault();
          Toolbar.run('link');
          return;
        }
      }

      // Global document shortcuts
      if (!e.shiftKey && key === 's') {
        e.preventDefault();
        FileManager.saveNow({ silent: false });
        return;
      }
      if (!e.shiftKey && key === 'o') {
        e.preventDefault();
        FileManager.triggerOpenDialog();
        return;
      }
      if (!e.shiftKey && key === 'n') {
        // Note: Some browsers reserve Ctrl+N for new window in certain OS states,
        // but preventDefault works cleanly in standard focused tabs.
        e.preventDefault();
        FileManager.newDocument();
      }
    });
  }

  /* --------------------------------------------------------------------------
     Wire Buttons & Menus
     -------------------------------------------------------------------------- */
  function wireActions() {
    const bindClick = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', (e) => {
          closeAllDropdowns();
          fn(e);
        });
      }
    };

    bindClick('brand-home', (e) => {
      e.preventDefault();
      if (window.innerWidth <= 768) {
        setMobileTab('editor');
      } else {
        setViewMode('split');
      }
    });

    bindClick('btn-new', () => FileManager.newDocument());
    bindClick('btn-open', () => FileManager.triggerOpenDialog());
    bindClick('btn-doc-title', () => FileManager.openRenameModal());
    bindClick('status-doc-name', () => FileManager.openRenameModal());

    // Export dropdown items
    bindClick('menu-save', () => FileManager.saveNow({ silent: false }));
    bindClick('menu-rename', () => FileManager.openRenameModal());
    bindClick('menu-download-md', () => FileManager.downloadMarkdown());
    bindClick('menu-export-html', () => FileManager.exportHtml());
    bindClick('menu-print', () => FileManager.printPreview());
    bindClick('menu-copy-md', () => FileManager.copyMarkdown());
    bindClick('menu-copy-html', () => FileManager.copyRenderedHtml());
    bindClick('menu-clear', () => FileManager.clearDocument());

    // Quick copy & expand buttons
    bindClick('btn-copy-md', () => FileManager.copyMarkdown());
    bindClick('btn-copy-html', () => FileManager.copyRenderedHtml());
    bindClick('btn-expand-editor', () => {
      setViewMode(settings.viewMode === 'editor' ? 'split' : 'editor');
    });
    bindClick('btn-expand-preview', () => {
      setViewMode(settings.viewMode === 'preview' ? 'split' : 'preview');
    });

    // Empty state actions
    bindClick('btn-empty-sample', () => FileManager.loadTemplate(Templates.get('sample')));
    bindClick('btn-empty-template', () => FileManager.loadTemplate(Templates.get('project-docs')));

    // Template menu buttons
    document.querySelectorAll('[data-template]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-template');
        closeAllDropdowns();
        FileManager.loadTemplate(Templates.get(key));
      });
    });

    // View switcher
    document.querySelectorAll('.view-switcher [data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setViewMode(btn.getAttribute('data-view-mode'));
      });
    });

    // Mobile tab switcher
    document.querySelectorAll('[data-mobile-tab-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setMobileTab(btn.getAttribute('data-mobile-tab-btn'));
      });
    });
  }

  /* --------------------------------------------------------------------------
     Application Bootstrap
     -------------------------------------------------------------------------- */
  function init() {
    appShell = document.getElementById('app-shell');
    workspace = document.getElementById('workspace');
    resizer = document.getElementById('split-resizer');

    settings = Storage.loadSettings();

    Theme.init();
    Editor.init(settings);
    Preview.init(Editor, settings, {
      onWidthChange: (mode) => {
        settings.previewWidth = mode;
        Storage.saveSettings(settings);
      },
      onSyncChange: (enabled) => {
        settings.syncScroll = enabled;
        Storage.saveSettings(settings);
      }
    });
    Toolbar.init(closeAllDropdowns);
    FileManager.init();

    applySplitRatio(settings.splitRatio, false);
    setViewMode(settings.viewMode, false);

    // Debounced auto-save & responsive preview rendering
    const debouncedAutoSave = Utils.debounce(() => {
      if (settings.autoSave) {
        FileManager.saveNow({ silent: true });
      }
    }, 650);

    const schedulePreview = (() => {
      let rafId = null;
      const debouncedHeavy = Utils.debounce((val) => {
        Preview.render(val);
      }, 140);

      return (value) => {
        // Large documents debounce slightly; normal docs render on next animation frame
        if (value.length > 25000) {
          debouncedHeavy(value);
          return;
        }
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          Preview.render(value);
          rafId = null;
        });
      };
    })();

    Editor.onInput((value) => {
      schedulePreview(value);
      Stats.update(value);
      FileManager.markContentChanged(value);
      debouncedAutoSave();
    });

    const cursorEl = document.getElementById('stat-cursor');
    if (cursorEl) {
      Editor.onCursorChange((line, col) => {
        cursorEl.textContent = `Ln ${line}, Col ${col}`;
      });
    }

    setupDropdowns();
    setupResizer();
    setupSettingsModal();
    setupShortcuts();
    wireActions();

    // Prevent accidental data loss when closing tab with unsaved changes
    window.addEventListener('beforeunload', (e) => {
      const doc = FileManager.getDocument();
      if (doc.isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    // Check LocalStorage availability honestly
    const storageOk = Storage.isAvailable();
    const savedDoc = storageOk ? Storage.loadDocument() : null;

    if (savedDoc) {
      FileManager.hydrateDocument(savedDoc, { isDirty: false, resetScroll: true });
      const timeStr = Utils.formatTime(savedDoc.updatedAt);
      FileManager.setSaveIndicator('saved', timeStr ? `Saved · ${timeStr}` : 'Saved');
    } else {
      const sample = Templates.get('sample');
      FileManager.hydrateDocument({
        name: sample.name,
        content: sample.content,
        createdAt: Date.now(),
        updatedAt: Date.now()
      }, { isDirty: false, resetScroll: true });
      if (storageOk) {
        FileManager.saveNow({ silent: true });
      } else {
        FileManager.setSaveIndicator('error', 'Storage unavailable');
        Utils.showToast('LocalStorage is unavailable in this browser context. Remember to download your files.', 'warning', 4800);
      }
    }

    // Ensure initial preview & stats are rendered
    const initialText = Editor.getValue();
    Preview.render(initialText);
    Stats.update(initialText);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})((window.MLP = window.MLP || {}));
