import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

import Login from "@/pages/Login"
import { SessaoProvider } from "@/contexts/SessaoContext"
import { mockApiFetch, usuarioFixture } from "@/test/sessao"
import * as apiModule from "@/lib/api"
import { PastoralApiError } from "@/lib/api"

vi.mock("@/lib/captcha/turnstile", async () => {
  const { forwardRef, useEffect } = await import("react")
  return {
    getTurnstileSiteKey: () => "chave",
    Turnstile: forwardRef(function Turnstile({ onSuccess }: { onSuccess: (t: string) => void }) {
      useEffect(() => {
        const t = setTimeout(() => onSuccess("token-turnstile"), 0)
        return () => clearTimeout(t)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])
      return null
    }),
  }
})

const navigateMock = vi.fn()

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>(
    "react-router-dom",
  )
  return {
    ...actual,
    useNavigate: () => navigateMock,
  }
})

const toastErrorMock = vi.fn()
const toastSuccessMock = vi.fn()
vi.mock("sonner", async () => {
  const actual = await vi.importActual<typeof import("sonner")>("sonner")
  return {
    ...actual,
    toast: {
      ...actual.toast,
      error: (...args: unknown[]) => toastErrorMock(...args),
      success: (...args: unknown[]) => toastSuccessMock(...args),
    },
  }
})

/** Abre na aba "Já tenho conta" (a inicial é "Criar conta"), salvo `aba: false`. */
function renderLogin(initialUrl = "/login", aba = true) {
  const r = renderLoginBruto(initialUrl)
  if (aba) fireEvent.click(screen.getByRole("tab", { name: "Já tenho conta" }))
  return r
}

function renderLoginBruto(initialUrl: string) {
  return render(
    <MemoryRouter initialEntries={[initialUrl]}>
      <SessaoProvider>
        <Login />
      </SessaoProvider>
    </MemoryRouter>,
  )
}

async function fillAndSubmit(
  email = "fiel@example.com",
  password = "senha123",
) {
  // o botão fica desabilitado até a sessão do boot carregar
  await waitFor(() =>
    expect((screen.getByRole("button", { name: /Entrar/i }) as HTMLButtonElement).disabled).toBe(false),
  )
  fireEvent.change(screen.getByLabelText(/E-mail/i), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText(/Senha/i), {
    target: { value: password },
  })
  fireEvent.click(screen.getByRole("button", { name: /Entrar/i }))
}

