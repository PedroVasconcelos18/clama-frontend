import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Check, Flag, Lock } from "lucide-react"
import { toast } from "sonner"

import { StickyNav } from "@/components/clama/StickyNav"
import { VerMais } from "@/components/clama/VerMais"
import { Footer } from "@/components/clama/Footer"
import { buttonVariants } from "@/components/ui/button"
import LoadingSpinner from "@/components/utility/LoadingSpinner"
import { useSessao } from "@/contexts/SessaoContext"
import { useApi } from "@/hooks/useApi"
import { apiFetch } from "@/lib/api"
import { PALAVRAS, haQuanto, type CartaoDoMural, type OracaoNoMural, type PaginaDoMural } from "@/lib/api/mural"
import { TEMAS } from "@/lib/temas"
import { cn } from "@/lib/utils"

/**
 * Mural de intercessão (Onda 2), no visual do protótipo (`V.mural`). Ler não exige conta; orar sim. Só "Orar", com uma
 * das três frases prontas ou sem frase. Sem ajuda em dinheiro, sem "apoiar" e sem números inventados: o contador do
 * dia e as orações de cada clamor são os do banco.
 */
const chip =
  "min-h-[44px] rounded-full border-[1.5px] border-clama-night/20 bg-white/50 px-4 text-[14.5px] font-medium text-clama-on-cream transition-colors aria-pressed:border-clama-night aria-pressed:bg-clama-night aria-pressed:text-clama-gold"
const POR_PAGINA = 12 // = Mural.POR_PAGINA na API
const palavraCls =
  "min-h-[38px] rounded-[10px] border border-clama-line-cream bg-white px-3 text-[13px] text-clama-on-cream-soft aria-pressed:border-clama-gold-deep aria-pressed:bg-clama-gold/20 aria-pressed:text-clama-on-cream"

