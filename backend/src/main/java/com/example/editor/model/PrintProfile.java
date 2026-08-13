package com.example.editor.model;

public record PrintProfile(
        String pageSize,
        double marginTopMm,
        double marginRightMm,
        double marginBottomMm,
        double marginLeftMm,
        String watermarkText,
        boolean showHeader,
        boolean showFooter,
        String headerText,
        String footerText
) {
    public static PrintProfile defaults() {
        return new PrintProfile("A4", 20, 15, 20, 15, null, false, false, "", "");
    }
}
