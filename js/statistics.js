/**
 * statistics.js — Real-time document metrics & reading time estimation
 * Namespace: window.MLP.Stats
 */
(function (MLP) {
  'use strict';

  const WORDS_PER_MINUTE = 200;

  let els = null;

  function cacheElements() {
    if (els) return els;
    els = {
      words: document.getElementById('stat-words'),
      chars: document.getElementById('stat-chars'),
      charsNoSpaces: document.getElementById('stat-chars-no-spaces'),
      lines: document.getElementById('stat-lines'),
      readingTime: document.getElementById('stat-reading-time')
    };
    return els;
  }

  function calculate(text) {
    const content = String(text ?? '');
    const chars = content.length;
    const charsNoSpaces = content.replace(/\s+/g, '').length;
    const lines = content.length === 0 ? 1 : content.split('\n').length;

    const trimmed = content.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;

    let readingTime = '< 1 min read';
    if (words > 0) {
      const minutes = words / WORDS_PER_MINUTE;
      if (minutes < 1) {
        readingTime = '< 1 min read';
      } else {
        const rounded = Math.ceil(minutes);
        readingTime = `${rounded} min read`;
      }
    }

    return { words, chars, charsNoSpaces, lines, readingTime };
  }

  function update(text) {
    const dom = cacheElements();
    const stats = calculate(text);
    if (dom.words) dom.words.textContent = stats.words.toLocaleString();
    if (dom.chars) dom.chars.textContent = stats.chars.toLocaleString();
    if (dom.charsNoSpaces) dom.charsNoSpaces.textContent = stats.charsNoSpaces.toLocaleString();
    if (dom.lines) dom.lines.textContent = stats.lines.toLocaleString();
    if (dom.readingTime) dom.readingTime.textContent = stats.readingTime;
    return stats;
  }

  MLP.Stats = {
    calculate,
    update
  };
})((window.MLP = window.MLP || {}));
