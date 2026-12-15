package estudo;

import java.util.*;

/** Monta o pedido de lição de casa e separa exercícios do gabarito. */
final class Exercicios {

  static String montarPrompt(List<?> base, int qtd) {
    StringBuilder lista = new StringBuilder();
    for (Object o : base) {
      if (!(o instanceof Map<?, ?> m)) continue;
      lista.append("- ").append(campo(m, "titulo"));
      if (!campo(m, "resumo").isBlank()) lista.append(". Resumo do aluno: ").append(campo(m, "resumo"));
      if (!campo(m, "palavrasChave").isBlank()) lista.append(". Palavras-chave: ").append(campo(m, "palavrasChave"));
      if (!campo(m, "transcricao").isBlank()) lista.append(". Transcrição (trecho): ").append(limitar(campo(m, "transcricao"), 12000));
      lista.append('\n');
    }
    String instrucoes = """
        Crie uma lição de casa com exatamente QTD exercícios em português, com base nos conteúdos abaixo.
        Regras:
        - Use os resumos e as palavras-chave do aluno como base principal.
        - Misture: cálculo direto, interpretação de conceito, aplicação em problema e alguns desafios.
        - Ordem crescente de dificuldade. Numere de 1 a QTD.
        - Não escreva as respostas nos exercícios.
        Depois dos exercícios, escreva uma linha com exatamente "GABARITO:" e uma linha por exercício com a resposta curta.

        Conteúdos:
        """.replace("QTD", String.valueOf(qtd));
    return instrucoes + lista;
  }

  static Map<String, String> separar(String resposta) {
    String marca = "GABARITO:";
    int i = resposta.toUpperCase(Locale.ROOT).indexOf(marca);
    String exercicios = (i >= 0 ? resposta.substring(0, i) : resposta).strip();
    String gabarito = i >= 0 ? resposta.substring(i + marca.length()).strip() : "";
    return Map.of("exercicios", exercicios, "gabarito", gabarito);
  }

  private static String campo(Map<?, ?> m, String chave) {
    Object v = m.get(chave);
    return v == null ? "" : v.toString();
  }

  private static String limitar(String s, int n) {
    return s.length() > n ? s.substring(0, n) : s;
  }
}
