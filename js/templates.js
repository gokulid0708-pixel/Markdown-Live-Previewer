/**
 * templates.js — Ready-to-use Markdown starter templates & sample showcase document
 * Namespace: window.MLP.Templates
 */
(function (MLP) {
  'use strict';

  const TEMPLATES = {
    'basic-notes': {
      name: 'basic-notes.md',
      title: 'Basic Notes',
      content: `# Study Notes — Topic Title

**Date:** ${new Date().toISOString().slice(0, 10)}
**Subject:** Computer Science
**Reference:** Lecture / Textbook Chapter

---

## Key Concepts

- **Core Idea 1:** Summarize the main definition in your own words.
- **Core Idea 2:** Note how it connects to previously learned material.
- **Core Idea 3:** Record any formulas, rules, or syntax highlights.

## Detailed Notes

### Section A

Write clear, concise explanations here. Use *italics* for emphasis and \`inline code\` for technical terms.

> Important takeaway: Review this concept before the next lab session.

### Quick Comparison

| Concept | Advantage | Limitation |
| :--- | :--- | :--- |
| Option A | Simple and fast | Less flexible |
| Option B | Feature-rich | Slightly complex |

## Questions to Follow Up

- [ ] Practice two examples from the exercise set
- [ ] Re-read summary table
- [ ] Clarify doubts with trainer
`
    },

    'project-docs': {
      name: 'project-documentation.md',
      title: 'Project Documentation',
      content: `# Markdown Live Previewer — Project Documentation

## 1. Overview

**Markdown Live Previewer** is a browser-based documentation editor developed using **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** with **Marked.js** and **DOMPurify**.

| Field | Details |
| :--- | :--- |
| Student | GOKUL M |
| Register Number | 25BCS112 |
| College | KG College of Arts and Science |
| Trainer In-charge | Mr. Moses |
| Project Type | Individual JavaScript Capstone Project |

## 2. Architecture

The application follows a modular client-side architecture with zero backend dependencies:

1. **Editor Module (\`editor.js\`):** Handles text input, line numbers, syntax highlighting, and cursor manipulation.
2. **Markdown Engine (\`markdown.js\`):** Converts Markdown to HTML with Marked.js and sanitizes output via DOMPurify.
3. **Preview Module (\`preview.js\`):** Renders live HTML, manages reading width, fullscreen mode, and scroll sync.
4. **Storage Module (\`storage.js\`):** Persists documents and preferences using browser LocalStorage.
5. **File Manager (\`file-manager.js\`):** Supports import, download, HTML export, printing, and clipboard actions.

## 3. Running Locally

\`\`\`bash
# Option 1: Open directly in Chrome / Edge
start index.html

# Option 2: Use VS Code Live Server extension
# Right-click index.html -> "Open with Live Server"
\`\`\`

## 4. Security Practices

- All generated HTML is sanitized with **DOMPurify** before insertion.
- Dangerous protocols (\`javascript:\`, \`vbscript:\`, \`file:\`) are stripped.
- External links automatically include \`rel="noopener noreferrer nofollow"\`.
- Scripts, iframes, and inline event handlers are strictly forbidden.
`
    },

    readme: {
      name: 'README.md',
      title: 'README File',
      content: `# Project Name

A clear, one-sentence summary describing what your project does and who it helps.

---

## Features

- Instant browser-based workflow with zero backend required
- Clean, responsive interface for desktop, tablet, and mobile
- Dark and Light mode support with saved preferences
- Safe, sanitized output rendering

## Tech Stack

- **Structure:** HTML5
- **Styling:** CSS3 (Custom Properties, Flexbox, Grid)
- **Logic:** Vanilla JavaScript (ES6+)
- **Libraries:** Marked.js, DOMPurify

## Getting Started

1. Clone or download this repository.
2. Open the folder in **Visual Studio Code**.
3. Open \`index.html\` directly in a modern browser, or launch it with **Live Server**.

\`\`\`text
project-folder/
├── index.html
├── css/
├── js/
├── assets/
└── README.md
\`\`\`

## Usage

\`\`\`javascript
// Example snippet
function greet(name) {
  return \`Hello, \${name}! Welcome to the project.\`;
}

console.log(greet('Developer'));
\`\`\`

## Author

- **Name:** GOKUL M (25BCS112)
- **Institution:** KG College of Arts and Science
- **License:** MIT License
`
    },

    'meeting-notes': {
      name: 'meeting-notes.md',
      title: 'Meeting Notes',
      content: `# Project Review Meeting Notes

**Date:** ${new Date().toISOString().slice(0, 10)}
**Location:** Computer Science Lab / Online
**Attendees:** Gokul M, Mr. Moses

---

## Agenda

1. Review current project progress
2. Demonstrate completed modules
3. Discuss testing results and UI feedback
4. Finalize next milestones

## Discussion Summary

### Progress Completed

- Implemented split-screen Markdown editor and live preview
- Integrated Marked.js parser with DOMPurify sanitization
- Added LocalStorage auto-save, themes, and document statistics

### Feedback & Decisions

> Ensure the mobile tabbed layout and print stylesheet work cleanly without horizontal overflow.

- Keep all vendor libraries bundled locally for offline demo reliability.
- Verify unsafe HTML inputs (e.g., \`<script>\` tags) are neutralized safely.

## Action Items

- [x] Finalize formatting toolbar shortcuts
- [x] Verify keyboard shortcut support
- [ ] Run end-to-end test checklist across browsers
- [ ] Prepare final capstone project documentation report
`
    },

    'daily-journal': {
      name: 'daily-journal.md',
      title: 'Daily Journal',
      content: `# Daily Developer Journal

**Date:** ${new Date().toISOString().slice(0, 10)}
**Mood:** Focused & Productive

---

## Top 3 Goals Today

1. Complete planned coding tasks with clean, modular code
2. Test edge cases and fix any layout or logic issues
3. Document key learnings and next steps

## What I Built & Learned

Today I worked on refining my JavaScript capstone project. One thing that clicked clearly was how **DOMPurify** protects client-side apps from XSS attacks by stripping unsafe tags and attributes before touching the live DOM.

\`\`\`javascript
// Safe rendering pattern
const cleanFragment = DOMPurify.sanitize(rawHtml, {
  RETURN_DOM_FRAGMENT: true
});
\`\`\`

## Wins & Challenges

- **Win:** Synchronized scrolling between editor and preview feels smooth.
- **Challenge:** Matching exact caret position and scroll height for syntax highlighting overlays.

## Tomorrow's Plan

- [ ] Review remaining documentation chapters
- [ ] Capture clean Light and Dark mode screenshots
- [ ] Do a final walkthrough before submission
`
    },

    'task-checklist': {
      name: 'task-checklist.md',
      title: 'Task Checklist',
      content: `# Capstone Project Task Checklist

Track progress across every development phase.

---

## Phase 1 — Planning & Design

- [x] Define project requirements and strict tech stack
- [x] Plan modular folder structure
- [x] Design Light & Dark mode color palettes

## Phase 2 — Core Implementation

- [x] Build top navbar, split workspace, and status bar
- [x] Integrate Marked.js and DOMPurify safely
- [x] Implement live preview with empty state
- [x] Add cursor-aware formatting toolbar
- [x] Add line numbers and optional syntax highlighting

## Phase 3 — Advanced Features

- [x] LocalStorage auto-save with honest status states
- [x] Open \`.md\`, download \`.md\`, export \`.html\`, and Print Preview
- [x] Word, character, line count, and reading time statistics
- [x] Keyboard shortcuts (\`Ctrl+B\`, \`Ctrl+I\`, \`Ctrl+K\`, \`Ctrl+S\`, \`Ctrl+O\`, \`Ctrl+N\`)
- [x] Ready-to-use Markdown templates

## Phase 4 — Testing & Delivery

- [ ] Test all 20 verification test cases
- [ ] Check mobile tab navigation and responsive widths
- [ ] Prepare final 32-page capstone report documentation
- [ ] Final demonstration rehearsal

> Tip: Edit \`[ ]\` to \`[x]\` to mark items complete in the live preview!
`
    },

    sample: {
      name: 'welcome.md',
      title: 'Sample Showcase Document',
      content: `# Welcome to Markdown Live Previewer

Write **Markdown** on the left and watch clean, sanitized **HTML** render *instantly* on the right — built purely with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)**.

> **Capstone Project:** GOKUL M (\`25BCS112\`) • KG College of Arts and Science • Trainer: Mr. Moses

![Minimal Developer Workspace](assets/sample-workspace.jpg)
*Open-source workspace photo by Norbert Levajsics (CC0 Public Domain via Wikimedia Commons) — rendered locally offline.*

---

## Typography & Inline Formatting

You can combine **bold text**, *italic text*, ***bold italic***, ~~strikethrough~~, \`inline code\`, and escaped characters like \\*literal asterisks\\* or \\# literal hashes.

Visit the [Marked.js documentation](https://marked.js.org/) or [DOMPurify on GitHub](https://github.com/cure53/DOMPurify) — external links automatically open safely in a new tab.

## Lists & Task Checklists

### Key Highlights
- Real-time preview with **zero page refreshes**
- Local **auto-save** with browser refresh recovery
- **Light & Dark Mode** with smooth transitions
- **Synchronized scrolling** and draggable split pane

### Quick Start Steps
1. Use the **formatting toolbar** or shortcuts like \`Ctrl+B\`, \`Ctrl+I\`, and \`Ctrl+K\`.
2. Click **Templates** above to load ready-made documents.
3. Click **Export** to download \`.md\`, export styled \`.html\`, or print.

### Task List Example
- [x] Parse Markdown with Marked.js (GFM enabled)
- [x] Sanitize HTML output with DOMPurify
- [x] Support responsive mobile Editor / Preview tabs
- [ ] Write your own document here!

## Code Block Example

\`\`\`javascript
// Safe Markdown rendering pipeline
function renderMarkdown(source) {
  const rawHtml = marked.parse(source, { gfm: true, breaks: true });
  return DOMPurify.sanitize(rawHtml, { USE_PROFILES: { html: true } });
}

console.log('Markdown Live Previewer is ready!');
\`\`\`

## Styled Table

| Feature | Shortcut | Technology |
| :--- | :---: | ---: |
| Bold Selection | \`Ctrl + B\` | Cursor API |
| Italic Selection | \`Ctrl + I\` | Cursor API |
| Insert Link | \`Ctrl + K\` | Cursor API |
| Save to Browser | \`Ctrl + S\` | LocalStorage |
| Open \`.md\` File | \`Ctrl + O\` | File API |
| New Document | \`Ctrl + N\` | State Manager |

## Heading Hierarchy Preview

### H3 — Section Heading
#### H4 — Subsection Heading
##### H5 — Minor Heading
###### H6 — Caption Heading

---

*Tip: Clear this document via **Export → Clear Document…** or start editing right away!*
`
    }
  };

  function get(key) {
    return TEMPLATES[key] || null;
  }

  function list() {
    return Object.entries(TEMPLATES).map(([key, tpl]) => ({
      key,
      name: tpl.name,
      title: tpl.title
    }));
  }

  MLP.Templates = {
    get,
    list
  };
})((window.MLP = window.MLP || {}));
