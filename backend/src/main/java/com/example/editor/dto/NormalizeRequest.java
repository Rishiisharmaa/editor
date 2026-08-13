package com.example.editor.dto;

import jakarta.validation.constraints.NotBlank;

public record NormalizeRequest(@NotBlank String html) {}
