package estudo;

import java.util.*;

/** Leitura e escrita de JSON mínimas, sem dependências externas. */
final class Json {
  private final String s;
  private int i;

  private Json(String s) { this.s = s; }

  static Object parse(String texto) {
    Json p = new Json(texto);
    p.espaco();
    return p.valor();
  }

  private void espaco() {
    while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
  }

  private Object valor() {
    espaco();
    char c = s.charAt(i);
    switch (c) {
      case '{': return objeto();
      case '[': return lista();
      case '"': return texto();
      case 't': i += 4; return Boolean.TRUE;
      case 'f': i += 5; return Boolean.FALSE;
      case 'n': i += 4; return null;
      default: return numero();
    }
  }

  private Map<String, Object> objeto() {
    Map<String, Object> m = new LinkedHashMap<>();
    i++;
    espaco();
    if (s.charAt(i) == '}') { i++; return m; }
    while (true) {
      espaco();
      String chave = texto();
      espaco();
      i++; // dois-pontos
      m.put(chave, valor());
      espaco();
      if (s.charAt(i++) == '}') return m;
    }
  }

  private List<Object> lista() {
    List<Object> l = new ArrayList<>();
    i++;
    espaco();
    if (s.charAt(i) == ']') { i++; return l; }
    while (true) {
      l.add(valor());
      espaco();
      if (s.charAt(i++) == ']') return l;
    }
  }

  private String texto() {
    StringBuilder b = new StringBuilder();
    i++; // aspas de abertura
    while (true) {
      char c = s.charAt(i++);
      if (c == '"') break;
      if (c == '\\') {
        char e = s.charAt(i++);
        switch (e) {
          case 'n': b.append('\n'); break;
          case 't': b.append('\t'); break;
          case 'r': b.append('\r'); break;
          case 'b': b.append('\b'); break;
          case 'f': b.append('\f'); break;
          case 'u': b.append((char) Integer.parseInt(s.substring(i, i + 4), 16)); i += 4; break;
          default: b.append(e);
        }
      } else {
        b.append(c);
      }
    }
    return b.toString();
  }

  private Number numero() {
    int inicio = i;
    while (i < s.length() && "+-0123456789.eE".indexOf(s.charAt(i)) >= 0) i++;
    String t = s.substring(inicio, i);
    if (t.contains(".") || t.contains("e") || t.contains("E")) return Double.valueOf(t);
    return Long.valueOf(t);
  }

  static String toJson(Object o) {
    StringBuilder b = new StringBuilder();
    escrever(b, o);
    return b.toString();
  }

  private static void escrever(StringBuilder b, Object o) {
    if (o == null) {
      b.append("null");
    } else if (o instanceof String str) {
      b.append('"').append(escapar(str)).append('"');
    } else if (o instanceof Number || o instanceof Boolean) {
      b.append(o);
    } else if (o instanceof Map<?, ?> m) {
      b.append('{');
      boolean primeiro = true;
      for (Map.Entry<?, ?> e : m.entrySet()) {
        if (!primeiro) b.append(',');
        primeiro = false;
        b.append('"').append(escapar(String.valueOf(e.getKey()))).append("\":");
        escrever(b, e.getValue());
      }
      b.append('}');
    } else if (o instanceof Collection<?> c) {
      b.append('[');
      boolean primeiro = true;
      for (Object x : c) {
        if (!primeiro) b.append(',');
        primeiro = false;
        escrever(b, x);
      }
      b.append(']');
    } else {
      b.append('"').append(escapar(o.toString())).append('"');
    }
  }

  static String escapar(String t) {
    StringBuilder b = new StringBuilder();
    for (char c : t.toCharArray()) {
      switch (c) {
        case '"': b.append("\\\""); break;
        case '\\': b.append("\\\\"); break;
        case '\n': b.append("\\n"); break;
        case '\r': b.append("\\r"); break;
        case '\t': b.append("\\t"); break;
        default:
          if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
          else b.append(c);
      }
    }
    return b.toString();
  }
}
