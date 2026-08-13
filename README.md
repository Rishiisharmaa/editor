# Embeddable Open-Source Editor

This project provides an embeddable formatting editor similar to your screenshot.

Stack (open source):

- Jodit editor (MIT)
- Mammoth.js for DOCX to HTML conversion

## Features

- Rich formatting toolbar (bold/italic/underline, lists, align, font family/size, table, link, full screen)
- Large multiline editing area for long content
- Paste keeps source formatting where available (Word/web rich text)
- Import DOCX files and load text + images into the editor
- Import existing HTML files
- Export as HTML and plain text
- Normalize HTML via backend API
- Generate PDF via backend API
- AI rewrite, summarize, and grammar-fix actions via backend API
- Print-ready output
- Live word and character counters
- Draft autosave and restore (local storage)
- No backend required for editor usage and DOCX import

## Embed In Your Application

This project is now plugin-ready.

### 1) Add dependencies in your page

- Jodit CSS/JS
- Mammoth browser JS
- `rich-editor-plugin.js`

### 2) Add your editor DOM

Keep your own element IDs/selectors for:

- editor textarea
- import/export buttons
- status text
- metrics text

### 3) Initialize the plugin

```html
<script>
	const editorApi = window.RichDocEditorPlugin.create({
		editorSelector: "#editor",
		payloadSelector: "#editorPayload",
		statusSelector: "#statusText",
		metricsSelector: "#metricsText",
		importDocxBtnSelector: "#importDocxBtn",
		docxInputSelector: "#docxInput",
		importHtmlBtnSelector: "#importHtmlBtn",
		htmlInputSelector: "#htmlInput",
		exportHtmlBtnSelector: "#exportHtmlBtn",
		exportTextBtnSelector: "#exportTextBtn",
		printBtnSelector: "#printBtn",
		restoreDraftBtnSelector: "#restoreDraftBtn",
		clearBtnSelector: "#clearBtn",
		normalizeBtnSelector: "#normalizeBtn",
		generatePdfBtnSelector: "#generatePdfBtn",
		draftKey: "my-app-editor-draft",
		apiBaseUrl: "http://localhost:8080/api/v1/documents",
		onChange: ({ html, text }) => {
			console.log(html, text);
		},
	});
</script>
```

The plugin API exposes:

- `window.RichEditorBridge.getHtml()`
- `window.RichEditorBridge.getText()`
- `window.RichEditorBridge.setHtml(html)`
- `window.RichEditorBridge.clear()`
- `window.RichEditorBridge.exportHtml()`
- `window.RichEditorBridge.restoreDraft()`
- `window.RichEditorBridge.normalize()`
- `window.RichEditorBridge.aiAssist(action, text)`
- `window.RichEditorBridge.generatePdf(printProfile)`

If you initialize your own instance variable (`editorApi`), use those same methods on that object.

Use `getHtml()` to store content in your application source or form payload.

## DOC/DOCX Support

- `.docx`: supported in browser via Mammoth.js import
- `.doc`: not reliably supported in browser-only mode

If you must support legacy `.doc`, use server-side conversion to `.docx` (for example LibreOffice conversion) before import.

## Run

Open `index.html` in a browser.

## Backend API Setup

1. Open terminal in `backend` folder.
2. Run `mvn spring-boot:run`.
3. Use frontend buttons `Normalize HTML`, `Generate PDF`, and AI actions.

### Optional AI Provider Setup

By default, AI actions use a local fallback transform when no provider key is present.

Provider now defaults to Gemini. To override explicitly, set:

- `AI_PROVIDER` = `gemini`, `openai`, or `auto`

To enable OpenAI-backed output, set these environment variables before starting backend:

- `OPENAI_API_KEY` (required)
- `OPENAI_MODEL` (optional, default `gpt-4.1-mini`)
- `OPENAI_ENDPOINT` (optional, default `https://api.openai.com/v1/responses`)

To enable Gemini-backed output, set these environment variables before starting backend:

- `GEMINI_API_KEY` (required)
- `GEMINI_MODEL` (optional, default `gemini-flash-latest`)
- `GEMINI_ENDPOINT_TEMPLATE` (optional, default `https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent`)

If you are on a corporate network with SSL inspection and see PKIX/certificate errors, you can temporarily enable:

- `GEMINI_INSECURE_SKIP_TLS_VERIFY=true`

Use this only for local development. Prefer proper trust-store configuration for production.

## Deploy on Railway

This repository includes `railway.json` so Railway can build and run the Spring Boot backend from the `backend` folder.

### 1) Push code to GitHub

Push this repository (including `railway.json`) to GitHub.

### 2) Create Railway project

1. In Railway, create a new project from your GitHub repo.
2. Railway will detect `railway.json` and use:
	 - Build: `cd backend && mvn -DskipTests clean package`
	 - Start: `cd backend && java -Dserver.port=$PORT -jar target/editor-backend-0.0.1-SNAPSHOT.jar`

### 3) Set environment variables in Railway

Required for Gemini AI:

- `AI_PROVIDER=gemini`
- `GEMINI_API_KEY=...`

Optional:

- `GEMINI_MODEL=gemini-flash-latest`
- `GEMINI_INSECURE_SKIP_TLS_VERIFY=false`

### 4) Configure frontend API base URL

Frontend now resolves API URL in this order:

1. `window.EDITOR_API_BASE_URL` (if set)
2. `window.location.origin + /api/v1/documents`
3. `http://localhost:8080/api/v1/documents` (local file fallback)

If frontend is hosted on a different domain than backend, define this before `script.js` in `index.html`:

```html
<script>
	window.EDITOR_API_BASE_URL = "https://<your-railway-backend-domain>/api/v1/documents";
</script>
```

### 5) Deploy frontend (separate static host)

Railway free resources are best used for backend compute. Host static frontend (`index.html`, `styles.css`, `rich-editor-plugin.js`, `script.js`) on any static host (Cloudflare Pages, Netlify, GitHub Pages), then point `EDITOR_API_BASE_URL` to Railway backend.

## Docker Image Deployment (Alternative)

Yes, you can push and deploy a Docker image instead of source-based deployment.

### Build image locally

From project root:

```bash
docker build -t <docker-user>/editor-backend:latest ./backend
```

### Push image to registry

```bash
docker login
docker push <docker-user>/editor-backend:latest
```

You can use Docker Hub or GHCR.

### Deploy Docker image on Railway

1. In Railway, create a new service.
2. Choose `Deploy from Image`.
3. Enter image name: `<docker-user>/editor-backend:latest`.
4. Set environment variables:
	- `AI_PROVIDER=gemini`
	- `GEMINI_API_KEY=...`
	- Optional: `GEMINI_MODEL=gemini-flash-latest`
5. Railway will provide `PORT`; backend is already configured to use it.

### Files added for Docker

- `backend/Dockerfile`
- `backend/.dockerignore`
