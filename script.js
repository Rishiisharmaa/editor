function resolveApiBaseUrl() {
  if (typeof window.EDITOR_API_BASE_URL === "string" && window.EDITOR_API_BASE_URL.trim()) {
    return window.EDITOR_API_BASE_URL.trim().replace(/\/$/, "");
  }

  if (window.location.protocol === "http:" || window.location.protocol === "https:") {
    return `${window.location.origin}/api/v1/documents`;
  }

  return "http://localhost:8080/api/v1/documents";
}

window.RichEditorBridge = window.RichDocEditorPlugin.create({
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
  aiRewriteBtnSelector: "#aiRewriteBtn",
  aiSummarizeBtnSelector: "#aiSummarizeBtn",
  aiGrammarBtnSelector: "#aiGrammarBtn",
  printBtnSelector: "#printBtn",
  restoreDraftBtnSelector: "#restoreDraftBtn",
  clearBtnSelector: "#clearBtn",
  draftKey: "embedded-editor-draft-v1",
  apiBaseUrl: resolveApiBaseUrl(),
  pdfPrintProfile: {
    pageSize: "A4",
    marginTopMm: 20,
    marginRightMm: 15,
    marginBottomMm: 20,
    marginLeftMm: 15,
    watermarkText: "",
    showHeader: false,
    showFooter: false,
  },
});
