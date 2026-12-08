import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, Link } from "react-router-dom";
import { describe, it, expect } from "vitest";
import { FocoNoTitulo } from "@/App";

describe("FocoNoTitulo", () => {
  it("foca o h1 na troca de rota, não na carga inicial", () => {
    render(
      <MemoryRouter initialEntries={["/a"]}>
        <FocoNoTitulo />
        <Link to="/b">ir</Link>
        <Routes>
          <Route path="/a" element={<h1>A</h1>} />
          <Route path="/b" element={<h1>B</h1>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(screen.getByText("ir"));
    const h1 = screen.getByRole("heading", { name: "B" });
    expect(h1).toHaveFocus();
    expect(h1).toHaveAttribute("tabindex", "-1");
  });
});
