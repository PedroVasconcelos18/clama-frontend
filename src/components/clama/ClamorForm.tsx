import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { AlertCircle } from "lucide-react"
import { TEMAS, GUIA_PADRAO } from "@/lib/temas"
import { triar } from "@/lib/api/triagem"
import { lerRascunho, salvarRascunho } from "@/lib/rascunho"
import { cn } from "@/lib/utils"
import { Etapas } from "@/components/clama/Etapas"
import { Button } from "@/components/ui/button"

const MINIMO = 3
const MSG_CONSENT = "Para enviar seu pedido, é preciso ter 18 anos ou mais e concordar com a política de privacidade."
const MSG_CURTA = "Escreva ao menos algumas palavras. Pode ser uma frase só, do jeito que vier."

/** O clamor: tema (opcional) e texto. Ao continuar, tria, guarda o rascunho e vai para a entrega. */
export function ClamorForm() {
  const navigate = useNavigate()
  const [inicial] = useState(lerRascunho)
  const [tema, setTema] = useState<string | null>(inicial?.tema ?? null)
  const [texto, setTexto] = useState(inicial?.texto ?? "")
  const [consent, setConsent] = useState(inicial?.consentAceito ?? false)
  const [erro, setErro] = useState(false)
  const [erroConsent, setErroConsent] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const guia = TEMAS.find((t) => t.id === tema)?.guia ?? GUIA_PADRAO

  async function continuar(e: React.FormEvent) {
    e.preventDefault()
    const limpo = texto.trim()
    setErro(limpo.length < MINIMO)
    setErroConsent(!consent)
    // Sem o aceite da política o texto não sai do aparelho (a triagem vai à IA).
    if (limpo.length < MINIMO || !consent) return
    setEnviando(true)
    const risco = await triar(limpo) // nunca lança: null = falhou
    salvarRascunho({ tema, texto: limpo, risco, consentAceito: true })
    navigate("/entrega")
  }

  return (
    <form
      id="fazer-pedido"
      onSubmit={continuar}
      noValidate
      className="scroll-mt-20 flex min-w-0 flex-col gap-4 rounded-[24px] border border-clama-line bg-clama-night-deep/[.78] px-[22px] pb-[22px] pt-[26px] text-clama-cream md:px-[30px] md:pb-7 md:pt-8"
    >
      {/* .etapas é feito para fundo creme; no cartão noturno, as cores do tema escuro. */}
      <div className="[&_.etapas]:mb-0 [&_li]:text-clama-ink-mute [&_li]:before:bg-clama-cream/15 [&_li[aria-current]]:text-clama-cream [&_li[aria-current]]:before:bg-clama-gold">
        <Etapas atual={1} />
      </div>
      <label htmlFor="clamor" className="font-display text-[clamp(23px,2.4vw,28px)] leading-[1.15]">
        O que pesa no seu coração hoje?
      </label>
      <div role="group" aria-label="Escolha um tema, se quiser" className="flex flex-wrap gap-2">
        {TEMAS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tema === t.id}
            onClick={() => setTema(tema === t.id ? null : t.id)}
            className={cn(
              "min-h-11 rounded-full border-[1.5px] px-4 text-[14.5px] font-medium transition-colors duration-[170ms] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-clama-gold",
              tema === t.id
                ? "border-clama-gold bg-clama-gold text-clama-night"
                : "border-clama-gold/[.32] text-clama-cream hover:border-clama-gold",
            )}
          >
            {t.rotulo}
          </button>
        ))}
      </div>
      <p id="guia" className="min-h-[78px] sm:min-h-[52px] font-verse text-[18.5px] italic leading-[1.38] text-clama-gold-pale">
        {guia}
      </p>
      <textarea
        id="clamor"
        value={texto}
        maxLength={2000}
        rows={6}
        onChange={(e) => setTexto(e.target.value)}
        aria-describedby={erro ? "guia erro-texto" : "guia"}
        aria-invalid={erro}
        placeholder="Escreva com suas palavras. Não precisa ser bonito, precisa ser seu."
        className="min-h-[170px] w-full resize-y rounded-[14px] border-[1.5px] border-clama-gold/[.28] bg-clama-night p-4 font-sans text-base leading-[1.6] text-clama-cream outline-none placeholder:text-clama-cream/[.48] focus:border-clama-gold"
      />
      {erro && (
        <p id="erro-texto" role="alert" className="flex items-start gap-2 text-sm text-clama-warn">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{MSG_CURTA}</span>
        </p>
      )}
      <div>
        <div className="flex items-start gap-3">
          <input
            id="consent"
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            aria-describedby={erroConsent ? "erro-consent" : undefined}
            className="mt-1 h-4 w-4 accent-clama-gold"
          />
          <label htmlFor="consent" className="cursor-pointer text-sm leading-relaxed text-clama-ink-soft">
            Li e concordo com a{" "}
            <Link to="/privacidade" target="_blank" className="underline">Política de Privacidade</Link> e declaro ter 18 anos ou mais. Meu texto é usado
            para preparar minha oração e, com ajuda de IA, para identificar sinais de risco e, se for o caso, mostrar o
            contato do CVV.
          </label>
        </div>
        {erroConsent && (
          <p id="erro-consent" role="alert" className="mt-2 flex items-start gap-2 text-sm text-clama-warn">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{MSG_CONSENT}</span>
          </p>
        )}
      </div>
      <Button type="submit" variant="ouro" seta={!enviando} disabled={enviando} className="w-full">
        {enviando ? "Um instante..." : "Continuar"}
      </Button>
      <p className="text-center text-[13px] text-clama-ink-mute">
        Leva um minuto. Para fazer um clamor, você não precisa de conta.
      </p>
    </form>
  )
}
