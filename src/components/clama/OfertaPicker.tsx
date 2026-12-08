import { OFERTAS } from "@/lib/ofertas"
import { cn } from "@/lib/utils"

// Protótipo `.offers`/`.offer`.
export function OfertaPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Escolha sua contribuição" className="grid grid-cols-2 gap-[10px] min-[600px]:grid-cols-3">
      {OFERTAS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "flex min-h-[124px] flex-col items-center justify-center gap-1 rounded-2xl border-2 bg-white px-[10px] py-[14px] text-center text-clama-on-cream transition-colors duration-[170ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-clama-gold-soft",
            value === o.id ? "border-clama-gold-soft bg-[#fffbee]" : "border-clama-line-cream hover:border-clama-gold-soft",
          )}
        >
          {o.destaque && (
            <span className="rounded-full bg-clama-night px-[9px] py-[3px] text-[11px] font-semibold text-clama-gold">Sugerido</span>
          )}
          {o.nome && <span className="text-xs text-clama-on-cream-mute">{o.nome}</span>}
          <span className={cn("font-display leading-[1.1]", o.valorCentavos === 0 || o.valorCentavos === null ? "text-[21px]" : "text-[28px]")}>
            {o.rotulo}
          </span>
          {o.descricao && <span className="text-[12.5px] leading-[1.35] text-clama-on-cream-mute">{o.descricao}</span>}
        </button>
      ))}
    </div>
  )
}
