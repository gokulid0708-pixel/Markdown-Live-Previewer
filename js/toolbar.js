/**
 * toolbar.js — Cursor-aware Markdown formatting actions
 * Namespace: window.MLP.Toolbar
 */
(function (MLP) {
  'use strict';

  const { Editor } = MLP;

  function applyHeading(level) {
    const hashes = '#'.repeat(level) + ' ';
    const ta = Editor.getElement();
    const value = ta.value;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const nextBreak = value.indexOf('\n', end);
    const lineEnd = nextBreak === -1 ? value.length : nextBreak;
    const currentLine = value.slice(lineStart, lineEnd);

    // Replace existing heading prefix cleanly instead of stacking ## #
    const stripped = currentLine.replace(/^#{1,6}\s+/, '');
    const text = stripped || `Heading ${level}`;
    const replacement = hashes + text;

    Editor.replaceRange(
      lineStart,
      lineEnd,
      replacement,
      lineStart + hashes.length,
      lineStart + replacement.length
    );
  }

  function insertLink() {
    const ta = Editor.getElement();
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);

    const label = selected || 'link text';
    const url = 'https://example.com';
    const replacement = `[${label}](${url})`;
    const urlStart = start + label.length + 3;
    const urlEnd = urlStart + url.length;

    Editor.replaceRange(start, end, replacement, urlStart, urlEnd);
  }

  function insertImage() {
    const ta = Editor.getElement();
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);

    const alt = selected || 'image description';
    const src = 'https://example.com/image.png';
    const replacement = `![${alt}](${src})`;
    const srcStart = start + alt.length + 4;
    const srcEnd = srcStart + src.length;

    Editor.replaceRange(start, end, replacement, srcStart, srcEnd);
  }

  function insertCodeBlock() {
    const ta = Editor.getElement();
    const selected = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    const code = selected || '// Write your code here';
    const lang = 'javascript';
    const block = `\`\`\`${lang}\n${code}\n\`\`\``;
    const codeStart = lang.length + 4;
    Editor.insertBlock(block, codeStart, codeStart + code.length);
  }

  function insertTable() {
    const table = [
      '| Column 1 | Column 2 | Column 3 |',
      '| :--- | :---: | ---: |',
      '| Item A | Details | 100 |',
      '| Item B | Details | 200 |'
    ].join('\n');
    Editor.insertBlock(table, 2, 10);
  }

  const ACTIONS = {
    h1: () => applyHeading(1),
    h2: () => applyHeading(2),
    h3: () => applyHeading(3),
    h4: () => applyHeading(4),
    h5: () => applyHeading(5),
    h6: () => applyHeading(6),
    bold: () => Editor.wrapSelection('**', '**', 'bold text'),
    italic: () => Editor.wrapSelection('*', '*', 'italic text'),
    strikethrough: () => Editor.wrapSelection('~~', '~~', 'strikethrough text'),
    code: () => Editor.wrapSelection('`', '`', 'code'),
    codeblock: insertCodeBlock,
    link: insertLink,
    image: insertImage,
    ul: () => Editor.prefixSelectedLines(() => '- ', 'List item'),
    ol: () => Editor.prefixSelectedLines((i) => `${i + 1}. `, 'List item'),
    task: () => Editor.prefixSelectedLines(() => '- [ ] ', 'Task item'),
    quote: () => Editor.prefixSelectedLines(() => '> ', 'Quoted text'),
    table: insertTable,
    hr: () => Editor.insertBlock('---')
  };

  function run(actionName) {
    const handler = ACTIONS[actionName];
    if (handler) {
      handler();
    }
  }

  function init(closeDropdownsFn) {
    const toolbar = document.getElementById('formatting-toolbar');
    if (!toolbar) return;

    toolbar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-format]');
      if (!btn) return;
      const action = btn.getAttribute('data-format');
      if (closeDropdownsFn) closeDropdownsFn();
      run(action);
    });
  }

  MLP.Toolbar = {
    init,
    run
  };
})((window.MLP = window.MLP || {}));
