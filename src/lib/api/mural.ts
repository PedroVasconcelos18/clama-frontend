import type { components } from "@/types/api-schema"

export type CartaoDoMural = components["schemas"]["CartaoDoMural"]
export type PaginaDoMural = components["schemas"]["PaginaDoMural"]
export type MeuClamor = components["schemas"]["MeuClamor"]
export type ClamorParaAdmin = components["schemas"]["ClamorParaAdmin"]
export type OracaoNoMural = components["schemas"]["OracaoNoMural"]

// Mesma ordem de Mural.PALAVRAS na API: o índice é o que vai no POST.
export const PALAVRAS = ["Estou orando por você", "Que a paz de Deus te alcance", "Você não está só"] as const

/** "há 3 horas", "há 2 dias": o mural não mostra data exata. */
export function haQuanto(iso: string | undefined, agora = Date.now()): string {
  if (!iso) return ""
  const min = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60000))
  if (min < 60) return min <= 1 ? "agora há pouco" : `há ${min} minutos`
  const h = Math.round(min / 60)
  if (h < 24) return h === 1 ? "há 1 hora" : `há ${h} horas`
  const d = Math.round(h / 24)
  return d === 1 ? "há 1 dia" : `há ${d} dias`
}
