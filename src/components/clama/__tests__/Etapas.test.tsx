import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Etapas } from "../Etapas";

describe("Etapas", () => {
  it.each([1, 2, 3] as const)("marca aria-current só na etapa %i", (atual) => {
    render(<Etapas atual={atual} />);
    const itens = screen.getAllByRole("listitem");
    expect(itens.map((li) => li.textContent)).toEqual(["Clamor", "Entrega", "Oração"]);
    itens.forEach((li, i) => {
      if (i + 1 === atual) expect(li).toHaveAttribute("aria-current", "step");
      else expect(li).not.toHaveAttribute("aria-current");
    });
  });
});
