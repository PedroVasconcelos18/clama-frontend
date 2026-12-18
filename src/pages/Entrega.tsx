import { useEffect, useRef, useState } from "react"
import { Link, Navigate, useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, ChevronLeft } from "lucide-react"
import { toast } from "sonner"

import { StickyNav } from "@/components/clama/StickyNav"
import { Footer } from "@/components/clama/Footer"
import { AvisoCvv } from "@/components/clama/AvisoCvv"
import { OfertaPicker } from "@/components/clama/OfertaPicker"
import { InstituicaoPicker, PainelMeta } from "@/components/clama/InstituicaoPicker"
import { Etapas } from "@/components/clama/Etapas"
import { Button } from "@/components/ui/button"
import PastoralAlert from "@/components/utility/PastoralAlert"
import { useSessao } from "@/contexts/SessaoContext"
import { useApi } from "@/hooks/useApi"
import { PastoralApiError, apiFetch } from "@/lib/api"
import { buscarMetas, type Metas } from "@/lib/api/metas"
import { corpoDoPedido, criarDoacaoAnonima } from "@/lib/api/doacoes"
import { criarPedidoGratuito } from "@/lib/api/freemium"
import { VisibilidadeDoClamor, type Visibilidade } from "@/components/clama/VisibilidadeDoClamor"
import { Turnstile, getTurnstileSiteKey, type TurnstileInstance } from "@/lib/captcha/turnstile"
import { formatCurrency, maskCpfCnpj, maskDinheiro, reaisParaCentavos } from "@/lib/formatters"
import { OFERTAS, ofertaInicial } from "@/lib/ofertas"
import { limparRascunho, lerRascunho, type Rascunho } from "@/lib/rascunho"
import { pedidoSchema, type PedidoFormData, type PedidoFormInput } from "@/lib/schemas/pedido"
import { TEMAS } from "@/lib/temas"
import type { Instituicao } from "@/types/instituicao.types"
import type { PedidoCriado, StatusPublico } from "@/types/pedido-status.types"

const MSG_LIVRE = "O valor mínimo é R$ 1,00. Se preferir, escolha Gratuito."
const MSG_GENERICA = "Algo não saiu como o esperado. Tente novamente."
const MSG_MURAL = "Para levar seu clamor ao mural, marque que você concorda. Ou escolha \"Só eu\"."

// Protótipo: `input.field`, `.lbl`, `.on-cream .err`, `.summary`.
const campo =
  "min-h-[50px] w-full rounded-xl border-[1.5px] border-[#ded4ec] bg-[#fdfcff] px-3.5 text-base text-clama-on-cream outline-none placeholder:text-[#8a8191] focus:border-clama-lilac"
const rotulo = "mb-[7px] block text-xs font-semibold uppercase tracking-[0.08em] text-clama-on-cream-soft"
const erroCls = "mt-[7px] flex items-start gap-2 text-sm text-[#a1281f]"
const resumo = "flex flex-col gap-3 rounded-[20px] border border-clama-line-cream bg-white/60 px-5 py-[22px]"

function Erro({ id, children, alerta }: { id?: string; children: React.ReactNode; alerta?: boolean }) {
  return (
    <p id={id} role={alerta ? "alert" : undefined} className={erroCls}>
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

// Reuso do pedido pago (24h, mesmo prazo do Pix): só {id, assinatura SHA-256, criadoEm}, sem dado pessoal.
const CHAVE_PAGO = "clama:pedido-pago"
const REUSO_MS = 24 * 60 * 60 * 1000
type PedidoPago = { id: string; assinatura: string; criadoEm: number }

async function assinaturaDe(conteudo: unknown): Promise<string> {
  if (!globalThis.crypto?.subtle) return "" // sem SubtleCrypto, sem reuso
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(conteudo)))
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("")
}

function lerPedidoPago(): PedidoPago | null {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_PAGO) ?? "null")
  } catch {
    return null
  }
}

