package com.example.editor.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class HtmlNormalizationServiceTest {

    private final HtmlNormalizationService service = new HtmlNormalizationService();

    @Test
    void shouldRemoveScriptAndKeepParagraph() {
        String input = "<p>Hello</p><script>alert(1)</script>";
        String output = service.normalize(input);

        assertTrue(output.contains("<p>Hello</p>"));
        assertFalse(output.contains("script"));
    }

    @Test
    void shouldStripMsoClass() {
        String input = "<p class='MsoNormal keep'>Text</p>";
        String output = service.normalize(input);

        assertFalse(output.contains("MsoNormal"));
    }
}
