import { type ComponentProps } from "react";
import { render, screen, fireEvent, within, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { StickyNav } from "../StickyNav";
import { SessaoProvider } from "@/contexts/SessaoContext";
import * as sessao from "@/contexts/SessaoContext";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

beforeEach(() => {
  // Garante que SessaoProvider inicia anônimo (sem state em localStorage).
  localStorage.clear();
});

function renderNav(props: ComponentProps<typeof StickyNav> = {}) {
  mockNavigate.mockReset();
  return render(
    <MemoryRouter>
      <SessaoProvider>
        <StickyNav {...props} />
      </SessaoProvider>
    </MemoryRouter>,
  );
}

describe("StickyNav", () => {
  it("renders the 'Clamar agora' button by default", () => {
    renderNav();
    expect(screen.getByRole("button", { name: /clamar agora/i })).toBeInTheDocument();
  });

  it("calls onCtaClick when the button is clicked (when provided)", () => {
    const onCtaClick = vi.fn();
    renderNav({ onCtaClick });
    fireEvent.click(screen.getByRole("button", { name: /clamar agora/i }));
    expect(onCtaClick).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("applies opacity-0 + pointer-events-none when showCta is false", () => {
    const { container } = renderNav({ showCta: false });
    // aria-hidden removes the element from the accessibility tree entirely,
    // so getByRole cannot match it even with { hidden: true } + name filter.
    // Query directly via the DOM instead.
    const btn = container.querySelector("button")!;
    expect(btn.className).toMatch(/opacity-0/);
    expect(btn.className).toMatch(/pointer-events-none/);
    expect(btn.className).toMatch(/max-md:hidden/); // no celular não ocupa espaço
    expect(btn.getAttribute("aria-hidden")).toBe("true");
    expect(btn.getAttribute("tabindex")).toBe("-1");
  });

  it("does not apply opacity-0 when showCta is true", () => {
    renderNav({ showCta: true });
    const btn = screen.getByRole("button", { name: /clamar agora/i });
    expect(btn.className).not.toMatch(/opacity-0/);
    expect(btn.getAttribute("aria-hidden")).toBe("false");
    expect(btn.getAttribute("tabindex")).toBe("0");
  });

  it("falls back to navigate('/#fazer-pedido') when onCtaClick is not provided", () => {
    renderNav();
    fireEvent.click(screen.getByRole("button", { name: /clamar agora/i }));
    expect(mockNavigate).toHaveBeenCalledWith("/#fazer-pedido");
  });

  it("tem o link 'Como funciona' para /como-funciona", () => {
    renderNav();
    expect(within(screen.getByRole("navigation", { name: "Principal" })).getByRole("link", { name: /como funciona/i })).toHaveAttribute("href", "/como-funciona");
  });

  it("anônimo vê 'Entrar'; logado vê a inicial e 'Sua jornada'", async () => {
    renderNav();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login?aba=entrar");
    cleanup();
    vi.spyOn(sessao, "useSessao").mockReturnValue({
      usuario: { nomeCompleto: "maria silva" },
      logout: vi.fn(),
    } as never);
    renderNav();
    const jornada = screen.getByRole("link", { name: "Sua jornada" });
    expect(jornada).toHaveTextContent("M");
    // sem CSS o jsdom não esconde nada: garante que o rótulo nunca usa display:none
    expect(jornada.querySelector(".hidden")).toBeNull();
    expect(screen.queryByRole("link", { name: "Entrar" })).toBeNull();
  });

  it("tabbar tem 5 atalhos, com o Mural (Onda 2)", () => {
    renderNav();
    const tabbar = screen.getByRole("navigation", { name: "Atalhos" });
    const nomes = within(tabbar).getAllByRole("link").map((a) => a.textContent);
    expect(nomes).toEqual(["Início", "Clamar", "Mural", "Jornada", "Como funciona"]);
    expect(within(tabbar).getByRole("link", { name: "Mural" })).toHaveAttribute("href", "/mural");
  });

  it.each(["/entrega", "/confirmar", "/confirmado", "/confirmacao"])("tabbar destaca 'Clamar' em %s", (rota) => {
    render(
      <MemoryRouter initialEntries={[rota]}>
        <SessaoProvider>
          <StickyNav />
        </SessaoProvider>
      </MemoryRouter>,
    );
    const tabbar = screen.getByRole("navigation", { name: "Atalhos" });
    expect(within(tabbar).getByRole("link", { name: "Clamar" })).toHaveAttribute("aria-current", "page");
    expect(within(tabbar).getByRole("link", { name: "Início" })).not.toHaveAttribute("aria-current");
  });

  it("tabbar 'Clamar' chama onCtaClick quando existe", () => {
    const onCtaClick = vi.fn();
    renderNav({ onCtaClick, showCta: false });
    fireEvent.click(within(screen.getByRole("navigation", { name: "Atalhos" })).getByRole("link", { name: "Clamar" }));
    expect(onCtaClick).toHaveBeenCalledTimes(1);
  });
})
