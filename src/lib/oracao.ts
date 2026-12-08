const AMEM = /^Amém\.?$/i

/** Corta a oração após a última linha que é só "Amém"; o resto vira o versículo. */
export function separarVersiculo(texto: string): { oracao: string; versiculo: string | null } {
  const linhas = texto.split(/\r?\n/)
  const fim = linhas.findLastIndex((l) => AMEM.test(l.trim()))
  if (fim < 0) return { oracao: texto, versiculo: null }
  return {
    oracao: linhas.slice(0, fim + 1).join("\n").trimEnd(),
    versiculo: linhas.slice(fim + 1).join("\n").trim() || null,
  }
}