export default function Mural() {
  const { usuario } = useSessao()
  const [tema, setTema] = useState<string | null>(null)
  const [pagina, setPagina] = useState<PaginaDoMural | null>(null)
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const [carregandoMais, setCarregandoMais] = useState(false)

  useEffect(() => {
    let ativo = true
    const qs = tema ? `?tema=${encodeURIComponent(tema)}` : ""
    apiFetch<PaginaDoMural>(`/api/mural${qs}`, { showToast: false }).then(
      (p) => ativo && (setPagina(p), setErro(false)),
      () => ativo && setErro(true),
    )
    return () => {
      ativo = false
    }
  }, [tema, usuario?.id, tentativa])

  const itens = pagina?.itens ?? []

  // Próxima página pelo cursor do último cartão. Se o tema mudou no meio (a página foi trocada), descarta.
  const verMais = async () => {
    const antes = pagina
    const ultimo = itens.at(-1)
    if (!antes || !ultimo?.publicadoEm || ultimo.id == null) return
    const qs = new URLSearchParams({ antesDe: ultimo.publicadoEm, antesId: String(ultimo.id) })
    if (tema) qs.set("tema", tema)
    setCarregandoMais(true)
    try {
      const p = await apiFetch<PaginaDoMural>(`/api/mural?${qs}`, { showToast: false })
      setPagina((atual) => (atual === antes ? { ...p, itens: [...(atual.itens ?? []), ...(p.itens ?? [])] } : atual))
    } catch {
      toast.error("Não conseguimos carregar mais clamores. Tente de novo.")
    } finally {
      setCarregandoMais(false)
    }
  }

  return (
    <div className="min-h-screen faixa-funda text-clama-cream">
      <StickyNav />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <section className="faixa-hero px-4 pb-12 pt-14 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="grid items-end gap-6 md:grid-cols-2">
              <div className="flex flex-col gap-3">
                <p className="text-[11.5px] font-semibold uppercase tracking-[.3em] text-clama-gold">
                  Levai as cargas uns dos outros · Gálatas 6:2
                </p>
                <h1 tabIndex={-1} className="font-display text-[clamp(44px,6vw,76px)] leading-[1.02] outline-none">
                  Mural de <em className="text-clama-gold">intercessão</em>
                </h1>
                <p className="max-w-[46ch] text-[17px] text-clama-ink-soft">
                  Clamores de quem pediu para não orar sozinho. Cada pessoa escolhe aparecer com o nome ou anônima.
                </p>
              </div>
              {usuario ? (
                <p role="status" className="rounded-2xl border border-clama-line-strong bg-clama-gold/[.08] px-[18px] py-4 text-[15px] text-clama-gold-pale">
                  {(pagina?.oracoesHoje ?? 0) > 0
                    ? `Hoje, ${pagina?.oracoesHoje === 1 ? "1 oração foi feita" : `${pagina?.oracoesHoje} orações foram feitas`} pelo mural.`
                    : "Escolha um clamor, ore e, se quiser, deixe uma palavra."}
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-clama-line-strong bg-clama-gold/[.08] px-[18px] py-4 text-[15px] text-clama-gold-pale">
                  <Lock aria-hidden className="h-4 w-4 flex-none" />
                  <span className="min-w-[200px] flex-1">
                    Você pode ler o mural sem conta. Para orar e deixar uma palavra, entre ou crie sua conta.
                  </span>
                  <Link to={`/login?next=${encodeURIComponent("/mural")}`} className={buttonVariants({ variant: "ouro", size: null })}>
                    Entrar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="faixa-creme px-4 pb-16 pt-10 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div role="group" aria-label="Filtrar por tema" className="mb-6 flex flex-wrap gap-2">
              <button type="button" className={chip} aria-pressed={tema === null} onClick={() => setTema(null)}>
                Todos
              </button>
              {TEMAS.map((t) => (
                <button key={t.id} type="button" className={chip} aria-pressed={tema === t.id} onClick={() => setTema(t.id)}>
                  {t.rotulo}
                </button>
              ))}
            </div>

            {erro ? (
              <p className="text-clama-on-cream-mute">
                Não conseguimos abrir o mural agora.{" "}
                <button type="button" onClick={() => setTentativa((n) => n + 1)} className="underline underline-offset-4">
                  Tentar de novo
                </button>
              </p>
            ) : pagina === null ? (
              <div className="flex justify-center py-16">
                <LoadingSpinner size={28} />
              </div>
            ) : itens.length === 0 ? (
              <p className="text-clama-on-cream-mute">
                {tema
                  ? "Nenhum clamor com esse tema agora."
                  : "O mural ainda está em silêncio. Quando alguém abrir o seu clamor, ele aparece aqui para você orar."}
              </p>
            ) : (
              <>
                <ul className="grid list-none gap-3.5 p-0 md:grid-cols-2 lg:grid-cols-3">
                  {itens.map((c) => (
                    <li key={c.id} className="flex">
                      <Cartao cartao={c} logado={!!usuario} />
                    </li>
                  ))}
                </ul>
                {(pagina.temMais || itens.length > POR_PAGINA) && (
                  <VerMais
                    temMais={!!pagina.temMais}
                    carregando={carregandoMais}
                    aoClicar={() => void verMais()}
                    rotulo="Ver mais clamores"
                    fim="Você chegou ao fim do mural."
                    contagem={`Mostrando ${itens.length} de ${Math.max(pagina.total ?? 0, itens.length)} clamores`}
                  />
                )}
              </>
            )}
          </div>
        </section>

        <section className="faixa-noite px-4 py-16 sm:px-6">
          <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h2 className="font-display text-[30px]">Como o mural cuida de quem pede</h2>
              <ul className="m-0 flex flex-col gap-2 pl-5 text-clama-ink-soft">
                <li>Cada pessoa escolhe: aparecer com o nome, aparecer anônima ou não aparecer. Dá para tirar do mural quando quiser.</li>
                <li>Todo trecho é lido pela nossa equipe antes de ir ao ar, e sai do mural depois de 30 dias.</li>
                <li>Quem pediu vê quantas pessoas oraram e as palavras que recebeu, nunca quem mandou.</li>
                <li>As palavras são prontas, para que todo apoio chegue com cuidado.</li>
                <li>Se um clamor fala em tirar a própria vida, ele não vai ao mural, e a pessoa recebe o contato do CVV, 188.</li>
              </ul>
            </div>
            <div className="flex flex-col justify-center gap-4">
              <p className="font-verse text-2xl italic text-clama-ink-soft">Quer que orem por você também?</p>
              <Link to="/" className={cn(buttonVariants({ variant: "ouro", size: null }), "self-start")}>
                Fazer meu clamor
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

function Cartao({ cartao, logado }: { cartao: CartaoDoMural; logado: boolean }) {
  const { fetchApi } = useApi()
  const [c, setC] = useState(cartao)
  const [aberto, setAberto] = useState(false)
  const [palavra, setPalavra] = useState<number | null>(null)
  const [enviada, setEnviada] = useState<number | null | undefined>(undefined) // undefined = não orou nesta visita
  const [enviando, setEnviando] = useState(false)
  const [denunciado, setDenunciado] = useState(false)
  const rotuloDoTema = TEMAS.find((t) => t.id === c.tema)?.rotulo

  const orar = async () => {
    setEnviando(true)
    try {
      const r = await fetchApi<OracaoNoMural>(`/api/mural/${c.id}/oracoes`, {
        method: "POST",
        body: JSON.stringify({ palavra }),
      })
      setC((x) => ({ ...x, orei: true, oracoes: r.oracoes }))
      setEnviada(palavra)
      setAberto(false)
    } catch {
      /* fetchApi já avisou */
    } finally {
      setEnviando(false)
    }
  }

  const denunciar = async () => {
    if (!window.confirm("Denunciar este clamor? Ele sai do mural até a nossa equipe ler de novo.")) return
    try {
      await fetchApi(`/api/mural/${c.id}/denuncia`, { method: "POST" })
      setDenunciado(true)
      toast.success("Obrigado. Nossa equipe vai olhar este clamor.")
    } catch {
      /* fetchApi já avisou */
    }
  }

  if (denunciado) {
    return (
      <article className="flex w-full flex-col gap-3.5 rounded-[18px] border border-clama-line-cream bg-white/70 p-5 text-sm text-clama-on-cream-mute">
        Este clamor saiu do mural enquanto nossa equipe olha a denúncia.
      </article>
    )
  }

  return (
    <article
      aria-label={`Clamor${rotuloDoTema ? ` sobre ${rotuloDoTema}` : ""}`}
      className="flex w-full min-w-0 flex-col gap-3.5 rounded-[18px] border border-clama-line-cream bg-white/70 p-5"
    >
      <div className="flex justify-between gap-2.5 text-[12.5px] text-clama-on-cream-mute">
        <b className="font-semibold uppercase tracking-[.12em] text-clama-gold-deep">{rotuloDoTema ?? "Clamor"}</b>
        <span>{haQuanto(c.publicadoEm)}</span>
      </div>
      <p className="flex-1 whitespace-pre-line font-verse text-[20px] italic leading-[1.38] text-clama-on-cream">{c.trecho}</p>
      <p className="flex items-center gap-2 text-[13.5px] text-clama-on-cream-soft">
        {c.autor ? (
          <>
            <span aria-hidden className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full bg-clama-gold text-[13px] font-bold text-clama-night">
              {c.autor.charAt(0)}
            </span>
            {c.autor}
          </>
        ) : (
          <>
            <span aria-hidden className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full bg-clama-night/10 text-clama-on-cream-mute">
              <Lock className="h-3.5 w-3.5" />
            </span>
            Anônimo
          </>
        )}
      </p>
      <p className="text-[13px] tabular-nums text-clama-on-cream-mute">
        {c.oracoes === 0 ? "Ninguém orou ainda. Seja a primeira pessoa." : c.oracoes === 1 ? "1 oração" : `${c.oracoes} orações`}
      </p>

      {c.meu ? (
        <p className="text-[13px] text-clama-on-cream-mute">Este é o seu clamor. Acompanhe pela sua jornada.</p>
      ) : c.orei ? (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-emerald-700/25 bg-emerald-50 px-3.5 py-3 text-[13.5px] leading-[1.45] text-emerald-800">
          <Check aria-hidden className="mt-0.5 h-4 w-4 flex-none" />
          <span>
            Você orou por esta pessoa
            {enviada != null && (
              <>
                {" "}e enviou: <em>“{PALAVRAS[enviada]}”</em>
              </>
            )}
            .
          </span>
        </div>
      ) : !logado ? (
        <Link
          to={`/login?next=${encodeURIComponent("/mural")}`}
          className="inline-flex min-h-[44px] items-center self-start rounded-full border-[1.5px] border-clama-night px-[18px] text-sm font-semibold text-clama-on-cream"
        >
          Entrar para orar
        </Link>
      ) : aberto ? (
        <div className="flex flex-col gap-2.5 border-t border-clama-line-cream pt-3.5">
          <p className="text-[12.5px] text-clama-on-cream-mute" id={`palavra-${c.id}`}>
            Deixe uma palavra (opcional)
          </p>
          <div role="group" aria-labelledby={`palavra-${c.id}`} className="flex flex-wrap gap-1.5">
            {PALAVRAS.map((p, i) => (
              <button
                key={p}
                type="button"
                className={palavraCls}
                aria-pressed={palavra === i}
                onClick={() => setPalavra((cur) => (cur === i ? null : i))}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={enviando}
              onClick={() => void orar()}
              className="inline-flex min-h-[44px] items-center rounded-full bg-clama-night px-[18px] text-sm font-semibold text-clama-gold disabled:opacity-60"
            >
              {enviando ? "Enviando..." : "Enviar oração"}
            </button>
            <button type="button" onClick={() => setAberto(false)} className="min-h-[44px] px-1.5 text-sm text-clama-on-cream-soft underline underline-offset-4">
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setAberto(true)}
            className="inline-flex min-h-[44px] items-center rounded-full bg-clama-night px-[18px] text-sm font-semibold text-clama-gold"
          >
            Orar
          </button>
          <button
            type="button"
            onClick={() => void denunciar()}
            className="inline-flex min-h-[44px] items-center gap-1.5 px-1.5 text-[12.5px] text-clama-on-cream-mute hover:text-clama-on-cream"
          >
            <Flag aria-hidden className="h-3.5 w-3.5" />
            Denunciar
          </button>
        </div>
      )}
    </article>
  )
}
