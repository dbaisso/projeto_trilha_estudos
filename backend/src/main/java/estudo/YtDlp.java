package estudo;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.regex.*;
import java.util.stream.*;

/** Chama o yt-dlp para ler playlists e baixar legendas. */
final class YtDlp {
  static final String BIN = System.getenv().getOrDefault("YTDLP", "yt-dlp");
  private static final Pattern LISTA = Pattern.compile("[?&]list=([A-Za-z0-9_-]+)");
  private static final Pattern ID_PLAYLIST_SOLTO = Pattern.compile("^[A-Za-z0-9_-]{10,}$");
  private static final Pattern ID_VIDEO = Pattern.compile("^[A-Za-z0-9_-]{11}$");

  record Video(String id, String titulo, String url) {}
  record Playlist(String titulo, String canal, List<Video> videos) {}

  static Playlist playlist(String entrada) throws IOException, InterruptedException {
    String id = idDaPlaylist(entrada);
    String url = "https://www.youtube.com/playlist?list=" + id;
    String saida = rodar(List.of(
        "--flat-playlist", "--no-warnings",
        "--print", "%(playlist_title)s\t%(channel)s\t%(title)s\t%(id)s",
        url));
    String titulo = "";
    String canal = "";
    List<Video> videos = new ArrayList<>();
    for (String linha : saida.split("\\R")) {
      String[] c = linha.split("\t", -1);
      if (c.length < 4) continue;
      if (titulo.isEmpty() && !c[0].equals("NA")) titulo = c[0];
      if (canal.isEmpty() && !c[1].equals("NA")) canal = c[1];
      String videoId = c[3].trim();
      if (!ID_VIDEO.matcher(videoId).matches()) continue;
      String nome = c[2].equals("NA") ? "Vídeo sem título" : c[2];
      videos.add(new Video(videoId, nome, "https://www.youtube.com/watch?v=" + videoId));
    }
    if (videos.isEmpty()) throw new IllegalStateException("Nenhum vídeo encontrado. A playlist pode ser privada.");
    return new Playlist(titulo, canal, videos);
  }

  static String idDaPlaylist(String entrada) {
    String s = entrada.trim();
    Matcher m = LISTA.matcher(s);
    if (m.find()) return m.group(1);
    if (ID_PLAYLIST_SOLTO.matcher(s).matches()) return s;
    throw new IllegalArgumentException("Não encontrei o ID da playlist no link.");
  }

  /** Baixa as legendas (manuais ou automáticas) e devolve o texto corrido. */
  static String transcricao(String videoId) throws IOException, InterruptedException {
    if (!ID_VIDEO.matcher(videoId).matches()) throw new IllegalArgumentException("ID de vídeo inválido.");
    Path pasta = Files.createTempDirectory("legenda-");
    try {
      rodar(List.of(
          "--skip-download", "--no-warnings",
          "--write-subs", "--write-auto-subs",
          "--sub-langs", "pt.*,en.*",
          "--sub-format", "vtt",
          "-o", pasta.resolve("%(id)s.%(ext)s").toString(),
          "https://www.youtube.com/watch?v=" + videoId));
      List<Path> arquivos;
      try (Stream<Path> s = Files.list(pasta)) {
        arquivos = s.filter(p -> p.toString().endsWith(".vtt")).sorted().toList();
      }
      if (arquivos.isEmpty()) throw new IllegalStateException("Este vídeo não tem legendas disponíveis.");
      Path escolhido = arquivos.stream()
          .filter(p -> p.getFileName().toString().contains(".pt"))
          .findFirst()
          .orElse(arquivos.get(0));
      return vttParaTexto(Files.readString(escolhido, StandardCharsets.UTF_8));
    } finally {
      apagar(pasta);
    }
  }

  static String vttParaTexto(String vtt) {
    StringBuilder b = new StringBuilder();
    String anterior = "";
    for (String linha : vtt.split("\\R")) {
      String l = linha.trim();
      if (l.isEmpty() || l.equals("WEBVTT") || l.startsWith("Kind:") || l.startsWith("Language:")
          || l.contains("-->") || l.matches("\\d+")) continue;
      l = l.replaceAll("<[^>]+>", "")
          .replace("&nbsp;", " ").replace("&amp;", "&")
          .replace("&#39;", "'").replace("&quot;", "\"").trim();
      if (l.isEmpty() || l.equals(anterior)) continue;
      b.append(l).append(' ');
      anterior = l;
    }
    return b.toString().replaceAll("\\s+", " ").trim();
  }

  static String rodar(List<String> args) throws IOException, InterruptedException {
    List<String> cmd = new ArrayList<>();
    cmd.add(BIN);
    cmd.addAll(args);
    Path arquivoErro = Files.createTempFile("ytdlp-", ".log");
    try {
      Process p;
      try {
        p = new ProcessBuilder(cmd).redirectError(arquivoErro.toFile()).start();
      } catch (IOException e) {
        throw new IllegalStateException("Não consegui executar o yt-dlp. Instale-o e confira o PATH, ou defina a variável YTDLP.");
      }
      p.getOutputStream().close();
      String saida = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
      if (!p.waitFor(5, TimeUnit.MINUTES)) {
        p.destroyForcibly();
        throw new IllegalStateException("O yt-dlp demorou demais.");
      }
      if (p.exitValue() != 0) {
        throw new IllegalStateException("yt-dlp falhou: " + trecho(Files.readString(arquivoErro)));
      }
      return saida;
    } finally {
      Files.deleteIfExists(arquivoErro);
    }
  }

  private static String trecho(String s) {
    String t = s.strip();
    return t.length() > 400 ? t.substring(t.length() - 400) : t;
  }

  private static void apagar(Path pasta) {
    try (Stream<Path> s = Files.walk(pasta)) {
      s.sorted(Comparator.reverseOrder()).forEach(p -> p.toFile().delete());
    } catch (IOException ignorado) {
      // pasta temporária: se não apagar, o sistema limpa depois
    }
  }
}
