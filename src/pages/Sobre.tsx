import { Link } from "react-router-dom"
import { StickyNav } from "@/components/clama/StickyNav"
import { Footer } from "@/components/clama/Footer"
import { buttonVariants } from "@/components/ui/button"

const CRENCAS = [
  ["A oração é a mesma para todos.", "Quem contribui e quem não pode contribuir recebe uma oração feita do mesmo jeito."],
  ["Sempre existe um caminho gratuito.", "Contribuir é escolha. Ninguém fica sem oração por não poder pagar."],
  ["Não escondemos quem escreve.", "A oração é escrita com ajuda de inteligência artificial a partir das suas palavras, e dizemos isso em todo lugar."],
  ["Ninguém precisa clamar sozinho.", "No mural de intercessão, quem quiser abre um trecho do seu clamor, e outras pessoas oram junto."],
]

export default function Sobre() {
  return (
    <div className="min-h-screen faixa-funda text-clama-cream">
      <StickyNav />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <section className="faixa-hero px-6 py-16">
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            <p className="font-sans text-xs font-semibold uppercase tracking-[0.3em] text-clama-gold">Sobre o Clama</p>
            <h1 tabIndex={-1} className="font-display text-5xl leading-none md:text-7xl">
              Oração, justiça e <em className="text-clama-gold">ternura</em>.
            </h1>
            <p className="max-w-[46ch] font-verse text-xl italic text-clama-cream/80">
              Um lugar para escrever o que pesa no coração e receber uma oração feita a partir das suas palavras.
            </p>
          </div>
        </section>

        <section className="faixa-creme px-6 py-20">
          <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <h2 className="font-display text-4xl">O que é o Clama</h2>
              <p className="text-lg text-clama-night/75">
                Você escreve seu clamor com suas palavras e, se ajudar, escolhe um tema. A oração é escrita com ajuda de
                inteligência artificial a partir do que você escreveu e chega na tela e no seu e-mail.
              </p>
              <p className="text-lg text-clama-night/75">
                Com uma conta, você guarda suas orações e acompanha a sua jornada. Quem pode contribuir sustenta o projeto
                e, se quiser, uma instituição parceira que escolher.
              </p>
            </div>
            <ul className="m-0 grid list-none gap-3 p-0">
              {CRENCAS.map(([t, d]) => (
                <li key={t} className="rounded-2xl border border-clama-night/10 bg-white/55 p-5 text-[15px]">
                  <b className="block">{t}</b>
                  <span className="text-clama-night/75">{d}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mx-auto mt-12 max-w-5xl rounded-[20px] border border-clama-cream-warm bg-white/60 p-6 md:p-8">
            <h2 className="mb-3 font-display text-2xl">O que o Clama não é</h2>
            <p className="text-clama-night/75">
              O Clama é uma plataforma de conteúdo de apoio espiritual motivacional. Não é uma instituição religiosa nem
              serviço de aconselhamento profissional, e não promete cura, dinheiro ou milagre. Oração caminha junto com
              médicos, psicólogos e redes de apoio, nunca no lugar deles.
            </p>
            <p className="mt-3 text-clama-night/75">
              Se você está pensando em tirar a própria vida, ligue para o CVV: <strong>188</strong>, gratuito, 24 horas.
              Em perigo agora, ligue 192 (SAMU).
            </p>
          </div>
        </section>

        <section className="faixa-noite px-6 py-16">
          <div className="mx-auto flex max-w-3xl flex-col items-start gap-4">
            <h2 className="font-display text-4xl">Quer clamar agora?</h2>
            <p className="text-clama-cream/80">Não precisa de conta para fazer um clamor e receber sua oração.</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/fazer-pedido" className={buttonVariants({ variant: "ouro" })}>
                Fazer meu clamor
              </Link>
              <Link to="/como-funciona" className={buttonVariants({ variant: "noite" })}>
                Como funciona
              </Link>
              <Link to="/contato" className={buttonVariants({ variant: "noite" })}>
                Fale com a gente
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
