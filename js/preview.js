/**
 * preview.js — Live Preview rendering, empty state, scroll sync, width & fullscreen
 * Namespace: window.MLP.Preview
 */
(function (MLP) {
  'use strict';

  const { Markdown, Utils } = MLP;

  let previewPane = null;
  let previewScroll = null;
  let previewContent = null;
  let emptyState = null;
  let syncBtn = null;
  let fullscreenBtn = null;
  let exitFullscreenBtn = null;
  let outlineBtn = null;
  let outlineDrawer = null;
  let outlineList = null;
  let closeOutlineBtn = null;

  let syncEnabled = true;
  let isFullscreen = false;
  let outlineOpen = false;
  let activeScrollSource = null;
  let scrollUnlockTimer = null;

  function updateOutline() {
    if (!outlineList || !previewContent) return;
    outlineList.innerHTML = '';

    const headings = previewContent.querySelectorAll('h1, h2, h3, h4, h5, h6');
    if (!headings.length) {
      const empty = document.createElement('div');
      empty.className = 'outline-empty';
      empty.textContent = 'Add Markdown headings (# H1, ## H2...) to see your document outline here.';
      outlineList.appendChild(empty);
      return;
    }

    headings.forEach((heading, idx) => {
      const level = Number(heading.tagName.slice(1)) || 1;
      const text = (heading.textContent || '').trim() || `Heading ${idx + 1}`;
      if (!heading.id) {
        heading.id = `mlp-heading-${idx + 1}`;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `outline-item outline-lvl-${level}`;
      btn.textContent = text;
      btn.title = text;
      btn.addEventListener('click', () => {
        heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.innerWidth <= 768) {
          toggleOutline(false);
        }
      });
      outlineList.appendChild(btn);
    });
  }

  function toggleOutline(forceState) {
    if (!outlineDrawer) return;
    outlineOpen = typeof forceState === 'boolean' ? forceState : !outlineOpen;
    outlineDrawer.hidden = !outlineOpen;
    if (outlineBtn) {
      outlineBtn.classList.toggle('is-active', outlineOpen);
      outlineBtn.setAttribute('aria-expanded', String(outlineOpen));
    }
    if (outlineOpen) {
      updateOutline();
    }
  }

  function render(markdownText) {
    if (!previewContent || !emptyState) return;
    const text = String(markdownText ?? '');

    if (!text.trim()) {
      previewContent.innerHTML = '';
      previewContent.hidden = true;
      emptyState.hidden = false;
      if (outlineOpen) updateOutline();
      return;
    }

    try {
      const fragment = Markdown.renderToFragment(text);
      previewContent.innerHTML = '';
      previewContent.appendChild(fragment);
      previewContent.hidden = false;
      emptyState.hidden = true;
      if (outlineOpen) updateOutline();
    } catch (err) {
      previewContent.hidden = false;
      emptyState.hidden = true;
      previewContent.textContent = `Preview error: ${err.message || 'Unable to parse Markdown.'}`;
    }
  }

  function setWidth(widthMode) {
    const valid = ['narrow', 'comfortable', 'full'];
    const mode = valid.includes(widthMode) ? widthMode : 'comfortable';
    if (previewScroll) {
      previewScroll.setAttribute('data-width', mode);
    }
    document.querySelectorAll('.width-control [data-width]').forEach((btn) => {
      const active = btn.getAttribute('data-width') === mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function setFontSize(px) {
    document.documentElement.style.setProperty('--preview-font-size', `${px}px`);
  }

  function setSyncEnabled(enabled) {
    syncEnabled = Boolean(enabled);
    if (syncBtn) {
      syncBtn.classList.toggle('is-active', syncEnabled);
      syncBtn.setAttribute('aria-pressed', String(syncEnabled));
      syncBtn.title = syncEnabled
        ? 'Synchronized scrolling: ON (click to disable)'
        : 'Synchronized scrolling: OFF (click to enable)';
    }
  }

  function isSyncEnabled() {
    return syncEnabled;
  }

  function lockScrollSource(source) {
    activeScrollSource = source;
    if (scrollUnlockTimer) clearTimeout(scrollUnlockTimer);
    scrollUnlockTimer = setTimeout(() => {
      activeScrollSource = null;
    }, 100);
  }

  function syncFromEditor(editorEl) {
    if (!syncEnabled || !previewScroll || !editorEl) return;
    if (activeScrollSource === 'preview') return;
    const maxEditor = editorEl.scrollHeight - editorEl.clientHeight;
    const maxPreview = previewScroll.scrollHeight - previewScroll.clientHeight;
    if (maxEditor <= 0 || maxPreview <= 0) return;

    lockScrollSource('editor');
    const ratio = editorEl.scrollTop / maxEditor;
    previewScroll.scrollTop = ratio * maxPreview;
  }

  function syncFromPreview(editorEl) {
    if (!syncEnabled || !previewScroll || !editorEl) return;
    if (activeScrollSource === 'editor') return;
    const maxPreview = previewScroll.scrollHeight - previewScroll.clientHeight;
    const maxEditor = editorEl.scrollHeight - editorEl.clientHeight;
    if (maxPreview <= 0 || maxEditor <= 0) return;

    lockScrollSource('preview');
    const ratio = previewScroll.scrollTop / maxPreview;
    editorEl.scrollTop = ratio * maxEditor;
  }

  function toggleFullscreen(forceState) {
    if (!previewPane) return;
    const next = typeof forceState === 'boolean' ? forceState : !isFullscreen;
    isFullscreen = next;
    previewPane.classList.toggle('is-fullscreen', isFullscreen);

    if (fullscreenBtn) {
      fullscreenBtn.setAttribute('aria-pressed', String(isFullscreen));
      fullscreenBtn.classList.toggle('is-active', isFullscreen);
    }

    // Attempt native Fullscreen API softly with CSS fallback already active
    if (isFullscreen) {
      if (!document.fullscreenElement && previewPane.requestFullscreen) {
        previewPane.requestFullscreen().catch(() => {
          // CSS fixed fullscreen remains active even if native API is blocked
        });
      }
    } else if (document.fullscreenElement === previewPane && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function getIsFullscreen() {
    return isFullscreen;
  }

  function scrollToTop() {
    if (previewScroll) previewScroll.scrollTop = 0;
  }

  function init(editorRef, initialSettings, callbacks = {}) {
    previewPane = document.getElementById('preview-pane');
    previewScroll = document.getElementById('preview-scroll');
    previewContent = document.getElementById('preview-content');
    emptyState = document.getElementById('preview-empty');
    syncBtn = document.getElementById('btn-sync-scroll');
    fullscreenBtn = document.getElementById('btn-fullscreen');
    exitFullscreenBtn = document.getElementById('btn-exit-fullscreen');
    outlineBtn = document.getElementById('btn-outline');
    outlineDrawer = document.getElementById('outline-drawer');
    outlineList = document.getElementById('outline-list');
    closeOutlineBtn = document.getElementById('btn-close-outline');

    if (outlineBtn) {
      outlineBtn.addEventListener('click', () => toggleOutline());
    }
    if (closeOutlineBtn) {
      closeOutlineBtn.addEventListener('click', () => toggleOutline(false));
    }

    if (initialSettings) {
      setWidth(initialSettings.previewWidth);
      setFontSize(initialSettings.previewFontSize);
      setSyncEnabled(initialSettings.syncScroll);
    }

    // Code block Copy button event delegation
    if (previewContent) {
      previewContent.addEventListener('click', async (e) => {
        const copyBtn = e.target.closest('.copy-code-btn');
        if (!copyBtn) return;
        const wrapper = copyBtn.closest('.code-block-wrapper');
        const codeEl = wrapper ? wrapper.querySelector('pre code') : null;
        if (!codeEl) return;

        const ok = await Utils.copyToClipboard(codeEl.textContent || '');
        if (ok) {
          copyBtn.textContent = 'Copied!';
          Utils.showToast('Code snippet copied to clipboard.', 'success', 2000);
          setTimeout(() => {
            copyBtn.textContent = 'Copy';
          }, 1600);
        } else {
          Utils.showToast('Could not copy code snippet.', 'error');
        }
      });
    }

    // Width control buttons
    document.querySelectorAll('.width-control [data-width]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-width');
        setWidth(mode);
        if (callbacks.onWidthChange) callbacks.onWidthChange(mode);
      });
    });

    // Scroll sync toggle
    if (syncBtn) {
      syncBtn.addEventListener('click', () => {
        const next = !syncEnabled;
        setSyncEnabled(next);
        if (callbacks.onSyncChange) callbacks.onSyncChange(next);
        Utils.showToast(`Synchronized scrolling ${next ? 'enabled' : 'disabled'}.`, 'info', 1800);
      });
    }

    // Bidirectional scroll listeners
    if (editorRef) {
      editorRef.onScroll((editorEl) => syncFromEditor(editorEl));
      if (previewScroll) {
        previewScroll.addEventListener('scroll', () => syncFromPreview(editorRef.getElement()));
      }
    }

    // Fullscreen buttons + native fullscreen sync
    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => toggleFullscreen());
    }
    if (exitFullscreenBtn) {
      exitFullscreenBtn.addEventListener('click', () => toggleFullscreen(false));
    }
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && isFullscreen) {
        isFullscreen = false;
        previewPane.classList.remove('is-fullscreen');
        if (fullscreenBtn) {
          fullscreenBtn.setAttribute('aria-pressed', 'false');
          fullscreenBtn.classList.remove('is-active');
        }
      }
    });
  }

  MLP.Preview = {
    init,
    render,
    setWidth,
    setFontSize,
    setSyncEnabled,
    isSyncEnabled,
    toggleFullscreen,
    getIsFullscreen,
    toggleOutline,
    scrollToTop
  };
})((window.MLP = window.MLP || {}));
