import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SessaoProvider } from "@/contexts/SessaoContext";
import { describe, it, expect } from "vitest";

import Confirmado from "../Confirmado";

function renderAt(path: string, state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[state ? { pathname: path, state } : path]}>
      <SessaoProvider>
      <Confirmado />
    </SessaoProvider>
    </MemoryRouter>,
  );
}

describe("Confirmado (/confirmado)", () => {
  it("?pedido_id= sem e-mail no state não tem mais a tela de preparo: link inválido", () => {
    renderAt("/confirmado?pedido_id=uuid-123");
    expect(screen.getByText(/Link inválido ou incompleto/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Acompanhar minha oração/i })).toBeNull();
  });

  it("sem e-mail no state: mostra pastoral de link inválido", () => {
    renderAt("/confirmado");

    expect(
      screen.getByText(/Link inválido ou incompleto/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: /Sua oração está sendo preparada/i,
      }),
    ).not.toBeInTheDocument();

    const novoPedidoBtn = screen.getByRole("link", {
      name: /Fazer um novo pedido/i,
    });
    expect(novoPedidoBtn).toBeInTheDocument();
  });

  it("com o e-mail no state: 'Confira seu e-mail'", () => {
    renderAt("/confirmado", { email: "maria@example.com" });
    expect(screen.getByRole("heading", { name: /confira seu e-mail/i })).toBeInTheDocument();
    expect(screen.getByText(/maria@example\.com/)).toBeInTheDocument();
    const texto = screen.getByText(/Enviamos um link/).textContent ?? "";
    expect(texto).toMatch(/24 horas/);
    expect(texto).toMatch(/spam/i);
    expect(screen.queryByText(/link inválido/i)).toBeNull();
  });
});
