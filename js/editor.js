/**
 * editor.js — Markdown editor input, line numbers, syntax highlighting & cursor API
 * Namespace: window.MLP.Editor
 */
(function (MLP) {
  'use strict';

  const { Utils } = MLP;

  const HIGHLIGHT_CHAR_LIMIT = 40000;
  const WRAP_MEASURE_LINE_LIMIT = 1500;

  let textarea = null;
  let editorBody = null;
  let lineNumbersEl = null;
  let highlightPre = null;
  let highlightCode = null;
  let mirrorEl = null;

  let settings = {
    editorFontSize: 14,
    wordWrap: true,
    syntaxHighlight: true,
    tabSize: 2
  };

  let inputListeners = [];
  let scrollListeners = [];
  let cursorListeners = [];
  let highlightActive = true;

  function emitCursorPosition() {
    if (!textarea || !cursorListeners.length) return;
    const pos = textarea.selectionStart || 0;
    const upToCursor = textarea.value.slice(0, pos);
    const lines = upToCursor.split('\n');
    const line = lines.length;
    const col = lines[lines.length - 1].length + 1;
    cursorListeners.forEach((fn) => fn(line, col));
  }

  /**
   * Highlight a single inline Markdown line (already HTML-escaped).
   * Uses sequential safe token replacement with placeholders to prevent
   * nested regex collisions.
   */
  function highlightInline(rawLine) {
    const tokens = [];
    const stash = (html) => {
      const id = tokens.length;
      tokens.push(html);
      return `\u0000T${id}\u0000`;
    };

    let text = Utils.escapeHtml(rawLine);

    // Escaped markdown characters (e.g. \*, \#, \_)
    text = text.replace(/\\([\\`*_{}[\]()#+\-.!~|])/g, (match) =>
      stash(`<span class="syn-escape">${match}</span>`)
    );

    // Inline code spans
    text = text.replace(/(`+)([^`]+?)\1/g, (match) =>
      stash(`<span class="syn-code">${match}</span>`)
    );

    // Images ![alt](url)
    text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_m, alt, url) =>
      stash(`<span class="syn-link">![${alt}]</span><span class="syn-url">(${url})</span>`)
    );

    // Links [text](url)
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, url) =>
      stash(`<span class="syn-link">[${label}]</span><span class="syn-url">(${url})</span>`)
    );

    // Strikethrough ~~text~~
    text = text.replace(/~~([^~]+)~~/g, (match) =>
      stash(`<span class="syn-strike">${match}</span>`)
    );

    // Bold **text** or __text__
    text = text.replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, (match) =>
      stash(`<span class="syn-bold">${match}</span>`)
    );

    // Italic *text* or _text_
    text = text.replace(/(?<!\w)(\*|_)(?=\S)([^*\n_]+?)(?<=\S)\1(?!\w)/g, (match) =>
      stash(`<span class="syn-italic">${match}</span>`)
    );

    return text.replace(/\u0000T(\d+)\u0000/g, (_m, idx) => tokens[Number(idx)]);
  }

  /**
   * Build safe syntax-highlighted HTML for the whole Markdown string.
   */
  function buildHighlightedHtml(source) {
    const lines = source.split('\n');
    let inFence = false;
    let fenceChar = '';
    const out = new Array(lines.length);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Fenced code block delimiter (``` or ~~~)
      const fenceMatch = line.match(/^(\s{0,3})(`{3,}|~{3,})(.*)$/);
      if (fenceMatch) {
        const marker = fenceMatch[2][0];
        if (!inFence) {
          inFence = true;
          fenceChar = marker;
          out[i] = `<span class="syn-fence">${Utils.escapeHtml(line)}</span>`;
          continue;
        } else if (marker === fenceChar && fenceMatch[3].trim() === '') {
          inFence = false;
          fenceChar = '';
          out[i] = `<span class="syn-fence">${Utils.escapeHtml(line)}</span>`;
          continue;
        }
      }

      if (inFence) {
        out[i] = `<span class="syn-codeblock">${Utils.escapeHtml(line)}</span>`;
        continue;
      }

      // Headings (# to ######)
      if (/^#{1,6}\s/.test(line)) {
        out[i] = `<span class="syn-heading">${Utils.escapeHtml(line)}</span>`;
        continue;
      }

      // Horizontal rule
      if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
        out[i] = `<span class="syn-hr">${Utils.escapeHtml(line)}</span>`;
        continue;
      }

      // Blockquote
      const quoteMatch = line.match(/^(\s{0,3}&gt;|\s{0,3}>)(.*)$/);
      if (quoteMatch) {
        const marker = Utils.escapeHtml(quoteMatch[1]);
        out[i] = `<span class="syn-quote">${marker}${highlightInline(quoteMatch[2])}</span>`;
        continue;
      }

      // Task list item
      const taskMatch = line.match(/^(\s*[-*+]\s+\[[ xX]\]\s+)(.*)$/);
      if (taskMatch) {
        out[i] = `<span class="syn-list">${Utils.escapeHtml(taskMatch[1])}</span>${highlightInline(taskMatch[2])}`;
        continue;
      }

      // Bullet / ordered list item
      const listMatch = line.match(/^(\s*(?:[-*+]|\d+\.)\s+)(.*)$/);
      if (listMatch) {
        out[i] = `<span class="syn-list">${Utils.escapeHtml(listMatch[1])}</span>${highlightInline(listMatch[2])}`;
        continue;
      }

      out[i] = highlightInline(line);
    }

    // Trailing space prevents the final empty line from collapsing inside <pre>
    return out.join('\n') + (source.endsWith('\n') ? ' ' : '');
  }

  function updateHighlight() {
    if (!highlightCode || !editorBody || !textarea) return;
    const value = textarea.value;
    const shouldHighlight = settings.syntaxHighlight && value.length <= HIGHLIGHT_CHAR_LIMIT;
    highlightActive = shouldHighlight;

    editorBody.classList.toggle('has-highlight', shouldHighlight);
    if (!shouldHighlight) {
      highlightCode.textContent = '';
      return;
    }

    highlightCode.innerHTML = buildHighlightedHtml(value);
    syncEditorOverlayScroll();
  }

  function ensureMirror() {
    if (mirrorEl) return mirrorEl;
    mirrorEl = document.createElement('div');
    mirrorEl.setAttribute('aria-hidden', 'true');
    mirrorEl.style.position = 'fixed';
    mirrorEl.style.top = '-99999px';
    mirrorEl.style.left = '-99999px';
    mirrorEl.style.visibility = 'hidden';
    mirrorEl.style.pointerEvents = 'none';
    mirrorEl.style.whiteSpace = 'pre-wrap';
    mirrorEl.style.wordWrap = 'break-word';
    mirrorEl.style.overflowWrap = 'break-word';
    mirrorEl.style.boxSizing = 'border-box';
    document.body.appendChild(mirrorEl);
    return mirrorEl;
  }

  function updateLineNumbers() {
    if (!lineNumbersEl || !textarea) return;
    const value = textarea.value;
    const lines = value.length === 0 ? [''] : value.split('\n');
    const lineCount = lines.length;

    // Adjust gutter width smoothly for larger line counts
    const digits = Math.max(2, String(lineCount).length);
    lineNumbersEl.style.minWidth = `${Math.max(44, digits * 9.5 + 22)}px`;

    // Fast path: no wrap or large document
    if (!settings.wordWrap || lineCount > WRAP_MEASURE_LINE_LIMIT || value.length > HIGHLIGHT_CHAR_LIMIT) {
      const nums = new Array(lineCount);
      for (let i = 0; i < lineCount; i++) nums[i] = i + 1;
      lineNumbersEl.textContent = nums.join('\n');
      return;
    }

    // Exact wrapped line-number heights using a hidden mirror matched to textarea inner width
    const cs = window.getComputedStyle(textarea);
    const padLeft = parseFloat(cs.paddingLeft) || 18;
    const padRight = parseFloat(cs.paddingRight) || 20;
    const innerWidth = Math.max(40, textarea.clientWidth - padLeft - padRight);

    const mirror = ensureMirror();
    mirror.style.width = `${innerWidth}px`;
    mirror.style.fontFamily = cs.fontFamily;
    mirror.style.fontSize = cs.fontSize;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.tabSize = cs.tabSize;
    mirror.style.letterSpacing = cs.letterSpacing;

    const singleLineHeight = parseFloat(cs.lineHeight) || (settings.editorFontSize * 1.65);
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < lineCount; i++) {
      mirror.textContent = lines[i] || ' ';
      const h = Math.max(singleLineHeight, mirror.getBoundingClientRect().height);
      const span = document.createElement('span');
      span.className = 'line-num-item';
      span.style.height = `${h}px`;
      span.textContent = String(i + 1);
      fragment.appendChild(span);
    }

    lineNumbersEl.innerHTML = '';
    lineNumbersEl.appendChild(fragment);
    lineNumbersEl.scrollTop = textarea.scrollTop;
  }

  const updateLineNumbersDebounced = Utils.debounce(updateLineNumbers, 60);

  function syncEditorOverlayScroll() {
    if (!textarea) return;
    if (lineNumbersEl) {
      lineNumbersEl.scrollTop = textarea.scrollTop;
    }
    if (highlightPre && highlightActive) {
      highlightPre.scrollTop = textarea.scrollTop;
      highlightPre.scrollLeft = textarea.scrollLeft;
    }
  }

  function applySettings(newSettings) {
    settings = { ...settings, ...newSettings };
    const root = document.documentElement;
    root.style.setProperty('--editor-font-size', `${settings.editorFontSize}px`);
    root.style.setProperty('--editor-tab-size', String(settings.tabSize));
    if (editorBody) {
      editorBody.classList.toggle('no-wrap', !settings.wordWrap);
    }
    updateHighlight();
    updateLineNumbers();
  }

  function handleTabKey(e) {
    const indent = ' '.repeat(settings.tabSize || 2);
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;

    e.preventDefault();

    // Multi-line Shift+Tab or Tab
    if (start !== end || e.shiftKey) {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const blockEndIdx = value.indexOf('\n', end);
      const lineEnd = blockEndIdx === -1 ? value.length : blockEndIdx;
      const block = value.slice(lineStart, lineEnd);
      const lines = block.split('\n');

      let deltaStart = 0;
      let deltaTotal = 0;
      const updated = lines.map((line, idx) => {
        if (e.shiftKey) {
          const match = line.match(new RegExp(`^( {1,${indent.length}}|\\t)`));
          if (!match) return line;
          const removed = match[0].length;
          if (idx === 0) deltaStart = -removed;
          deltaTotal -= removed;
          return line.slice(removed);
        }
        if (idx === 0) deltaStart = indent.length;
        deltaTotal += indent.length;
        return indent + line;
      });

      replaceRange(lineStart, lineEnd, updated.join('\n'), Math.max(lineStart, start + deltaStart), Math.max(lineStart, end + deltaTotal));
      return;
    }

    replaceRange(start, end, indent, start + indent.length, start + indent.length);
  }

  /**
   * Replace text in [start, end] while keeping undo history when possible.
   */
  function replaceRange(start, end, replacement, newSelStart, newSelEnd) {
    textarea.focus();
    textarea.setSelectionRange(start, end);

    let insertedViaExec = false;
    try {
      insertedViaExec = document.execCommand('insertText', false, replacement);
    } catch {
      insertedViaExec = false;
    }

    if (!insertedViaExec) {
      if (typeof textarea.setRangeText === 'function') {
        textarea.setRangeText(replacement, start, end, 'end');
      } else {
        const val = textarea.value;
        textarea.value = val.slice(0, start) + replacement + val.slice(end);
      }
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }

    if (typeof newSelStart === 'number' && typeof newSelEnd === 'number') {
      textarea.setSelectionRange(newSelStart, newSelEnd);
    }
    syncEditorOverlayScroll();
    emitCursorPosition();
  }

  function wrapSelection(before, after = before, placeholder = 'text') {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.slice(start, end);
    const content = selected || placeholder;
    const replacement = before + content + after;
    const selStart = start + before.length;
    const selEnd = selStart + content.length;
    replaceRange(start, end, replacement, selStart, selEnd);
  }

  function prefixSelectedLines(prefixFn, defaultLineText = 'Item') {
    const value = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const nextBreak = value.indexOf('\n', end);
    const lineEnd = nextBreak === -1 ? value.length : nextBreak;

    const selectedBlock = value.slice(lineStart, lineEnd);
    if (!selectedBlock && start === end) {
      const insert = prefixFn(0) + defaultLineText;
      replaceRange(start, end, insert, start + prefixFn(0).length, start + insert.length);
      return;
    }

    const lines = selectedBlock.split('\n');
    const transformed = lines.map((line, i) => prefixFn(i) + line).join('\n');
    replaceRange(lineStart, lineEnd, transformed, lineStart, lineStart + transformed.length);
  }

  function insertBlock(blockText, selectStartOffset = null, selectEndOffset = null) {
    const value = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const beforeChar = start > 0 ? value[start - 1] : '';
    const afterChar = end < value.length ? value[end] : '';

    const leading = start === 0 ? '' : (beforeChar === '\n' ? '\n' : '\n\n');
    const trailing = end === value.length ? '\n' : (afterChar === '\n' ? '\n' : '\n\n');
    const full = leading + blockText + trailing;

    const selStart = selectStartOffset !== null ? start + leading.length + selectStartOffset : start + full.length;
    const selEnd = selectEndOffset !== null ? start + leading.length + selectEndOffset : selStart;
    replaceRange(start, end, full, selStart, selEnd);
  }

  function getValue() {
    return textarea ? textarea.value : '';
  }

  function setValue(content, { silent = false, resetScroll = false } = {}) {
    if (!textarea) return;
    textarea.value = String(content ?? '');
    if (resetScroll) {
      textarea.scrollTop = 0;
      textarea.scrollLeft = 0;
      try {
        textarea.setSelectionRange(0, 0);
      } catch { /* Ignore if not focusable */ }
    }
    updateHighlight();
    updateLineNumbers();
    syncEditorOverlayScroll();
    emitCursorPosition();
    if (!silent) {
      inputListeners.forEach((fn) => fn(textarea.value));
    }
  }

  function focus() {
    if (textarea) textarea.focus();
  }

  function getElement() {
    return textarea;
  }

  function onInput(fn) {
    inputListeners.push(fn);
  }

  function onScroll(fn) {
    scrollListeners.push(fn);
  }

  function onCursorChange(fn) {
    cursorListeners.push(fn);
  }

  function init(initialSettings) {
    textarea = document.getElementById('markdown-input');
    editorBody = document.getElementById('editor-body');
    lineNumbersEl = document.getElementById('line-numbers');
    highlightPre = document.getElementById('editor-highlight');
    highlightCode = document.getElementById('highlight-code');

    if (!textarea) return;

    if (initialSettings) {
      settings = { ...settings, ...initialSettings };
    }
    applySettings(settings);

    textarea.addEventListener('input', () => {
      updateHighlight();
      updateLineNumbersDebounced();
      emitCursorPosition();
      inputListeners.forEach((fn) => fn(textarea.value));
    });

    textarea.addEventListener('click', emitCursorPosition);
    textarea.addEventListener('keyup', emitCursorPosition);
    textarea.addEventListener('focus', emitCursorPosition);

    textarea.addEventListener('scroll', () => {
      syncEditorOverlayScroll();
      scrollListeners.forEach((fn) => fn(textarea));
    });

    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        handleTabKey(e);
      }
    });

    // Recompute wrapped line numbers when container resizes
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(Utils.debounce(() => {
        updateLineNumbers();
      }, 90));
      ro.observe(textarea);
    } else {
      window.addEventListener('resize', Utils.debounce(updateLineNumbers, 120));
    }
  }

  MLP.Editor = {
    init,
    applySettings,
    getValue,
    setValue,
    focus,
    getElement,
    onInput,
    onScroll,
    onCursorChange,
    replaceRange,
    wrapSelection,
    prefixSelectedLines,
    insertBlock,
    refreshLayout: () => {
      updateHighlight();
      updateLineNumbers();
    }
  };
})((window.MLP = window.MLP || {}));
