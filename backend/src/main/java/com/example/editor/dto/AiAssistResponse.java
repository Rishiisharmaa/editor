package com.example.editor.dto;

public record AiAssistResponse(
        String action,
        String inputText,
        String outputText,
        String provider,
        boolean configured
) {}
