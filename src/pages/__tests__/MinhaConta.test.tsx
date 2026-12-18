import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"

import MinhaConta from "@/pages/MinhaConta"
import { SessaoProvider } from "@/contexts/SessaoContext"
import { formatCurrency } from "@/lib/formatters"
import { mockApiFetch, usuarioFixture } from "@/test/sessao"

vi.mock("@/components/clama/StickyNav", () => ({ StickyNav: () => null }))

const toastSuccessMock = vi.fn()
vi.mock("sonner", async () => {
  const actual = await vi.importActual<typeof import("sonner")>("sonner")
  return { ...actual, toast: { ...actual.toast, success: (...a: unknown[]) => toastSuccessMock(...a) } }
})

const PENDENTE = "aaaaaaaa-0000-0000-0000-000000000001"
const PEDIDOS = [
  {
    id: PENDENTE,
    status: "AGUARDANDO_PAGAMENTO",
    plano: "Livre",
    valorCentavos: 2500,
    gratuito: false,
    criadoEm: "2026-11-10T15:00:00Z",
    tema: "luto",
    clamor: "Minha mãe partiu e a casa ficou em silêncio.",
  },
  {
    id: "aaaaaaaa-0000-0000-0000-000000000002",
    status: "ENVIADA",
    plano: "Gratuito",
    valorCentavos: 0,
    gratuito: true,
    criadoEm: "2026-11-09T15:00:00Z",
    oracaoGerada: "Senhor, ouve.",
    tema: null,
    clamor: null, // purgado depois de 30 dias
  },
]

// O Intl separa "R$" do número com U+00A0; casa qualquer espaço.
const moeda = (c: number) => new RegExp(formatCurrency(c).replace(/[$]/g, "\\$").replace(/\s/g, "\\s"))

function abrir() {
  return render(
    <MemoryRouter initialEntries={["/conta"]}>
      <SessaoProvider>
        <MinhaConta />
      </SessaoProvider>
    </MemoryRouter>,
  )
}

