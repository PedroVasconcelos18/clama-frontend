import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"

import Mural from "@/pages/Mural"
import { MuralDoPedido } from "@/components/clama/MuralDoPedido"
import { SessaoProvider } from "@/contexts/SessaoContext"
import { mockApiFetch, usuarioFixture } from "@/test/sessao"

vi.mock("@/components/clama/StickyNav", () => ({ StickyNav: () => null }))

const PAGINA = {
  oracoesHoje: 0,
  itens: [
    { id: 7, tema: "saude", trecho: "Pela cirurgia da minha mãe.", autor: null, publicadoEm: new Date().toISOString(), oracoes: 0, orei: false, meu: false },
  ],
}

function abrir(ui: React.ReactNode) {
  return render(
    <MemoryRouter>
      <SessaoProvider>{ui}</SessaoProvider>
    </MemoryRouter>,
  )
}

describe("Mural", () => {
  afterEach(() => vi.restoreAllMocks())

  it("anônimo lê o mural, mas para orar precisa entrar", async () => {
    mockApiFetch({ outras: () => PAGINA })
    abrir(<Mural />)
    const cartao = await screen.findByRole("article", { name: /Saúde/ })
    expect(within(cartao).getByText("Anônimo")).toBeInTheDocument()
    expect(within(cartao).getByText(/Seja a primeira pessoa/)).toBeInTheDocument()
    expect(within(cartao).getByRole("link", { name: "Entrar para orar" }).getAttribute("href")).toMatch(/^\/login\?next=/)
    expect(screen.queryByText(/dinheiro|apoiar/i)).toBeNull()
  })

  it("logado ora com uma palavra pronta: manda o índice e mostra a confirmação", async () => {
    const spy = mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) => (path.endsWith("/oracoes") ? { orei: true, oracoes: 1 } : PAGINA),
    })
    abrir(<Mural />)
    const cartao = await screen.findByRole("article", { name: /Saúde/ })
    await userEvent.click(within(cartao).getByRole("button", { name: "Orar" }))
    await userEvent.click(within(cartao).getByRole("button", { name: "Você não está só" }))
    await userEvent.click(within(cartao).getByRole("button", { name: "Enviar oração" }))
    expect(await within(cartao).findByText(/Você orou por esta pessoa/)).toBeInTheDocument()
    const post = spy.mock.calls.find((c) => c[0] === "/api/mural/7/oracoes")
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ palavra: 2 })
    expect(within(cartao).getByText("1 oração")).toBeInTheDocument()
  })
})

describe("MuralDoPedido", () => {
  afterEach(() => vi.restoreAllMocks())

  it("só envia com o consentimento marcado, anônimo por padrão", async () => {
    const spy = mockApiFetch({ usuario: usuarioFixture, outras: () => ({}) })
    const aoMudar = vi.fn()
    abrir(<MuralDoPedido pedidoId="p-1" clamor="Pela minha família" meu={undefined} aoMudar={aoMudar} />)
    await userEvent.click(await screen.findByRole("button", { name: "Abrir meu clamor ao mural" }))
    const enviar = screen.getByRole("button", { name: "Enviar para o mural" })
    expect(enviar).toBeDisabled()
    expect(screen.getByRole("checkbox")).not.toBeChecked()
    await userEvent.click(screen.getByRole("checkbox"))
    await userEvent.click(enviar)
    await waitFor(() => expect(aoMudar).toHaveBeenCalled())
    const post = spy.mock.calls.find((c) => c[0] === "/api/mural/meus")
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ pedidoId: "p-1", trecho: "Pela minha família", comNome: false, consentimento: true })
  })
})
