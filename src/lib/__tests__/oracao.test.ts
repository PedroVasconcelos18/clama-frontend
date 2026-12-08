import { describe, it, expect } from "vitest";
import { separarVersiculo } from "../oracao";

describe("separarVersiculo", () => {
  it("separa oração e versículo depois do Amém.", () => {
    const texto = "Senhor, cuida de mim.\nAmém.\n\n“O Senhor é o meu pastor.” Salmos 23:1\n";
    expect(separarVersiculo(texto)).toEqual({
      oracao: "Senhor, cuida de mim.\nAmém.",
      versiculo: "“O Senhor é o meu pastor.” Salmos 23:1",
    });
  });

  it("sem Amém devolve o texto inteiro e versículo null", () => {
    const texto = "Senhor, cuida de mim.\nSalmos 23:1";
    expect(separarVersiculo(texto)).toEqual({ oracao: texto, versiculo: null });
  });

  it("Amém no fim sem nada depois: versículo null", () => {
    expect(separarVersiculo("Senhor, cuida de mim.\nAmém\n  \n")).toEqual({
      oracao: "Senhor, cuida de mim.\nAmém",
      versiculo: null,
    });
  });

  it("usa o último Amém quando há mais de um", () => {
    const texto = "Primeira parte.\nAmém.\nSegunda parte.\nAmém\nJoão 3:16";
    expect(separarVersiculo(texto)).toEqual({
      oracao: "Primeira parte.\nAmém.\nSegunda parte.\nAmém",
      versiculo: "João 3:16",
    });
  });
});
