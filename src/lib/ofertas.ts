// Valores sugeridos fixos (decisão 5 da Onda 1), na ordem do protótipo. valorCentavos: null = livre, 0 = gratuito.
// Descrições neutras: a oração é a mesma com ou sem contribuição.
export type Oferta = {
  id: string
  nome?: string
  rotulo: string
  descricao: string
  valorCentavos: number | null
  destaque?: boolean
}

const PAGA = "Dê conforme o que o coração manda"

export const OFERTAS: Oferta[] = [
  { id: "r12", nome: "Partilha", rotulo: "R$ 12", descricao: PAGA, valorCentavos: 1200 },
  { id: "r25", rotulo: "R$ 25", descricao: PAGA, valorCentavos: 2500, destaque: true },
  { id: "r50", nome: "Aliança", rotulo: "R$ 50", descricao: PAGA, valorCentavos: 5000 },
  { id: "gratuito", rotulo: "Gratuito", descricao: "Receba sua oração sem custo", valorCentavos: 0 },
  { id: "livre", rotulo: "Livre", descricao: PAGA, valorCentavos: null },
]

/** Já marcada ao abrir a entrega (decisão 1): R$ 25; sem ela, a primeira paga de valor fixo. */
export function ofertaInicial(ofertas: Oferta[]): Oferta {
  return (
    ofertas.find((o) => o.valorCentavos === 2500) ?? ofertas.find((o) => (o.valorCentavos ?? 0) > 0) ?? ofertas[0]!
  )
}
