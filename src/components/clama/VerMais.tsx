import { ChevronDown } from "lucide-react"

/**
 * Fim de lista paginada no creme (mural e jornada): pílula com contorno noite enquanto há mais, frase de fim quando
 * acabou, e a contagem embaixo.
 */
export function VerMais({
  temMais,
  carregando,
  aoClicar,
  rotulo,
  fim,
  contagem,
}: {
  temMais: boolean
  carregando: boolean
  aoClicar: () => void
  rotulo: string
  fim: string
  contagem?: string
}) {
  return (
    <div className="mt-9 flex flex-col items-center gap-2.5 text-center">
      {temMais ? (
        <button
          type="button"
          onClick={aoClicar}
          disabled={carregando}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-[1.5px] border-clama-night px-6 text-[15px] font-semibold text-clama-on-cream transition-colors hover:bg-clama-night hover:text-clama-gold disabled:opacity-60"
        >
          {carregando ? "Carregando..." : rotulo}
          {!carregando && <ChevronDown aria-hidden className="h-4 w-4" />}
        </button>
      ) : (
        <p className="font-verse text-xl italic text-clama-on-cream-soft">{fim}</p>
      )}
      {contagem && (
        <p className="text-[13px] tabular-nums text-clama-on-cream-mute" aria-live="polite">
          {contagem}
        </p>
      )}
    </div>
  )
}
