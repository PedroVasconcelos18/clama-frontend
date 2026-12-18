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

  it("'Ver mais clamores' pede pelo cursor do último cartão, soma à lista e mostra o fim", async () => {
    const cartao = (id: number, publicadoEm: string) => ({
      id, tema: "familia", trecho: `Clamor ${id} pela família`, autor: null, publicadoEm, oracoes: 0, orei: false, meu: false,
    })
    const primeira = { oracoesHoje: 0, total: 13, temMais: true, itens: Array.from({ length: 12 }, (_, i) => cartao(100 - i, `2026-12-18T1${i % 10}:00:00Z`)) }
    const segunda = { oracoesHoje: 0, total: 13, temMais: false, itens: [cartao(50, "2026-12-01T10:00:00Z")] }
    const spy = mockApiFetch({ outras: (path) => (path.includes("antesId=") ? segunda : primeira) })
    abrir(<Mural />)
    expect(await screen.findByText("Mostrando 12 de 13 clamores")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: /Ver mais clamores/ }))
    expect(await screen.findByText("Clamor 50 pela família")).toBeInTheDocument()
    expect(screen.getAllByRole("article")).toHaveLength(13)
    expect(screen.getByText("Você chegou ao fim do mural.")).toBeInTheDocument()
    expect(spy.mock.calls.map((c) => c[0])).toContain(`/api/mural?antesDe=${encodeURIComponent("2026-12-18T11:00:00Z")}&antesId=89`)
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
