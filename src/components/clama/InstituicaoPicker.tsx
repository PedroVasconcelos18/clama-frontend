import { Check } from "lucide-react"
import { formatCurrency } from "@/lib/formatters"
import { logoSrc } from "@/lib/instituicoes"
import { cn } from "@/lib/utils"
import type { Metas } from "@/lib/api/metas"
import type { Instituicao } from "@/types/instituicao.types"

type Props = {
  instituicoes: Instituicao[]
  metas: Metas | null
  /** Sem `onChange` é só leitura (a home). */
  value?: number | null
  /** `null` = "Nenhuma instituição": a contribuição inteira fica com o Clama. */
  onChange?: (id: number | null) => void
}

const arrecadadoDe = (metas: Metas | null, id: number) =>
  metas?.instituicoes.find((m) => m.instituicaoId === id)?.arrecadadoCentavos ?? 0

const pctDe = (arrecadado: number, meta: number) => Math.min(100, Math.round((arrecadado / meta) * 100))

// Protótipo `.progress`; `parte` é o trecho listrado da contribuição em curso.
function Barra({ nome, pct, parte = 0, fina }: { nome: string; pct: number; parte?: number; fina?: boolean }) {
  return (
    <span
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Meta de ${nome}: ${pct}%`}
      className={cn("flex w-full overflow-hidden rounded-lg bg-clama-night/10", fina ? "h-1.5" : "h-2")}
    >
      <span className="block h-full bg-gradient-to-r from-clama-gold-soft to-clama-gold" style={{ width: `${pct}%` }} />
      {parte > 0 && (
        <span
          className="block h-full bg-[repeating-linear-gradient(45deg,#f5d77a_0_4px,rgba(212,160,23,.5)_4px_8px)]"
          style={{ width: `${parte}%` }}
        />
      )}
    </span>
  )
}

function Meta({ inst, arrecadado }: { inst: Instituicao; arrecadado: number }) {
  const meta = inst.metaMensalCentavos
  if (!meta || meta <= 0) return null // sem meta, sem barra
  const pct = pctDe(arrecadado, meta)
  const un = inst.custoUnidadeCentavos && inst.unidade ? inst.unidade : null
  return (
    <>
      <Barra nome={inst.nome} pct={pct} fina />
      <span className="flex justify-between gap-2.5 text-[12.5px] tabular-nums text-clama-on-cream-mute">
        <span>
          {formatCurrency(arrecadado)} de {formatCurrency(meta)}
        </span>
        <span>
          {un
            ? `${Math.floor(arrecadado / inst.custoUnidadeCentavos!)} de ${Math.floor(meta / inst.custoUnidadeCentavos!)} ${un}`
            : `${pct}% da meta`}
        </span>
      </span>
    </>
  )
}

export function InstituicaoPicker({ instituicoes, metas, value, onChange }: Props) {
  const corpo = (i: Instituicao) => (
    <>
      <span className="flex items-center gap-2">
        <img src={logoSrc(i.logoUrl)} alt="" width={24} height={24} className="h-6 w-6 shrink-0 rounded" />
        <b className="flex-1 text-base">{i.nome}</b>
        {value === i.id && <Check className="h-4 w-4 shrink-0 text-clama-gold-soft" strokeWidth={2.4} aria-hidden="true" />}
      </span>
      {i.causa && <span className="text-[13.5px] leading-[1.4] text-clama-on-cream-soft">{i.causa}</span>}
      <Meta inst={i} arrecadado={arrecadadoDe(metas, i.id)} />
    </>
  )
  // Protótipo `.inst-opt`.
  const base = "flex w-full flex-col gap-[7px] rounded-2xl border-2 bg-white px-[18px] py-4 text-left text-clama-on-cream"

  if (!onChange) {
    return (
      <ul className="grid list-none gap-3 p-0">
        {instituicoes.map((i) => (
          <li key={i.id} className={cn(base, "border-clama-line-cream")}>
            {corpo(i)}
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div role="radiogroup" aria-label="Instituição parceira" className="grid gap-3">
      {instituicoes.map((i) => (
        <button
          key={i.id}
          type="button"
          role="radio"
          aria-checked={value === i.id}
          onClick={() => onChange(i.id)}
          className={cn(
            base,
            "transition-colors duration-[170ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-clama-gold-soft",
            value === i.id ? "border-clama-gold-soft bg-[#fffbee]" : "border-clama-line-cream hover:border-clama-gold-soft",
          )}
        >
          {corpo(i)}
        </button>
      ))}
      <button
        type="button"
        role="radio"
        aria-checked={value == null}
        onClick={() => onChange(null)}
        className={cn(
          base,
          "transition-colors duration-[170ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-clama-gold-soft",
          value == null ? "border-clama-gold-soft bg-[#fffbee]" : "border-clama-line-cream hover:border-clama-gold-soft",
        )}
      >
        <span className="flex items-center gap-2">
          <b className="flex-1 text-base">Nenhuma instituição</b>
          {value == null && <Check className="h-4 w-4 shrink-0 text-clama-gold-soft" strokeWidth={2.4} aria-hidden="true" />}
        </span>
        <span className="text-[13.5px] leading-[1.4] text-clama-on-cream-soft">A contribuição inteira fica com o Clama.</span>
      </button>
    </div>
  )
}

const resumo = "flex flex-col gap-3 rounded-[20px] border border-clama-line-cream bg-white/60 px-5 py-[22px]"
const eyebrow = "text-[11.5px] font-semibold uppercase tracking-[0.3em] text-clama-gold-deep"

/**
 * Coluna lateral da entrega (protótipo `metaEntrega`/`metaHTML`). `parte` em centavos; `percentual` null quando
 * /api/metas falhou (aí não há "Com a sua parte"). Sem meta cadastrada: só nome e causa, sem barra.
 */
export function PainelMeta({
  inst,
  metas,
  gratuito,
  parte,
}: {
  inst: Instituicao | null
  metas: Metas | null
  gratuito: boolean
  parte: number
}) {
  if (gratuito) {
    return (
      <div className={resumo}>
        <p className={eyebrow}>Contribuição</p>
        <h3 className="font-display text-2xl">Sua oração é feita do mesmo jeito, com ou sem contribuição.</h3>
        <p className="text-[14.5px] text-clama-on-cream-soft">
          Se mudar de ideia, escolha um valor e, se quiser, uma instituição parceira para receber parte dele.
        </p>
      </div>
    )
  }
  if (!inst) {
    return (
      <div className={resumo}>
        <p className={eyebrow}>Contribuição</p>
        <h3 className="font-display text-2xl">Toda a contribuição fica com o Clama</h3>
        <p className="text-[14.5px] text-clama-on-cream-soft">
          Se quiser, escolha uma instituição parceira para receber parte dela. Escolher é opcional.
        </p>
      </div>
    )
  }
  const meta = inst.metaMensalCentavos && inst.metaMensalCentavos > 0 ? inst.metaMensalCentavos : null
  const custo = (inst.custoUnidadeCentavos ?? 0) > 0 && inst.unidade ? inst.custoUnidadeCentavos! : null
  const arrecadado = arrecadadoDe(metas, inst.id)
  const pct = meta ? pctDe(arrecadado, meta) : 0
  const unidades = custo ? Math.floor(parte / custo) : 0
  const percentual = metas?.percentual
  return (
    <div className={resumo}>
      <p className={eyebrow}>{meta ? "Meta deste mês" : "Instituição parceira"}</p>
      <h3 className="font-display text-2xl">{inst.nome}</h3>
      {inst.causa && <p className="text-sm text-clama-on-cream-soft">{inst.causa}</p>}
      {meta && (
        <>
          <p className="text-[15px] tabular-nums">
            <strong>
              {formatCurrency(arrecadado)} de {formatCurrency(meta)}
            </strong>{" "}
            arrecadados
            {custo && ` · ${Math.floor(arrecadado / custo)} de ${Math.floor(meta / custo)} ${inst.unidade}`}
          </p>
          <Barra nome={inst.nome} pct={pct} parte={Math.min(100 - pct, (parte / meta) * 100)} />
        </>
      )}
      {percentual != null && parte > 0 && (
        <p className="rounded-2xl border border-clama-night/15 bg-clama-night/5 px-[18px] py-4 text-sm text-clama-on-cream-soft">
          Com a sua parte: <strong>+{formatCurrency(parte)}</strong> para {inst.nome}
          {meta && unidades >= 1 ? `, cerca de ${unidades} ${inst.unidade}` : ""}.
        </p>
      )}
      {percentual != null && meta && (
        <div className="flex flex-col gap-2 border-t border-clama-line-cream pt-3.5">
          <div className="flex h-2.5 overflow-hidden rounded-[10px]" aria-hidden="true">
            <span className="bg-clama-night" style={{ width: `${percentual}%` }} />
            <span className="bg-clama-gold-soft" style={{ width: `${100 - percentual}%` }} />
          </div>
          <div className="flex justify-between gap-3 text-[13.5px] text-clama-on-cream-soft">
            <span>
              <strong className="text-clama-on-cream">{percentual}%</strong> · {inst.nome}
            </span>
            <span className="text-right">
              <strong className="text-clama-on-cream">{100 - percentual}%</strong> · mantém o Clama
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
