import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { LoadingSpinner } from "@/components/utility/LoadingSpinner"
import { PastoralAlert } from "@/components/utility/PastoralAlert"
import { useApi } from "@/hooks/useApi"
import { tempoRelativo } from "@/lib/datetime"
import { TEMAS } from "@/lib/temas"
import type { ClamorParaAdmin } from "@/lib/api/mural"

const ABAS = [
  ["PENDENTE", "Na fila"],
  ["PUBLICADO", "No ar"],
  ["RECUSADO", "Recusados"],
] as const

/**
 * Moderação do mural (`/api/admin/mural`), no espírito da tela de comentários: denunciados e sinalizados primeiro.
 * Aprovar publica (com o trecho editado, se mudou); recusar pede um motivo, que a pessoa lê na jornada.
 */
export default function MuralAdminPage() {
  const { fetchApi } = useApi()
  const [status, setStatus] = useState<(typeof ABAS)[number][0]>("PENDENTE")
  const [itens, setItens] = useState<ClamorParaAdmin[] | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)
  const carregar = () => setVersao((n) => n + 1)

  useEffect(() => {
    let ativo = true
    fetchApi<ClamorParaAdmin[]>(`/api/admin/mural?status=${status}`, { showToast: false }).then(
      (l) => ativo && (setItens(l), setErro(null)),
      () => ativo && setErro("Não conseguimos carregar o mural."),
    )
    return () => {
      ativo = false
    }
  }, [fetchApi, status, versao])

  return (
    <div className="space-y-4 bg-clama-night-deep p-6 text-clama-cream">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-serif text-2xl text-clama-gold">Mural</h1>
        <span className="text-sm text-clama-cream/60">{itens?.length ?? 0} nesta aba</span>
      </header>
      <p className="max-w-3xl text-sm text-clama-cream/70">
        Leia cada trecho antes de publicar. Tire nomes de terceiros, telefones, endereços e lugares que identifiquem a
        pessoa. Pedidos com risco na triagem de crise nunca chegam aqui.
      </p>
      <div className="flex gap-1" role="tablist" aria-label="Status">
        {ABAS.map(([s, rotulo]) => (
          <Button key={s} variant={status === s ? "gold" : "outline"} size="sm" role="tab" aria-selected={status === s} onClick={() => (setStatus(s), setItens(null))}>
            {rotulo}
          </Button>
        ))}
      </div>
      {erro && <PastoralAlert variant="error">{erro}</PastoralAlert>}
      {itens === null && !erro && <LoadingSpinner size={20} />}
      {itens?.length === 0 && <p className="text-sm text-clama-cream/60">Nada aqui.</p>}
      <ul className="grid list-none gap-3 p-0">
        {itens?.map((c) => (
          <li key={c.id}>
            <Item clamor={c} aoMudar={carregar} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Item({ clamor: c, aoMudar }: { clamor: ClamorParaAdmin; aoMudar: () => void }) {
  const { fetchApi } = useApi()
  const [trecho, setTrecho] = useState(c.trecho ?? "")
  const [motivo, setMotivo] = useState("")
  const [recusando, setRecusando] = useState(false)
  const [busy, setBusy] = useState(false)
  const pendente = c.status === "PENDENTE"

  async function acao(caminho: string, corpo: object, msg: string) {
    setBusy(true)
    try {
      await fetchApi(`/api/admin/mural/${c.id}/${caminho}`, { method: "POST", body: JSON.stringify(corpo) })
      toast.success(msg)
      aoMudar()
    } catch {
      /* fetchApi já avisou */
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="space-y-3 rounded-md border border-clama-gold/20 bg-clama-night p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {c.denunciado && <span className="rounded bg-red-500/20 px-2 py-0.5 font-semibold text-red-300">Denunciado</span>}
        {c.sinalizado && <span title="O texto pode ter telefone, e-mail ou link, ou o pedido não passou pela triagem de risco (pedidos de antes de 17/12/2026)." className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300">Ler com atenção</span>}
        <span className="rounded bg-clama-gold/15 px-2 py-0.5 text-clama-gold">{TEMAS.find((t) => t.id === c.tema)?.rotulo ?? "Sem tema"}</span>
        <span className="text-clama-cream/60">
          {c.comNome ? `Com nome: ${c.autor ?? "—"}` : `Anônimo (conta: ${c.autor ?? "—"})`} · enviado {tempoRelativo(c.criadoEm ?? "")}
        </span>
      </div>
      {pendente ? (
        <Textarea value={trecho} onChange={(e) => setTrecho(e.target.value)} rows={4} aria-label="Trecho" maxLength={600} />
      ) : (
        <p className="whitespace-pre-line font-verse text-lg italic">{c.trecho}</p>
      )}
      {c.status === "RECUSADO" && c.motivoRecusa && <p className="text-sm text-clama-cream/70">Motivo: {c.motivoRecusa}</p>}
      {recusando ? (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Motivo (a pessoa vai ler)"
            maxLength={300}
            className="max-w-md"
            aria-label="Motivo da recusa"
          />
          <Button size="sm" variant="destructive" disabled={busy || motivo.trim().length < 3} onClick={() => void acao("recusar", { motivo: motivo.trim() }, "Recusado.")}>
            Confirmar recusa
          </Button>
          <Button size="sm" variant="outline" onClick={() => setRecusando(false)}>
            Cancelar
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {pendente && (
            <Button
              size="sm"
              variant="gold"
              disabled={busy || trecho.trim().length < 10}
              onClick={() => void acao("aprovar", trecho.trim() !== c.trecho ? { trecho: trecho.trim() } : {}, "Publicado no mural.")}
            >
              {trecho.trim() !== c.trecho ? "Aprovar com a edição" : "Aprovar"}
            </Button>
          )}
          {c.status !== "RECUSADO" && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setRecusando(true)}>
              {pendente ? "Recusar" : "Tirar do ar"}
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
