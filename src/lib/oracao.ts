const AMEM = /^Amém\.?$/i
const ROTULO_NOTA = /^[—–-]+\s*Nota de acolhimento\s*[—–-]+$/i
// Qualquer rótulo de seção, como "— Reflexão —".
const ROTULO = /^[—–-]+\s*\S.*?\s*[—–-]+$/
const ASPAS = /^["“«']/

/**
 * Corta a oração após a última linha que é só "Amém". Depois dela, a "— Nota de acolhimento —" (protocolo de crise
 * do prompt) vira `nota`: vai até o próximo rótulo ou o primeiro parágrafo entre aspas (os versículos). O resto,
 * reflexão inclusa, vira o versículo.
 */
export function separarVersiculo(texto: string): { oracao: string; nota: string | null; versiculo: string | null } {
  const linhas = texto.split(/\r?\n/)
  const fim = linhas.findLastIndex((l) => AMEM.test(l.trim()))
  if (fim < 0) return { oracao: texto, nota: null, versiculo: null }
  const depois = linhas.slice(fim + 1)
  const rotulo = depois.findIndex((l) => ROTULO_NOTA.test(l.trim()))
  let nota: string | null = null
  let resto = depois
  if (rotulo >= 0) {
    let ate = rotulo + 1
    for (; ate < depois.length; ate++) {
      const l = depois[ate]!.trim()
      const inicioDeParagrafo = ate === rotulo + 1 || depois[ate - 1]!.trim() === ""
      if (ROTULO.test(l) || (inicioDeParagrafo && ASPAS.test(l))) break
    }
    nota = depois.slice(rotulo + 1, ate).join("\n").trim() || null
    resto = [...depois.slice(0, rotulo), ...depois.slice(ate)]
  }
  return {
    oracao: linhas.slice(0, fim + 1).join("\n").trimEnd(),
    nota,
    versiculo: resto.join("\n").trim() || null,
  }
}
