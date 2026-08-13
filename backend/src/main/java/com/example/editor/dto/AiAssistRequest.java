package com.example.editor.dto;

import jakarta.validation.constraints.NotBlank;

public record AiAssistRequest(
        @NotBlank String action,
        @NotBlank String text
) {}
