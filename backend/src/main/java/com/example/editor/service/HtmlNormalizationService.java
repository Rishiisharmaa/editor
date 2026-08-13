package com.example.editor.service;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.safety.Safelist;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class HtmlNormalizationService {

    private static final Set<String> ALLOWED_CSS = Set.of(
            "font-family", "font-size", "font-weight", "font-style", "text-decoration",
            "color", "background-color", "text-align", "margin-left", "margin-right",
            "padding-left", "padding-right", "line-height", "border", "border-collapse",
            "width", "height", "vertical-align", "list-style-type", "page-break-before",
            "page-break-after"
    );

    public String normalize(String rawHtml) {
        Safelist safelist = Safelist.relaxed()
                .addTags("section", "article", "header", "footer", "figure", "figcaption")
                .addAttributes(":all", "style", "class")
                .addAttributes("a", "target", "rel")
                .addProtocols("a", "href", "http", "https", "mailto")
                .addProtocols("img", "src", "http", "https", "data");

        String cleaned = Jsoup.clean(rawHtml, "", safelist, new Document.OutputSettings().prettyPrint(false));
        Document doc = Jsoup.parseBodyFragment(cleaned);

        // Remove Office-specific classes and normalize supported styles.
        for (Element el : doc.getAllElements()) {
            if (el.hasAttr("class")) {
                Set<String> filtered = new HashSet<>();
                for (String clazz : el.classNames()) {
                    String lowered = clazz.toLowerCase(Locale.ROOT);
                    if (!lowered.startsWith("mso") && !lowered.contains("wordsection")) {
                        filtered.add(clazz);
                    }
                }
                if (filtered.isEmpty()) {
                    el.removeAttr("class");
                } else {
                    el.classNames(filtered);
                }
            }

            if (el.hasAttr("style")) {
                String style = filterStyle(el.attr("style"));
                if (style.isBlank()) {
                    el.removeAttr("style");
                } else {
                    el.attr("style", style);
                }
            }
        }

        // Convert Office page-break paragraphs to canonical break marker.
        for (Element p : doc.select("p[style*=page-break-before], div[style*=page-break-before]")) {
            p.tagName("div");
            p.attr("class", "page-break");
            p.text("");
        }

        // Normalize empty paragraphs for editor consistency.
        for (Element p : doc.select("p")) {
            if (p.text().isBlank() && p.children().isEmpty()) {
                p.html("<br>");
            }
        }

        return doc.body().html();
    }

    private String filterStyle(String input) {
        return java.util.Arrays.stream(input.split(";"))
                .map(String::trim)
                .filter(s -> s.contains(":"))
                .map(s -> {
                    String key = s.substring(0, s.indexOf(':')).trim().toLowerCase(Locale.ROOT);
                    String val = s.substring(s.indexOf(':') + 1).trim();
                    return ALLOWED_CSS.contains(key) ? key + ": " + val : null;
                })
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.joining("; "));
    }
}
