<div align="center">

<img src="assets/logo.svg" alt="Markdown Live Previewer Logo" width="76" height="76">

# Markdown Live Previewer

**A fast, secure, offline-ready browser Markdown editor with real-time sanitized HTML preview.**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript ES6+](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Marked.js v15.0.7](https://img.shields.io/badge/Marked.js-v15.0.7-222222?style=flat-square)](https://marked.js.org/)
[![DOMPurify v3.2.4](https://img.shields.io/badge/DOMPurify-v3.2.4-2563EB?style=flat-square)](https://github.com/cure53/DOMPurify)
[![Offline Ready](https://img.shields.io/badge/Offline-100%25%20Ready-16A34A?style=flat-square)](#quick-start)

*Individual JavaScript Capstone Project — **GOKUL M** (`25BCS112`), KG College of Arts and Science*  
*Trainer In-charge: **Mr. Moses***

[Quick Start](#quick-start) &nbsp;•&nbsp; [Screenshots](#screenshots) &nbsp;•&nbsp; [Features](#features) &nbsp;•&nbsp; [Keyboard Shortcuts](#keyboard-shortcuts) &nbsp;•&nbsp; [Architecture](#architecture) &nbsp;•&nbsp; [Documentation](docs/DOCUMENTATION.md)

</div>

---

## Overview

**Markdown Live Previewer** is a clean, developer-focused documentation editor built strictly with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** — zero frontend frameworks, zero build steps, and zero backend dependencies. Both **Marked.js** and **DOMPurify** are bundled locally under `js/vendor/`, so the app opens and runs completely offline via double-click (`file://`) or VS Code Live Server.

---

## Screenshots

### Desktop Split View — Light Mode
![Markdown Live Previewer — Desktop Light Mode](docs/screenshots/01-desktop-light.png)

### Desktop Split View — Dark Mode
![Markdown Live Previewer — Desktop Dark Mode](docs/screenshots/02-desktop-dark.png)

### Mobile Responsive Layout (`Editor` / `Preview` Tabs)
<p align="center">
  <img src="docs/screenshots/07-mobile-editor.png" alt="Markdown Live Previewer — Mobile View" width="320">
</p>

> *Showcase image rendered inside the default `welcome.md` document: [Laptop on a neat desk](https://commons.wikimedia.org/wiki/File:Laptop_on_a_neat_desk_(Unsplash).jpg) by **Norbert Levajsics** (CC0 Public Domain via Wikimedia Commons).*

---

## Features

| Category | Capabilities |
| :--- | :--- |
| **Live Editor** | Split-screen editing, wrap-aware synchronized line numbers, subtle syntax highlighting (auto-disabled > 40,000 chars), `Tab` / `Shift+Tab` indent/outdent, live cursor position (`Ln X, Col Y`) |
| **Rich Preview** | Instant CommonMark + GFM rendering, headings `H1`–`H6`, bold, italic, strikethrough, inline code, tables with scroll wrapper, blockquotes, task lists, horizontal rules, images, safe external links, empty-state helper |
| **Code Blocks** | Language badge header, one-click **Copy** button, and XSS-safe DOM-based syntax coloring (JS/TS/JSON, Python, Bash, SQL, HTML/XML, CSS, C/C++/Java) |
| **Outline Drawer** | Auto-generated **Table of Contents** drawer inside Preview listing `H1`–`H6` headings with click-to-scroll navigation |
| **Formatting Toolbar** | 19 cursor-aware actions preserving selected text and undo history (Headings `H1`–`H6`, Bold, Italic, Strike, Link, Image, Bullet/Numbered/Task Lists, Blockquote, Inline Code, Code Block, Table, HR) |
| **Documents & Export** | New, Open `.md`/`.txt` (File API + drag-and-drop), Save to browser, Rename, Clear with confirmation, Download `.md`, Export styled standalone `.html`, Print Preview (`@media print`), Copy Markdown, Copy HTML |
| **Starter Templates** | 6 ready-to-use templates (**Basic Notes**, **Project Documentation**, **README File**, **Meeting Notes**, **Daily Journal**, **Task Checklist**) + Showcase Sample Document |
| **Auto-Save & Themes** | `localStorage` persistence for document, metadata, settings, and theme with honest `Saved` / `Unsaved` / `Saving…` / `Save error` states; smooth Light & Dark Mode with OS fallback |
| **Layout & UX** | Draggable split resizer (25%–75%, double-click to reset), Editor / Split / Preview switcher, reading width presets (`Narrow` / `Normal` / `Full`), bidirectional scroll sync, Fullscreen Preview, Settings modal, Toasts & Confirm dialogs |
| **Statistics** | Real-time word count, total characters, characters excluding spaces, line count, reading time (200 WPM), and cursor `Ln / Col` |

---

## Security Design

All Markdown output passes through a multi-layer sanitization pipeline before touching the live DOM:

1. **Content Security Policy (CSP)** restricts scripts to local origin and disables network connections (`connect-src 'none'`).
2. **DOMPurify (`v3.2.4`)** parses raw HTML into a detached `DocumentFragment` (`RETURN_DOM_FRAGMENT: true`), stripping `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<svg>`, `<math>`, and inline event attributes (`on*`).
3. **Strict URI Allowlist** blocks `javascript:`, `vbscript:`, `file:`, and `data:text/html` while permitting safe `https:`, `mailto:`, `#anchors`, relative paths (`assets/sample-workspace.jpg`), and base64 raster images (`data:image/png|jpeg|gif|webp|bmp;base64,`).
4. **Hardened External Links & Images** automatically attach `target="_blank" rel="noopener noreferrer nofollow"` on external links and `loading="lazy" referrerpolicy="no-referrer"` on images.
5. **Safe Code Highlighting** constructs syntax token `<span>` nodes using `document.createTextNode()` only — never `innerHTML`.

---

## Keyboard Shortcuts

| Shortcut | Action | Scope |
| :--- | :--- | :--- |
| `Ctrl + B` | Bold selected text | Editor |
| `Ctrl + I` | Italicize selected text | Editor |
| `Ctrl + K` | Insert hyperlink | Editor |
| `Ctrl + S` | Save document to LocalStorage | Global |
| `Ctrl + O` | Open `.md` / `.txt` file | Global |
| `Ctrl + N` | New blank document | Global |
| `Tab` / `Shift + Tab` | Indent / outdent lines | Editor |
| `Escape` | Close dropdown, modal, outline drawer, or exit fullscreen | Global |

---

## Architecture

```mermaid
flowchart LR
    U["User Input"] --> A["app.js"]
    A --> E["editor.js"]
    A --> T["toolbar.js"]
    A --> FM["file-manager.js"]
    A --> TH["theme.js"]
    E --> ST["statistics.js"]
    E --> MD["markdown.js<br/>(Marked.js + DOMPurify)"]
    MD --> P["preview.js<br/>(Preview + Outline + Sync)"]
    FM --> LS["storage.js<br/>(LocalStorage)"]
    TH --> LS
```

### Folder Structure

```text
markdown-live-previewer/
├── index.html                  # App shell, semantic markup, modals & CSP
├── css/
│   ├── style.css               # Theme tokens, layout, editor, preview, outline & print CSS
│   └── responsive.css          # Tablet & mobile breakpoints (tabbed UI)
├── js/
│   ├── vendor/
│   │   ├── marked.min.js       # Marked.js v15.0.7 (offline bundle)
│   │   └── purify.min.js       # DOMPurify v3.2.4 (offline bundle)
│   ├── utils.js                # Escaping, URL safety, clipboard, modals & toasts
│   ├── storage.js              # LocalStorage wrapper with QuotaExceeded handling
│   ├── theme.js                # Light / Dark theme controller
│   ├── markdown.js             # Marked.js + DOMPurify + safe code highlighter + HTML export
│   ├── statistics.js           # Word, char, line & reading time metrics
│   ├── editor.js               # Gutter, syntax overlay, cursor Ln/Col & range editing
│   ├── preview.js              # Live render, outline drawer, width, sync scroll & fullscreen
│   ├── toolbar.js              # 19 cursor-aware Markdown formatting actions
│   ├── templates.js            # 6 starter templates + welcome showcase
│   ├── file-manager.js         # Open, download, export, print, rename, clear & copy
│   └── app.js                  # Application bootstrap, resizer, shortcuts & settings
├── assets/
│   ├── logo.svg                # Vector app icon
│   └── sample-workspace.jpg    # CC0 workspace photo (Norbert Levajsics, Wikimedia Commons)
├── docs/
│   ├── DOCUMENTATION.md        # Full capstone report (Chapters 1–8)
│   └── screenshots/            # Real rendered Chrome screenshots
└── README.md
```

---

## Quick Start

No `npm install`, build command, or server is required.

### Option 1 — Open Directly (Windows)
Double-click [`index.html`](index.html) to open in **Chrome**, **Edge**, or **Firefox**.

### Option 2 — Visual Studio Code (Recommended for Demo)
1. Open the project folder in **Visual Studio Code**.
2. Install the **Live Server** extension by Ritwick Dey.
3. Right-click `index.html` → **Open with Live Server**.

### Option 3 — Local Python Server
```powershell
cd "d:\Markdown Live Previewer"
python -m http.server 4173 --bind 127.0.0.1
```
Open `http://127.0.0.1:4173/` in your browser.

---

## Verification Summary

| Check | Result |
| :--- | :--- |
| JavaScript syntax (`node --check` on all 11 modules) | **PASS** (0 errors) |
| Automated Node.js suite (`DOM IDs`, `19` toolbar actions, `7` templates, assets, GFM parsing, `11` URL security vectors, filename sanitizer, stats, `localStorage` + quota error) | **22 / 22 PASS** |
| Large document stress parse (64,800 chars) | **32 ms** |
| DOMPurify URI allowlist regex check (12 vectors incl. relative photo paths) | **12 / 12 PASS** |
| Headless Chrome `file://` render (`1440×900` Light/Dark + `500×844` Mobile) | **PASS** (Exit 0, 0 JS errors, photo & layout verified visually) |

---

## Documentation & Credits

- **Capstone Project Report:** [`docs/DOCUMENTATION.md`](docs/DOCUMENTATION.md) — covers Abstract, Declaration, Certificate, TOC, Introduction, System Analysis, System Design (Mermaid diagrams), Implementation, Testing, Results, Conclusion & Future Enhancements, and References.
- **Libraries:** [Marked.js](https://marked.js.org/) (MIT) and [DOMPurify](https://github.com/cure53/DOMPurify) (Apache 2.0 / MPL 2.0).
- **Open-Source Photo:** `assets/sample-workspace.jpg` by **Norbert Levajsics** (CC0 Public Domain via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Laptop_on_a_neat_desk_(Unsplash).jpg)).

---

<div align="center">

Developed by **GOKUL M (`25BCS112`)** • **KG College of Arts and Science** • Trainer: **Mr. Moses**  
*II B.Sc. Computer Science — Individual JavaScript Capstone Project (2026)*

</div>
"# Markdown-Live-Previewer" 
