import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const plugin = readFileSync(new URL("../rich-editor-plugin.js", import.meta.url), "utf8");

const preservedControls = [
  "importDocxBtn", "importHtmlBtn", "exportHtmlBtn", "exportTextBtn", "insertImageBtn",
  "normalizeBtn", "generatePdfBtn", "printBtn", "aiRewriteBtn", "aiSummarizeBtn",
  "aiGrammarBtn", "restoreDraftBtn", "clearBtn", "marginPresetSelect",
  "pageOrientationSelect", "a4GuideBtn", "showHeaderCheckbox", "showFooterCheckbox",
];

for (const id of preservedControls) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `Missing preserved control: ${id}`);
}

const publicMethods = [
  "getHtml", "getText", "setHtml", "clear", "exportHtml", "restoreDraft",
  "normalize", "aiAssist", "generatePdf", "destroy",
];

for (const method of publicMethods) {
  assert.match(plugin, new RegExp(`\\b${method}\\s*:`), `Missing public bridge method: ${method}`);
}

assert.match(plugin, /undo,redo,[\s\S]*bold,italic,underline,strikethrough,superscript,subscript/);
assert.match(plugin, /ul,ol,outdent,indent,[\s\S]*align,[\s\S]*table,link,[\s\S]*hr,eraser,fullsize/);
console.log(`Preservation checks passed: ${preservedControls.length} controls, ${publicMethods.length} public methods.`);
