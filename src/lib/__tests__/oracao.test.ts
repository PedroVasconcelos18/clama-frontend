import { describe, it, expect } from "vitest";
import { separarVersiculo } from "../oracao";

describe("separarVersiculo", () => {
  it("separa oração e versículo depois do Amém.", () => {
    const texto = "Senhor, cuida de mim.\nAmém.\n\n“O Senhor é o meu pastor.” Salmos 23:1\n";
    expect(separarVersiculo(texto)).toEqual({
      oracao: "Senhor, cuida de mim.\nAmém.",
      nota: null,
      versiculo: "“O Senhor é o meu pastor.” Salmos 23:1",
    });
  });

  it("sem Amém devolve o texto inteiro e versículo null", () => {
    const texto = "Senhor, cuida de mim.\nSalmos 23:1";
    expect(separarVersiculo(texto)).toEqual({ oracao: texto, nota: null, versiculo: null });
  });

  it("Amém no fim sem nada depois: versículo null", () => {
    expect(separarVersiculo("Senhor, cuida de mim.\nAmém\n  \n")).toEqual({
      oracao: "Senhor, cuida de mim.\nAmém",
      nota: null,
      versiculo: null,
    });
  });

  it("usa o último Amém quando há mais de um", () => {
    const texto = "Primeira parte.\nAmém.\nSegunda parte.\nAmém\nJoão 3:16";
    expect(separarVersiculo(texto)).toEqual({
      oracao: "Primeira parte.\nAmém.\nSegunda parte.\nAmém",
      nota: null,
      versiculo: "João 3:16",
    });
  });

  describe("nota de acolhimento", () => {
    const ORACAO = "Senhor, cuida de mim.\nAmém."
    const NOTA = "Ana, procure ajuda agora. Ligue para o CVV 188."
    const VERSO = "\"O Senhor é o meu pastor.\" — Salmos 23:1 (ARA)"

    it("amém + nota + versículo: a nota sai do versículo, sem o rótulo", () => {
      const texto = `${ORACAO}\n\n— Nota de acolhimento —\n${NOTA}\n\n${VERSO}`
      expect(separarVersiculo(texto)).toEqual({ oracao: ORACAO, nota: NOTA, versiculo: VERSO })
    })

    it("nota com dois parágrafos mantém a quebra entre eles", () => {
      const texto = `${ORACAO}\n\n— Nota de acolhimento —\n${NOTA}\n\nSe estiver em risco, SAMU 192.\n\n“Vinde a mim.” — Mateus 11:28 (ARA)`
      expect(separarVersiculo(texto)).toEqual({
        oracao: ORACAO,
        nota: `${NOTA}\n\nSe estiver em risco, SAMU 192.`,
        versiculo: "“Vinde a mim.” — Mateus 11:28 (ARA)",
      })
    })

    it("nota sem versículo: versículo null", () => {
      const texto = `${ORACAO}\n\n  — Nota de acolhimento —  \n${NOTA}\n`
      expect(separarVersiculo(texto)).toEqual({ oracao: ORACAO, nota: NOTA, versiculo: null })
    })

    it("a nota termina no próximo rótulo; a reflexão segue com o versículo", () => {
      const texto = `${ORACAO}\n\n— Nota de acolhimento —\n${NOTA}\n\n— Reflexão —\nAna, Deus está perto.\n\n${VERSO}`
      expect(separarVersiculo(texto)).toEqual({
        oracao: ORACAO,
        nota: NOTA,
        versiculo: `— Reflexão —\nAna, Deus está perto.\n\n${VERSO}`,
      })
    })

    it("aceita o rótulo com hífen ou meia-risca", () => {
      for (const rotulo of ["- Nota de acolhimento -", "– Nota de acolhimento –", "--Nota de acolhimento--"]) {
        expect(separarVersiculo(`${ORACAO}\n${rotulo}\n${NOTA}\n\n${VERSO}`)).toEqual({
          oracao: ORACAO,
          nota: NOTA,
          versiculo: VERSO,
        })
      }
    })

    it("versículo com aspas angulares ou simples também encerra a nota", () => {
      for (const verso of ["«Vinde a mim.» Mateus 11:28", "'Vinde a mim.' Mateus 11:28"]) {
        expect(separarVersiculo(`${ORACAO}\n— Nota de acolhimento —\n${NOTA}\n\n${verso}`).versiculo).toBe(verso)
      }
    })

    it("sem rótulo de nota, tudo depois do Amém continua sendo versículo", () => {
      const texto = `${ORACAO}\n\n— Reflexão —\nAna, Deus está perto.\n\n${VERSO}`
      expect(separarVersiculo(texto)).toEqual({
        oracao: ORACAO,
        nota: null,
        versiculo: `— Reflexão —\nAna, Deus está perto.\n\n${VERSO}`,
      })
    })

    it("rótulo de nota vazio: nota null", () => {
      expect(separarVersiculo(`${ORACAO}\n— Nota de acolhimento —\n\n${VERSO}`)).toEqual({
        oracao: ORACAO,
        nota: null,
        versiculo: VERSO,
      })
    })

    it("sem Amém, o rótulo não é procurado", () => {
      const texto = `Senhor.\n— Nota de acolhimento —\n${NOTA}`
      expect(separarVersiculo(texto)).toEqual({ oracao: texto, nota: null, versiculo: null })
    })
  })
});
