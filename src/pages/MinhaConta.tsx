import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Lock, X } from "lucide-react"
import { toast } from "sonner"

import { useSessao, type Usuario } from "@/contexts/SessaoContext"
import { useApi } from "@/hooks/useApi"
import { PastoralApiError } from "@/lib/api"
import LoadingSpinner from "@/components/utility/LoadingSpinner"
import { PastoralAlert } from "@/components/utility/PastoralAlert"
import { ComentariosDoBlog } from "@/components/clama/ComentariosDoBlog"
import { StickyNav } from "@/components/clama/StickyNav"
import { Footer } from "@/components/clama/Footer"
import { buildWhatsAppShareUrl } from "@/lib/whatsapp"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { separarVersiculo } from "@/lib/oracao"
import type { PedidoDaConta } from "@/types/pedido-customer.types"
import type { components } from "@/types/api-schema"
import { formatCurrency } from "@/lib/formatters"
import { TEMAS } from "@/lib/temas"
import { MuralDoPedido } from "@/components/clama/MuralDoPedido"
import { VerMais } from "@/components/clama/VerMais"
import type { MeuClamor } from "@/lib/api/mural"

/**
 * "Sua jornada" (v2) no visual do protótipo (`V.jornada`): faixa creme, "Meus clamores"
 * com o texto do clamor (some com a purga de 30 dias) e a oração entregue.
 * Deslogado vê a prévia (`jornadaPreview()`) em vez de ser redirecionado.
 * Sem caminhos nem marcos (decisão 5); o mural (Onda 2) entra por pedido, em `MuralDoPedido`.
 * WhatsApp não é canal de entrega, mas o link de compartilhar a oração fica.
 */
const eyebrow = "text-[11.5px] font-semibold uppercase tracking-[.3em] text-clama-gold-deep"
const titulo = "font-display text-[clamp(44px,6vw,76px)] leading-[1.02] tracking-[-0.015em] outline-none"
const cartao = "flex flex-col gap-3 rounded-[20px] border border-clama-line-cream bg-white/60 px-5 py-[22px]"

export default function MinhaConta() {
  const navigate = useNavigate()
  const { usuario, carregando, logout } = useSessao()

  const handleAfterLogout = useCallback(() => {
    navigate("/", { replace: true })
  }, [navigate])

  // No celular o cabeçalho esconde o "Sair" (falta espaço em 360px); aqui ele continua à mão.
  const sair = async () => {
    await logout()
    toast.success("Até logo. Que sua paz seja preservada.")
    handleAfterLogout()
  }

  const primeiroNome = usuario?.nomeCompleto?.split(" ")[0] || "amada"

  return (
    <div className="faixa-creme min-h-screen">
      <StickyNav onAfterLogout={handleAfterLogout} />
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[880px] px-4 pb-[72px] pt-14 outline-none md:px-8">
        {carregando ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner size={32} />
          </div>
        ) : usuario ? (
          <>
            <div className="mb-[30px] flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-2.5">
                <p className={eyebrow}>Olá, {primeiroNome}</p>
                <h1 tabIndex={-1} className={titulo}>
                  Sua <em className="text-clama-gold-deep">jornada</em>
                </h1>
                <p className="flex items-center gap-2 text-sm text-clama-on-cream-soft">
                  <Lock aria-hidden className="h-4 w-4" />
                  Só você vê esta página.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link to="/" className={buttonVariants({ variant: "noite", size: null })}>
                  Fazer um clamor
                </Link>
                <Link to="/trocar-senha" className={cn(buttonVariants({ variant: "texto", size: null }), "text-clama-on-cream-soft")}>
                  Trocar senha
                </Link>
                <button
                  type="button"
                  onClick={() => void sair()}
                  className={cn(buttonVariants({ variant: "texto", size: null }), "text-clama-on-cream-soft sm:hidden")}
                >
                  Sair
                </button>
              </div>
            </div>
            <Historico primeiroNome={primeiroNome} />
            <ComentariosDoBlog />
            <SeuNome />
          </>
        ) : (
          <JornadaPrevia />
        )}
      </main>
      <Footer />
    </div>
  )
}