describe("MinhaConta — histórico", () => {
  afterEach(() => vi.restoreAllMocks())

  it("lista /api/conta/pedidos com o valor formatado e 'Ver Pix' só no que aguarda pagamento", async () => {
    const spy = mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) => (path.startsWith("/api/conta/pedidos") ? PEDIDOS : []),
    })
    abrir()
    // Valor, não o plano inferido ("Livre").
    expect(await screen.findByText(new RegExp(`^Contribuição de ${moeda(2500).source}$`))).toBeInTheDocument()
    expect(screen.queryByText(/Livre/)).toBeNull()
    expect(screen.getByText("Oração gratuita")).toBeInTheDocument()
    const links = screen.getAllByRole("link", { name: /Ver Pix/ })
    expect(links).toHaveLength(1)
    expect(links[0]!.getAttribute("href")).toBe(`/confirmacao?pedido_id=${PENDENTE}`)
    expect(screen.queryByText(/WhatsApp|E-mail$/)).toBeNull() // sem canal (D5)
    await waitFor(() => expect(spy.mock.calls.map((c) => c[0])).toContain("/api/conta/pedidos?limite=11"))
  })

  it("10 por vez, agrupados por mês; 'Ver clamores anteriores' pede pelo cursor e acaba no começo da jornada", async () => {
    const pedido = (n: number, criadoEm: string) => ({
      id: `bbbbbbbb-0000-0000-0000-${String(n).padStart(12, "0")}`,
      status: "ENVIADA", plano: "Gratuito", valorCentavos: 0, gratuito: true, criadoEm, tema: null, clamor: null,
    })
    // 11 de dezembro e novembro (o 11º só diz que há mais) e, depois do cursor, 2 de outubro
    const primeira = Array.from({ length: 11 }, (_, i) => pedido(i, i < 6 ? `2026-12-${String(20 - i).padStart(2, "0")}T15:00:00Z` : `2026-11-${String(20 - i).padStart(2, "0")}T15:00:00Z`))
    const segunda = [pedido(20, "2026-10-05T15:00:00Z"), pedido(21, "2026-10-01T15:00:00Z")]
    const spy = mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) => (path.startsWith("/api/conta/pedidos") ? (path.includes("antes=") ? segunda : primeira) : []),
    })
    abrir()
    expect(await screen.findByRole("heading", { level: 3, name: "dezembro de 2026" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 3, name: "novembro de 2026" })).toBeInTheDocument()
    expect(screen.getAllByText("Oração gratuita")).toHaveLength(10)
    expect(screen.queryByText(/\d+ pedidos/)).toBeNull() // sem total enquanto há mais
    await userEvent.click(screen.getByRole("button", { name: /Ver clamores anteriores/ }))
    expect(await screen.findByRole("heading", { level: 3, name: "outubro de 2026" })).toBeInTheDocument()
    expect(screen.getAllByText("Oração gratuita")).toHaveLength(12)
    expect(spy.mock.calls.map((c) => c[0])).toContain(`/api/conta/pedidos?limite=11&antes=${encodeURIComponent("2026-11-11T15:00:00Z")}`)
    expect(screen.getByText("Aqui começa a sua jornada.")).toBeInTheDocument()
    expect(screen.getByText("12 pedidos")).toBeInTheDocument()
  })

  it("lista os comentários do blog e só apaga depois de confirmar", async () => {
    let itens = [{ id: 5, conteudo: "amém, irmãos", postSlug: "p", postTitulo: "Um post", postUrl: "https://blog/p/", criadoEm: "2026-11-01T10:00:00Z" }]
    const spy = mockApiFetch({
      usuario: usuarioFixture,
      outras: (path, init) => {
        if (path === "/api/conta/comentarios/5" && init?.method === "DELETE") {
          itens = []
          return null
        }
        if (path.startsWith("/api/conta/comentarios"))
          return { content: itens, page: { number: 0, size: 50, totalElements: itens.length, totalPages: 1 } }
        return []
      },
    })
    abrir()
    expect(await screen.findByText("Seus comentários no blog")).toBeInTheDocument()
    expect(screen.getByText("amém, irmãos")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Apagar" }))
    expect(spy.mock.calls.some(([, i]) => i?.method === "DELETE")).toBe(false)
    await userEvent.click(await screen.findByRole("button", { name: "Apagar comentário" }))
    await waitFor(() => expect(screen.queryByText("Seus comentários no blog")).toBeNull())
    expect(spy.mock.calls.some(([p, i]) => p === "/api/conta/comentarios/5" && i?.method === "DELETE")).toBe(true)
  })

  it("o título é Sua jornada, com Meus clamores, o rótulo do tema e a oração de quem está ENVIADA", async () => {
    mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) => (path.startsWith("/api/conta/pedidos") ? PEDIDOS : []),
    })
    abrir()
    expect(await screen.findByRole("heading", { level: 1, name: /Sua jornada/ })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Meus clamores" })).toBeInTheDocument()
    expect(await screen.findByText("Luto")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: /Ver oração/ }))
    expect(screen.getByText("Senhor, ouve.")).toBeInTheDocument()
    expect(screen.getByText("Entregue por e-mail")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Compartilhar" }).getAttribute("href")).toMatch(/^https:\/\/(wa\.me|api\.whatsapp\.com)/)
  })

  it("não há aba Novo pedido: há um link Fazer um clamor para /", async () => {
    mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) => (path.startsWith("/api/conta/pedidos") ? PEDIDOS : []),
    })
    abrir()
    await screen.findByText("Luto")
    expect(screen.queryByRole("tab")).toBeNull()
    expect(screen.queryByText("Novo pedido")).toBeNull()
    expect(screen.getByRole("link", { name: /Fazer um clamor/ })).toHaveAttribute("href", "/")
  })

  it("mostra o texto do clamor; clamor purgado (null) não deixa 'null' nem bloco vazio", async () => {
    mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) => (path.startsWith("/api/conta/pedidos") ? PEDIDOS : []),
    })
    const { container } = abrir()
    expect(await screen.findByText("Minha mãe partiu e a casa ficou em silêncio.")).toBeInTheDocument()
    expect(screen.getByText("Só você vê esta página.")).toBeInTheDocument()
    expect(container.querySelectorAll("blockquote")).toHaveLength(1)
    expect(screen.queryByText(/null/)).toBeNull()
  })

  it("no celular o Sair do cabeçalho some; a jornada tem o próprio Sair (sm:hidden) que encerra a sessão", async () => {
    const spy = mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) => (path.startsWith("/api/conta/pedidos") ? PEDIDOS : path === "/api/auth/logout" ? {} : []),
    })
    abrir()
    const sair = await screen.findByRole("button", { name: "Sair" })
    expect(sair.className).toContain("sm:hidden")
    await userEvent.click(sair)
    await waitFor(() => expect(spy.mock.calls.some(([p]) => p === "/api/auth/logout")).toBe(true))
  })

  it("deslogado vê a prévia da jornada (não é redirecionado) com link para /login", async () => {
    const spy = mockApiFetch({ outras: () => [] })
    abrir()
    expect(await screen.findByRole("heading", { level: 1, name: /Sua jornada/ })).toBeInTheDocument()
    const link = screen.getByRole("link", { name: /Entrar ou criar conta/ })
    expect(link.getAttribute("href")).toMatch(/^\/login/)
    expect(spy.mock.calls.map((c) => c[0])).not.toContain("/api/conta/pedidos?limite=11")
    expect(screen.queryByText(/caminho|marco|WhatsApp/i)).toBeNull() // decisão 5 (o mural entrou na Onda 2)
  })

  it("ORACAO_GERADA e ERRO com oração mostram 'Ver oração' sem a nota de soluço; só ENVIADA diz 'Entregue por e-mail'", async () => {
    const base = { plano: "Livre", valorCentavos: 1000, gratuito: false, criadoEm: "2026-11-10T15:00:00Z", tema: null, clamor: null }
    mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) =>
        path.startsWith("/api/conta/pedidos")
          ? [
              { ...base, id: "g", status: "ORACAO_GERADA", oracaoGerada: "Oração gerada." },
              { ...base, id: "e", status: "ERRO", oracaoGerada: "Oração com e-mail em falha." },
              { ...base, id: "x", status: "ERRO" },
            ]
          : [],
    })
    abrir()
    const botoes = await screen.findAllByRole("button", { name: "Ver oração" })
    expect(botoes).toHaveLength(2)
    await userEvent.click(botoes[0]!)
    expect(screen.getByText("Oração gerada.")).toBeInTheDocument()
    expect(screen.queryByText("Entregue por e-mail")).toBeNull()
    // Só o ERRO sem oração leva a nota.
    expect(
      screen.getAllByText("Tivemos um soluço aqui. Já fomos avisados e vamos resolver. Se demorar, escreva para contato@clama.me."),
    ).toHaveLength(1)
  })

  it("a oração aberta mostra a nota de acolhimento em bloco próprio", async () => {
    mockApiFetch({
      usuario: usuarioFixture,
      outras: (path) =>
        path.startsWith("/api/conta/pedidos")
          ? [{ ...PEDIDOS[1], oracaoGerada: "Senhor.\nAmém.\n— Nota de acolhimento —\nLigue 188.\n\n“Vinde.” Mt 11:28" }]
          : [],
    })
    abrir()
    await userEvent.click(await screen.findByRole("button", { name: "Ver oração" }))
    expect(screen.getByText("Ligue 188.").closest(".nota")).not.toBeNull()
    expect(screen.getByText("Uma palavra de cuidado")).toBeInTheDocument()
    expect(screen.getByText("“Vinde.” Mt 11:28")).toHaveClass("vs")
  })

  it("o cabeçalho tem 'Trocar senha' para /trocar-senha, também no celular", async () => {
    mockApiFetch({ usuario: usuarioFixture, outras: () => [] })
    abrir()
    const link = await screen.findByRole("link", { name: "Trocar senha" })
    expect(link).toHaveAttribute("href", "/trocar-senha")
    expect(link.className).not.toContain("hidden")
  })

  it("'Seu nome' salva nome e formato do blog em PATCH /api/conta/eu e atualiza a saudação", async () => {
    const spy = mockApiFetch({
      usuario: { ...usuarioFixture, nomeFormatoBlog: "compacto" },
      outras: (path, init) =>
        path === "/api/conta/eu" && init?.method === "PATCH"
          ? { ...usuarioFixture, nomeCompleto: "Ana Maria Souza", nomeFormatoBlog: "completo" }
          : [],
    })
    abrir()
    const campo = await screen.findByRole("textbox", { name: "Nome" })
    expect(campo).toHaveValue("Pedro")
    expect(screen.getByRole("radio", { name: "Primeiro nome e inicial do sobrenome" })).toBeChecked()
    await userEvent.clear(campo)
    await userEvent.type(campo, " Ana Maria Souza ")
    await userEvent.click(screen.getByRole("radio", { name: "Nome completo" }))
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }))
    await waitFor(() => expect(toastSuccessMock).toHaveBeenCalledWith("Nome atualizado."))
    const chamada = spy.mock.calls.find(([p, i]) => p === "/api/conta/eu" && i?.method === "PATCH")!
    expect(JSON.parse(chamada[1]!.body as string)).toEqual({ nomeCompleto: "Ana Maria Souza", nomeFormatoBlog: "completo" })
    expect(screen.getByText("Olá, Ana")).toBeInTheDocument()
  })
})
