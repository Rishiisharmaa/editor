package com.example.editor.service;

import com.example.editor.model.PrintProfile;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.nodes.Node;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.List;

@Service
public class PdfRenderService {

    public String prepareLayoutHtml(String normalizedHtml) {
        return prepareHtmlForPdfPagination(normalizedHtml);
    }

    public byte[] renderPdf(String normalizedHtml, PrintProfile profile) {
        PrintProfile p = profile == null ? PrintProfile.defaults() : profile;
        String preparedHtml = prepareLayoutHtml(normalizedHtml);
        String wrappedHtml = wrapForPrint(preparedHtml, p);
        String xhtml = toXhtml(wrappedHtml);

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            builder.withHtmlContent(xhtml, null);
            builder.toStream(baos);
            builder.run();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("PDF rendering failed", ex);
        }
    }

    private String toXhtml(String html) {
        Document document = Jsoup.parse(html);
        document.outputSettings().syntax(Document.OutputSettings.Syntax.xml);
        document.outputSettings().prettyPrint(false);
        return document.html();
    }

    private String wrapForPrint(String bodyHtml, PrintProfile p) {
        String watermark = (p.watermarkText() == null || p.watermarkText().isBlank())
                ? ""
                : "<div class=\"watermark\">" + escapeHtml(p.watermarkText()) + "</div>";
        String headerText = p.headerText() == null ? "" : p.headerText().trim();
        String footerText = p.footerText() == null ? "" : p.footerText().trim();
        String header = p.showHeader() && !headerText.isBlank()
            ? "<header class=\"pdf-header\">" + escapeHtml(headerText) + "</header>"
            : "";
        String footer = p.showFooter() && !footerText.isBlank()
            ? "<footer class=\"pdf-footer\">" + escapeHtml(footerText) + "</footer>"
            : "";

        return """
                <html>
                <head>
                    <meta charset=\"UTF-8\" />
                    <style>
                        @page {
                            size: %s;
                            margin: %smm %smm %smm %smm;
                        }
                        body {
                            font-family: 'Segoe UI', Arial, sans-serif;
                            font-size: 12pt;
                            line-height: 1.5;
                            color: #222;
                            word-wrap: break-word;
                            padding-top: %s;
                            padding-bottom: %s;
                        }
                        .pdf-header,
                        .pdf-footer {
                            position: fixed;
                            left: 0;
                            right: 0;
                            color: #4e5d72;
                            font-size: 9.5pt;
                            text-align: center;
                            padding: 0 6mm;
                        }
                        .pdf-header {
                            top: 0;
                        }
                        .pdf-footer {
                            bottom: 0;
                        }
                        .page-break { page-break-before: always; }
                        img { max-width: 100%%; height: auto; }
                        table {
                            width: 100%%;
                            border-collapse: collapse;
                            page-break-inside: auto;
                            -fs-table-paginate: paginate;
                        }
                        thead { display: table-header-group; }
                        tfoot { display: table-footer-group; }
                        tr { page-break-inside: auto; }
                        td, th {
                            border: 1px solid #777;
                            padding: 4pt;
                            vertical-align: top;
                            page-break-inside: auto;
                            word-wrap: break-word;
                            white-space: normal;
                        }
                        p, ul, ol, li { page-break-inside: auto; }
                        .watermark {
                            position: fixed;
                            top: 45%%;
                            left: 20%%;
                            transform: rotate(-35deg);
                            color: #d6d6d6;
                            font-size: 48pt;
                            z-index: -1;
                        }
                    </style>
                </head>
                <body>
                    %s
                    %s
                    %s
                    %s
                </body>
                </html>
                """.formatted(
                p.pageSize() == null || p.pageSize().isBlank() ? "A4" : p.pageSize(),
                p.marginTopMm(), p.marginRightMm(), p.marginBottomMm(), p.marginLeftMm(),
                p.showHeader() && !headerText.isBlank() ? "12mm" : "0",
                p.showFooter() && !footerText.isBlank() ? "12mm" : "0",
                header, footer,
                watermark, bodyHtml
        );
    }

    private String prepareHtmlForPdfPagination(String bodyHtml) {
        Document doc = Jsoup.parseBodyFragment(bodyHtml == null ? "" : bodyHtml);

        // OpenHTMLToPDF may duplicate very tall table rows at page boundaries.
        // Split oversized list-heavy rows into continuation rows before rendering.
        for (Element tr : new ArrayList<>(doc.select("tr"))) {
            List<Element> cells = new ArrayList<>();
            for (Element child : tr.children()) {
                if ("td".equals(child.tagName()) || "th".equals(child.tagName())) {
                    cells.add(child);
                }
            }

            if (cells.size() < 2) {
                continue;
            }

            Element contentCell = cells.get(cells.size() - 1);
            Element list = null;
            for (Element child : contentCell.children()) {
                if ("ol".equals(child.tagName()) || "ul".equals(child.tagName())) {
                    list = child;
                    break;
                }
            }
            if (list == null) {
                continue;
            }

            List<Element> items = list.children().stream()
                    .filter(child -> "li".equals(child.tagName()))
                    .toList();
            if (items.size() <= 12) {
                continue;
            }

            int chunkSize = 8;
            List<Node> leadingNodes = new ArrayList<>();
            List<Node> trailingNodes = new ArrayList<>();
            boolean seenList = false;
            for (Node node : contentCell.childNodes()) {
                if (node == list) {
                    seenList = true;
                    continue;
                }
                if (!seenList) {
                    leadingNodes.add(node.clone());
                } else {
                    trailingNodes.add(node.clone());
                }
            }

            List<Element> splitRows = new ArrayList<>();
            for (int start = 0; start < items.size(); start += chunkSize) {
                int end = Math.min(start + chunkSize, items.size());
                Element newTr = new Element("tr");

                for (int i = 0; i < cells.size(); i++) {
                    Element originalCell = cells.get(i);
                    Element newCell = new Element(originalCell.tagName());
                    newCell.attributes().addAll(originalCell.attributes());

                    if (i < cells.size() - 1) {
                        if (start == 0) {
                            for (Node n : originalCell.childNodes()) {
                                newCell.appendChild(n.clone());
                            }
                        } else {
                            newCell.html("&nbsp;");
                        }
                    } else {
                        if (start == 0) {
                            for (Node n : leadingNodes) {
                                newCell.appendChild(n.clone());
                            }
                        }

                        Element chunkList = new Element(list.tagName());
                        chunkList.attributes().addAll(list.attributes());
                        for (int k = start; k < end; k++) {
                            chunkList.appendChild(items.get(k).clone());
                        }
                        newCell.appendChild(chunkList);

                        if (end == items.size()) {
                            for (Node n : trailingNodes) {
                                newCell.appendChild(n.clone());
                            }
                        }
                    }

                    newTr.appendChild(newCell);
                }

                splitRows.add(newTr);
            }

            for (Element row : splitRows) {
                tr.before(row);
            }
            tr.remove();
        }

        return doc.body().html();
    }

    private String escapeHtml(String text) {
        return text
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