// ---------------------------------------------------------------------------
// SEU NOME (PATCH /api/conta/eu: o nome público dos comentários no blog sai de nomeCompleto + nomeFormatoBlog)
// ---------------------------------------------------------------------------

function SeuNome() {
  const { usuario, atualizar } = useSessao()
  const { fetchApi } = useApi()
  const [nome, setNome] = useState(usuario?.nomeCompleto ?? "")
  const [formato, setFormato] = useState(usuario?.nomeFormatoBlog === "completo" ? "completo" : "compacto")
  const [salvando, setSalvando] = useState(false)

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    try {
      const corpo: components["schemas"]["EdicaoDaConta"] = { nomeCompleto: nome.trim(), nomeFormatoBlog: formato }
      const u = await fetchApi<Usuario>("/api/conta/eu", {
        method: "PATCH",
        body: JSON.stringify(corpo),
      })
      atualizar(u)
      toast.success("Nome atualizado.")
    } catch {
      /* fetchApi já avisou com o toast */
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section className="mt-8 rounded-[20px] border border-clama-line-cream bg-white/60 px-5 py-4" aria-labelledby="seu-nome">
      <h2 id="seu-nome" className="font-sans text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-clama-gold-deep">
        Seu nome
      </h2>
      <form onSubmit={(e) => void salvar(e)} className="mt-3 flex flex-col gap-3 text-sm text-clama-on-cream-soft">
        <label className="flex flex-col gap-1.5">
          Nome
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            maxLength={120}
            autoComplete="name"
            className={campoData}
          />
        </label>
        <fieldset className="flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1.5 p-0">Nos comentários do blog, aparece:</legend>
          <label className="flex min-h-[44px] items-center gap-2">
            <input type="radio" name="formato" checked={formato === "compacto"} onChange={() => setFormato("compacto")} />
            Primeiro nome e inicial do sobrenome
          </label>
          <label className="flex min-h-[44px] items-center gap-2">
            <input type="radio" name="formato" checked={formato === "completo"} onChange={() => setFormato("completo")} />
            Nome completo
          </label>
        </fieldset>
        <Button type="submit" variant="noite" disabled={salvando || !nome.trim()} className="self-start">
          {salvando ? "Salvando..." : "Salvar"}
        </Button>
      </form>
    </section>
  )
}

// ---------------------------------------------------------------------------
// PRÉVIA (deslogado)
// ---------------------------------------------------------------------------

function JornadaPrevia() {
  return (
    <div className="flex flex-col gap-9">
      <div className="flex flex-col gap-3.5">
        <p className={eyebrow}>Sua área no Clama</p>
        <h1 tabIndex={-1} className={titulo}>
          Sua <em className="text-clama-gold-deep">jornada</em>
        </h1>
        <p className="max-w-[48ch] text-[17px] text-clama-on-cream-soft">
          Um espaço só seu para acompanhar seus clamores e reler as orações que você recebeu.
        </p>
        <div>
          <Link
            to={`/login?next=${encodeURIComponent("/conta")}`}
            className={buttonVariants({ variant: "noite", size: null })}
          >
            Entrar ou criar conta
          </Link>
        </div>
      </div>
      <ul className="grid gap-4 min-[760px]:grid-cols-2">
        <li className={cartao}>
          <h2 className="font-display text-[23px]">Meus clamores</h2>
          <p className="text-[15px] text-clama-on-cream-soft">
            Veja o que você pediu, acompanhe cada pedido e releia a oração que recebeu.
          </p>
        </li>
        <li className={cartao}>
          <h2 className="font-display text-[23px]">Só você vê</h2>
          <p className="text-[15px] text-clama-on-cream-soft">
            Seu clamor só vai ao mural se você escolher. Esta página é só sua.
          </p>
        </li>
      </ul>
    </div>
  )
}

// ---------------------------------------------------------------------------
// MEUS CLAMORES
// ---------------------------------------------------------------------------

const campoData =
  "min-h-[44px] rounded-[14px] border border-clama-line-cream bg-white px-3 text-sm text-clama-on-cream outline-none focus:border-clama-gold-deep"

const POR_VEZ = 10

/** "dezembro de 2026", no fuso de São Paulo (o cabeçalho põe em caixa alta). */
function mesDe(iso: string | undefined): string {
  return iso ? new Date(iso).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }) : ""
}

