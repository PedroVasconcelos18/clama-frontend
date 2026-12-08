import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Button } from "../button";

describe("Button", () => {
  it("variante v2 não herda a altura h-8 do size padrão e seta acrescenta o ícone", () => {
    render(<Button variant="ouro" seta>Seguir</Button>);
    const b = screen.getByRole("button", { name: "Seguir" });
    expect(b.className).toContain("min-h-[52px]");
    expect(b.className).not.toContain("h-8");
    expect(b.querySelector("svg")).not.toBeNull();
  });

  it("variantes antigas continuam com o size padrão e sem seta", () => {
    render(<Button variant="outline">Antigo</Button>);
    const b = screen.getByRole("button", { name: "Antigo" });
    expect(b.className).toContain("h-8");
    expect(b.querySelector("svg")).toBeNull();
  });
});
