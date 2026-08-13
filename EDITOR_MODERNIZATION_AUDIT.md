# Editor Modernization Audit and Preservation Checklist

## Existing system inventory

- Editor engine: Jodit 4.2.47, initialized by the public `RichDocEditorPlugin.create(config)` API.
- Core formatting: undo, redo, bold, italic, underline, strike, superscript, subscript, font family, font size, text/background brush, unordered/ordered lists, outdent, indent, alignment, tables, links, horizontal rule, clear formatting, and full screen.
- File and document workflows: DOCX import (including inline images), legacy DOC rejection guidance, HTML import, HTML export, text export, image upload, browser printing, PDF generation, draft restore, and clear.
- Document processing: HTML normalization, PDF layout preparation, A4 guides, portrait/landscape, preset/custom margins, headers, and footers.
- AI workflows: rewrite, summarize, and grammar correction, using selected text when available and the full document otherwise.
- Persistence: synchronous localStorage draft and layout settings; automatic restoration on startup; no database-backed document repository.
- Metrics: live word and character counts.
- Backend APIs (unchanged): `POST /api/v1/documents/normalize`, `/layout`, `/pdf`, and `/ai/assist`.
- Backend validation (unchanged): Jakarta request validation and centralized validation/PDF error responses.
- Backend dependencies: Spring Boot Web/Validation, jsoup, OpenHTMLToPDF/PDFBox, and optional external AI providers. No application database dependency exists.
- Permissions: no application-level authorization model exists in this repository; CORS currently permits all origins.
- Public bridge methods (preserved): `getHtml`, `getText`, `setHtml`, `clear`, `exportHtml`, `restoreDraft`, `normalize`, `aiAssist`, `generatePdf`, and `destroy`.
- Keyboard behavior: Jodit-native editing shortcuts and full keyboard access to native controls.

## Feature preservation checklist

- [x] Existing Jodit engine retained.
- [x] Every configured Jodit toolbar control retained in expanded mode.
- [x] Existing plugin configuration selectors and defaults retained.
- [x] Existing bridge methods retained without signature changes.
- [x] Existing Spring Boot endpoints, DTOs, validation, and response contracts unchanged.
- [x] DOCX/HTML/image import workflows retained.
- [x] HTML/text/PDF export and printing retained.
- [x] AI actions retained.
- [x] Margin, orientation, A4 guide, header, and footer workflows retained.
- [x] Draft restore, automatic recovery, and clear retained.
- [x] Word/character metrics retained.
- [x] Existing HTML/data compatibility retained.
- [x] Previously implemented but absent HTML import/export, text export, and normalization buttons restored to the page.

## Baseline findings

Before enhancement, every Jodit change synchronously read the full serialized HTML multiple times, created a detached DOM tree for metrics, updated the payload/callback, and wrote the full document to localStorage. This places document-size-dependent work directly on the typing path. The repository has no frontend build/bundle, no database, no backend save endpoint, and therefore no safe basis for claiming server autosave, version history, comments, or database-query improvements.

## Implemented incremental enhancements

- Added brand-derived editor design tokens and consistent interaction states.
- Added persisted compact/expanded toolbar modes; expanded remains the complete mode.
- Added contextual selection formatting that delegates to the same command function as the command palette.
- Added an accessible command palette with heading, table, image, link, list, page break, bold, and italic commands; `Ctrl/Cmd+/` opens it.
- Added collapsible document outline navigation for headings.
- Added focus mode with immediate Escape restoration.
- Added a lightweight status bar with metrics, save state, offline state, and keyboard hints.
- Debounced payload synchronization (80 ms), metrics (140 ms), outline work (500 ms), and draft persistence (700 ms).
- Replaced metrics-time detached DOM parsing with the live editor's `textContent` where available.
- Added IndexedDB recovery copies while retaining the original localStorage key and restore behavior.
- Added minimal performance telemetry through `getPerformanceStats()` without changing existing bridge methods.

## Deferred by architecture or risk

- Server autosave, version history, comments, review, and restore need document identity, persistence, authorization, and API contracts that do not exist in this repository. Adding them speculatively would create new business logic and security/data-migration risk.
- Image URL storage needs an attachment API/object store; Base64 behavior remains for compatibility.
- Worker-based sanitization/paste cleanup needs behavioral fixtures for Word, Excel, and Google Docs before it can safely replace Jodit's current paste path.
- Table merge/split and image-resize extensions need browser regression coverage against the pinned Jodit release.
- Virtualization was not introduced because it risks selection, browser find, printing, and copy/paste semantics.

## Before vs After

| Existing Component | Current Issue | UI Improvement | Performance Improvement | New Addition | Existing Feature Preserved? | Regression Risk |
|---|---|---|---|---|---|---|
| Jodit toolbar | Dense and visually separate from document controls | Enterprise command bar, consistent states, compact/expanded choice | Compact mode limits secondary chrome only | Persisted toolbar mode | Yes; expanded exposes all controls | Low |
| Editor change pipeline | Full synchronous serialization, DOM parsing, and storage per change | Clear save state | Staggered debounce and live text metrics | Performance counters | Yes | Low–medium |
| Draft persistence | localStorage only; synchronous hot-path writes | Saving/saved/offline feedback | Deduplicated delayed writes | IndexedDB recovery copy | Yes; same key and restore API | Low |
| Formatting commands | Toolbar-only discovery | Context toolbar and searchable palette | One shared command dispatcher | `Ctrl/Cmd+/` access | Yes | Low–medium |
| Long-document navigation | No outline | Collapsible heading hierarchy | Outline rebuild deferred 500 ms | Click-to-heading navigation | Yes | Low |
| Editor workspace | Surrounding chrome always visible | Focus mode and responsive command bar | Less visible chrome in focus mode | Escape restoration | Yes | Low |
| Status/metrics | Embedded in a crowded controls row | Dedicated lightweight status bar | Metrics updates deferred 140 ms | Connectivity and save status | Yes | Low |
| HTML/normalization workflows | Implemented but buttons absent in markup | Access points restored | No change | Visible import/export/normalize controls | Yes | Low |
| Spring Boot APIs | Processing-only API surface | No contract changes | No unmeasured claims | None | Yes, fully backward compatible | None |

