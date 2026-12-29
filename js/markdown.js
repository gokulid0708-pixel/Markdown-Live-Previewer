/**
 * markdown.js — Marked.js parsing, DOMPurify sanitization & secure HTML export
 * Namespace: window.MLP.Markdown
 */
(function (MLP) {
  'use strict';

  const { Utils } = MLP;

  let parser = null;

  function ensureParser() {
    if (parser) return parser;
    if (typeof window.marked === 'undefined') {
      throw new Error('Marked.js library failed to load.');
    }
    if (typeof window.marked.Marked === 'function') {
      parser = new window.marked.Marked({
        gfm: true,
        breaks: true,
        pedantic: false
      });
    } else {
      window.marked.setOptions({
        gfm: true,
        breaks: true,
        pedantic: false
      });
      parser = window.marked;
    }
    return parser;
  }

  const PURIFY_CONFIG = {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      'script', 'style', 'iframe', 'object', 'embed',
      'form', 'textarea', 'select', 'option', 'button',
      'meta', 'link', 'base', 'svg', 'math'
    ],
    FORBID_ATTR: [
      'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus',
      'onblur', 'onchange', 'onsubmit', 'style', 'formaction'
    ],
    ALLOWED_URI_REGEXP: /^(?:(?:(?:https?|mailto):|#|\/|\.\.?\/|data:image\/(?:png|jpe?g|gif|webp|bmp);base64,)|(?![a-z][a-z0-9+.-]*:))/i,
    ADD_ATTR: ['target', 'rel', 'checked', 'disabled', 'type']
  };

  /**
   * Parse Markdown and return a sanitized DOM DocumentFragment.
   * Performs extra link/image validation and wraps code blocks & tables cleanly.
   */
  function renderToFragment(markdownText) {
    const source = String(markdownText ?? '');
    if (!source.trim()) {
      return document.createDocumentFragment();
    }

    const md = ensureParser();
    const rawHtml = md.parse(source);

    if (typeof window.DOMPurify === 'undefined') {
      throw new Error('DOMPurify library failed to load.');
    }

    const fragment = window.DOMPurify.sanitize(rawHtml, {
      ...PURIFY_CONFIG,
      RETURN_DOM_FRAGMENT: true
    });

    enhanceFragment(fragment);
    return fragment;
  }

  /**
   * Post-process sanitized fragment for security attributes and UI polish.
   */
  function enhanceFragment(fragment) {
    // 1. Validate & secure all hyperlinks
    fragment.querySelectorAll('a').forEach((link) => {
      const href = link.getAttribute('href') || '';
      if (!Utils.isSafeUrl(href, { allowDataImage: false })) {
        link.removeAttribute('href');
        return;
      }
      const trimmed = href.trim();
      if (trimmed.startsWith('#')) {
        link.removeAttribute('target');
        link.removeAttribute('rel');
      } else {
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer nofollow');
      }
    });

    // 2. Validate images & enable lazy loading
    fragment.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src') || '';
      if (!Utils.isSafeUrl(src, { allowDataImage: true })) {
        const notice = document.createElement('span');
        notice.textContent = '[Blocked unsafe image URL]';
        img.replaceWith(notice);
        return;
      }
      img.setAttribute('loading', 'lazy');
      img.setAttribute('decoding', 'async');
      img.setAttribute('referrerpolicy', 'no-referrer');
      if (!img.hasAttribute('alt')) {
        img.setAttribute('alt', 'Embedded image');
      }
    });

    // 3. Sanitize checkbox inputs inside task lists
    fragment.querySelectorAll('input').forEach((input) => {
      if ((input.getAttribute('type') || '').toLowerCase() !== 'checkbox') {
        input.remove();
        return;
      }
      input.setAttribute('disabled', '');
      const li = input.parentElement;
      if (li && li.tagName === 'LI') {
        li.classList.add('task-list-item');
      }
    });

    // 4. Wrap fenced code blocks with header bar + Copy button + safe syntax highlight
    fragment.querySelectorAll('pre').forEach((pre) => {
      const code = pre.querySelector('code');
      const classAttr = code ? (code.getAttribute('class') || '') : '';
      const langMatch = classAttr.match(/language-([a-zA-Z0-9_+#.-]+)/);
      const langLabel = langMatch ? langMatch[1] : 'text';

      if (code && langMatch) {
        highlightCodeElement(code, langLabel.toLowerCase());
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'code-block-wrapper';

      const header = document.createElement('div');
      header.className = 'code-block-header';

      const langSpan = document.createElement('span');
      langSpan.className = 'code-lang';
      langSpan.textContent = langLabel;

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'copy-code-btn';
      copyBtn.setAttribute('aria-label', `Copy ${langLabel} code`);
      copyBtn.textContent = 'Copy';

      header.appendChild(langSpan);
      header.appendChild(copyBtn);

      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(header);
      wrapper.appendChild(pre);
    });

    // 5. Wrap tables in horizontal scroll container
    fragment.querySelectorAll('table').forEach((table) => {
      const scrollWrap = document.createElement('div');
      scrollWrap.className = 'table-scroll';
      table.parentNode.insertBefore(scrollWrap, table);
      scrollWrap.appendChild(table);
    });
  }

  /**
   * Lightweight, XSS-safe code syntax highlighter built strictly with DOM Text nodes.
   * Never uses innerHTML.
   */
  function highlightCodeElement(codeEl, lang) {
    const supported = new Set([
      'js', 'javascript', 'ts', 'typescript', 'json',
      'py', 'python', 'css', 'scss', 'html', 'xml',
      'bash', 'sh', 'shell', 'sql', 'c', 'cpp', 'java'
    ]);
    if (!supported.has(lang)) return;

    const source = codeEl.textContent || '';
    if (source.length > 15000) return;

    let pattern;
    if (lang === 'html' || lang === 'xml') {
      pattern = /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][\w-]*|\/?>)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
    } else if (lang === 'py' || lang === 'python' || lang === 'bash' || lang === 'sh' || lang === 'shell') {
      pattern = /(#[^\n]*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(def|class|return|import|from|as|if|elif|else|for|while|in|try|except|finally|with|True|False|None|and|or|not|pass|break|continue|async|await|echo|cd|ls|export|fi|then|done)\b|\b(\d+(?:\.\d+)?)\b/g;
    } else if (lang === 'sql') {
      pattern = /(--[^\n]*)|('(?:[^'\\]|\\.)*')|\b(SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|JOIN|LEFT|RIGHT|INNER|ON|AND|OR|NOT|NULL|ORDER|BY|GROUP|LIMIT|AS|DISTINCT|COUNT)\b|\b(\d+(?:\.\d+)?)\b/gi;
    } else {
      pattern = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|try|catch|finally|throw|class|extends|import|export|default|async|await|true|false|null|undefined|typeof|instanceof|this|of|in)\b|\b(\d+(?:\.\d+)?)\b|\b([a-zA-Z_$][\w$]*)(?=\s*\()/g;
    }

    const frag = document.createDocumentFragment();
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(source)) !== null) {
      if (match.index > lastIndex) {
        frag.appendChild(document.createTextNode(source.slice(lastIndex, match.index)));
      }
      const span = document.createElement('span');
      if (lang === 'html' || lang === 'xml') {
        span.className = match[1] ? 'tok-comment' : (match[2] ? 'tok-tag' : 'tok-string');
      } else if (match[1]) {
        span.className = 'tok-comment';
      } else if (match[2]) {
        span.className = 'tok-string';
      } else if (match[3]) {
        span.className = 'tok-keyword';
      } else if (match[4]) {
        span.className = 'tok-number';
      } else if (match[5]) {
        span.className = 'tok-func';
      }
      span.textContent = match[0];
      frag.appendChild(span);
      lastIndex = pattern.lastIndex;
      if (match.index === pattern.lastIndex) pattern.lastIndex++;
    }

    if (lastIndex < source.length) {
      frag.appendChild(document.createTextNode(source.slice(lastIndex)));
    }

    codeEl.textContent = '';
    codeEl.appendChild(frag);
  }

  /**
   * Parse Markdown and return sanitized HTML string (for Copy HTML / Export).
   */
  function renderToCleanHtml(markdownText) {
    const source = String(markdownText ?? '');
    if (!source.trim()) return '';
    const md = ensureParser();
    const rawHtml = md.parse(source);
    return window.DOMPurify.sanitize(rawHtml, PURIFY_CONFIG);
  }

  /**
   * Build a self-contained, styled HTML document string ready for download.
   */
  function buildStandaloneHtml(title, markdownText, theme = 'light') {
    const safeTitle = Utils.escapeHtml(title || 'Markdown Document');
    const bodyHtml = renderToCleanHtml(markdownText);
    const isDark = theme === 'dark';

    const bg = isDark ? '#0f172a' : '#ffffff';
    const text = isDark ? '#e8eef7' : '#0f172a';
    const muted = isDark ? '#94a3b8' : '#475569';
    const border = isDark ? '#27364f' : '#e2e8f0';
    const accent = isDark ? '#60a5fa' : '#2563eb';
    const codeBg = isDark ? '#070d18' : '#f1f5f9';
    const codeText = isDark ? '#e2e8f0' : '#0f172a';
    const inlineBg = isDark ? '#1e293b' : '#f1f5f9';
    const inlineText = isDark ? '#fda4af' : '#b91c1c';
    const quoteBg = isDark ? 'rgba(59,130,246,0.12)' : '#eff6ff';
    const tableStripe = isDark ? '#162033' : '#f8fafc';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 24px 72px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
      font-size: 16px;
      line-height: 1.72;
      background: ${bg};
      color: ${text};
    }
    main { max-width: 820px; margin: 0 auto; }
    h1, h2, h3, h4, h5, h6 { margin-top: 1.5em; margin-bottom: 0.6em; line-height: 1.28; }
    h1 { font-size: 2em; padding-bottom: 0.3em; border-bottom: 2px solid ${border}; }
    h2 { font-size: 1.5em; padding-bottom: 0.25em; border-bottom: 1px solid ${border}; }
    a { color: ${accent}; }
    blockquote {
      margin: 1.2em 0; padding: 0.7em 1.15em;
      border-left: 4px solid ${accent}; background: ${quoteBg};
      color: ${muted}; border-radius: 0 6px 6px 0;
    }
    code {
      font-family: "Cascadia Code", "JetBrains Mono", Consolas, monospace;
      font-size: 0.88em; padding: 0.16em 0.42em; border-radius: 4px;
      background: ${inlineBg}; color: ${inlineText};
    }
    pre {
      padding: 16px; border-radius: 8px; overflow-x: auto;
      background: ${codeBg}; color: ${codeText}; border: 1px solid ${border};
    }
    pre code { background: transparent; color: inherit; padding: 0; }
    table { width: 100%; border-collapse: collapse; margin: 1.25em 0; }
    th, td { padding: 10px 14px; border: 1px solid ${border}; text-align: left; }
    thead th { background: ${tableStripe}; }
    tbody tr:nth-child(even) { background: ${tableStripe}; }
    img { max-width: 100%; height: auto; border-radius: 8px; }
    hr { border: none; height: 1px; background: ${border}; margin: 2em 0; }
    ul, ol { padding-left: 1.75em; }
    input[type="checkbox"] { margin-right: 6px; }
    @media print { body { padding: 0; background: #fff; color: #000; } }
  </style>
</head>
<body>
  <main>
${bodyHtml}
  </main>
</body>
</html>
`;
  }

  MLP.Markdown = {
    renderToFragment,
    renderToCleanHtml,
    buildStandaloneHtml
  };
})((window.MLP = window.MLP || {}));