function guardarPedidoPago(id: string | undefined, assinatura: string) {
  try {
    localStorage.setItem(CHAVE_PAGO, JSON.stringify({ id, assinatura, criadoEm: Date.now() }))
  } catch {
    /* sem storage, sem reuso */
  }
}

// Mesmo conteúdo, criado há menos de 24h e ainda aguardando pagamento: devolve o id. Falha de rede sobe.
async function pedidoReaproveitavel(assinatura: string): Promise<string | null> {
  const salvo = lerPedidoPago()
  if (!salvo || !assinatura || salvo.assinatura !== assinatura || !(Date.now() - salvo.criadoEm < REUSO_MS)) return null
  try {
    const atual = await apiFetch<StatusPublico>(`/api/pedidos/${salvo.id}`, { showToast: false })
    return atual.status === "AGUARDANDO_PAGAMENTO" ? salvo.id : null
  } catch (err) {
    if ((err as PastoralApiError).httpStatus === 404) return null
    throw err
  }
}

// Rascunho sem aceite (de antes do consentimento na home) volta ao clamor, que o reaproveita preenchido.
export default function Entrega() {
  const [rascunho] = useState(lerRascunho)
  if (!rascunho || !rascunho.texto.trim() || rascunho.consentAceito !== true) return <Navigate to="/" replace />
  return <EntregaForm rascunho={rascunho} />
}

