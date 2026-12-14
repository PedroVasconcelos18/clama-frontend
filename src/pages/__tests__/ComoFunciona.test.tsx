import { render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach } from "vitest"
import ComoFunciona from "../ComoFunciona"
import { SessaoProvider } from "@/contexts/SessaoContext"

vi.mock("@/lib/api/metas", () => ({
  buscarMetas: vi.fn().mockResolvedValue({
    percentual: 20,
    de: "2026-11-28",
    ate: "2026-12-27",
    instituicoes: [],
  }),
}))

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn().mockResolvedValue([{ id: 1, nome: "Casa Alfa", causa: "Cestas básicas", logoUrl: null }]),
}))

beforeEach(() => localStorage.clear())

function renderPagina() {
  return render(
    <MemoryRouter>
      <SessaoProvider>
        <ComoFunciona />
      </SessaoProvider>
    </MemoryRouter>,
  )
}

describe("ComoFunciona", () => {
  it("renderiza 'O que o Clama não faz'", () => {
    renderPagina()
    expect(screen.getByText("O que o Clama não faz")).toBeInTheDocument()
  })

  it("mostra o percentual vindo de buscarMetas", async () => {
    renderPagina()
    await waitFor(() => expect(screen.getByText(/20%/)).toBeInTheDocument())
  })

  it("não contém termos fora do escopo da Onda 1", async () => {
    const { container } = renderPagina()
    await waitFor(() => expect(screen.getByText(/20%/)).toBeInTheDocument())
    const texto = container.textContent ?? ""
    for (const proibido of ["intercessor", "Marta", "90%", "WhatsApp"]) {
      expect(texto).not.toContain(proibido)
    }
  })

  it("traz Lucas 4:18, a regra do ranking de fé, as duas perguntas novas e as instituições", async () => {
    renderPagina()
    expect(screen.getByText("Lucas 4:18 (ARA)")).toBeInTheDocument()
    expect(screen.getByText("Não fazemos ranking de fé.")).toBeInTheDocument()
    expect(screen.getByText("Meu clamor fica público?")).toBeInTheDocument()
    expect(screen.getByText("Vou receber muitas mensagens?")).toBeInTheDocument()
    expect(await screen.findByText("Casa Alfa")).toBeInTheDocument()
  })

  it("tem um único main#conteudo e o h1 focável", () => {
    const { container } = renderPagina()
    expect(container.querySelectorAll("main#conteudo")).toHaveLength(1)
    expect(screen.getByRole("heading", { level: 1 })).toHaveAttribute("tabindex", "-1")
  })

  it("passo 1 e FAQ de e-mails dizem o que o fluxo faz", () => {
    renderPagina()
    expect(screen.getByText(/Se quiser contribuir, escolhe também a instituição que recebe parte do valor\./)).toBeInTheDocument()
    const faq = screen.getByText(/Você só recebe os e-mails do seu pedido/).textContent ?? ""
    expect(faq).toMatch(/Na oração gratuita sem conta, antes dela chega um e-mail para confirmar o pedido\./)
    expect(faq).toMatch(/Pix não cair em 30 minutos/)
    expect(faq).not.toMatch(/a confirmação, a oração/)
  })
})
