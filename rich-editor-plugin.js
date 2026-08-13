(function () {
  function createRichEditor(config) {
    const cfg = {
      editorSelector: "#editor",
      payloadSelector: "#editorPayload",
      statusSelector: "#statusText",
      metricsSelector: "#metricsText",
      importDocxBtnSelector: "#importDocxBtn",
      docxInputSelector: "#docxInput",
      insertImageBtnSelector: "#insertImageBtn",
      imageInputSelector: "#imageInput",
      importHtmlBtnSelector: "#importHtmlBtn",
      htmlInputSelector: "#htmlInput",
      exportHtmlBtnSelector: "#exportHtmlBtn",
      exportTextBtnSelector: "#exportTextBtn",
      aiRewriteBtnSelector: "#aiRewriteBtn",
      aiSummarizeBtnSelector: "#aiSummarizeBtn",
      aiGrammarBtnSelector: "#aiGrammarBtn",
      normalizeBtnSelector: "#normalizeBtn",
      generatePdfBtnSelector: "#generatePdfBtn",
      marginPresetSelectSelector: "#marginPresetSelect",
      marginTopSliderSelector: "#marginTopSlider",
      marginRightSliderSelector: "#marginRightSlider",
      marginBottomSliderSelector: "#marginBottomSlider",
      marginLeftSliderSelector: "#marginLeftSlider",
      marginTopValueSelector: "#marginTopValue",
      marginRightValueSelector: "#marginRightValue",
      marginBottomValueSelector: "#marginBottomValue",
      marginLeftValueSelector: "#marginLeftValue",
      showHeaderCheckboxSelector: "#showHeaderCheckbox",
      showFooterCheckboxSelector: "#showFooterCheckbox",
      headerTextInputSelector: "#headerTextInput",
      footerTextInputSelector: "#footerTextInput",
      pageOrientationSelectSelector: "#pageOrientationSelect",
      a4GuideBtnSelector: "#a4GuideBtn",
      printBtnSelector: "#printBtn",
      restoreDraftBtnSelector: "#restoreDraftBtn",
      clearBtnSelector: "#clearBtn",
      draftKey: "embedded-editor-draft-v1",
      layoutKey: "embedded-editor-layout-v1",
      apiBaseUrl: "http://localhost:8080/api/v1/documents",
      pdfPrintProfile: {
        pageSize: "A4",
        marginTopMm: 25.4,
        marginRightMm: 25.4,
        marginBottomMm: 25.4,
        marginLeftMm: 25.4,
        watermarkText: "",
        showHeader: false,
        showFooter: false,
      },
      syncPdfLayoutBeforeGenerate: true,
      onChange: null,
      ...config,
    };

    const payloadElement = document.querySelector(cfg.payloadSelector);
    const statusText = document.querySelector(cfg.statusSelector);
    const metricsText = document.querySelector(cfg.metricsSelector);
    const importDocxBtn = document.querySelector(cfg.importDocxBtnSelector);
    const docxInput = document.querySelector(cfg.docxInputSelector);
    const insertImageBtn = document.querySelector(cfg.insertImageBtnSelector);
    const imageInput = document.querySelector(cfg.imageInputSelector);
    const importHtmlBtn = document.querySelector(cfg.importHtmlBtnSelector);
    const htmlInput = document.querySelector(cfg.htmlInputSelector);
    const exportHtmlBtn = document.querySelector(cfg.exportHtmlBtnSelector);
    const exportTextBtn = document.querySelector(cfg.exportTextBtnSelector);
    const aiRewriteBtn = document.querySelector(cfg.aiRewriteBtnSelector);
    const aiSummarizeBtn = document.querySelector(cfg.aiSummarizeBtnSelector);
    const aiGrammarBtn = document.querySelector(cfg.aiGrammarBtnSelector);
    const normalizeBtn = document.querySelector(cfg.normalizeBtnSelector);
    const generatePdfBtn = document.querySelector(cfg.generatePdfBtnSelector);
    const marginPresetSelect = document.querySelector(cfg.marginPresetSelectSelector);
    const marginTopSlider = document.querySelector(cfg.marginTopSliderSelector);
    const marginRightSlider = document.querySelector(cfg.marginRightSliderSelector);
    const marginBottomSlider = document.querySelector(cfg.marginBottomSliderSelector);
    const marginLeftSlider = document.querySelector(cfg.marginLeftSliderSelector);
    const marginTopValue = document.querySelector(cfg.marginTopValueSelector);
    const marginRightValue = document.querySelector(cfg.marginRightValueSelector);
    const marginBottomValue = document.querySelector(cfg.marginBottomValueSelector);
    const marginLeftValue = document.querySelector(cfg.marginLeftValueSelector);
    const showHeaderCheckbox = document.querySelector(cfg.showHeaderCheckboxSelector);
    const showFooterCheckbox = document.querySelector(cfg.showFooterCheckboxSelector);
    const headerTextInput = document.querySelector(cfg.headerTextInputSelector);
    const footerTextInput = document.querySelector(cfg.footerTextInputSelector);
    const pageOrientationSelect = document.querySelector(cfg.pageOrientationSelectSelector);
    const a4GuideBtn = document.querySelector(cfg.a4GuideBtnSelector);
    const printBtn = document.querySelector(cfg.printBtnSelector);
    const restoreDraftBtn = document.querySelector(cfg.restoreDraftBtnSelector);
    const clearBtn = document.querySelector(cfg.clearBtnSelector);
    const editorElement = document.querySelector(cfg.editorSelector);

    const defaultLayout = {
      pageSize: "A4",
      marginTopMm: 25.4,
      marginRightMm: 25.4,
      marginBottomMm: 25.4,
      marginLeftMm: 25.4,
      a4GuideEnabled: true,
      marginPreset: "normal",
      orientation: "portrait",
      showHeader: false,
      showFooter: false,
      headerText: "",
      footerText: "",
    };

    const marginPresets = {
      normal: { marginTopMm: 25.4, marginRightMm: 25.4, marginBottomMm: 25.4, marginLeftMm: 25.4 },
      narrow: { marginTopMm: 12.7, marginRightMm: 12.7, marginBottomMm: 12.7, marginLeftMm: 12.7 },
      moderate: { marginTopMm: 25.4, marginRightMm: 19.05, marginBottomMm: 25.4, marginLeftMm: 19.05 },
      wide: { marginTopMm: 25.4, marginRightMm: 50.8, marginBottomMm: 25.4, marginLeftMm: 50.8 },
    };

    function readLayoutState() {
      const storedValue = localStorage.getItem(cfg.layoutKey);

      if (!storedValue) {
        return { ...defaultLayout };
      }

      try {
        const parsedValue = JSON.parse(storedValue);
        return {
          ...defaultLayout,
          ...parsedValue,
          a4GuideEnabled: parsedValue.a4GuideEnabled !== false,
          marginPreset: parsedValue.marginPreset || "normal",
          orientation: parsedValue.orientation === "landscape" ? "landscape" : "portrait",
          showHeader: parsedValue.showHeader === true,
          showFooter: parsedValue.showFooter === true,
          headerText: typeof parsedValue.headerText === "string" ? parsedValue.headerText : "",
          footerText: typeof parsedValue.footerText === "string" ? parsedValue.footerText : "",
        };
      } catch (error) {
        return { ...defaultLayout };
      }
    }

    let layoutState = readLayoutState();

    function saveLayoutState() {
      localStorage.setItem(cfg.layoutKey, JSON.stringify(layoutState));
    }

    function applyLayoutState() {
      const pageWidth = layoutState.orientation === "landscape" ? "297mm" : "210mm";
      const pageHeight = layoutState.orientation === "landscape" ? "210mm" : "297mm";

      document.documentElement.style.setProperty("--editor-page-width", pageWidth);
      document.documentElement.style.setProperty("--editor-page-height", pageHeight);
      document.documentElement.style.setProperty("--a4-margin-top", `${layoutState.marginTopMm}mm`);
      document.documentElement.style.setProperty("--a4-margin-right", `${layoutState.marginRightMm}mm`);
      document.documentElement.style.setProperty("--a4-margin-bottom", `${layoutState.marginBottomMm}mm`);
      document.documentElement.style.setProperty("--a4-margin-left", `${layoutState.marginLeftMm}mm`);

      document.body.dataset.a4Guide = layoutState.a4GuideEnabled ? "on" : "off";
      document.body.dataset.pageOrientation = layoutState.orientation;

      if (a4GuideBtn) {
        a4GuideBtn.textContent = `A4 Guide: ${layoutState.a4GuideEnabled ? "On" : "Off"}`;
        a4GuideBtn.setAttribute("aria-pressed", String(layoutState.a4GuideEnabled));
      }

      if (marginPresetSelect) {
        marginPresetSelect.value = layoutState.marginPreset || "normal";
      }

      if (marginTopSlider) {
        marginTopSlider.value = String(Math.round(layoutState.marginTopMm));
      }
      if (marginRightSlider) {
        marginRightSlider.value = String(Math.round(layoutState.marginRightMm));
      }
      if (marginBottomSlider) {
        marginBottomSlider.value = String(Math.round(layoutState.marginBottomMm));
      }
      if (marginLeftSlider) {
        marginLeftSlider.value = String(Math.round(layoutState.marginLeftMm));
      }
      if (marginTopValue) {
        marginTopValue.textContent = `${Math.round(layoutState.marginTopMm)}mm`;
      }
      if (marginRightValue) {
        marginRightValue.textContent = `${Math.round(layoutState.marginRightMm)}mm`;
      }
      if (marginBottomValue) {
        marginBottomValue.textContent = `${Math.round(layoutState.marginBottomMm)}mm`;
      }
      if (marginLeftValue) {
        marginLeftValue.textContent = `${Math.round(layoutState.marginLeftMm)}mm`;
      }

      if (pageOrientationSelect) {
        pageOrientationSelect.value = layoutState.orientation || "portrait";
      }

      if (showHeaderCheckbox) {
        showHeaderCheckbox.checked = Boolean(layoutState.showHeader);
      }

      if (showFooterCheckbox) {
        showFooterCheckbox.checked = Boolean(layoutState.showFooter);
      }

      if (headerTextInput) {
        headerTextInput.value = layoutState.headerText || "";
      }

      if (footerTextInput) {
        footerTextInput.value = layoutState.footerText || "";
      }
    }

    function getActivePrintProfile() {
      return {
        ...cfg.pdfPrintProfile,
        pageSize: layoutState.orientation === "landscape" ? "A4 landscape" : "A4",
        marginTopMm: layoutState.marginTopMm,
        marginRightMm: layoutState.marginRightMm,
        marginBottomMm: layoutState.marginBottomMm,
        marginLeftMm: layoutState.marginLeftMm,
        showHeader: Boolean(layoutState.showHeader),
        showFooter: Boolean(layoutState.showFooter),
        headerText: layoutState.headerText || "",
        footerText: layoutState.footerText || "",
      };
    }

    function parseMarginValue(value, label) {
      const numericValue = Number.parseFloat(value);

      if (!Number.isFinite(numericValue) || numericValue < 0) {
        throw new Error(`Invalid ${label} margin`);
      }

      return numericValue;
    }

    function applyMarginPreset(presetName) {
      if (presetName === "custom") {
        const currentValue = [
          layoutState.marginTopMm,
          layoutState.marginRightMm,
          layoutState.marginBottomMm,
          layoutState.marginLeftMm,
        ].join(", ");
        const inputValue = window.prompt(
          "Enter custom margins in millimeters as top,right,bottom,left.",
          currentValue
        );

        if (inputValue === null) {
          if (marginPresetSelect) {
            marginPresetSelect.value = layoutState.marginPreset || "normal";
          }
          return;
        }

        const parts = inputValue.trim().split(/\s*,\s*/).filter(Boolean);

        if (parts.length !== 4) {
          setStatus("Enter four values: top,right,bottom,left.", true);
          if (marginPresetSelect) {
            marginPresetSelect.value = layoutState.marginPreset || "normal";
          }
          return;
        }

        try {
          layoutState = {
            ...layoutState,
            marginPreset: "custom",
            marginTopMm: parseMarginValue(parts[0], "top"),
            marginRightMm: parseMarginValue(parts[1], "right"),
            marginBottomMm: parseMarginValue(parts[2], "bottom"),
            marginLeftMm: parseMarginValue(parts[3], "left"),
          };
          saveLayoutState();
          applyLayoutState();
          setStatus("Custom margins applied.");
        } catch (error) {
          setStatus(error.message, true);
        }
        return;
      }

      const preset = marginPresets[presetName] || marginPresets.normal;
      layoutState = {
        ...layoutState,
        marginPreset: presetName,
        ...preset,
      };
      saveLayoutState();
      applyLayoutState();
      setStatus(`Margin preset set to ${presetName}.`);
    }

    function applyMarginFromSliders() {
      const top = marginTopSlider ? Number.parseFloat(marginTopSlider.value) : layoutState.marginTopMm;
      const right = marginRightSlider ? Number.parseFloat(marginRightSlider.value) : layoutState.marginRightMm;
      const bottom = marginBottomSlider ? Number.parseFloat(marginBottomSlider.value) : layoutState.marginBottomMm;
      const left = marginLeftSlider ? Number.parseFloat(marginLeftSlider.value) : layoutState.marginLeftMm;

      layoutState = {
        ...layoutState,
        marginPreset: "custom",
        marginTopMm: Number.isFinite(top) ? top : layoutState.marginTopMm,
        marginRightMm: Number.isFinite(right) ? right : layoutState.marginRightMm,
        marginBottomMm: Number.isFinite(bottom) ? bottom : layoutState.marginBottomMm,
        marginLeftMm: Number.isFinite(left) ? left : layoutState.marginLeftMm,
      };

      saveLayoutState();
      applyLayoutState();
    }

    if (!editorElement) {
      throw new Error("Editor element not found. Check editorSelector.");
    }

    const editor = Jodit.make(editorElement, {
      minHeight: 420,
      toolbarAdaptive: false,
      showCharsCounter: false,
      showWordsCounter: false,
      showXPathInStatusbar: false,
      askBeforePasteHTML: false,
      askBeforePasteFromWord: false,
      defaultActionOnPaste: "insert_as_html",
      uploader: {
        insertImageAsBase64URI: true,
      },
      controls: {
        font: {
          list: {
            "Segoe UI": "Segoe UI",
            Arial: "Arial",
            Calibri: "Calibri",
            Poppins: "Poppins",
            Georgia: "Georgia",
          },
        },
      },
      buttons:
        "undo,redo,|,bold,italic,underline,strikethrough,superscript,subscript,|,font,fontsize,brush,|," +
        "ul,ol,outdent,indent,|,align,|,table,link,|,hr,eraser,fullsize",
    });

    function setStatus(message, isError) {
      if (!statusText) {
        return;
      }
      statusText.textContent = message;
      statusText.classList.toggle("error", Boolean(isError));
    }

    function textFromHtml(html) {
      const scratch = document.createElement("div");
      scratch.innerHTML = html || "";
      return (scratch.textContent || "").replace(/\u00a0/g, " ").trim();
    }

    function updateMetrics() {
      if (!metricsText) {
        return;
      }
      const text = textFromHtml(editor.value);
      const words = text ? text.split(/\s+/).length : 0;
      const characters = text.length;
      metricsText.textContent = `Words: ${words} | Characters: ${characters}`;
    }

    function syncPayload() {
      if (payloadElement) {
        payloadElement.value = editor.value;
      }
      if (typeof cfg.onChange === "function") {
        cfg.onChange({ html: editor.value, text: textFromHtml(editor.value) });
      }
    }

    function saveDraft() {
      localStorage.setItem(cfg.draftKey, editor.value || "<p><br></p>");
    }

    function loadDraft() {
      const draft = localStorage.getItem(cfg.draftKey);
      if (!draft) {
        setStatus("No saved draft found.", true);
        return;
      }

      editor.value = draft;
      syncPayload();
      updateMetrics();
      setStatus("Draft restored from local storage.");
    }

    function downloadFile(fileName, content, mimeType) {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    }

    function escapeHtml(value) {
      return (value || "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
    }

    function getSelectedText() {
      try {
        return (editor.s.toString() || "").trim();
      } catch (error) {
        return "";
      }
    }

    function insertTextAtSelection(text) {
      const htmlSafe = escapeHtml(text).replace(/\n/g, "<br>");
      editor.s.insertHTML(htmlSafe);
    }

    function formatAsParagraphHtml(text) {
      const escaped = escapeHtml(text || "");
      const grouped = escaped.replace(/\n\n+/g, "</p><p>").replace(/\n/g, "<br>");
      return `<p>${grouped}</p>`;
    }

    function insertAiOutput(action, hadSelection, outputText) {
      if (action === "summarize") {
        const summaryHtml = `<p><strong>Summary:</strong> ${escapeHtml(outputText || "")}</p>`;
        editor.value = `${editor.value}${summaryHtml}`;
        return;
      }

      if (hadSelection) {
        insertTextAtSelection(outputText || "");
        return;
      }

      editor.value = formatAsParagraphHtml(outputText || "");
    }

    async function aiAssistWithBackend(action, text) {
      const response = await fetch(`${cfg.apiBaseUrl}/ai/assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, text }),
      });

      if (!response.ok) {
        throw new Error("AI assist request failed");
      }

      return response.json();
    }

    async function runAiAction(action, statusLabel) {
      const selectedText = getSelectedText();
      const fullText = textFromHtml(editor.value);
      const inputText = selectedText || fullText;

      if (!inputText) {
        setStatus("Nothing to process. Add or select text first.", true);
        return;
      }

      try {
        setStatus(`${statusLabel}...`);
        const result = await aiAssistWithBackend(action, inputText);
        insertAiOutput(action, Boolean(selectedText), result.outputText || "");
        syncPayload();
        updateMetrics();
        saveDraft();
        const providerLabel = result.provider || "AI";
        setStatus(`${statusLabel} complete (${providerLabel}).`);
      } catch (error) {
        setStatus("AI assist failed. Check backend configuration.", true);
      }
    }

    async function importDocx(file) {
      const fileName = file.name.toLowerCase();

      if (fileName.endsWith(".doc") && !fileName.endsWith(".docx")) {
        setStatus(".doc is not supported in browser-only mode. Convert to .docx and import again.", true);
        return;
      }

      if (!fileName.endsWith(".docx")) {
        setStatus("Please select a .docx file.", true);
        return;
      }

      setStatus("Importing DOCX...");

      try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml(
          { arrayBuffer },
          {
            convertImage: mammoth.images.inline((image) =>
              image.read("base64").then((imageBuffer) => ({
                src: `data:${image.contentType};base64,${imageBuffer}`,
              }))
            ),
          }
        );

        editor.value = result.value;
        syncPayload();
        updateMetrics();
        saveDraft();

        if (result.messages.length > 0) {
          setStatus("Imported with minor conversion notes. Please review formatting.");
          return;
        }

        setStatus("DOCX imported successfully.");
      } catch (error) {
        setStatus("Import failed. Please try another DOCX file.", true);
        console.error(error);
      }
    }

    async function insertImageFromFile(file) {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        setStatus("Please select a valid image file.", true);
        return;
      }

      try {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("Image read failed"));
          reader.readAsDataURL(file);
        });

        if (typeof dataUrl !== "string") {
          throw new Error("Image conversion failed");
        }

        editor.s.insertHTML(`<img src="${dataUrl}" alt="Uploaded image" />`);
        syncPayload();
        updateMetrics();
        saveDraft();
        setStatus("Image inserted.");
      } catch (error) {
        setStatus("Image upload failed.", true);
      }
    }

    async function normalizeWithBackend() {
      const response = await fetch(`${cfg.apiBaseUrl}/normalize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: editor.value }),
      });

      if (!response.ok) {
        throw new Error("Normalization failed");
      }

      return response.json();
    }

    async function prepareLayoutWithBackend(printProfile) {
      const activePrintProfile = {
        ...cfg.pdfPrintProfile,
        ...(printProfile || {}),
      };

      const response = await fetch(`${cfg.apiBaseUrl}/layout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html: editor.value,
          printProfile: activePrintProfile,
        }),
      });

      if (!response.ok) {
        throw new Error("Layout preparation failed");
      }

      return response.json();
    }

    async function generatePdfWithBackend(printProfile, htmlOverride) {
      const activePrintProfile = {
        ...cfg.pdfPrintProfile,
        ...(printProfile || {}),
      };

      const response = await fetch(`${cfg.apiBaseUrl}/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html: htmlOverride || editor.value,
          printProfile: activePrintProfile,
        }),
      });

      if (!response.ok) {
        throw new Error("PDF generation failed");
      }

      return response.blob();
    }

    if (importDocxBtn && docxInput) {
      importDocxBtn.addEventListener("click", () => {
        docxInput.click();
      });

      docxInput.addEventListener("change", async (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) {
          return;
        }

        await importDocx(file);
        docxInput.value = "";
      });
    }

    if (insertImageBtn && imageInput) {
      insertImageBtn.addEventListener("click", () => {
        imageInput.click();
      });

      imageInput.addEventListener("change", async (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) {
          return;
        }

        await insertImageFromFile(file);
        imageInput.value = "";
      });
    }

    if (importHtmlBtn && htmlInput) {
      importHtmlBtn.addEventListener("click", () => {
        htmlInput.click();
      });

      htmlInput.addEventListener("change", async (event) => {
        const file = event.target.files && event.target.files[0];
        if (!file) {
          return;
        }

        try {
          const html = await file.text();
          editor.value = html;
          syncPayload();
          updateMetrics();
          saveDraft();
          setStatus("HTML imported successfully.");
        } catch (error) {
          setStatus("Could not read HTML file.", true);
          console.error(error);
        }

        htmlInput.value = "";
      });
    }

    if (exportHtmlBtn) {
      exportHtmlBtn.addEventListener("click", () => {
        downloadFile("editor-content.html", editor.value, "text/html;charset=utf-8");
        setStatus("HTML exported.");
      });
    }

    if (exportTextBtn) {
      exportTextBtn.addEventListener("click", () => {
        const text = textFromHtml(editor.value);
        downloadFile("editor-content.txt", text, "text/plain;charset=utf-8");
        setStatus("Text exported.");
      });
    }

    if (aiRewriteBtn) {
      aiRewriteBtn.addEventListener("click", async () => {
        await runAiAction("rewrite", "Rewriting text with AI");
      });
    }

    if (aiSummarizeBtn) {
      aiSummarizeBtn.addEventListener("click", async () => {
        await runAiAction("summarize", "Summarizing text with AI");
      });
    }

    if (aiGrammarBtn) {
      aiGrammarBtn.addEventListener("click", async () => {
        await runAiAction("fix_grammar", "Fixing grammar with AI");
      });
    }

    if (normalizeBtn) {
      normalizeBtn.addEventListener("click", async () => {
        try {
          setStatus("Normalizing HTML via backend...");
          const result = await normalizeWithBackend();
          editor.value = result.normalizedHtml;
          syncPayload();
          updateMetrics();
          saveDraft();
          setStatus("Normalized HTML applied.");
        } catch (error) {
          setStatus("Normalization API failed. Is backend running?", true);
        }
      });
    }

    if (generatePdfBtn) {
      generatePdfBtn.addEventListener("click", async () => {
        try {
          let htmlForPdf = editor.value;
          const activePrintProfile = getActivePrintProfile();

          if (cfg.syncPdfLayoutBeforeGenerate) {
            setStatus("Preparing PDF layout via backend...");
            const layout = await prepareLayoutWithBackend(activePrintProfile);
            htmlForPdf = layout.normalizedHtml;
            editor.value = htmlForPdf;
            syncPayload();
            updateMetrics();
            saveDraft();
          }

          setStatus("Generating PDF via backend...");
          const blob = await generatePdfWithBackend(activePrintProfile, htmlForPdf);
          const url = URL.createObjectURL(blob);
          window.open(url, "_blank");
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          setStatus("PDF generated.");
        } catch (error) {
          setStatus("PDF API failed. Is backend running?", true);
        }
      });
    }

    if (marginPresetSelect) {
      marginPresetSelect.addEventListener("change", (event) => {
        applyMarginPreset(event.target.value);
      });
    }

    [marginTopSlider, marginRightSlider, marginBottomSlider, marginLeftSlider]
      .filter(Boolean)
      .forEach((slider) => {
        slider.addEventListener("input", () => {
          applyMarginFromSliders();
          setStatus("Custom margins updated.");
        });
      });

    if (pageOrientationSelect) {
      pageOrientationSelect.addEventListener("change", (event) => {
        layoutState = {
          ...layoutState,
          orientation: event.target.value === "landscape" ? "landscape" : "portrait",
        };
        saveLayoutState();
        applyLayoutState();
        setStatus(`Page orientation set to ${layoutState.orientation}.`);
      });
    }

    if (showHeaderCheckbox) {
      showHeaderCheckbox.addEventListener("change", (event) => {
        layoutState = {
          ...layoutState,
          showHeader: Boolean(event.target.checked),
        };
        saveLayoutState();
        applyLayoutState();
        setStatus(`Header ${layoutState.showHeader ? "enabled" : "disabled"} for PDF.`);
      });
    }

    if (showFooterCheckbox) {
      showFooterCheckbox.addEventListener("change", (event) => {
        layoutState = {
          ...layoutState,
          showFooter: Boolean(event.target.checked),
        };
        saveLayoutState();
        applyLayoutState();
        setStatus(`Footer ${layoutState.showFooter ? "enabled" : "disabled"} for PDF.`);
      });
    }

    if (headerTextInput) {
      headerTextInput.addEventListener("input", (event) => {
        layoutState = {
          ...layoutState,
          headerText: (event.target.value || "").trim(),
        };
        saveLayoutState();
        applyLayoutState();
      });
    }

    if (footerTextInput) {
      footerTextInput.addEventListener("input", (event) => {
        layoutState = {
          ...layoutState,
          footerText: (event.target.value || "").trim(),
        };
        saveLayoutState();
        applyLayoutState();
      });
    }

    if (a4GuideBtn) {
      a4GuideBtn.addEventListener("click", () => {
        layoutState = {
          ...layoutState,
          a4GuideEnabled: !layoutState.a4GuideEnabled,
        };
        saveLayoutState();
        applyLayoutState();
        setStatus(`A4 guide ${layoutState.a4GuideEnabled ? "enabled" : "disabled"}.`);
      });
    }

    if (printBtn) {
      printBtn.addEventListener("click", () => {
        const printWindow = window.open("", "_blank");
        if (!printWindow) {
          setStatus("Popup blocked. Allow popups to print.", true);
          return;
        }

        printWindow.document.write(
          `<html><head><title>Print Document</title><style>body { font-family: 'Segoe UI', Tahoma, sans-serif; font-size: 15px; line-height: 1.6; padding: 24px; } img { max-width: 100%; height: auto; } table { border-collapse: collapse; width: 100%; } td, th { border: 1px solid #ccc; padding: 6px; }</style></head><body>${editor.value}</body></html>`
        );
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        setStatus("Print dialog opened.");
      });
    }

    if (restoreDraftBtn) {
      restoreDraftBtn.addEventListener("click", loadDraft);
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        editor.value = "<p><br></p>";
        syncPayload();
        updateMetrics();
        saveDraft();
        setStatus("Editor cleared.");
      });
    }

    editor.events.on("change", () => {
      syncPayload();
      updateMetrics();
      saveDraft();
    });

    window.addEventListener("beforeunload", saveDraft);

    const existingDraft = localStorage.getItem(cfg.draftKey);
    if (existingDraft) {
      editor.value = existingDraft;
      setStatus("Recovered last draft automatically.");
    }

    if (!layoutState.marginPreset) {
      layoutState.marginPreset = "normal";
    }
    if (!layoutState.orientation) {
      layoutState.orientation = "portrait";
    }
    applyLayoutState();
    syncPayload();
    updateMetrics();

    return {
      getHtml: () => editor.value,
      getText: () => textFromHtml(editor.value),
      setHtml: (html) => {
        editor.value = html || "<p><br></p>";
        syncPayload();
        updateMetrics();
        saveDraft();
      },
      clear: () => {
        editor.value = "<p><br></p>";
        syncPayload();
        updateMetrics();
        saveDraft();
      },
      exportHtml: () => downloadFile("editor-content.html", editor.value, "text/html;charset=utf-8"),
      restoreDraft: loadDraft,
      normalize: async () => {
        const result = await normalizeWithBackend();
        editor.value = result.normalizedHtml;
        syncPayload();
        updateMetrics();
        saveDraft();
        return result.normalizedHtml;
      },
      aiAssist: async (action, text) => {
        return aiAssistWithBackend(action, text);
      },
      generatePdf: async (printProfile) => {
        return generatePdfWithBackend(printProfile || getActivePrintProfile());
      },
      destroy: () => {
        editor.destruct();
      },
    };
  }

  window.RichDocEditorPlugin = {
    create: createRichEditor,
  };
})();
