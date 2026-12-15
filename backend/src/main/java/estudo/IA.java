package estudo;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;

/** Chamada à API de mensagens da Anthropic, sem dependências externas. */
final class IA {
  static final String CHAVE = System.getenv("ANTHROPIC_API_KEY");
  static final String MODELO = System.getenv().getOrDefault("MODELO_IA", "claude-haiku-5-5");
  private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();

  static String perguntar(String prompt, int maxTokens) throws IOException, InterruptedException {
    if (CHAVE == null || CHAVE.isBlank()) {
      throw new IllegalStateException("Defina a variável ANTHROPIC_API_KEY para usar a IA.");
    }
    Map<String, Object> corpo = new LinkedHashMap<>();
    corpo.put("model", MODELO);
    corpo.put("max_tokens", maxTokens);
    corpo.put("messages", List.of(Map.of("role", "user", "content", prompt)));
    HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.anthropic.com/v1/messages"))
        .timeout(Duration.ofMinutes(3))
        .header("x-api-key", CHAVE)
        .header("anthropic-version", "2023-06-01")
        .header("content-type", "application/json")
        .POST(HttpRequest.BodyPublishers.ofString(Json.toJson(corpo), StandardCharsets.UTF_8))
        .build();
    HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
    if (resp.statusCode() != 200) {
      throw new IllegalStateException("A API da IA respondeu " + resp.statusCode() + ".");
    }
    Map<?, ?> json = (Map<?, ?>) Json.parse(resp.body());
    StringBuilder texto = new StringBuilder();
    for (Object bloco : (List<?>) json.get("content")) {
      Map<?, ?> b = (Map<?, ?>) bloco;
      if ("text".equals(b.get("type"))) texto.append(b.get("text"));
    }
    return texto.toString();
  }
}
