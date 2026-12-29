/**
 * utils.js — Shared utility helpers, clipboard, toasts & modal dialogs
 * Namespace: window.MLP.Utils
 */
(function (MLP) {
  'use strict';

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function debounce(fn, delay) {
    let timer = null;
    return function debounced(...args) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        fn.apply(this, args);
      }, delay);
    };
  }

  function throttle(fn, limit) {
    let inFlight = false;
    let lastArgs = null;
    return function throttled(...args) {
      if (inFlight) {
        lastArgs = args;
        return;
      }
      fn.apply(this, args);
      inFlight = true;
      setTimeout(() => {
        inFlight = false;
        if (lastArgs) {
          const pending = lastArgs;
          lastArgs = null;
          fn.apply(this, pending);
        }
      }, limit);
    };
  }

  function formatTime(timestamp) {
    try {
      const date = new Date(timestamp);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function sanitizeFilename(name) {
    const cleaned = String(name || '')
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/^\.+/, '')
      .replace(/\.+$/, '');
    return cleaned || 'untitled.md';
  }

  function ensureExtension(name, ext) {
    const base = sanitizeFilename(name);
    const lower = base.toLowerCase();
    const target = ext.toLowerCase();
    if (lower.endsWith(target)) return base;
    // Strip known markdown/text extension if converting to .html
    if (target === '.html') {
      return base.replace(/\.(md|markdown|mdown|mkd|txt)$/i, '') + '.html';
    }
    return base + ext;
  }

  function isSafeUrl(rawUrl, options = {}) {
    const url = String(rawUrl || '').trim();
    if (!url) return false;
    // Strip control chars and whitespace obfuscation
    const normalized = url.replace(/[\x00-\x20\x7f]/g, '').toLowerCase();
    if (
      normalized.startsWith('javascript:') ||
      normalized.startsWith('vbscript:') ||
      normalized.startsWith('file:')
    ) {
      return false;
    }
    if (normalized.startsWith('data:')) {
      if (!options.allowDataImage) return false;
      return /^data:image\/(png|jpe?g|gif|webp|bmp);base64,/i.test(normalized);
    }
    return true;
  }

  async function copyToClipboard(text) {
    const value = String(text ?? '');
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {
        // Fall through to legacy execCommand fallback
      }
    }
    // Fallback for file:// or non-secure local contexts
    let temp;
    try {
      temp = document.createElement('textarea');
      temp.value = value;
      temp.setAttribute('readonly', '');
      temp.style.position = 'fixed';
      temp.style.top = '-9999px';
      temp.style.left = '-9999px';
      document.body.appendChild(temp);
      temp.select();
      temp.setSelectionRange(0, value.length);
      const ok = document.execCommand('copy');
      return Boolean(ok);
    } catch {
      return false;
    } finally {
      if (temp && temp.parentNode) {
        temp.parentNode.removeChild(temp);
      }
    }
  }

  function showToast(message, type = 'info', duration = 3200) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    // Cap visible toasts to avoid clutter
    while (container.children.length >= 4) {
      container.removeChild(container.firstElementChild);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toast.textContent = message;
    container.appendChild(toast);

    const removeToast = () => {
      if (!toast.parentNode) return;
      toast.classList.add('is-leaving');
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 190);
    };

    const timer = setTimeout(removeToast, duration);
    toast.addEventListener('click', () => {
      clearTimeout(timer);
      removeToast();
    });
  }

  let lastFocusedElement = null;

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    const focusTarget = modal.querySelector('input:not([type="hidden"]), button.btn-primary, button');
    if (focusTarget) {
      setTimeout(() => focusTarget.focus(), 10);
    }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (
      lastFocusedElement &&
      document.contains(lastFocusedElement) &&
      typeof lastFocusedElement.focus === 'function'
    ) {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop:not([hidden])').forEach((modal) => {
      modal.hidden = true;
    });
  }

  function confirmDialog({
    title = 'Confirm Action',
    message = 'Are you sure you want to continue?',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    danger = false
  }) {
    return new Promise((resolve) => {
      const modal = document.getElementById('confirm-modal');
      const titleEl = document.getElementById('confirm-title');
      const msgEl = document.getElementById('confirm-message');
      const okBtn = document.getElementById('confirm-ok');
      const cancelBtn = document.getElementById('confirm-cancel');
      if (!modal || !titleEl || !msgEl || !okBtn || !cancelBtn) {
        resolve(window.confirm(message));
        return;
      }

      titleEl.textContent = title;
      msgEl.textContent = message;
      okBtn.textContent = confirmText;
      cancelBtn.textContent = cancelText;
      okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';

      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        closeModal('confirm-modal');
        resolve(result);
      };

      const onOk = () => finish(true);
      const onCancel = () => finish(false);
      const onBackdrop = (e) => {
        if (e.target === modal || e.target.closest('[data-close-modal="confirm-modal"]')) {
          finish(false);
        }
      };
      const onKey = (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          finish(false);
        }
      };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);

      openModal('confirm-modal');
    });
  }

  MLP.Utils = {
    escapeHtml,
    debounce,
    throttle,
    formatTime,
    sanitizeFilename,
    ensureExtension,
    isSafeUrl,
    copyToClipboard,
    showToast,
    openModal,
    closeModal,
    closeAllModals,
    confirmDialog
  };
})((window.MLP = window.MLP || {}));
