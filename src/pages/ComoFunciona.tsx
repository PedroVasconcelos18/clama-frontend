import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { StickyNav } from "@/components/clama/StickyNav"
import { Footer } from "@/components/clama/Footer"
import { buttonVariants } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { logoSrc } from "@/lib/instituicoes"
import type { Instituicao } from "@/types/instituicao.types"
import { buscarMetas } from "@/lib/api/metas"

const PASSOS = [
  {
    t: "Você clama",
    d: "Escreve com suas palavras e escolhe um tema, se ajudar. Se quiser contribuir, escolhe também a instituição que recebe parte do valor. Não precisa de conta.",
  },
  {
    t: "Você recebe uma oração personalizada para o seu clamor",
    d: "Feita a partir das suas palavras e do que você está sentindo. Ela aparece na tela e também chega no seu e-mail.",
  },
  {
    t: "Com uma conta, você guarda suas orações",
    d: "Ao final, você cria sua senha e passa a ter a sua jornada, com tudo o que já pediu.",
  },
]

const NAO_FAZ = [
  ["Não prometemos cura, dinheiro ou milagre.", "Nenhuma oração aqui vem com garantia de resultado."],
  ["Não substituímos tratamento.", "Oração caminha junto com médicos, psicólogos e redes de apoio, nunca no lugar deles."],
  ["Não ligamos contribuição a bênção.", "Quem contribui e quem não pode contribuir recebe uma oração feita do mesmo jeito."],
  ["Não fazemos ranking de fé.", "Não há pontuação nem comparação entre pessoas. Sua jornada é só sua, sem placar."],
  ["Não escondemos quem escreve.", "A oração é escrita com ajuda de inteligência artificial a partir das suas palavras."],
]

const FAQ = [
  [
    "Preciso de conta?",
    "Para fazer um clamor e receber a oração, não. A conta serve para guardar suas orações e acompanhar sua jornada.",
  ],
  [
    "Preciso pagar para receber uma oração?",
    "Não. Existe sempre a opção gratuita, e ela não é uma versão pior. A contribuição é livre e serve para sustentar o projeto e, se você quiser, uma instituição parceira que você escolher.",
  ],
  [
    "Quem escreve a oração?",
    "A oração é escrita com ajuda de inteligência artificial a partir das suas palavras. A oração é feita do mesmo jeito para todos, com ou sem contribuição.",
  ],
  [
    "Meu clamor fica público?",
    "Só se você quiser. Seu clamor aparece para você na sua jornada; só a equipe do Clama e a IA que ajuda a escrever sua oração o veem, para cuidar do seu pedido. Depois de receber a oração, você pode abrir um trecho ao mural de intercessão, anônimo ou com seu nome. Nossa equipe lê antes de publicar, e ele sai do mural em 30 dias ou quando você tirar.",
  ],
  [
    "Vou receber muitas mensagens?",
    "Não. Você só recebe os e-mails do seu pedido: a oração, com o link para criar sua senha se for a primeira vez. Na oração gratuita sem conta, antes dela chega um e-mail para confirmar o pedido. Se você escolheu contribuir e o Pix não cair em 30 minutos, mandamos um lembrete com o link do pagamento.",
  ],
  [
    "E se eu estiver em crise?",
    "Procure ajuda agora. Ligue para o CVV no 188, de graça e a qualquer hora, ou vá ao serviço de saúde mais próximo. O Clama é apoio espiritual e não substitui atendimento.",
  ],
]

