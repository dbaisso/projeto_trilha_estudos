package estudo;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.*;
import java.util.concurrent.Executors;

/**
 * Servidor local do painel de estudo. Escuta só em 127.0.0.1.
 *
 * GET  /api/saude
 * GET  /api/playlist?url=...      -> titulo, canal, videos[{id,titulo,url}]
 * GET  /api/transcricao?id=...    -> id, texto
 * POST /api/exercicios            -> exercicios, gabarito (corpo JSON: base[], quantidade)
 * POST /api/registro              -> acrescenta linhas ao arquivo de registro local (corpo JSON: linhas[])
 */
public final class Main {

  @FunctionalInterface
  interface Acao { String executar(HttpExchange ex) throws Exception; }

  public static void main(String[] args) throws IOException {
    int porta = Integer.parseInt(System.getenv().getOrDefault("PORTA", "8787"));
    HttpServer servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", porta), 0);
    servidor.createContext("/api/saude", ex -> rota(ex, e -> "{\"ok\":true}"));
    servidor.createContext("/api/playlist", ex -> rota(ex, Main::playlist));
    servidor.createContext("/api/transcricao", ex -> rota(ex, Main::transcricao));
    servidor.createContext("/api/exercicios", ex -> rota(ex, Main::exercicios));
    servidor.createContext("/api/registro", ex -> rota(ex, Main::registro));
    servidor.setExecutor(Executors.newFixedThreadPool(4));
    servidor.start();
    System.out.println("Servidor do painel de estudo em http://127.0.0.1:" + porta);
  }

  static void rota(HttpExchange ex, Acao acao) throws IOException {
    try {
      cabecalhos(ex);
      if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) {
        ex.sendResponseHeaders(204, -1);
        return;
      }
      enviar(ex, 200, acao.executar(ex));
    } catch (IllegalArgumentException e) {
      enviar(ex, 400, erro(e));
    } catch (Exception e) {
      enviar(ex, 500, erro(e));
    } finally {
      ex.close();
    }
  }

  static void cabecalhos(HttpExchange ex) {
    var h = ex.getResponseHeaders();
    h.add("Access-Control-Allow-Origin", "*");
    h.add("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    h.add("Access-Control-Allow-Headers", "Content-Type");
    h.add("Access-Control-Allow-Private-Network", "true");
  }

  static void enviar(HttpExchange ex, int status, String corpo) throws IOException {
    byte[] bytes = corpo.getBytes(StandardCharsets.UTF_8);
    ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
    ex.sendResponseHeaders(status, bytes.length);
    try (var saida = ex.getResponseBody()) {
      saida.write(bytes);
    }
  }

  static String erro(Exception e) {
    String msg = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
    return Json.toJson(Map.of("erro", msg));
  }

  static String parametro(HttpExchange ex, String nome) {
    String q = ex.getRequestURI().getRawQuery();
    if (q != null) {
      for (String par : q.split("&")) {
        String[] kv = par.split("=", 2);
        if (kv.length == 2 && kv[0].equals(nome)) {
          return URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
        }
      }
    }
    throw new IllegalArgumentException("Falta o parâmetro '" + nome + "'.");
  }

  static String playlist(HttpExchange ex) throws Exception {
    YtDlp.Playlist p = YtDlp.playlist(parametro(ex, "url"));
    List<Map<String, Object>> videos = new ArrayList<>();
    for (YtDlp.Video v : p.videos()) {
      videos.add(Map.of("id", v.id(), "titulo", v.titulo(), "url", v.url()));
    }
    Map<String, Object> saida = new LinkedHashMap<>();
    saida.put("titulo", p.titulo());
    saida.put("canal", p.canal());
    saida.put("videos", videos);
    return Json.toJson(saida);
  }

  static String transcricao(HttpExchange ex) throws Exception {
    String id = parametro(ex, "id");
    return Json.toJson(Map.of("id", id, "texto", YtDlp.transcricao(id)));
  }

  static String exercicios(HttpExchange ex) throws Exception {
    String corpo = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    Map<?, ?> pedido = (Map<?, ?>) Json.parse(corpo);
    int qtd = 15;
    if (pedido.get("quantidade") instanceof Number n) qtd = n.intValue();
    qtd = Math.max(10, Math.min(20, qtd));
    Object base = pedido.get("base");
    if (!(base instanceof List<?> itens) || itens.isEmpty()) {
      throw new IllegalArgumentException("Envie pelo menos um item em 'base'.");
    }
    String resposta = IA.perguntar(Exercicios.montarPrompt(itens, qtd), 4000);
    return Json.toJson(Exercicios.separar(resposta));
  }

  /** Arquivo de registro fica só no computador de quem roda o servidor (não aparece na página). */
  static Path arquivoRegistro() {
    return Path.of(System.getenv().getOrDefault("REGISTRO", "registro/atividades.txt"));
  }

  static String registro(HttpExchange ex) throws Exception {
    if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) throw new IllegalArgumentException("Use POST.");
    String corpo = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    Map<?, ?> pedido = (Map<?, ?>) Json.parse(corpo);
    if (!(pedido.get("linhas") instanceof List<?> linhas)) throw new IllegalArgumentException("Envie 'linhas'.");
    StringBuilder b = new StringBuilder();
    int gravadas = 0;
    for (Object l : linhas) {
      if (l instanceof String s) {
        b.append(s.replaceAll("[\\r\\n]+", " ")).append('\n');
        gravadas++;
      }
    }
    Path arq = arquivoRegistro();
    if (arq.getParent() != null) Files.createDirectories(arq.getParent());
    Files.writeString(arq, b.toString(), StandardCharsets.UTF_8,
        StandardOpenOption.CREATE, StandardOpenOption.APPEND);
    return Json.toJson(Map.of("gravadas", gravadas, "arquivo", arq.toAbsolutePath().toString()));
  }
}
