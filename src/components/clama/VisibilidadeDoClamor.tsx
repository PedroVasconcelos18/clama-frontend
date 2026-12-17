import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

export type Visibilidade = "SO_EU" | "ANONIMO" | "COM_NOME"

const OPCOES: { id: Visibilidade; t: string; d: string }[] = [
  { id: "SO_EU", t: "Só eu", d: "Seu clamor fica entre você e a oração." },
  { id: "ANONIMO", t: "No mural, sem meu nome", d: "Outras pessoas oram por você sem saber quem você é." },
  { id: "COM_NOME", t: "No mural, com meu nome", d: "Aparece seu primeiro nome e a inicial do sobrenome." },
]

/**
 * "Quem pode ver seu clamor?" da entrega (protótipo: `.vis-box`, `.vis.dark`). Fora de "Só eu", pede o consentimento
 * próprio do mural, desmarcado. Quem escolhe o mural entra na fila de moderação quando a oração fica pronta.
 */
export function VisibilidadeDoClamor({
  valor,
  aoMudar,
  consentimento,
  aoConsentir,
  erro,
}: {
  valor: Visibilidade
  aoMudar: (v: Visibilidade) => void
  consentimento: boolean
  aoConsentir: (v: boolean) => void
  erro?: string | null
}) {
  return (
    <section aria-labelledby="vis-titulo" className="flex flex-col gap-3.5 rounded-[20px] bg-clama-night p-5 text-clama-cream md:p-7">
      <div className="flex flex-col gap-1.5">
        <h2 id="vis-titulo" className="font-display text-[22px] leading-[1.15] md:text-[26px]">
          Quem pode ver seu clamor?
        </h2>
        <p className="text-sm text-clama-ink-soft">
          No <Link to="/mural" className="underline underline-offset-4">mural</Link>, outras pessoas oram por você. Você
          acompanha as orações na sua jornada e pode tirar do mural quando quiser.
        </p>
      </div>
      <div role="radiogroup" aria-labelledby="vis-titulo" className="flex flex-col gap-2.5">
        {OPCOES.map((o) => {
          const on = valor === o.id
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => aoMudar(o.id)}
              className={cn(
                "flex w-full items-start gap-3 rounded-[14px] border-[1.5px] px-4 py-3.5 text-left transition-colors",
                on ? "border-clama-gold bg-clama-gold/10" : "border-clama-gold/25 bg-transparent",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "mt-px h-5 w-5 flex-none rounded-full",
                  on ? "border-[6px] border-clama-gold" : "border-2 border-clama-cream/40",
                )}
              />
              <span>
                <b className="block text-[15px]">{o.t}</b>
                <span className="block text-[13px] leading-[1.4] text-clama-ink-soft">{o.d}</span>
              </span>
            </button>
          )
        })}
      </div>
      {valor !== "SO_EU" && (
        <div className="flex flex-col gap-2">
          <label className="flex items-start gap-2.5 text-sm text-clama-ink-soft">
            <input
              type="checkbox"
              checked={consentimento}
              onChange={(e) => aoConsentir(e.target.checked)}
              aria-invalid={!!erro}
              aria-describedby={erro ? "vis-erro" : undefined}
              className="mt-1 h-4 w-4 flex-none accent-clama-gold"
            />
            <span>
              Concordo que meu clamor e o tema dele fiquem públicos no mural do Clama por até 30 dias, depois de lidos pela
              nossa equipe, que pode tirar nomes e lugares. Veja a{" "}
              <Link to="/privacidade" className="underline underline-offset-4">Política de Privacidade</Link>.
            </span>
          </label>
          {erro && (
            <p id="vis-erro" role="alert" className="text-sm text-clama-warn">
              {erro}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
