package com.example.editor.service;

import com.example.editor.dto.AiAssistResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.security.cert.X509Certificate;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class AiAssistService {

    private final String provider;
    private final String openAiApiKey;
    private final String openAiModel;
    private final String openAiEndpoint;
    private final String geminiApiKey;
    private final String geminiModel;
    private final String geminiEndpointTemplate;
    private final boolean geminiInsecureSkipTlsVerify;
    private final HttpClient httpClient;
    private final HttpClient geminiHttpClient;
    private final ObjectMapper objectMapper;

    public AiAssistService(
        @Value("${editor.ai.provider:gemini}") String provider,
            @Value("${editor.ai.openai.api-key:}") String openAiApiKey,
            @Value("${editor.ai.openai.model:gpt-4.1-mini}") String openAiModel,
            @Value("${editor.ai.openai.endpoint:https://api.openai.com/v1/responses}") String openAiEndpoint,
        @Value("${editor.ai.gemini.api-key:}") String geminiApiKey,
            @Value("${editor.ai.gemini.model:gemini-flash-latest}") String geminiModel,
        @Value("${editor.ai.gemini.endpoint-template:https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent}") String geminiEndpointTemplate,
        @Value("${editor.ai.gemini.insecure-skip-tls-verify:false}") boolean insecureSkipTlsVerify,
            ObjectMapper objectMapper
    ) {
    this.provider = provider == null ? "auto" : provider.trim().toLowerCase(Locale.ROOT);
        this.openAiApiKey = openAiApiKey == null ? "" : openAiApiKey.trim();
        this.openAiModel = openAiModel;
        this.openAiEndpoint = openAiEndpoint;
    this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
    this.geminiModel = geminiModel;
    this.geminiEndpointTemplate = geminiEndpointTemplate;
        this.geminiInsecureSkipTlsVerify = insecureSkipTlsVerify;
        this.httpClient = createHttpClient(false);
        this.geminiHttpClient = createHttpClient(insecureSkipTlsVerify);
        this.objectMapper = objectMapper;
    }

    private HttpClient createHttpClient(boolean insecure) {
        try {
            HttpClient.Builder builder = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10));

            if (insecure) {
                TrustManager[] trustAllCerts = new TrustManager[]{
                        new X509TrustManager() {
                            @Override
                            public void checkClientTrusted(X509Certificate[] chain, String authType) {
                            }

                            @Override
                            public void checkServerTrusted(X509Certificate[] chain, String authType) {
                            }

                            @Override
                            public X509Certificate[] getAcceptedIssuers() {
                                return new X509Certificate[0];
                            }
                        }
                };

                SSLContext sslContext = SSLContext.getInstance("TLS");
                sslContext.init(null, trustAllCerts, new SecureRandom());
                builder.sslContext(sslContext);
            }

            return builder.build();
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("Unable to initialize HTTP client", ex);
        }
    }

    public AiAssistResponse assist(String action, String text) {
        String normalizedAction = normalizeAction(action);
        String safeText = text == null ? "" : text.trim();

        if (safeText.isBlank()) {
            return new AiAssistResponse(normalizedAction, safeText, safeText, "none", isConfigured());
        }

        if (!isConfigured()) {
            String output = fallbackTransform(normalizedAction, safeText);
            return new AiAssistResponse(normalizedAction, safeText, output, "local-fallback", false);
        }

        try {
            String activeProvider = resolveProvider();
            if ("gemini".equals(activeProvider)) {
                String output = callGemini(normalizedAction, safeText);
                return new AiAssistResponse(normalizedAction, safeText, output, geminiModel, true);
            }

            String output = callOpenAi(normalizedAction, safeText);
            return new AiAssistResponse(normalizedAction, safeText, output, openAiModel, true);
        } catch (Exception ex) {
            String output = fallbackTransform(normalizedAction, safeText);
            String reason = ex.getMessage() == null ? "unknown" : ex.getMessage();
            return new AiAssistResponse(normalizedAction, safeText, output, "local-fallback: " + reason, isConfigured());
        }
    }

    private boolean isConfigured() {
        if ("openai".equals(provider)) {
            return !openAiApiKey.isBlank();
        }

        if ("gemini".equals(provider)) {
            return !geminiApiKey.isBlank();
        }

        return !openAiApiKey.isBlank() || !geminiApiKey.isBlank();
    }

    private String resolveProvider() {
        if ("openai".equals(provider) || "gemini".equals(provider)) {
            return provider;
        }

        if (!openAiApiKey.isBlank()) {
            return "openai";
        }

        if (!geminiApiKey.isBlank()) {
            return "gemini";
        }

        return "none";
    }

    private String normalizeAction(String action) {
        String value = action == null ? "" : action.trim().toLowerCase(Locale.ROOT);
        return switch (value) {
            case "rewrite", "summarize", "fix_grammar" -> value;
            default -> "rewrite";
        };
    }

    private String callOpenAi(String action, String text) throws IOException, InterruptedException {
        String systemPrompt = switch (action) {
            case "summarize" -> "Summarize the text in concise bullet points. Keep key facts only.";
            case "fix_grammar" -> "Correct grammar and punctuation while preserving meaning and tone.";
            default -> "Rewrite this text to be clearer and more professional while preserving meaning.";
        };

        String payload = objectMapper.createObjectNode()
                .put("model", openAiModel)
                .put("temperature", 0.2)
                .set("input", objectMapper.createArrayNode()
                        .add(objectMapper.createObjectNode()
                                .put("role", "system")
                                .set("content", objectMapper.createArrayNode()
                                        .add(objectMapper.createObjectNode()
                                                .put("type", "input_text")
                                                .put("text", systemPrompt))))
                        .add(objectMapper.createObjectNode()
                                .put("role", "user")
                                .set("content", objectMapper.createArrayNode()
                                        .add(objectMapper.createObjectNode()
                                                .put("type", "input_text")
                                                .put("text", text)))))
                .toString();

        HttpRequest request = HttpRequest.newBuilder(URI.create(openAiEndpoint))
                .header("Authorization", "Bearer " + openAiApiKey)
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(45))
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        HttpResponse<String> response = geminiHttpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("OpenAI request failed with status " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        String output = extractOutputText(root);

        if (output.isBlank()) {
            throw new IllegalStateException("OpenAI returned an empty response");
        }

        return output;
    }

    private String callGemini(String action, String text) throws IOException, InterruptedException {
        String instruction = switch (action) {
            case "summarize" -> "Summarize the text in concise bullet points. Keep key facts only.";
            case "fix_grammar" -> "Correct grammar and punctuation while preserving meaning and tone.";
            default -> "Rewrite this text to be clearer and more professional while preserving meaning.";
        };

        String endpoint = String.format(geminiEndpointTemplate, geminiModel) + "?key=" + geminiApiKey;

        ObjectNode payloadNode = objectMapper.createObjectNode();
        ArrayNode contents = objectMapper.createArrayNode();
        ObjectNode contentItem = objectMapper.createObjectNode();
        ArrayNode parts = objectMapper.createArrayNode();
        parts.add(objectMapper.createObjectNode().put("text", instruction + "\n\nText:\n" + text));
        contentItem.set("parts", parts);
        contents.add(contentItem);
        payloadNode.set("contents", contents);
        payloadNode.set("generationConfig", objectMapper.createObjectNode()
            .put("temperature", 0.2)
            .put("maxOutputTokens", 512));

        String payload = payloadNode.toString();

        if (geminiInsecureSkipTlsVerify) {
            return callGeminiViaCurl(endpoint, payload);
        }

        HttpRequest request = HttpRequest.newBuilder(URI.create(endpoint))
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(45))
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("Gemini request failed with status " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        JsonNode candidates = root.path("candidates");
        if (!candidates.isArray() || candidates.isEmpty()) {
            throw new IllegalStateException("Gemini returned no candidates");
        }

        StringBuilder output = new StringBuilder();
        for (JsonNode part : candidates.get(0).path("content").path("parts")) {
            String chunk = part.path("text").asText("");
            if (!chunk.isBlank()) {
                if (!output.isEmpty()) {
                    output.append("\n");
                }
                output.append(chunk.trim());
            }
        }

        String result = output.toString().trim();
        if (result.isBlank()) {
            throw new IllegalStateException("Gemini returned an empty response");
        }

        return result;
    }

    private String callGeminiViaCurl(String endpoint, String payload) throws IOException, InterruptedException {
        List<String> command = new ArrayList<>();
        command.add("curl.exe");
        command.add("--silent");
        command.add("--show-error");
        command.add("--insecure");
        command.add("-X");
        command.add("POST");
        command.add(endpoint);
        command.add("-H");
        command.add("Content-Type: application/json");
        command.add("--data-binary");
        command.add("@-");

        Process process = new ProcessBuilder(command).redirectErrorStream(true).start();
        process.getOutputStream().write(payload.getBytes(StandardCharsets.UTF_8));
        process.getOutputStream().flush();
        process.getOutputStream().close();
        byte[] outputBytes = process.getInputStream().readAllBytes();
        int exitCode = process.waitFor();
        String output = new String(outputBytes, StandardCharsets.UTF_8).trim();

        if (exitCode != 0) {
            throw new IllegalStateException("Gemini curl request failed with exit code " + exitCode + ": " + output);
        }

        JsonNode root = objectMapper.readTree(output);
        JsonNode errorNode = root.path("error");
        if (!errorNode.isMissingNode() && !errorNode.isNull()) {
            throw new IllegalStateException("Gemini API error: " + errorNode.path("message").asText("unknown"));
        }

        JsonNode candidates = root.path("candidates");
        if (!candidates.isArray() || candidates.isEmpty()) {
            throw new IllegalStateException("Gemini returned no candidates");
        }

        StringBuilder content = new StringBuilder();
        for (JsonNode part : candidates.get(0).path("content").path("parts")) {
            String chunk = part.path("text").asText("");
            if (!chunk.isBlank()) {
                if (!content.isEmpty()) {
                    content.append("\n");
                }
                content.append(chunk.trim());
            }
        }

        String result = content.toString().trim();
        if (result.isBlank()) {
            throw new IllegalStateException("Gemini returned an empty response");
        }

        return result;
    }

    private String extractOutputText(JsonNode root) {
        JsonNode directOutputText = root.path("output_text");
        if (directOutputText.isTextual()) {
            return directOutputText.asText().trim();
        }

        JsonNode outputArray = root.path("output");
        if (!outputArray.isArray()) {
            return "";
        }

        StringBuilder output = new StringBuilder();
        for (JsonNode outputItem : outputArray) {
            JsonNode content = outputItem.path("content");
            if (!content.isArray()) {
                continue;
            }
            for (JsonNode contentItem : content) {
                String type = contentItem.path("type").asText("");
                if ("output_text".equals(type)) {
                    String text = contentItem.path("text").asText("");
                    if (!text.isBlank()) {
                        if (!output.isEmpty()) {
                            output.append("\n");
                        }
                        output.append(text.trim());
                    }
                }
            }
        }

        return output.toString().trim();
    }

    private String fallbackTransform(String action, String text) {
        return switch (action) {
            case "summarize" -> summarizeFallback(text);
            case "fix_grammar" -> grammarFallback(text);
            default -> rewriteFallback(text);
        };
    }

    private String rewriteFallback(String text) {
        String compact = text.replaceAll("\\s+", " ").trim();
        if (compact.isEmpty()) {
            return compact;
        }
        return "Rewritten draft: " + Character.toUpperCase(compact.charAt(0)) + compact.substring(1);
    }

    private String summarizeFallback(String text) {
        String[] sentences = text.trim().split("(?<=[.!?])\\s+");
        int limit = Math.min(sentences.length, 3);
        if (limit == 0) {
            return "";
        }

        StringBuilder summary = new StringBuilder();
        for (int i = 0; i < limit; i++) {
            String sentence = sentences[i].trim();
            if (sentence.isEmpty()) {
                continue;
            }
            summary.append("- ").append(sentence).append("\n");
        }
        return summary.toString().trim();
    }

    private String grammarFallback(String text) {
        String normalized = text.replaceAll("\\s+", " ").trim();
        if (normalized.isEmpty()) {
            return normalized;
        }
        String capitalized = Character.toUpperCase(normalized.charAt(0)) + normalized.substring(1);
        if (!capitalized.endsWith(".") && !capitalized.endsWith("!") && !capitalized.endsWith("?")) {
            capitalized += ".";
        }
        return capitalized;
    }
}