export default function ComoFunciona() {
  const [percentual, setPercentual] = useState<number | null>(null)
  const [instituicoes, setInstituicoes] = useState<Instituicao[]>([])

  useEffect(() => {
    let ativo = true
    buscarMetas()
      .then((m) => ativo && setPercentual(m.percentual))
      .catch(() => {}) // sem metas, a página só omite o percentual
    apiFetch<Instituicao[]>("/api/instituicoes", { showToast: false }).then(
      (l) => ativo && setInstituicoes(l),
      () => {}, // sem lista, a página só omite
    )
    return () => {
      ativo = false
    }
  }, [])

  return (
    <div className="min-h-screen faixa-funda text-clama-cream">
      <StickyNav />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <section className="faixa-hero px-6 py-16">
          <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <p className="font-sans text-xs font-semibold uppercase tracking-[0.3em] text-clama-gold">Como funciona</p>
              <h1 tabIndex={-1} className="font-display text-5xl leading-none md:text-7xl">
                Uma comunidade que <em className="text-clama-gold">ora junto</em>.
              </h1>
              <p className="max-w-[34ch] font-verse text-xl italic text-clama-cream/80">
                Você escreve o que pesa no coração e recebe uma oração. Sem prometer o que não podemos.
              </p>
            </div>
            <figure className="m-0">
              <blockquote className="font-verse text-2xl italic text-clama-cream/90">
                “O Espírito do Senhor está sobre mim, pelo que me ungiu para evangelizar os pobres; enviou-me para proclamar
                libertação aos cativos.”
              </blockquote>
              <figcaption className="mt-1 text-sm text-clama-gold">Lucas 4:18 (ARA)</figcaption>
            </figure>
          </div>
        </section>

        <section className="faixa-creme px-6 py-20">
          <div className="max-w-5xl mx-auto">
            <h2 className="font-display text-4xl mb-8">Do clamor à oração</h2>
            <ol className="grid gap-4 md:grid-cols-3 list-none p-0">
              {PASSOS.map((p, i) => (
                <li key={p.t} className="rounded-[20px] border border-clama-cream-warm bg-white/60 p-6 flex flex-col gap-2">
                  <span className="font-display text-4xl text-clama-gold-soft">{i + 1}</span>
                  <h3 className="font-display text-xl">{p.t}</h3>
                  <p className="text-[15px] text-clama-night/75">{p.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="faixa-creme px-6 py-20">
          <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <p className="font-sans text-xs font-semibold uppercase tracking-[0.3em] text-clama-gold-soft">Transparência</p>
              <h2 className="font-display text-4xl">Para onde vai o dinheiro</h2>
              <p className="max-w-[52ch] text-clama-night/75">
                Contribuir é opcional. A parte do Clama paga tecnologia e manutenção da plataforma.
              </p>
              {percentual !== null && (
                <p className="rounded-2xl border border-clama-night/15 bg-clama-night/5 p-4 text-[15px]">
                  Ao pedir oração: <strong>{percentual}%</strong> para a instituição que você escolher (opcional)
                </p>
              )}
            </div>
            {instituicoes.length > 0 && (
              <div className="flex flex-col gap-3">
                <h3 className="font-display text-2xl">Instituições parceiras</h3>
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {instituicoes.map((i) => (
                    <li
                      key={i.id}
                      className="flex items-center gap-3 rounded-[20px] border border-clama-line-cream bg-white/60 p-4"
                    >
                      <img src={logoSrc(i.logoUrl)} alt="" className="size-10 rounded-full object-contain" />
                      <span className="flex flex-col">
                        <b>{i.nome}</b>
                        {i.causa && <span className="text-[13.5px] text-clama-on-cream-soft">{i.causa}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        <section className="faixa-creme px-6 py-20">
          <div className="max-w-5xl mx-auto">
            <p className="font-sans text-xs font-semibold uppercase tracking-[0.3em] text-clama-gold-soft mb-2">
              O que o Clama não faz
            </p>
            <h2 className="font-display text-4xl mb-6">Acompanhamos o clamor. Não garantimos desfecho.</h2>
            <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
              {NAO_FAZ.map(([t, d]) => (
                <li key={t} className="rounded-2xl border border-clama-night/10 bg-white/55 p-5 text-[15px]">
                  <b className="block">{t}</b>
                  <span className="text-clama-night/75">{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="faixa-noite px-6 py-16">
          <div className="max-w-3xl mx-auto">
            <p className="font-sans text-xs font-semibold uppercase tracking-[0.3em] text-clama-gold mb-2">Perguntas</p>
            <h2 className="font-display text-4xl mb-6">O que as pessoas perguntam</h2>
            {FAQ.map(([q, a]) => (
              <details key={q} className="border-b border-clama-gold/20 py-4">
                <summary className="cursor-pointer font-semibold">{q}</summary>
                <p className="mt-2 text-clama-cream/80">{a}</p>
              </details>
            ))}
            <Link to="/" className={`${buttonVariants({ variant: "ouro" })} mt-8`}>
              Fazer meu clamor
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
