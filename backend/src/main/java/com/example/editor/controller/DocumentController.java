package com.example.editor.controller;

import com.example.editor.dto.AiAssistRequest;
import com.example.editor.dto.AiAssistResponse;
import com.example.editor.dto.NormalizeRequest;
import com.example.editor.dto.NormalizeResponse;
import com.example.editor.dto.PdfRequest;
import com.example.editor.model.PrintProfile;
import com.example.editor.service.AiAssistService;
import com.example.editor.service.HtmlNormalizationService;
import com.example.editor.service.PdfRenderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/documents")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class DocumentController {

    private final HtmlNormalizationService normalizationService;
    private final PdfRenderService pdfRenderService;
    private final AiAssistService aiAssistService;

    public DocumentController(
            HtmlNormalizationService normalizationService,
            PdfRenderService pdfRenderService,
            AiAssistService aiAssistService
    ) {
        this.normalizationService = normalizationService;
        this.pdfRenderService = pdfRenderService;
        this.aiAssistService = aiAssistService;
    }

    @PostMapping("/normalize")
    public NormalizeResponse normalize(@Valid @RequestBody NormalizeRequest request) {
        String normalized = normalizationService.normalize(request.html());
        return new NormalizeResponse(normalized);
    }

    @PostMapping("/layout")
    public NormalizeResponse prepareLayout(@Valid @RequestBody PdfRequest request) {
        String normalized = normalizationService.normalize(request.html());
        String layoutPrepared = pdfRenderService.prepareLayoutHtml(normalized);
        return new NormalizeResponse(layoutPrepared);
    }

    @PostMapping("/pdf")
    public ResponseEntity<byte[]> generatePdf(@Valid @RequestBody PdfRequest request) {
        String normalized = normalizationService.normalize(request.html());
        PrintProfile profile = request.printProfile() == null ? PrintProfile.defaults() : request.printProfile();
        byte[] pdf = pdfRenderService.renderPdf(normalized, profile);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=document.pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @PostMapping("/ai/assist")
    public AiAssistResponse aiAssist(@Valid @RequestBody AiAssistRequest request) {
        return aiAssistService.assist(request.action(), request.text());
    }
}
