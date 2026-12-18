/**
 * Cabeçalho (title, description, canonical) de cada página pública. Cada rota daqui vira um HTML próprio no
 * pre-render, para o Google e as prévias de link (WhatsApp, Facebook) lerem sem rodar JavaScript.
 * Rota fora daqui (conta, admin, fluxo do pedido, 404) recebe o HTML da home pelo catch-all do vercel.json.
 */
export const SITE = "https://clama.me"

type Pagina = { title: string; description: string; canonico?: string }

const HOME: Pagina = {
  title: "Clama | O Clamor que Nasce do Coração do Povo",
  description:
    "Escreva o que pesa no seu coração e receba uma oração escrita com ajuda de IA a partir das suas palavras. Existe sempre um caminho gratuito.",
}

export const PAGINAS: Record<string, Pagina> = {
  "/": HOME,
  // Mesmo conteúdo da home: o canonical aponta para ela, para não virar página duplicada.
  "/fazer-pedido": { ...HOME, title: "Fazer um pedido de oração | Clama", canonico: "/" },
  "/como-funciona": {
    title: "Como funciona | Clama",
    description:
      "Do clamor à oração: como o Clama funciona, para onde vai a contribuição opcional e o que o Clama não faz.",
  },
  "/mural": {
    title: "Mural de intercessão | Clama",
    description: "Clamores abertos ao mural com consentimento e lidos pela equipe antes de publicar. Ore junto com quem pediu.",
  },
  "/sobre": {
    title: "Sobre o Clama",
    description:
      "O Clama é um lugar para escrever o que pesa no coração e receber uma oração feita a partir das suas palavras, com ajuda de IA.",
  },
  "/contato": {
    title: "Contato | Clama",
    description: "Fale com o Clama: dúvidas sobre pedidos, pagamento, instituições parceiras ou seus dados.",
  },
  "/privacidade": {
    title: "Política de Privacidade | Clama",
    description: "Como o Clama coleta, usa e protege seus dados pessoais, conforme a LGPD.",
  },
  "/termos": {
    title: "Termos de Uso | Clama",
    description: "Regras de uso do Clama: pedidos, contribuição opcional, reembolso e responsabilidades.",
  },
}

export function paginaDe(caminho: string): Pagina & { url: string } {
  const p = PAGINAS[caminho] ?? HOME
  return { ...p, url: SITE + (p.canonico ?? (PAGINAS[caminho] ? caminho : "/")) }
}
