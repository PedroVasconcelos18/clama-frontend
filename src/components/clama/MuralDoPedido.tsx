import { useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"

import { AvisoCvv } from "@/components/clama/AvisoCvv"
import { Button } from "@/components/ui/button"
import { useApi } from "@/hooks/useApi"
import { PastoralApiError } from "@/lib/api"
import type { MeuClamor } from "@/lib/api/mural"

const MAXIMO = 600
const link = "min-h-[44px] self-start font-medium text-clama-on-cream-soft underline decoration-clama-night/25 underline-offset-[5px]"

/**
 * O clamor do pedido no mural, dentro do cartão da jornada: abrir (trecho editável, com ou sem nome e o consentimento
 * próprio, desmarcado), acompanhar (orações e palavras recebidas, nunca quem mandou) e tirar do mural.
 */
export function MuralDoPedido({
  pedidoId,
  clamor,
  meu,
  aoMudar,
}: {
  pedidoId: string
  clamor: string | null | undefined
  meu: MeuClamor | undefined
  aoMudar: () => void
}) {
  const { fetchApi } = useApi()
  const [aberto, setAberto] = useState(false)
  const [trecho, setTrecho] = useState((meu?.trecho ?? clamor ?? "").slice(0, MAXIMO))
  const [comNome, setComNome] = useState(false)
  const [consentimento, setConsentimento] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [risco, setRisco] = useState(false)

  const publicar = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    setErro(null)
    try {
      await fetchApi("/api/mural/meus", {
        method: "POST",
        body: JSON.stringify({ pedidoId, trecho: trecho.trim(), comNome, consentimento }),
        showToast: false,
      })
      toast.success("Recebemos! Seu texto aparece no mural assim que nossa equipe ler.")
      setAberto(false)
      aoMudar()
    } catch (err) {
      const e = err as PastoralApiError
      if (e.code === "mural_risco") setRisco(true)
      setErro(e.pastoralMessage ?? "Não conseguimos enviar agora. Tente de novo.")
    } finally {
      setEnviando(false)
    }
  }

  const tirar = async () => {
    if (!meu?.id || !window.confirm("Tirar este clamor do mural? As orações recebidas por lá deixam de aparecer.")) return
    try {
      await fetchApi(`/api/mural/meus/${meu.id}`, { method: "DELETE" })
      toast.success("Pronto, seu clamor saiu do mural.")
      aoMudar()
    } catch {
      /* fetchApi já avisou */
    }
  }

  if (risco) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-clama-on-cream-soft">{erro}</p>
        <AvisoCvv />
      </div>
    )
  }

  if (meu && meu.status !== "RECUSADO" && !aberto) {
    const palavras = Object.entries(meu.palavras ?? {})
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-clama-line-cream bg-white/70 px-4 py-3.5 text-sm text-clama-on-cream-soft">
        {meu.status === "PENDENTE" ? (
          <p>
            <strong className="text-clama-on-cream">Mural:</strong> recebemos seu texto. Nossa equipe lê antes de publicar e, assim
            que aprovar, ele aparece no <Link to="/mural" className="underline">mural</Link>.
          </p>
        ) : (
          <>
            <p>
              <strong className="text-clama-on-cream">No mural</strong>
              {meu.comNome ? " com seu nome" : ", anônimo"}.{" "}
              {meu.oracoes === 0
                ? "Ainda ninguém orou por lá."
                : meu.oracoes === 1
                  ? "1 pessoa orou por você."
                  : `${meu.oracoes} pessoas oraram por você.`}
            </p>
            {palavras.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {palavras.map(([p, n]) => (
                  <li key={p} className="rounded-full bg-clama-night px-3 py-1 text-[12.5px] text-clama-gold">
                    “{p}”{n > 1 ? ` × ${n}` : ""}
                  </li>
                ))}
              </ul>
            )}
            {meu.expiraEm && (
              <p className="text-[12.5px] text-clama-on-cream-mute">
                Fica no mural até {new Date(meu.expiraEm).toLocaleDateString("pt-BR", { day: "2-digit", month: "long" })}.
              </p>
            )}
          </>
        )}
        <button type="button" onClick={() => void tirar()} className={link}>
          {meu.status === "PENDENTE" ? "Desistir de publicar" : "Tirar do mural"}
        </button>
      </div>
    )
  }

  if (!aberto) {
    return (
      <div className="flex flex-col gap-1">
        {meu?.status === "RECUSADO" && (
          <p className="text-sm text-clama-on-cream-soft">
            <strong className="text-clama-on-cream">Não levamos ao mural:</strong> {meu.motivoRecusa}
          </p>
        )}
        <button type="button" onClick={() => setAberto(true)} className={link}>
          {meu?.status === "RECUSADO" ? "Ajustar e enviar de novo" : "Abrir meu clamor ao mural"}
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={(e) => void publicar(e)}
      className="flex flex-col gap-3 rounded-2xl border border-clama-line-cream bg-white/70 px-4 py-4 text-sm text-clama-on-cream-soft"
    >
      <p className="font-display text-[20px] text-clama-on-cream">Abrir ao mural</p>
      <p>
        Outras pessoas vão poder ler e orar por você no <Link to="/mural" className="underline">mural</Link>. Escreva
        aqui o que pode ir ao ar. <strong>Não coloque nomes, telefones nem lugares.</strong> Nossa equipe lê antes de
        publicar.
      </p>
      <label className="flex flex-col gap-1.5">
        Texto do mural
        <textarea
          value={trecho}
          onChange={(e) => setTrecho(e.target.value.slice(0, MAXIMO))}
          rows={4}
          required
          minLength={10}
          className="rounded-[14px] border border-clama-line-cream bg-white px-3 py-2 text-[15px] text-clama-on-cream outline-none focus:border-clama-gold-deep"
        />
        <span className="self-end text-[12px] text-clama-on-cream-mute">
          {trecho.length}/{MAXIMO}
        </span>
      </label>
      <fieldset className="flex flex-col gap-1 border-0 p-0">
        <legend className="mb-1 p-0">Como você quer aparecer?</legend>
        <label className="flex min-h-[44px] items-center gap-2">
          <input type="radio" name={`nome-${pedidoId}`} checked={!comNome} onChange={() => setComNome(false)} />
          Anônimo
        </label>
        <label className="flex min-h-[44px] items-center gap-2">
          <input type="radio" name={`nome-${pedidoId}`} checked={comNome} onChange={() => setComNome(true)} />
          Com meu nome (como nos comentários do blog)
        </label>
      </fieldset>
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={consentimento}
          onChange={(e) => setConsentimento(e.target.checked)}
          className="mt-1"
        />
        <span>
          Concordo que este texto e o tema do meu clamor fiquem públicos no mural do Clama por até 30 dias. Posso tirar
          quando quiser. Veja a <Link to="/privacidade" className="underline">Política de Privacidade</Link>.
        </span>
      </label>
      {erro && (
        <p role="alert" className="text-[#a1281f]">
          {erro}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="noite" disabled={enviando || !consentimento || trecho.trim().length < 10}>
          {enviando ? "Enviando..." : "Enviar para o mural"}
        </Button>
        <button type="button" onClick={() => setAberto(false)} className={link}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