describe("Login (/login)", () => {
  beforeEach(() => {
    localStorage.clear()
    navigateMock.mockClear()
    toastErrorMock.mockClear()
    toastSuccessMock.mockClear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("happy path: login redireciona para o next default (/conta)", async () => {
    mockApiFetch({ outras: () => usuarioFixture })

    renderLogin("/login")
    await fillAndSubmit()

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/conta", { replace: true })
    })
  })

  it("happy path: login com ?next=X redireciona para X", async () => {
    mockApiFetch({ outras: () => usuarioFixture })

    renderLogin("/login?next=%2F%23pedido")
    await fillAndSubmit()

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/#pedido", { replace: true })
    })
  })

  it("papel ADMIN ou SUPERUSUARIO vai para /admin, ignorando o next", async () => {
    mockApiFetch({ outras: () => ({ ...usuarioFixture, papel: "ADMIN" }) })

    renderLogin("/login?next=%2Fconta")
    await fillAndSubmit()

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/admin", { replace: true })
    })
    expect(navigateMock).not.toHaveBeenCalledWith("/conta", expect.anything())
  })

  it("o botão Entrar fica desabilitado enquanto a sessão carrega", () => {
    vi.spyOn(apiModule, "apiFetch").mockImplementation(() => new Promise(() => {}))

    renderLogin("/login")

    expect((screen.getByRole("button", { name: /Entrar/i }) as HTMLButtonElement).disabled).toBe(true)
  })

  it("com flash message do router state, Esqueci minha senha vem destacado", () => {
    mockApiFetch({})
    render(
      <MemoryRouter initialEntries={[{ pathname: "/login", state: { flashMessage: "Você já tem conta. Entre." } }]}>
        <SessaoProvider>
          <Login />
        </SessaoProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText("Você já tem conta. Entre.")).toBeTruthy()
    expect(screen.getByText(/Esqueci minha senha/i).className).toContain("bg-clama-gold")
    // Contradiria o aviso: o e-mail já tem conta.
    expect(screen.queryByText(/você não precisa de conta/)).toBeNull()
  })

  it("com o e-mail no state (conta_existente na entrega), 'Já tenho conta' vem preenchido", () => {
    mockApiFetch({})
    render(
      <MemoryRouter
        initialEntries={[{ pathname: "/login", state: { flashMessage: "Você já tem conta. Entre.", email: "maria@example.com" } }]}
      >
        <SessaoProvider>
          <Login />
        </SessaoProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole("tab", { name: "Já tenho conta" })).toHaveAttribute("aria-selected", "true")
    expect(screen.getByLabelText("E-mail")).toHaveValue("maria@example.com")
  })

  it("sem flash message, Esqueci minha senha é um link discreto", () => {
    mockApiFetch({})
    renderLogin("/login")
    expect(screen.getByText("Para fazer um clamor e receber a oração, você não precisa de conta.")).toBeTruthy()
    expect(screen.getByText(/Esqueci minha senha/i).className).not.toContain("bg-clama-gold")
  })

  it("Esqueci minha senha pede o link em /api/auth/esqueci-senha", async () => {
    const spy = mockApiFetch({ outras: () => ({}) })

    renderLogin("/login")
    fireEvent.click(screen.getByText(/Esqueci minha senha/i))
    fireEvent.change(await screen.findByLabelText("E-mail", { selector: "#forgot-email" }), {
      target: { value: "fiel@example.com" },
    })
    fireEvent.click(screen.getByRole("button", { name: /Enviar link/i }))

    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith(
        "/api/auth/esqueci-senha",
        expect.objectContaining({ body: JSON.stringify({ email: "fiel@example.com" }) }),
      ),
    )
    expect(await screen.findByText(/link para escolher uma nova senha/)).toBeTruthy()
  })

  it("credenciais erradas (401): mostra toast pastoral", async () => {
    mockApiFetch({
      outras: () => {
        throw new PastoralApiError(
          "Erro",
          "invalid_credentials",
          "E-mail ou senha não conferem. Tente novamente.",
          401,
        )
      },
    })

    renderLogin("/login")
    await fillAndSubmit("errado@example.com", "senha-errada")

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith(
        "E-mail ou senha não conferem. Tente novamente.",
      )
    })
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it("admin tentando logar (401 genérica): mostra mesmo toast", async () => {
    mockApiFetch({
      outras: () => {
        throw new PastoralApiError(
          "Erro",
          "invalid_credentials",
          "E-mail ou senha não conferem. Tente novamente.",
          401,
        )
      },
    })

    renderLogin("/login")
    await fillAndSubmit("admin@clama.me", "admin-senha")

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith(
        "E-mail ou senha não conferem. Tente novamente.",
      )
    })
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it("rate-limit (429): mostra toast pastoral", async () => {
    mockApiFetch({
      outras: () => {
        throw new PastoralApiError(
          "Erro",
          "rate_limit",
          "Muitas tentativas seguidas. Aguarde um instante e tente de novo.",
          429,
        )
      },
    })

    renderLogin("/login")
    await fillAndSubmit()

    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Muitas tentativas seguidas. Aguarde um instante e tente de novo.",
      )
    })
    expect(navigateMock).not.toHaveBeenCalled()
  })

  it("redireciona para next quando a sessão já existe (P-17)", async () => {
    mockApiFetch({ usuario: usuarioFixture })

    renderLogin("/login")

    // Effect-based redirect to default `/`
    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/conta", { replace: true })
    })
  })

  it("rejects open-redirect via ?next (P-8): //evil.com folds to default", async () => {
    mockApiFetch({ outras: () => usuarioFixture })

    renderLogin("/login?next=" + encodeURIComponent("//evil.com"))
    await fillAndSubmit()

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith("/conta", { replace: true })
    })
  })

  describe("aba Criar conta", () => {
    it("envia nome, e-mail e Turnstile e mostra a mensagem da API", async () => {
      const spy = mockApiFetch({ outras: () => ({ mensagemPastoral: "Se o e-mail for novo, enviamos o link." }) })
      renderLogin("/login")
      fireEvent.click(screen.getByRole("tab", { name: "Criar conta" }))
      fireEvent.change(screen.getByLabelText("Como podemos te chamar?"), { target: { value: "Maria" } })
      fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "maria@example.com" } })
      await waitFor(() =>
        expect((screen.getByRole("button", { name: "Criar minha conta" }) as HTMLButtonElement).disabled).toBe(false),
      )
      fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }))

      expect(await screen.findByText("Se o e-mail for novo, enviamos o link.")).toBeTruthy()
      const chamada = spy.mock.calls.find(([p]) => p === "/api/auth/cadastro")!
      expect(JSON.parse((chamada[1] as RequestInit).body as string)).toEqual({
        nome: "Maria",
        email: "maria@example.com",
        turnstileToken: "token-turnstile",
      })
    })

    it("não tem campo de senha", () => {
      mockApiFetch({})
      renderLogin("/login")
      fireEvent.click(screen.getByRole("tab", { name: "Criar conta" }))
      expect(screen.queryByLabelText(/senha/i)).toBeNull()
      expect(screen.queryByText(/Esqueci minha senha/i)).toBeNull()
    })

    it("mostra o erro pastoral da API", async () => {
      mockApiFetch({
        outras: () => {
          throw new PastoralApiError("Erro", "email_descartavel", "Use um e-mail que você acessa.", 400)
        },
      })
      renderLogin("/login")
      fireEvent.click(screen.getByRole("tab", { name: "Criar conta" }))
      fireEvent.change(screen.getByLabelText("Como podemos te chamar?"), { target: { value: "Maria" } })
      fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "maria@example.com" } })
      await waitFor(() =>
        expect((screen.getByRole("button", { name: "Criar minha conta" }) as HTMLButtonElement).disabled).toBe(false),
      )
      fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }))
      expect(await screen.findByText("Use um e-mail que você acessa.")).toBeTruthy()
    })
  })

  it("a aba inicial é Criar conta, a primeira da lista, e há um h1", () => {
    mockApiFetch({})
    renderLogin("/login", false)
    const abas = screen.getAllByRole("tab")
    expect(abas[0]!.textContent).toBe("Criar conta")
    expect(abas[0]!.getAttribute("aria-selected")).toBe("true")
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Entre para guardar sua caminhada")
    expect(screen.getByRole("tabpanel")).toBeTruthy()
  })

  it("com ?aba=entrar abre direto em Já tenho conta", () => {
    mockApiFetch({})
    renderLogin("/login?aba=entrar", false)
    expect(screen.getByRole("tab", { name: "Já tenho conta" }).getAttribute("aria-selected")).toBe("true")
    expect(screen.getByLabelText("Senha")).toBeTruthy()
  })

  it("com state.aba=entrar também abre em Já tenho conta", () => {
    mockApiFetch({})
    render(
      <MemoryRouter initialEntries={[{ pathname: "/login", state: { aba: "entrar" } }]}>
        <SessaoProvider>
          <Login />
        </SessaoProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole("tab", { name: "Já tenho conta" }).getAttribute("aria-selected")).toBe("true")
  })

  it("a prévia da jornada (?next=/conta) continua abrindo em Criar conta", () => {
    mockApiFetch({})
    renderLogin("/login?next=%2Fconta", false)
    expect(screen.getByRole("tab", { name: "Criar conta" }).getAttribute("aria-selected")).toBe("true")
  })

  it("a aba Já tenho conta mostra login e Esqueci minha senha", () => {
    mockApiFetch({})
    renderLogin("/login")
    expect(screen.getByRole("tab", { name: "Já tenho conta" }).getAttribute("aria-selected")).toBe("true")
    expect(screen.getByLabelText("Senha")).toBeTruthy()
    expect(screen.getByText(/Esqueci minha senha/i)).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/WhatsApp|mural|caminho/i)
  })

  it("o rodapé não promete uso restrito dos dados (a Política cobre)", () => {
    mockApiFetch({})
    renderLogin("/login")
    expect(screen.getByText(/você não precisa de conta/)).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/Usamos seus dados/)
  })
})