function Historico({ primeiroNome }: { primeiroNome: string }) {
  const { fetchApi } = useApi()
  const [pedidos, setPedidos] = useState<PedidoDaConta[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [mural, setMural] = useState<Record<string, MeuClamor>>({})

  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")

  const [temMais, setTemMais] = useState(false)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const geracao = useRef(0) // filtro novo invalida um "ver anteriores" que ainda está no ar

  // Pede um a mais que a página: se vier, há anteriores.
  const buscar = useCallback(
    async (antes?: string) => {
      const params = new URLSearchParams({ limite: String(POR_VEZ + 1) })
      if (from) params.set("from", from)
      if (to) params.set("to", to)
      if (antes) params.set("antes", antes)
      const data = await fetchApi<PedidoDaConta[]>(`/api/conta/pedidos?${params}`, { method: "GET", showToast: false })
      return { lista: data.slice(0, POR_VEZ), mais: data.length > POR_VEZ }
    },
    [fetchApi, from, to],
  )

  const loadPedidos = useCallback(async () => {
    const g = ++geracao.current
    setError(null)
    try {
      const { lista, mais } = await buscar()
      if (g !== geracao.current) return
      setPedidos(lista)
      setTemMais(mais)
    } catch (err) {
      const e = err as PastoralApiError
      setError(e.pastoralMessage ?? "Não conseguimos carregar seus pedidos.")
    }
  }, [buscar])

  const verAnteriores = async () => {
    const ultimo = pedidos?.at(-1)
    if (!ultimo?.criadoEm) return
    const g = geracao.current
    setCarregandoMais(true)
    try {
      const { lista, mais } = await buscar(ultimo.criadoEm)
      if (g !== geracao.current) return
      setPedidos((atual) => [...(atual ?? []), ...lista])
      setTemMais(mais)
    } catch {
      toast.error("Não conseguimos carregar os clamores anteriores. Tente de novo.")
    } finally {
      setCarregandoMais(false)
    }
  }

  useEffect(() => {
    const t = setTimeout(() => {
      loadPedidos()
    }, 300)
    return () => clearTimeout(t)
  }, [loadPedidos])

  const [versaoMural, setVersaoMural] = useState(0)
  useEffect(() => {
    let ativo = true
    fetchApi<MeuClamor[]>("/api/mural/meus", { method: "GET", showToast: false }).then(
      (meus) => ativo && setMural(Object.fromEntries(meus.map((m) => [m.pedidoId ?? "", m]))),
      () => {}, // sem o mural, os cartões só oferecem abrir
    )
    return () => {
      ativo = false
    }
  }, [fetchApi, versaoMural])

  const temFiltros = from !== "" || to !== ""

  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-[30px]">Meus clamores</h2>
      <div
        role="group"
        aria-label="Filtros do histórico"
        className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm text-clama-on-cream-soft"
      >
        <label className="flex items-center gap-2">
          De
          <input
            id="filter-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            max={to || undefined}
            className={campoData}
          />
        </label>
        <label className="flex items-center gap-2">
          Até
          <input
            id="filter-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            min={from || undefined}
            className={campoData}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setFrom("")
            setTo("")
          }}
          disabled={!temFiltros}
          className="inline-flex min-h-[44px] items-center gap-1.5 px-1.5 font-medium underline decoration-clama-night/25 underline-offset-[5px] disabled:no-underline disabled:opacity-40"
        >
          <X aria-hidden className="h-3.5 w-3.5" />
          Limpar
        </button>
        {pedidos !== null && !temMais && (
          <span className="ml-auto text-clama-on-cream-mute">
            {pedidos.length} {pedidos.length === 1 ? "pedido" : "pedidos"}
          </span>
        )}
      </div>

      {error && (
        <div>
          <PastoralAlert variant="error">{error}</PastoralAlert>
          <button
            type="button"
            onClick={loadPedidos}
            className="mt-3 min-h-[44px] px-1.5 font-medium text-clama-on-cream-soft underline decoration-clama-night/25 underline-offset-[5px]"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {!error && pedidos === null && (
        <div className="flex justify-center py-20">
          <LoadingSpinner size={28} />
        </div>
      )}

      {!error && pedidos !== null && pedidos.length === 0 &&
        (temFiltros ? (
          <div className={cartao}>
            <p className="text-clama-on-cream-soft">
              Nenhum pedido nesse período. Tente ajustar as datas ou limpar os filtros.
            </p>
          </div>
        ) : (
          <div className={cartao}>
            <p className="text-clama-on-cream-soft">Você ainda não fez um clamor com esta conta.</p>
            <Link to="/" className={cn(buttonVariants({ variant: "noite", size: null }), "self-start")}>
              Fazer meu clamor
            </Link>
          </div>
        ))}

      {!error &&
        pedidos?.map((p, i) => {
          const mes = mesDe(p.criadoEm)
          return (
            <Fragment key={p.id}>
              {(i === 0 || mes !== mesDe(pedidos[i - 1]?.criadoEm)) && (
                <h3 className="mt-3 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[.18em] text-clama-gold-deep after:h-px after:flex-1 after:bg-clama-line-cream">
                  {mes}
                </h3>
              )}
              <PedidoCard
                pedido={p}
                primeiroNome={primeiroNome}
                meuNoMural={mural[p.id ?? ""]}
                aoMudarMural={() => setVersaoMural((n) => n + 1)}
                expanded={expandedId === p.id}
                onToggle={() => setExpandedId((cur) => (cur === p.id ? null : (p.id ?? null)))}
              />
            </Fragment>
          )
        })}

      {!error && pedidos !== null && (temMais || pedidos.length > POR_VEZ) && (
        <VerMais
          temMais={temMais}
          carregando={carregandoMais}
          aoClicar={() => void verAnteriores()}
          rotulo="Ver clamores anteriores"
          fim="Aqui começa a sua jornada."
        />
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// STATUS (badge do protótipo, cores para fundo creme)
// ---------------------------------------------------------------------------

const TOM = {
  feito: "border-[rgba(15,107,74,.35)] bg-[rgba(52,211,153,.14)] text-[#0f6b4a]",
  andamento: "border-[rgba(91,52,201,.35)] bg-[rgba(138,92,246,.1)] text-[#5b34c9]",
  pagamento: "border-clama-gold-deep/40 bg-clama-gold/10 text-clama-gold-deep",
  erro: "border-[rgba(161,40,31,.35)] bg-[rgba(161,40,31,.06)] text-[#a1281f]",
}

function statusToInfo(status: PedidoDaConta["status"]): { label: string; tom: keyof typeof TOM; nota?: string } {
  switch (status) {
    case "ENVIADA":
      return { label: "Oração entregue", tom: "feito" }
    case "GERANDO_ORACAO":
    case "ORACAO_GERADA":
      return { label: "Preparando", tom: "andamento" }
    case "AGUARDANDO_PAGAMENTO":
      return {
        label: "Aguardando pagamento",
        tom: "pagamento",
        nota: "Sua oração começa assim que o pagamento for confirmado.",
      }
    case "PAGO":
      return { label: "Pago", tom: "feito" }
    case "AGUARDANDO_NOVA_TENTATIVA":
      return { label: "Reenviando", tom: "andamento" }
    case "ERRO":
      return {
        label: "Tivemos um soluço",
        tom: "erro",
        nota: "Tivemos um soluço aqui. Já fomos avisados e vamos resolver. Se demorar, escreva para contato@clama.me.",
      }
    default:
      return { label: status ?? "Em andamento", tom: "andamento" }
  }
}

// ---------------------------------------------------------------------------
// PEDIDO (.summary do protótipo)
// ---------------------------------------------------------------------------

function PedidoCard({
  pedido,
  primeiroNome,
  meuNoMural,
  aoMudarMural,
  expanded,
  onToggle,
}: {
  pedido: PedidoDaConta
  primeiroNome: string
  meuNoMural: MeuClamor | undefined
  aoMudarMural: () => void
  expanded: boolean
  onToggle: () => void
}) {
  const data = useMemo(
    () =>
      new Date(pedido.criadoEm ?? "").toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
    [pedido.criadoEm],
  )
  const info = statusToInfo(pedido.status)
  // O plano que a API infere ("Livre" para qualquer valor pago) não diz nada: mostramos o valor.
  const rotuloDoValor = pedido.gratuito
    ? "Oração gratuita"
    : pedido.valorCentavos != null
      ? `Contribuição de ${formatCurrency(pedido.valorCentavos)}`
      : "Contribuição"
  const rotuloDoTema = TEMAS.find((t) => t.id === pedido.tema)?.rotulo
  // A oração pode existir mesmo antes do e-mail sair (ORACAO_GERADA) ou com o e-mail em falha (ERRO).
  const podeExpandir = !!pedido.oracaoGerada

  return (
    <article className={cn(cartao, "gap-3.5")}>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {rotuloDoTema && (
            <span className="inline-flex min-h-[30px] items-center rounded-full bg-clama-night px-4 text-[12.5px] font-medium text-clama-gold">
              {rotuloDoTema}
            </span>
          )}
          <span className="text-[13px] text-clama-on-cream-mute">{data}</span>
        </div>
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-[13px] py-1.5 text-[11.5px] font-semibold uppercase tracking-[.14em]",
            TOM[info.tom],
          )}
        >
          {info.label}
        </span>
      </div>

      {pedido.clamor && (
        <blockquote
          tabIndex={0}
          aria-label="Seu clamor"
          className="max-h-[9.8em] overflow-auto whitespace-pre-line border-l-2 border-clama-gold-soft pl-3.5 font-verse text-[19px] italic leading-[1.4] text-clama-on-cream-soft">
          {pedido.clamor}
        </blockquote>
      )}

      <p className="text-sm text-clama-on-cream-soft">{rotuloDoValor}</p>

      {/* Com a oração na mão, o soluço foi só no e-mail: a nota de erro assustaria à toa. */}
      {info.nota && !pedido.oracaoGerada && <p className="text-sm text-clama-on-cream-soft">{info.nota}</p>}

      {pedido.status === "AGUARDANDO_PAGAMENTO" && (
        <Link
          to={`/confirmacao?pedido_id=${pedido.id}`}
          className={cn(buttonVariants({ variant: "noite", size: null }), "self-start")}
        >
          Ver Pix
        </Link>
      )}

      {podeExpandir && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="min-h-[44px] self-start font-medium text-clama-on-cream-soft underline decoration-clama-night/25 underline-offset-[5px]"
        >
          {expanded ? "Recolher a oração" : "Ver oração"}
        </button>
      )}

      {(pedido.status === "ENVIADA" || pedido.status === "ORACAO_GERADA" || meuNoMural) && pedido.id && (
        <MuralDoPedido pedidoId={pedido.id} clamor={pedido.clamor} meu={meuNoMural} aoMudar={aoMudarMural} />
      )}

      {podeExpandir && expanded && pedido.oracaoGerada && (
        <OracaoExpandida
          texto={pedido.oracaoGerada}
          primeiroNome={primeiroNome}
          porEmail={pedido.status === "ENVIADA"}
        />
      )}
    </article>
  )
}

function OracaoExpandida({ texto, primeiroNome, porEmail }: { texto: string; primeiroNome: string; porEmail: boolean }) {
  const { oracao, nota, versiculo } = separarVersiculo(texto)
  return (
    <>
      <div className="cartao-oracao w-full bg-clama-night">
        <p className="text-[11.5px] font-semibold uppercase tracking-[.3em] text-clama-gold">
          Sua oração, {primeiroNome}
        </p>
        <div className="txt">
          {oracao.split(/\n\s*\n/).map((p, i) => (
            <p key={i} className="whitespace-pre-line">
              {p}
            </p>
          ))}
        </div>
        {nota && (
          <aside className="nota">
            <p className="rotulo">Uma palavra de cuidado</p>
            {nota.split(/\n\s*\n/).map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </aside>
        )}
        {versiculo && <p className="vs whitespace-pre-line">{versiculo}</p>}
        <p className="mt-6 text-[12.5px] text-clama-ink-mute">Oração personalizada para o seu clamor.</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-clama-on-cream-mute">
        {porEmail && <span>Entregue por e-mail</span>}
        <a
          href={buildWhatsAppShareUrl(texto)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center px-1.5 font-medium text-clama-on-cream-soft underline decoration-clama-night/25 underline-offset-[5px]"
        >
          Compartilhar
        </a>
      </div>
    </>
  )
}
