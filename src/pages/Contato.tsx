import { useEffect, useRef, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { StickyNav } from "@/components/clama/StickyNav"
import { FACEBOOK_URL, FacebookIcon, Footer, INSTAGRAM_URL, InstagramIcon } from "@/components/clama/Footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { PastoralAlert } from "@/components/utility/PastoralAlert"
import { apiFetch, PastoralApiError } from "@/lib/api"
import { Turnstile, getTurnstileSiteKey, type TurnstileInstance } from "@/lib/captcha/turnstile"

const ASSUNTOS = [
  "Dúvida sobre meu pedido",
  "Pagamento ou contribuição",
  "Instituições parceiras",
  "Meus dados (LGPD)",
  "Imprensa",
  "Outro assunto",
]
const MSG_GENERICA = "Não conseguimos enviar agora. Tente de novo em instantes ou escreva para contato@clama.me."
const campo = "bg-clama-night border-clama-gold/30 text-clama-cream placeholder:text-clama-cream/40 focus:border-clama-gold"
const cartao = "rounded-[20px] border border-clama-line bg-clama-night-deep/[.78] p-6"

/** Mesmo desenho da página de contato da A.Lab: formulário à esquerda, canais diretos e atalhos à direita. */
export default function Contato() {
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [assunto, setAssunto] = useState(ASSUNTOS[0])
  const [mensagem, setMensagem] = useState("")
  const [consentimento, setConsentimento] = useState(false)
  const [token, setToken] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [enviada, setEnviada] = useState<string | null>(null)
  const turnstile = useRef<TurnstileInstance>(null)

  // DEV: o widget invisível às vezes não emite o token em ambiente local; a API em dev aceita qualquer token não vazio.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const t = setTimeout(() => setToken((atual) => atual || "dev-fallback-token"), 1500)
    return () => clearTimeout(t)
  }, [])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (nome.trim().length < 2) return setErro("Diga como podemos te chamar.")
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro("Confira seu e-mail — parece que faltou algo.")
    if (mensagem.trim().length < 10) return setErro("Escreva um pouco mais na mensagem (pelo menos 10 caracteres).")
    if (!consentimento) return setErro("Para enviar, autorize o uso dos dados para responder a este contato.")
    setEnviando(true)
    try {
      const r = await apiFetch<{ mensagemPastoral: string }>("/api/contato", {
        method: "POST",
        body: JSON.stringify({
          nome: nome.trim(),
          email: email.trim(),
          assunto,
          mensagem: mensagem.trim(),
          consentimento,
          turnstileToken: token,
        }),
        showToast: false,
      })
      setEnviada(r.mensagemPastoral)
    } catch (err) {
      setErro(err instanceof PastoralApiError && err.pastoralMessage ? err.pastoralMessage : MSG_GENERICA)
      setToken("") // o token do Turnstile é de uso único
      turnstile.current?.reset()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-screen faixa-funda text-clama-cream">
      <StickyNav />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <section className="faixa-hero px-6 py-16">
          <div className="mx-auto flex max-w-6xl flex-col gap-4">
            <p className="font-sans text-xs font-semibold uppercase tracking-[0.3em] text-clama-gold">Contato</p>
            <h1 tabIndex={-1} className="font-display text-5xl leading-none md:text-7xl">
              Fale com o <em className="text-clama-gold">Clama</em>
            </h1>
            <p className="max-w-[52ch] text-lg text-clama-cream/80">
              Dúvida sobre um pedido, pagamento, instituições parceiras ou seus dados? Escreva para a gente e respondemos
              no seu e-mail.
            </p>
          </div>
        </section>

        <section className="faixa-noite px-6 pb-20">
          <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className={cartao}>
              <h2 className="sr-only">Formulário de contato</h2>
              {enviada ? (
                <PastoralAlert variant="info">{enviada}</PastoralAlert>
              ) : (
                <form onSubmit={enviar} noValidate className="space-y-4">
                  {erro && <PastoralAlert variant="error">{erro}</PastoralAlert>}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="contato-nome" className="text-clama-cream/80">Nome</Label>
                      <Input id="contato-nome" autoComplete="name" maxLength={120} value={nome}
                        onChange={(e) => setNome(e.target.value)} className={campo} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contato-email" className="text-clama-cream/80">E-mail</Label>
                      <Input id="contato-email" type="email" autoComplete="email" maxLength={254} value={email}
                        onChange={(e) => setEmail(e.target.value)} className={campo} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contato-assunto" className="text-clama-cream/80">Assunto</Label>
                    <select id="contato-assunto" value={assunto} onChange={(e) => setAssunto(e.target.value)}
                      className={`h-10 w-full rounded-md border px-3 text-sm ${campo}`}>
                      {ASSUNTOS.map((a) => <option key={a}>{a}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contato-mensagem" className="text-clama-cream/80">Mensagem</Label>
                    <Textarea id="contato-mensagem" rows={6} maxLength={5000} value={mensagem}
                      onChange={(e) => setMensagem(e.target.value)} className={campo} />
                  </div>
                  <div className="flex items-start gap-3">
                    <input id="contato-consentimento" type="checkbox" checked={consentimento}
                      onChange={(e) => setConsentimento(e.target.checked)} className="mt-1 h-4 w-4 accent-clama-gold" />
                    <label htmlFor="contato-consentimento" className="cursor-pointer text-sm leading-relaxed text-clama-ink-soft">
                      Autorizo o Clama a usar estes dados para responder a este contato, nos termos da{" "}
                      <Link to="/privacidade" target="_blank" className="underline">Política de Privacidade</Link>.
                    </label>
                  </div>
                  <Turnstile ref={turnstile} siteKey={getTurnstileSiteKey()} onSuccess={setToken}
                    onExpire={() => setToken("")} onError={() => setToken("")} options={{ size: "invisible" }} />
                  <Button type="submit" variant="ouro" disabled={enviando || !token} className="w-full sm:w-auto">
                    {enviando ? "Enviando..." : "Enviar mensagem"}
                  </Button>
                </form>
              )}
            </div>

            <aside className="flex flex-col gap-6">
              <div className={cartao}>
                <h2 className="mb-3 font-display text-2xl">Canais diretos</h2>
                <p className="text-sm text-clama-ink-mute">E-mail</p>
                <a href="mailto:contato@clama.me" className="text-clama-gold underline-offset-4 hover:underline">contato@clama.me</a>
                <p className="mt-3 text-sm text-clama-ink-mute">Seus dados (LGPD)</p>
                <a href="mailto:privacidade@clama.me" className="text-clama-gold underline-offset-4 hover:underline">privacidade@clama.me</a>
              </div>
              <div className={cartao}>
                <h2 className="mb-3 font-display text-2xl">Redes sociais</h2>
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  <li><a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-clama-gold"><InstagramIcon />Instagram</a></li>
                  <li><a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-clama-gold"><FacebookIcon />Facebook</a></li>
                </ul>
              </div>
              <div className={cartao}>
                <h2 className="mb-3 font-display text-2xl">Antes de escrever</h2>
                <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-[15px] text-clama-cream/80">
                  <li>Como o pedido e a contribuição funcionam: <Link to="/como-funciona" className="underline">Como funciona</Link></li>
                  <li>Suas orações e pedidos ficam na sua <Link to="/conta" className="underline">jornada</Link></li>
                  <li>Regras e dados: <Link to="/termos" className="underline">Termos</Link> e <Link to="/privacidade" className="underline">Privacidade</Link></li>
                  <li>Em crise? Não espere resposta por e-mail: ligue para o CVV, <strong className="text-clama-gold">188</strong>.</li>
                </ul>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
