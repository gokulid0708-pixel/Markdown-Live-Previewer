/**
 * file-manager.js — Document lifecycle, File API import/export, HTML export, print & clipboard
 * Namespace: window.MLP.FileManager
 */
(function (MLP) {
  'use strict';

  const { Utils, Storage, Editor, Markdown, Theme } = MLP;

  const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB safety guard

  let docState = {
    name: 'untitled.md',
    content: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isDirty: false
  };

  let saveState = 'saved'; // 'saved' | 'saving' | 'unsaved' | 'error'
  let onStateChange = null;

  function getDocument() {
    return { ...docState };
  }

  function getSaveState() {
    return saveState;
  }

  function setSaveIndicator(state, message) {
    saveState = state;
    const badge = document.getElementById('save-badge');
    const badgeText = document.getElementById('save-badge-text');
    const statusSave = document.getElementById('status-save');
    const statusSaveText = document.getElementById('status-save-text');

    const label = message || (
      state === 'saving' ? 'Saving…'
        : state === 'unsaved' ? 'Unsaved'
          : state === 'error' ? 'Save error'
            : 'Saved'
    );

    if (badge) badge.setAttribute('data-state', state);
    if (badgeText) badgeText.textContent = label;
    if (statusSave) statusSave.setAttribute('data-state', state);
    if (statusSaveText) statusSaveText.textContent = label;
  }

  function updateDocumentNameUI() {
    const topName = document.getElementById('doc-name-display');
    const statusName = document.getElementById('status-doc-text');
    if (topName) topName.textContent = docState.name;
    if (statusName) statusName.textContent = docState.name;
    document.title = `${docState.name} — Markdown Live Previewer`;
  }

  function hydrateDocument(doc, { isDirty = false, resetScroll = true } = {}) {
    docState = {
      name: doc.name || 'untitled.md',
      content: typeof doc.content === 'string' ? doc.content : '',
      createdAt: doc.createdAt || Date.now(),
      updatedAt: doc.updatedAt || Date.now(),
      isDirty
    };
    updateDocumentNameUI();
    Editor.setValue(docState.content, { silent: false, resetScroll });
    if (onStateChange) onStateChange(docState);
  }

  function saveNow({ silent = false } = {}) {
    docState.content = Editor.getValue();
    setSaveIndicator('saving', 'Saving…');

    const result = Storage.saveDocument(docState);
    if (result.ok) {
      docState.updatedAt = result.updatedAt;
      docState.isDirty = false;
      const timeStr = Utils.formatTime(result.updatedAt);
      setSaveIndicator('saved', timeStr ? `Saved · ${timeStr}` : 'Saved');
      if (!silent) {
        Utils.showToast(`Saved "${docState.name}" to browser storage.`, 'success', 2400);
      }
      return true;
    }

    docState.isDirty = true;
    setSaveIndicator('error', 'Save error');
    if (!silent) {
      Utils.showToast(result.error || 'Failed to save document.', 'error', 4200);
    }
    return false;
  }

  function markContentChanged(content) {
    docState.content = content;
    docState.isDirty = true;
    setSaveIndicator('unsaved', 'Unsaved');
  }

  async function confirmDiscardIfDirty(actionLabel = 'replace the current document') {
    const hasContent = Editor.getValue().trim().length > 0;
    if (!docState.isDirty && !hasContent) return true;
    if (!docState.isDirty && actionLabel === 'create a new document' && !hasContent) return true;

    return Utils.confirmDialog({
      title: 'Replace Current Content?',
      message: docState.isDirty
        ? `You have unsaved changes in "${docState.name}". Do you want to continue and ${actionLabel}?`
        : `"${docState.name}" currently has content. Do you want to ${actionLabel}?`,
      confirmText: 'Continue',
      cancelText: 'Cancel',
      danger: false
    });
  }

  async function newDocument() {
    const confirmed = await confirmDiscardIfDirty('start a new blank document');
    if (!confirmed) return false;

    hydrateDocument({
      name: 'untitled.md',
      content: '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    }, { isDirty: false, resetScroll: true });

    saveNow({ silent: true });
    Editor.focus();
    Utils.showToast('Created new blank document.', 'info', 2200);
    return true;
  }

  function triggerOpenDialog() {
    const fileInput = document.getElementById('file-input');
    if (fileInput) {
      fileInput.value = '';
      fileInput.click();
    }
  }

  async function importFile(file) {
    if (!file) return false;
    if (file.size > MAX_IMPORT_BYTES) {
      Utils.showToast('File is too large (maximum supported size is 2 MB).', 'error', 4000);
      return false;
    }

    const validExt = /\.(md|markdown|mdown|mkd|txt)$/i.test(file.name);
    if (!validExt && file.type && !file.type.startsWith('text/')) {
      Utils.showToast('Please select a valid Markdown (.md) or text (.txt) file.', 'error', 3600);
      return false;
    }

    if (docState.isDirty) {
      const ok = await confirmDiscardIfDirty(`open "${file.name}"`);
      if (!ok) return false;
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const safeName = Utils.sanitizeFilename(file.name);
        hydrateDocument({
          name: safeName,
          content: text,
          createdAt: Date.now(),
          updatedAt: Date.now()
        }, { isDirty: false, resetScroll: true });

        saveNow({ silent: true });
        Utils.showToast(`Opened "${safeName}" successfully.`, 'success', 2600);
        resolve(true);
      };
      reader.onerror = () => {
        Utils.showToast(`Failed to read "${file.name}".`, 'error', 3600);
        resolve(false);
      };
      reader.readAsText(file, 'UTF-8');
    });
  }

  function downloadBlob(content, filename, mimeType) {
    let url = null;
    try {
      const blob = new Blob([content], { type: mimeType });
      url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    } catch {
      return false;
    } finally {
      if (url) {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  }

  function downloadMarkdown() {
    const content = Editor.getValue();
    const filename = Utils.ensureExtension(docState.name, '.md');
    const ok = downloadBlob(content, filename, 'text/markdown;charset=utf-8');
    if (ok) {
      Utils.showToast(`Downloaded "${filename}".`, 'success', 2600);
    } else {
      Utils.showToast('Could not download Markdown file.', 'error');
    }
    return ok;
  }

  function exportHtml() {
    const content = Editor.getValue();
    if (!content.trim()) {
      Utils.showToast('Nothing to export — add some Markdown first.', 'warning', 2800);
      return false;
    }
    try {
      const filename = Utils.ensureExtension(docState.name, '.html');
      const title = docState.name.replace(/\.(md|markdown|mdown|mkd|txt)$/i, '');
      const html = Markdown.buildStandaloneHtml(title, content, Theme.getTheme());
      const ok = downloadBlob(html, filename, 'text/html;charset=utf-8');
      if (ok) {
        Utils.showToast(`Exported preview as "${filename}".`, 'success', 2800);
      } else {
        Utils.showToast('Could not export HTML file.', 'error');
      }
      return ok;
    } catch (err) {
      Utils.showToast(`Export failed: ${err.message || 'Unknown error.'}`, 'error', 3600);
      return false;
    }
  }

  function printPreview() {
    if (!Editor.getValue().trim()) {
      Utils.showToast('Nothing to print — add some Markdown first.', 'warning', 2600);
      return false;
    }
    try {
      window.print();
      return true;
    } catch {
      Utils.showToast('Print preview is unavailable in this browser.', 'error');
      return false;
    }
  }

  async function clearDocument() {
    if (!Editor.getValue().length) {
      Utils.showToast('Editor is already empty.', 'info', 1800);
      return false;
    }

    const confirmed = await Utils.confirmDialog({
      title: 'Clear Document?',
      message: `This will remove all content from "${docState.name}". This action cannot be undone.`,
      confirmText: 'Clear Editor',
      cancelText: 'Cancel',
      danger: true
    });
    if (!confirmed) return false;

    Editor.setValue('', { silent: false, resetScroll: true });
    saveNow({ silent: true });
    Editor.focus();
    Utils.showToast('Document cleared.', 'info', 2200);
    return true;
  }

  async function loadTemplate(templateObj) {
    if (!templateObj) return false;
    const current = Editor.getValue();
    if (current.trim().length > 0 && current !== templateObj.content) {
      const confirmed = await Utils.confirmDialog({
        title: `Load "${templateObj.title}"?`,
        message: `Loading this template will replace the current content of "${docState.name}". Continue?`,
        confirmText: 'Load Template',
        cancelText: 'Cancel',
        danger: false
      });
      if (!confirmed) return false;
    }

    hydrateDocument({
      name: templateObj.name,
      content: templateObj.content,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }, { isDirty: false, resetScroll: true });

    saveNow({ silent: true });
    Utils.showToast(`Loaded "${templateObj.title}" template.`, 'success', 2400);
    return true;
  }

  function openRenameModal() {
    const input = document.getElementById('rename-input');
    const errorEl = document.getElementById('rename-error');
    if (!input) return;
    input.value = docState.name;
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
    Utils.openModal('rename-modal');
    setTimeout(() => {
      const dot = input.value.lastIndexOf('.');
      input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
    }, 20);
  }

  function handleRenameSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('rename-input');
    const errorEl = document.getElementById('rename-error');
    if (!input) return;

    const raw = input.value.trim();
    if (!raw) {
      if (errorEl) {
        errorEl.textContent = 'Please enter a document name.';
        errorEl.hidden = false;
      }
      input.focus();
      return;
    }

    const nextName = Utils.ensureExtension(raw, '.md');
    docState.name = nextName;
    updateDocumentNameUI();
    Utils.closeModal('rename-modal');

    const saved = saveNow({ silent: true });
    if (saved) {
      Utils.showToast(`Renamed document to "${nextName}".`, 'success', 2400);
    } else {
      Utils.showToast(`Renamed to "${nextName}" (could not save to storage).`, 'warning', 3200);
    }
  }

  async function copyMarkdown() {
    const content = Editor.getValue();
    if (!content) {
      Utils.showToast('Nothing to copy — editor is empty.', 'warning', 2200);
      return false;
    }
    const ok = await Utils.copyToClipboard(content);
    Utils.showToast(
      ok ? 'Markdown source copied to clipboard.' : 'Failed to copy Markdown to clipboard.',
      ok ? 'success' : 'error',
      2400
    );
    return ok;
  }

  async function copyRenderedHtml() {
    const content = Editor.getValue();
    if (!content.trim()) {
      Utils.showToast('Nothing to copy — editor is empty.', 'warning', 2200);
      return false;
    }
    try {
      const html = Markdown.renderToCleanHtml(content);
      const ok = await Utils.copyToClipboard(html);
      Utils.showToast(
        ok ? 'Sanitized HTML copied to clipboard.' : 'Failed to copy HTML to clipboard.',
        ok ? 'success' : 'error',
        2400
      );
      return ok;
    } catch (err) {
      Utils.showToast(`Unable to generate HTML: ${err.message}`, 'error');
      return false;
    }
  }

  function init(callbacks = {}) {
    onStateChange = callbacks.onStateChange || null;

    const fileInput = document.getElementById('file-input');
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) importFile(file);
      });
    }

    const renameForm = document.getElementById('rename-form');
    if (renameForm) {
      renameForm.addEventListener('submit', handleRenameSubmit);
    }

    // Drag-and-drop .md import on workspace
    const shell = document.getElementById('app-shell');
    if (shell) {
      let dragDepth = 0;
      shell.addEventListener('dragenter', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
        dragDepth++;
        shell.classList.add('is-drag-over');
      });
      shell.addEventListener('dragover', (e) => {
        if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
        e.preventDefault();
      });
      shell.addEventListener('dragleave', () => {
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) shell.classList.remove('is-drag-over');
      });
      shell.addEventListener('drop', (e) => {
        if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
        e.preventDefault();
        dragDepth = 0;
        shell.classList.remove('is-drag-over');
        importFile(e.dataTransfer.files[0]);
      });
    }
  }

  MLP.FileManager = {
    init,
    getDocument,
    getSaveState,
    hydrateDocument,
    saveNow,
    markContentChanged,
    setSaveIndicator,
    newDocument,
    triggerOpenDialog,
    importFile,
    downloadMarkdown,
    exportHtml,
    printPreview,
    clearDocument,
    loadTemplate,
    openRenameModal,
    copyMarkdown,
    copyRenderedHtml
  };
})((window.MLP = window.MLP || {}));
