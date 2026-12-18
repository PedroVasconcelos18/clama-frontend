import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import Confirmacao from "../Confirmacao"
import * as apiModule from "@/lib/api"
import { PastoralApiError } from "@/lib/api"
import { lerRascunho, limparRascunho, salvarRascunho } from "@/lib/rascunho"

vi.mock("@/components/clama/StickyNav", () => ({ StickyNav: () => null }))
vi.mock("@/components/clama/Footer", () => ({ Footer: () => null }))

let usuario: unknown = null
vi.mock("@/contexts/SessaoContext", () => ({ useSessao: () => ({ usuario, carregando: false }) }))

const ID = "12345678-aaaa-bbbb-cccc-1234567890ab"
const PIX = {
  pedidoId: ID,
  copiaECola: "00020126-copia-e-cola",
  qrBase64: "iVBORw0KGgo=",
  expiraEm: "2026-11-12T15:00:00Z",
}

let status: Record<string, unknown>
let pix: () => Promise<unknown>
const mockSpy = () => vi.spyOn(apiModule, "apiFetch")
let spy: ReturnType<typeof mockSpy>

function abrir(query = `?pedido_id=${ID}`, state?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: "/confirmacao", search: query, state }]}>
      <Routes>
        <Route path="/confirmacao" element={<Confirmacao />} />
        <Route path="/login" element={<p>tela de login</p>} />
        <Route path="/entrega" element={<p>tela de entrega</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const chamadas = (metodo: string, caminho: string) =>
  spy.mock.calls.filter(
    ([p, init]) => p === caminho && ((init as RequestInit | undefined)?.method ?? "GET") === metodo,
  ).length

describe("Confirmacao", () => {
  beforeEach(() => {
    usuario = null
    limparRascunho()
    status = { id: ID, status: "AGUARDANDO_PAGAMENTO", valorCentavos: 1000 }
    pix = () => Promise.resolve(PIX)
    spy = mockSpy().mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === `/api/pedidos/${ID}` && !init?.method) return { ...status } as never
      if (path === `/api/pedidos/${ID}/pix` && init?.method === "POST") return (await pix()) as never
      throw new Error(`sem mock: ${init?.method ?? "GET"} ${path}`)
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("aguardando pagamento: pede o Pix ao abrir e mostra o QR e o copia-e-cola", async () => {
    abrir()
    expect(await screen.findByText(PIX.copiaECola)).toBeInTheDocument()
    expect(screen.getByAltText("QR code Pix para pagamento").getAttribute("src")).toBe(
      `data:image/png;base64,${PIX.qrBase64}`,
    )
    expect(screen.getByText("Quase lá — pague com Pix")).toBeInTheDocument()
    expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(1)
  })

  it("antes do primeiro status: só o carregando, sem 'Seu clamor foi recebido' nem arco", async () => {
    let soltar: (v: unknown) => void = () => {}
    spy.mockImplementation(() => new Promise((r) => (soltar = r)) as never)
    const { container } = abrir()
    expect(screen.getByRole("status")).toBeInTheDocument()
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument()
    expect(screen.queryByText(/Seu clamor foi recebido/)).not.toBeInTheDocument()
    expect(container.querySelector(".arco")).toBeNull()
    await act(async () => soltar({ ...status }))
    expect(await screen.findByText("Quase lá — pague com Pix")).toBeInTheDocument()
  })

  it("pedido pago nao pede Pix e mostra que a oracao esta a caminho", async () => {
    status.status = "PAGO"
    abrir()
    expect(await screen.findByRole("heading", { name: "Seu clamor foi recebido." })).toBeInTheDocument()
    expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(0)
  })

  it("aguardando confirmação do e-mail: pede para confirmar, não pede Pix e segue consultando", async () => {
    status.status = "AGUARDANDO_CONFIRMACAO_EMAIL"
    abrir()
    expect(await screen.findByText("Confirme seu e-mail")).toBeInTheDocument()
    expect(screen.getByText(/O link vale 24 horas/)).toBeInTheDocument()
    expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(0)
    expect(screen.getByText("Preparando sua oração...")).toBeInTheDocument()
  })

  it("confirmação expirada: avisa, para de consultar e não pede Pix", async () => {
    status.status = "CONFIRMACAO_EXPIRADA"
    abrir()
    expect(await screen.findByText("O link de confirmação venceu")).toBeInTheDocument()
    expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(0)
    expect(screen.queryByText("Preparando sua oração...")).toBeNull()
  })

  it("faz polling a cada 5 s e troca a tela quando o pagamento cai, sem pedir outro Pix", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    abrir()
    expect(await screen.findByText(PIX.copiaECola)).toBeInTheDocument()
    status.status = "GERANDO_ORACAO"
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(await screen.findByRole("heading", { name: "Seu clamor foi recebido." })).toBeInTheDocument()
    expect(screen.queryByText(PIX.copiaECola)).toBeNull()
    expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(1)
  })

  it("enviada mostra a oracao", async () => {
    status = { id: ID, status: "ENVIADA", oracaoGerada: "Senhor, ouve o clamor." }
    abrir()
    expect(await screen.findByText("Senhor, ouve o clamor.")).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 1, name: "Sua oração" })).toBeInTheDocument()
    expect(screen.getByText("Oração entregue")).toBeInTheDocument()
    expect(screen.queryByText(/Sua oração já está aí!/)).toBeNull()
  })

  it("erro mostra a mensagem pastoral do servidor", async () => {
    status = { id: ID, status: "ERRO", mensagemPastoral: "Sua oração será enviada em até 24 horas." }
    abrir()
    expect(await screen.findByText("Sua oração será enviada em até 24 horas.")).toBeInTheDocument()
  })

  it("polling para em ENVIADA: nao consulta de novo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    status = { id: ID, status: "ENVIADA", oracaoGerada: "Senhor, ouve." }
    abrir()
    expect(await screen.findByText("Senhor, ouve.")).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(30_000))
    expect(chamadas("GET", `/api/pedidos/${ID}`)).toBe(1)
  })

  it("polling para em ERRO: nao consulta de novo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    status = { id: ID, status: "ERRO", mensagemPastoral: "Estamos cuidando." }
    abrir()
    expect(await screen.findByText("Estamos cuidando.")).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(30_000))
    expect(chamadas("GET", `/api/pedidos/${ID}`)).toBe(1)
  })

  it("polling segue de GERANDO_ORACAO ate ENVIADA e mostra a oracao", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    status.status = "GERANDO_ORACAO"
    abrir()
    expect(await screen.findByRole("heading", { name: "Seu clamor foi recebido." })).toBeInTheDocument()
    status = { id: ID, status: "ENVIADA", oracaoGerada: "Amém, Senhor." }
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(await screen.findByText("Amém, Senhor.")).toBeInTheDocument()
  })

  it("Pix vencido com a tela aberta: 'Gerar novo Pix' pede outra cobranca", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const venceEm = Date.now() + 60_000
    pix = () => Promise.resolve({ ...PIX, expiraEm: new Date(venceEm).toISOString() })
    abrir()
    expect(await screen.findByText(PIX.copiaECola)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Gerar novo Pix" })).toBeNull()

    pix = () => Promise.resolve({ ...PIX, copiaECola: "00020126-novo", expiraEm: new Date(venceEm + 3_600_000).toISOString() })
    await act(() => vi.advanceTimersByTimeAsync(75_000))
    await userEvent.click(await screen.findByRole("button", { name: "Gerar novo Pix" }))
    expect(await screen.findByText("00020126-novo")).toBeInTheDocument()
    expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(2)
    expect(screen.queryByRole("button", { name: "Gerar novo Pix" })).toBeNull()
  })

  it("falha do 'Gerar novo Pix' mostra a mensagem e mantem o QR antigo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    pix = () => Promise.resolve({ ...PIX, expiraEm: new Date(Date.now() + 60_000).toISOString() })
    abrir()
    expect(await screen.findByText(PIX.copiaECola)).toBeInTheDocument()
    const msg = "Não conseguimos gerar o Pix agora."
    pix = () => Promise.reject(new PastoralApiError("Erro", "pagamento_indisponivel", msg, 503))
    await act(() => vi.advanceTimersByTimeAsync(75_000))
    await userEvent.click(await screen.findByRole("button", { name: "Gerar novo Pix" }))
    expect(await screen.findByText(msg)).toBeInTheDocument()
    expect(screen.getByText(PIX.copiaECola)).toBeInTheDocument()
  })

  it("relogio adiantado: expiraEm repetido esconde o botao de novo", async () => {
    pix = () => Promise.resolve({ ...PIX, expiraEm: "2020-01-01T00:00:00Z" }) // o relogio do navegador diz "vencido"; o servidor reaproveita a mesma cobranca
    abrir()
    await userEvent.click(await screen.findByRole("button", { name: "Gerar novo Pix" }))
    await waitFor(() => expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(2))
    await waitFor(() => expect(screen.queryByRole("button", { name: "Gerar novo Pix" })).toBeNull())
    expect(screen.getByText(PIX.copiaECola)).toBeInTheDocument()
  })

  it("falha do Pix mostra a mensagem pastoral e o tentar de novo reusa o mesmo pedido", async () => {
    const msg = "Não conseguimos gerar o Pix agora. Tente de novo em alguns minutos."
    pix = () => Promise.reject(new PastoralApiError("Erro", "pagamento_indisponivel", msg, 503))
    abrir()
    expect(await screen.findByText(msg)).toBeInTheDocument()
    pix = () => Promise.resolve(PIX)
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }))
    expect(await screen.findByText(PIX.copiaECola)).toBeInTheDocument()
    expect(chamadas("POST", `/api/pedidos/${ID}/pix`)).toBe(2)
    expect(spy.mock.calls.some(([p]) => p === "/api/pedidos" || p === "/api/doacoes")).toBe(false)
  })

  it("Pix que não saiu: sem 'Escaneie' nem 'Preparando sua oração...', com 'Tentar de novo' e volta para editar", async () => {
    salvarRascunho({ tema: null, texto: "Meu clamor", risco: false, consentAceito: true })
    const msg = "Não conseguimos gerar o Pix agora."
    pix = () => Promise.reject(new PastoralApiError("Erro", "pagamento_indisponivel", msg, 503))
    abrir()
    expect(await screen.findByText(msg)).toBeInTheDocument()
    expect(screen.queryByText(/Escaneie o QR code/)).toBeNull()
    expect(screen.queryByText("Preparando sua oração...")).toBeNull()
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument()
    await userEvent.click(screen.getByRole("link", { name: "Voltar e editar meu clamor" }))
    expect(screen.getByText("tela de entrega")).toBeInTheDocument()
  })

  it("Pix que não saiu e sem rascunho: não oferece voltar para editar", async () => {
    pix = () => Promise.reject(new PastoralApiError("Erro", "pagamento_indisponivel", "Sem Pix.", 503))
    abrir()
    expect(await screen.findByText("Sem Pix.")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Voltar e editar meu clamor" })).toBeNull()
  })

  it("o rascunho do pedido pago fica enquanto aguarda o pagamento e sai quando o pagamento cai", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    salvarRascunho({ tema: null, texto: "Meu clamor", risco: false, consentAceito: true })
    abrir()
    expect(await screen.findByText(PIX.copiaECola)).toBeInTheDocument()
    expect(lerRascunho()).not.toBeNull()
    status.status = "PAGO"
    await act(() => vi.advanceTimersByTimeAsync(5000))
    await screen.findByRole("heading", { name: "Seu clamor foi recebido." })
    expect(lerRascunho()).toBeNull()
  })

  it("pedido inexistente mostra o 404 pastoral", async () => {
    spy.mockRejectedValue(
      new PastoralApiError("Erro", "pedido_nao_encontrado", "Não encontramos esse pedido.", 404),
    )
    abrir()
    expect(await screen.findByText("Não encontramos esse pedido.")).toBeInTheDocument()
  })

  it("sem pedido_id avisa sem chamar a API", async () => {
    abrir("")
    expect(await screen.findByText(/Pedido não encontrado/)).toBeInTheDocument()
    await waitFor(() => expect(spy).not.toHaveBeenCalled())
  })

  it("falha no polling dobra o intervalo (5 s → 10 s → 20 s) e, após 3 falhas sem status, mostra o erro", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const gets = () => chamadas("GET", `/api/pedidos/${ID}`)
    spy.mockRejectedValue(new PastoralApiError("Erro", "network_error", "Tivemos um soluço na conexão.", 0))
    abrir()
    await waitFor(() => expect(gets()).toBe(1))
    expect(screen.queryByText("Tivemos um soluço na conexão.")).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(gets()).toBe(1) // não tentou de novo em 5 s
    await act(() => vi.advanceTimersByTimeAsync(5000))
    expect(gets()).toBe(2) // 10 s
    await act(() => vi.advanceTimersByTimeAsync(20000))
    expect(gets()).toBe(3) // 20 s
    expect(await screen.findByText("Tivemos um soluço na conexão.")).toBeInTheDocument()
  })

  it("429 espera 60 s antes de consultar de novo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const gets = () => chamadas("GET", `/api/pedidos/${ID}`)
    spy.mockRejectedValueOnce(new PastoralApiError("Erro", "limite", "Calma.", 429))
    abrir()
    await waitFor(() => expect(gets()).toBe(1))
    await act(() => vi.advanceTimersByTimeAsync(59000))
    expect(gets()).toBe(1)
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(gets()).toBe(2)
  })

  it("depois de 180 consultas sem status final: mensagem calma e 'Atualizar' reinicia o polling", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    status.status = "GERANDO_ORACAO"
    const gets = () => chamadas("GET", `/api/pedidos/${ID}`)
    abrir()
    await waitFor(() => expect(gets()).toBe(1))
    expect(screen.getByText("Preparando sua oração...")).toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(179 * 5000))
    expect(gets()).toBe(180)
    expect(await screen.findByText(/ainda está sendo preparada e chegará no seu e-mail/)).toBeInTheDocument()
    expect(screen.queryByText("Preparando sua oração...")).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(30_000))
    expect(gets()).toBe(180) // parou

    await userEvent.click(screen.getByRole("button", { name: "Atualizar" }))
    await waitFor(() => expect(gets()).toBe(181))
    expect(screen.getByText("Preparando sua oração...")).toBeInTheDocument()
  })

  describe("oração na tela e senha na hora", () => {
    const enviada = () => {
      status = { id: ID, status: "ENVIADA", oracaoGerada: "Senhor, ouve o clamor." }
    }

    it("oracaoEnviadaMostraTextoSemFalarDeIa", async () => {
      enviada()
      const imprimir = vi.spyOn(window, "print").mockImplementation(() => {})
      abrir()
      const oracao = await screen.findByText("Senhor, ouve o clamor.")
      expect(oracao.closest("[data-imprimir]")).not.toBeNull()
      expect(screen.getByText("Oração personalizada para o seu clamor.")).toBeInTheDocument()
      expect(document.body.textContent).not.toMatch(/\bIA\b|intelig[eê]ncia artificial/i)
      await userEvent.click(screen.getByRole("button", { name: "Imprimir ou salvar em PDF" }))
      expect(imprimir).toHaveBeenCalledOnce()
      expect(screen.getAllByRole("link", { name: /whatsapp/i }).length).toBeGreaterThan(0)
      expect(document.body.textContent).not.toMatch(/Marta|intercessor/i)
    })

    it("com a oração pronta, quem escolheu o mural sabe que a equipe lê antes", async () => {
      enviada()
      abrir(`?pedido_id=${ID}`, { mural: "ANONIMO" })
      await screen.findByText("Senhor, ouve o clamor.")
      expect(screen.getByText(/depois que nossa equipe ler/)).toBeInTheDocument()
    })

    it("a espera nao fala de intercessor nem de mural", async () => {
      status.status = "PAGO"
      abrir()
      expect(
        await screen.findByText(
          "Sua oração está sendo preparada. Em alguns instantes, uma oração feita especialmente para você e para o que você está sentindo aparece aqui. Ela também chega no seu e-mail. Pode fechar esta página, nada se perde.",
        ),
      ).toBeInTheDocument()
      expect(document.body.textContent).not.toMatch(/Marta|intercessor|mural|quem também clamou/i)
    })

    it("conviteComTokenDefineSenha", async () => {
      enviada()
      spy.mockImplementation(async (path: string) => {
        if (path === "/api/auth/redefinicao-de-senha") return { mensagem: "ok" } as never
        return { ...status } as never
      })
      abrir(`?pedido_id=${ID}`, { tokenDeSenha: "tk-tela" })
      await userEvent.type(await screen.findByLabelText("Crie uma senha"), "senha-forte-123")
      await userEvent.click(screen.getByRole("button", { name: "Criar senha" }))
      expect(await screen.findByText("Senha criada — agora é só entrar.")).toBeInTheDocument()
      expect(screen.getByRole("link", { name: /entrar/i })).toHaveAttribute("href", "/login?aba=entrar")
      const chamada = spy.mock.calls.find(([p]) => p === "/api/auth/redefinicao-de-senha")!
      expect(JSON.parse((chamada[1] as RequestInit).body as string)).toEqual({
        token: "tk-tela",
        novaSenha: "senha-forte-123",
      })
    })

    it("erro ao definir a senha mostra a mensagem do servidor e mantem o formulario", async () => {
      enviada()
      spy.mockImplementation(async (path: string) => {
        if (path === "/api/auth/redefinicao-de-senha")
          throw new PastoralApiError("Erro", "link_invalido", "Esse link não é mais válido.", 400)
        return { ...status } as never
      })
      abrir(`?pedido_id=${ID}`, { tokenDeSenha: "tk-velho" })
      await userEvent.type(await screen.findByLabelText("Crie uma senha"), "senha-forte-123")
      await userEvent.click(screen.getByRole("button", { name: "Criar senha" }))
      expect(await screen.findByText("Esse link não é mais válido.")).toBeInTheDocument()
      expect(screen.getByLabelText("Crie uma senha")).toBeInTheDocument()
    })

    it("pagoAnonimoSemTokenMostraAvisoDoEmail", async () => {
      enviada()
      abrir()
      expect(await screen.findByText("Se você ainda não tem senha no Clama, o link para criar a sua vai junto com a oração no seu e-mail.")).toBeInTheDocument()
      expect(screen.queryByLabelText("Crie uma senha")).not.toBeInTheDocument()
    })

    it("freemiumComContaJaExistenteMandaEntrar", async () => {
      enviada()
      abrir(`?pedido_id=${ID}`, { tokenDeSenha: null })
      expect(
        await screen.findByText(
          'Se você já tem senha no Clama, entre para guardar esta oração. Ainda não criou? Use "Esqueci minha senha" na tela de entrar.',
        ),
      ).toBeInTheDocument()
      expect(screen.getByRole("link", { name: /entrar/i })).toHaveAttribute("href", "/login?aba=entrar")
      expect(screen.queryByText(/link para criar a sua/)).not.toBeInTheDocument()
    })

    it("logadoNaoVeConvite", async () => {
      usuario = { id: 1 }
      enviada()
      abrir(`?pedido_id=${ID}`, { tokenDeSenha: "tk" })
      await screen.findByText("Senhor, ouve o clamor.")
      expect(screen.queryByLabelText("Crie uma senha")).not.toBeInTheDocument()
      expect(screen.queryByText(/link para criar sua senha/)).not.toBeInTheDocument()
    })
  })
  describe("espera e oração no tema noturno", () => {
    it("a espera chama pelo primeiro nome vindo do estado da rota", async () => {
      status.status = "GERANDO_ORACAO"
      abrir(`?pedido_id=${ID}`, { nome: "  Maria Aparecida " })
      expect(await screen.findByRole("heading", { level: 1, name: "Seu clamor foi recebido, Maria." })).toBeInTheDocument()
      expect(screen.getByText("Em oração")).toBeInTheDocument()
      expect(screen.getByText(/está sendo preparada/)).toBeInTheDocument()
      expect(screen.getByRole("list", { name: "Etapas" })).toBeInTheDocument()
    })

    it("sem estado nem sessão usa o primeiroNome do pedido (link do freemium)", async () => {
      status = { id: ID, status: "GERANDO_ORACAO", primeiroNome: "Bia" }
      abrir(`?pedido_id=${ID}`, { tokenDeSenha: "tk" })
      expect(await screen.findByRole("heading", { level: 1, name: "Seu clamor foi recebido, Bia." })).toBeInTheDocument()
    })

    it("sem nome no estado usa o primeiro nome da sessão", async () => {
      usuario = { id: 1, nomeCompleto: "João da Silva" }
      status.status = "PAGO"
      abrir()
      expect(await screen.findByRole("heading", { level: 1, name: "Seu clamor foi recebido, João." })).toBeInTheDocument()
    })

    it("o versículo depois do Amém fica em bloco próprio, fora do texto da oração", async () => {
      status = {
        id: ID,
        status: "ENVIADA",
        oracaoGerada: "Senhor, cuida de mim.\nAmém.\n\n“O Senhor é o meu pastor.” Salmos 23:1",
      }
      abrir()
      const versiculo = await screen.findByText("“O Senhor é o meu pastor.” Salmos 23:1")
      expect(versiculo).toHaveClass("vs")
      expect(versiculo.closest("[data-imprimir]")).not.toBeNull()
      expect(screen.getByText(/Senhor, cuida de mim\./).textContent).not.toMatch(/pastor/)
    })

    it("oração sem Amém: texto inteiro no cartão e nenhum bloco de versículo", async () => {
      status = { id: ID, status: "ENVIADA", oracaoGerada: "Senhor, cuida de mim.\nSalmos 23:1" }
      const { container } = abrir()
      expect(await screen.findByText(/Senhor, cuida de mim\.\s+Salmos 23:1/)).toBeInTheDocument()
      expect(container.querySelector(".vs")).toBeNull()
    })

    it("um só botão de WhatsApp e o convite para um novo clamor", async () => {
      status = { id: ID, status: "ENVIADA", oracaoGerada: "Senhor, ouve o clamor." }
      abrir()
      await screen.findByText("Senhor, ouve o clamor.")
      expect(screen.getAllByRole("link", { name: /whatsapp/i })).toHaveLength(1)
      expect(screen.getByRole("link", { name: "Fazer um novo clamor" })).toHaveAttribute("href", "/")
      expect(screen.queryByText("Levar outro clamor")).toBeNull()
    })
  })

  describe("Onda 1.2: oração presente vence o status", () => {
    const ORACAO = "Senhor, segura minha mão."

    it("ORACAO_GERADA com oração: mostra o cartão, diz que o e-mail está a caminho e segue consultando até ENVIADA", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      status = { id: ID, status: "ORACAO_GERADA", oracaoGerada: ORACAO }
      abrir()
      expect(await screen.findByText(ORACAO)).toBeInTheDocument()
      expect(screen.getByRole("heading", { level: 1, name: "Sua oração" })).toBeInTheDocument()
      expect(screen.getByText("Ela também está a caminho do seu e-mail.")).toBeInTheDocument()
      expect(screen.getByText(/link para criar a sua vai junto/)).toBeInTheDocument() // convite de senha
      status = { id: ID, status: "ENVIADA", oracaoGerada: ORACAO }
      await act(() => vi.advanceTimersByTimeAsync(5000))
      expect(await screen.findByText("Ela também chegou no seu e-mail.")).toBeInTheDocument()
      expect(screen.queryByText("Ela também está a caminho do seu e-mail.")).toBeNull()
      expect(chamadas("GET", `/api/pedidos/${ID}`)).toBe(2)
    })

    it("ERRO com oração: a oração vence o aviso de erro, mostra o convite e para de consultar", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      status = { id: ID, status: "ERRO", oracaoGerada: ORACAO, mensagemPastoral: "Estamos cuidando." }
      abrir()
      expect(await screen.findByText(ORACAO)).toBeInTheDocument()
      expect(
        screen.getByText("O e-mail não saiu desta vez, mas sua oração está aqui. Já fomos avisados e vamos reenviar."),
      ).toBeInTheDocument()
      expect(screen.queryByRole("heading", { name: "Tivemos um soluço" })).toBeNull()
      expect(screen.queryByText("Estamos cuidando.")).toBeNull()
      expect(screen.queryByRole("link", { name: "Falar com a gente" })).toBeNull()
      expect(screen.getByText(/link para criar a sua vai junto/)).toBeInTheDocument()
      await act(() => vi.advanceTimersByTimeAsync(30_000))
      expect(chamadas("GET", `/api/pedidos/${ID}`)).toBe(1)
    })

    it("ERRO sem oração e sem mensagem do servidor: soluço honesto e 'Falar com a gente'", async () => {
      status = { id: ID, status: "ERRO" }
      abrir()
      expect(
        await screen.findByText(
          "Tivemos um soluço preparando sua oração. Já fomos avisados e vamos resolver. Se demorar, escreva pra contato@clama.me.",
        ),
      ).toBeInTheDocument()
      expect(screen.getByRole("link", { name: "Falar com a gente" })).toBeInTheDocument()
      expect(screen.queryByText(/link para criar a sua/)).toBeNull()
    })

    it("nota de acolhimento: bloco próprio, fora do versículo, com o rótulo de cuidado", async () => {
      status = {
        id: ID,
        status: "ENVIADA",
        oracaoGerada: `${ORACAO}\nAmém.\n\n— Nota de acolhimento —\nAna, ligue para o CVV 188.\n\n“Vinde a mim.” — Mateus 11:28 (ARA)`,
      }
      abrir()
      const nota = await screen.findByText("Ana, ligue para o CVV 188.")
      expect(nota.closest(".nota")).not.toBeNull()
      expect(nota.closest(".vs")).toBeNull()
      expect(screen.getByText("Uma palavra de cuidado")).toBeInTheDocument()
      expect(screen.getByText("“Vinde a mim.” — Mateus 11:28 (ARA)")).toHaveClass("vs")
      expect(screen.queryByText(/Nota de acolhimento/)).toBeNull()
    })

    it("Pix: avisa que pode fechar e que o link vai por e-mail se o pagamento não cair", async () => {
      abrir()
      expect(
        await screen.findByText(
          "Pode fechar esta página: se o pagamento não cair em 30 minutos, mandamos o link deste Pix para o seu e-mail.",
        ),
      ).toBeInTheDocument()
    })

    it("polling esgotado aguardando pagamento: não promete oração, pede para atualizar", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      abrir()
      await waitFor(() => expect(chamadas("GET", `/api/pedidos/${ID}`)).toBe(1))
      await act(() => vi.advanceTimersByTimeAsync(179 * 5000))
      expect(
        await screen.findByText("Ainda não vimos seu pagamento. Se você já pagou, toque em Atualizar."),
      ).toBeInTheDocument()
      expect(screen.queryByText(/ainda está sendo preparada/)).toBeNull()
      expect(screen.getByRole("button", { name: "Atualizar" })).toBeInTheDocument()
    })
  })
})
