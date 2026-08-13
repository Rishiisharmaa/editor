package com.example.editor.dto;

import com.example.editor.model.PrintProfile;
import jakarta.validation.constraints.NotBlank;

public record PdfRequest(
        @NotBlank String html,
        PrintProfile printProfile
) {}
