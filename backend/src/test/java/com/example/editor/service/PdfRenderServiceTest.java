package com.example.editor.service;

import com.example.editor.model.PrintProfile;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PdfRenderServiceTest {

    private final PdfRenderService service = new PdfRenderService();

    @Test
    void longTableRowShouldNotDuplicateLeadItemsAcrossPages() throws Exception {
        String html = """
                <table style='width:100%; border-collapse: collapse;'>
                  <tr>
                    <td style='width:10%; border:1px solid #999;'>Date</td>
                    <td style='width:12%; border:1px solid #999;'>6th Feb 2023</td>
                    <td style='border:1px solid #999;'>
                      <p>Version 1.1.0 of API Contract includes updates:</p>
                      <ol>
                        <li>New attribute key for disabling merchants in /on_search</li>
                        <li>Added fulfillment.contact for merchant details in /on_search</li>
                        <li>Added address.building for billing, fulfillments in /init, /confirm</li>
                        <li>Added rateable to /on_confirm for provider and fulfillment</li>
                        <li>Added billing timestamps (created_at, updated_at) to /confirm</li>
                        <li>Added validations for timestamps for billing and order</li>
                        <li>Removed fulfillment state name from /on_select, /on_confirm, /on_status, /on_update</li>
                        <li>Removed unused attribute keys</li>
                        <li>Additional note line 1 to force long flow across pages</li>
                        <li>Additional note line 2 to force long flow across pages</li>
                        <li>Additional note line 3 to force long flow across pages</li>
                        <li>Additional note line 4 to force long flow across pages</li>
                        <li>Additional note line 5 to force long flow across pages</li>
                        <li>Additional note line 6 to force long flow across pages</li>
                        <li>Additional note line 7 to force long flow across pages</li>
                        <li>Additional note line 8 to force long flow across pages</li>
                        <li>Additional note line 9 to force long flow across pages</li>
                        <li>Additional note line 10 to force long flow across pages</li>
                        <li>Additional note line 11 to force long flow across pages</li>
                        <li>Additional note line 12 to force long flow across pages</li>
                        <li>Additional note line 13 to force long flow across pages</li>
                        <li>Additional note line 14 to force long flow across pages</li>
                        <li>Additional note line 15 to force long flow across pages</li>
                        <li>Additional note line 16 to force long flow across pages</li>
                        <li>Additional note line 17 to force long flow across pages</li>
                        <li>Additional note line 18 to force long flow across pages</li>
                        <li>Additional note line 19 to force long flow across pages</li>
                        <li>Additional note line 20 to force long flow across pages</li>
                      </ol>
                    </td>
                  </tr>
                </table>
                """;

        byte[] pdf = service.renderPdf(html, PrintProfile.defaults());

        try (PDDocument doc = PDDocument.load(pdf)) {
            String text = new PDFTextStripper().getText(doc);

            assertThat(text).contains("New attribute key for disabling merchants in /on_search");
            assertThat(occurrences(text, "New attribute key for disabling merchants in /on_search")).isEqualTo(1);
            assertThat(occurrences(text, "Version 1.1.0 of API Contract includes updates:")).isEqualTo(1);
        }
    }

    private int occurrences(String haystack, String needle) {
        int count = 0;
        int index = 0;
        while ((index = haystack.indexOf(needle, index)) != -1) {
            count++;
            index += needle.length();
        }
        return count;
    }
}