function EntregaForm({ rascunho }: { rascunho: Rascunho }) {
  const navigate = useNavigate()
  const { usuario, carregando } = useSessao()
  const { fetchApi } = useApi()

  const [instituicoes, setInstituicoes] = useState<Instituicao[]>([])
  const [metas, setMetas] = useState<Metas | null>(null)
  const [ofertaId, setOfertaId] = useState(() => ofertaInicial(OFERTAS).id)
  const [livre, setLivre] = useState("")
  const [instId, setInstId] = useState<number | null>(null)
  const [erroLivre, setErroLivre] = useState(false)
  const [erroInst, setErroInst] = useState<string | null>(null)
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [visibilidade, setVisibilidade] = useState<Visibilidade>("SO_EU")
  const [consentMural, setConsentMural] = useState(false)
  const [erroMural, setErroMural] = useState<string | null>(null)
  const [token, setToken] = useState("")
  const turnstile = useRef<TurnstileInstance>(null)

  const form = useForm<PedidoFormInput, unknown, PedidoFormData>({
    resolver: zodResolver(pedidoSchema),
    mode: "onTouched",
    defaultValues: { nome: "", email: "", cpf_cnpj: "" },
  })
  const { register, setValue, getValues, formState: { errors } } = form

  useEffect(() => {
    apiFetch<Instituicao[]>("/api/instituicoes", { showToast: false }).then(setInstituicoes, () => {})
    buscarMetas().then(setMetas, () => {}) // sem metas, as barras ficam em zero e o texto sem percentual
  }, [])

  // DEV: o widget invisível às vezes não emite o token em ambiente local (Cloudflare bloqueado, e2e).
  // A API em dev aceita qualquer token não vazio. Nunca roda em build de produção.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const t = setTimeout(() => setToken((atual) => atual || "dev-fallback-token"), 1500)
    return () => clearTimeout(t)
  }, [])

  // O logado vem com nome e e-mail da sessão (a sessão chega depois do primeiro render).
  useEffect(() => {
    if (!usuario) return
    if (!getValues("nome")) setValue("nome", usuario.nomeCompleto || "")
    if (!getValues("email")) setValue("email", usuario.email || "")
  }, [usuario, getValues, setValue])

  const oferta = OFERTAS.find((o) => o.id === ofertaId)!
  const valor = oferta.valorCentavos === null ? reaisParaCentavos(livre) : oferta.valorCentavos
  const pago = oferta.valorCentavos !== 0
  const tema = TEMAS.find((t) => t.id === rascunho.tema)
  const percentual = metas?.percentual
  // Mesma conta do repasse na API (Repasses: floorDiv(valor * percentual, 100)).
  const parte = pago && percentual != null ? Math.floor((valor * percentual) / 100) : 0
  const inst = instituicoes.find((i) => i.id === instId) ?? null
  const mostrarCvv = rascunho.risco !== false
  // A triagem da tela anterior viu risco: o clamor não vai ao mural (a API também barra).
  const podeMural = rascunho.risco !== true
  const mural = podeMural ? visibilidade : "SO_EU"

  const rotuloEnvio =
    oferta.valorCentavos === 0 ? "Enviar meu clamor" : valor > 0 ? `Contribuir com ${formatCurrency(valor)} e enviar` : "Contribuir e enviar"

  function validarOferta(): boolean {
    const livreOk = !(pago && valor < 100)
    setErroLivre(!livreOk)
    return livreOk
  }

  async function enviar(dados: PedidoFormData) {
    if (!usuario && !token) {
      setErroEnvio("Aguarde a verificação anti-robô e tente de novo.")
      return
    }
    setEnviando(true)
    setErroEnvio(null)
    const base = { ...corpoDoPedido(dados, rascunho), mural, muralConsentimento: mural !== "SO_EU" && consentMural }
    const corpo = pago ? { ...base, valorCentavos: valor, instituicao: instId ?? undefined } : base
    try {
      let id: string | undefined
      if (pago) {
        // Reuso: o token do Turnstile nem é gasto quando o pedido já existe.
        const assinatura = await assinaturaDe({ corpo, usuarioId: usuario?.id ?? null })
        id = (await pedidoReaproveitavel(assinatura)) ?? undefined
        if (!id) {
          id = usuario
            ? (await fetchApi<PedidoCriado>("/api/pedidos", { method: "POST", body: JSON.stringify(corpo), showToast: false })).id
            : (await criarDoacaoAnonima(corpo, token)).id
          guardarPedidoPago(id, assinatura)
        }
        if (inst) {
          const quanto = parte > 0 ? formatCurrency(parte) : "a sua parte"
          toast.success(`Contribuição registrada. Assim que o Pix for pago, ${quanto} vai para ${inst.nome} e o restante mantém o Clama.`, { duration: 7000 })
        }
      } else if (usuario) {
        id = (
          await fetchApi<PedidoCriado>("/api/pedidos/gratuito", { method: "POST", body: JSON.stringify(corpo), showToast: false })
        ).id
      } else {
        await criarPedidoGratuito(corpo, token) // double opt-in: o link vai por e-mail
      }
      // O pago guarda o rascunho até o Pix cair (a Confirmação limpa): se o Pix falhar, dá para voltar e editar.
      if (!pago) limparRascunho()
      if (id) navigate(`/confirmacao?pedido_id=${id}`, { state: { nome: dados.nome, mural } }) // a espera chama pelo nome
      else navigate("/confirmado", { state: { email: dados.email } }) // só em memória, nunca na URL
    } catch (err) {
      const e = err as PastoralApiError
      if (e.code === "conta_existente") {
        navigate("/login", { state: { flashMessage: e.pastoralMessage, next: "/", email: dados.email } })
        return
      }
      if (e.code === "email_descartavel") {
        form.setError("email", { message: e.pastoralMessage }, { shouldFocus: true })
        setToken("")
        turnstile.current?.reset()
        setEnviando(false)
        return
      }
      // 400 dados_invalidos traz a explicação por campo; a instituição aparece no próprio campo.
      const { instituicao, muralConsentimento, ...outros } = e.campos ?? {}
      const resto = Object.values(outros).join(" ")
      if (instituicao) setErroInst(instituicao)
      if (muralConsentimento) setErroMural(muralConsentimento)
      if (!(instituicao || muralConsentimento) || resto) setErroEnvio(resto || e.pastoralMessage || MSG_GENERICA)
      setToken("") // o token do Turnstile é de uso único
      turnstile.current?.reset()
      setEnviando(false)
    }
  }

  function aoEnviar(e: React.FormEvent) {
    const oferaOk = validarOferta()
    const muralOk = mural === "SO_EU" || consentMural
    setErroMural(muralOk ? null : MSG_MURAL)
    void form.handleSubmit((d) => (oferaOk && muralOk ? enviar(d) : undefined))(e)
  }

  return (
    <div className="faixa-creme min-h-screen">
      <StickyNav />
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[1180px] px-4 pb-[72px] pt-11 outline-none md:px-8">
        <Link
          to="/"
          className="mb-3 inline-flex min-h-11 items-center gap-1.5 px-1.5 font-medium text-clama-on-cream-soft underline decoration-clama-night/25 underline-offset-[5px]"
        >
          <ChevronLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          Voltar ao clamor
        </Link>
        <Etapas atual={2} />
        <div className="grid items-start gap-7 min-[960px]:grid-cols-[minmax(0,1.25fr)_minmax(0,0.9fr)] min-[960px]:gap-12">
          <form onSubmit={aoEnviar} noValidate className="flex min-w-0 flex-col gap-5">
            <div className="flex flex-col gap-2.5">
              <h1 tabIndex={-1} className="font-display text-[clamp(36px,5vw,56px)] leading-[1.05] tracking-[-0.015em] outline-none">
                Seu clamor já está <em className="text-clama-gold-deep">guardado</em>.
              </h1>
              <p className="font-verse text-[clamp(20px,2.2vw,24px)] italic leading-[1.35] text-clama-on-cream-soft">
                Agora, só nos diga como a sua oração deve chegar até você.
              </p>
            </div>

            {erroEnvio && <PastoralAlert variant="error">{erroEnvio}</PastoralAlert>}

            <div className="flex flex-col gap-4 rounded-[20px] border border-clama-line-cream bg-white px-5 py-[22px] text-clama-on-cream md:p-7">
              <div>
                <label htmlFor="nome" className={rotulo}>Como podemos te chamar?</label>
                <input
                  id="nome"
                  autoComplete="given-name"
                  placeholder="Seu primeiro nome"
                  className={campo}
                  aria-invalid={!!errors.nome}
                  aria-describedby={errors.nome ? "nome-dica erro-nome" : "nome-dica"}
                  {...register("nome")}
                />
                <p id="nome-dica" className="mt-[7px] text-[13px] text-clama-on-cream-mute">
                  Seu primeiro nome basta. É assim que a oração vai te chamar.
                </p>
                {errors.nome && <Erro id="erro-nome">{errors.nome.message}</Erro>}
              </div>
              <div>
                <label htmlFor="email" className={rotulo}>E-mail</label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@email.com"
                  className={campo}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "erro-email" : undefined}
                  {...register("email")}
                />
                {errors.email && <Erro id="erro-email">{errors.email.message}</Erro>}
              </div>
              <div>
                <label htmlFor="cpf" className={rotulo}>CPF ou CNPJ</label>
                <input
                  id="cpf"
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  className={campo}
                  aria-invalid={!!errors.cpf_cnpj}
                  aria-describedby={errors.cpf_cnpj ? "erro-cpf" : undefined}
                  {...register("cpf_cnpj", {
                    onChange: (e) => setValue("cpf_cnpj", maskCpfCnpj(e.target.value), { shouldValidate: true }),
                  })}
                />
                {errors.cpf_cnpj && <Erro id="erro-cpf">{errors.cpf_cnpj.message}</Erro>}
              </div>
            </div>

            {mostrarCvv && <AvisoCvv />}

            {podeMural && (
              <VisibilidadeDoClamor
                valor={visibilidade}
                aoMudar={(v) => {
                  setVisibilidade(v)
                  setErroMural(null)
                }}
                consentimento={consentMural}
                aoConsentir={(v) => {
                  setConsentMural(v)
                  if (v) setErroMural(null)
                }}
                erro={erroMural}
              />
            )}

            <section className="mt-2.5 flex flex-col gap-3">
              <h2 className="font-display text-[32px] leading-[1.05]">Sua contribuição</h2>
              <p className="text-clama-on-cream-soft">
                Dê conforme o que o coração manda. Sua contribuição sustenta o Clama e, se você quiser, uma instituição parceira. Ninguém fica sem
                oração por não poder contribuir.
              </p>
              <OfertaPicker value={ofertaId} onChange={(id) => { setOfertaId(id); setErroLivre(false); setErroInst(null) }} />
              {oferta.valorCentavos === null && (
                <div>
                  <label htmlFor="livre" className={rotulo}>Valor da contribuição (mín. R$ 1,00)</label>
                  <input
                    id="livre"
                    inputMode="numeric"
                    placeholder="R$ 0,00"
                    value={livre}
                    onChange={(e) => { setLivre(maskDinheiro(e.target.value)); setErroLivre(false) }}
                    className={campo}
                    aria-invalid={erroLivre}
                    aria-describedby={erroLivre ? "erro-livre" : undefined}
                  />
                  {erroLivre && <Erro id="erro-livre">{MSG_LIVRE}</Erro>}
                </div>
              )}
              {pago && (
                <fieldset className="mt-1.5 flex flex-col gap-[7px] border-0 p-0">
                  <legend className="mb-1.5 p-0 font-display text-2xl leading-[1.15]">Quer que parte vá para uma instituição?</legend>
                  <p className="mb-1.5 text-[15px] text-clama-on-cream-soft">
                    {percentual != null
                      ? `${percentual}% da sua contribuição${parte > 0 ? ` (${formatCurrency(parte)})` : ""}`
                      : "Parte da sua contribuição"}{" "}
                    vai para a instituição que você escolher. O restante mantém o Clama. Se preferir, deixe em "Nenhuma instituição".
                  </p>
                  <InstituicaoPicker
                    instituicoes={instituicoes}
                    metas={metas}
                    value={instId}
                    onChange={(id) => { setInstId(id); setErroInst(null) }}
                  />
                  {erroInst && <Erro alerta>{erroInst}</Erro>}
                </fieldset>
              )}
            </section>

            <Button type="submit" variant="noite" disabled={enviando || carregando} className="min-h-[58px] w-full whitespace-normal">
              {enviando ? "Enviando..." : rotuloEnvio}
            </Button>
            <p className="text-center text-[13px] text-clama-on-cream-soft">
              A contribuição não muda o que pedimos por você nem promete resultado. Ela sustenta o projeto e, se você escolher, uma instituição parceira.
            </p>
            {!usuario && (
              <Turnstile
                ref={turnstile}
                siteKey={getTurnstileSiteKey()}
                onSuccess={setToken}
                onExpire={() => setToken("")}
                onError={() => setToken("")}
                options={{ size: "invisible" }}
              />
            )}
          </form>

          <aside className="flex min-w-0 flex-col gap-4 min-[960px]:sticky min-[960px]:top-[calc(env(safe-area-inset-top,0px)+92px)]">
            <div className={resumo}>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.3em] text-clama-gold-deep">Seu clamor</p>
              {tema && (
                <span className="inline-flex min-h-8 items-center self-start rounded-full bg-clama-night px-4 text-[13px] font-medium text-clama-gold">
                  {tema.rotulo}
                </span>
              )}
              <blockquote
                tabIndex={0}
                aria-label="Seu clamor"
                className="m-0 max-h-[9.8em] overflow-auto whitespace-pre-wrap border-l-2 border-clama-gold-soft pl-3.5 font-verse text-[19px] italic leading-[1.4] text-clama-on-cream-soft">
                {rascunho.texto}
              </blockquote>
              <Link
                to="/"
                className="self-start font-medium text-clama-on-cream-soft underline decoration-clama-night/25 underline-offset-[5px]"
              >
                Editar
              </Link>
            </div>
            <PainelMeta inst={inst} metas={metas} gratuito={!pago} parte={parte} />
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}
