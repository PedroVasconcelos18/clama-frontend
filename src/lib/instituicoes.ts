export const LOGO_FALLBACK_PATH = "/instituicoes/_fallback.svg";

/** Alguma instituição tem meta mensal? Sem nenhuma, não prometemos meta nem barra. */
export function algumaTemMeta(instituicoes: { metaMensalCentavos?: number | null }[]): boolean {
  return instituicoes.some((i) => (i.metaMensalCentavos ?? 0) > 0);
}

/** Fonte da logo: o `logoUrl` da API, ou o fallback estático quando é null. */
export function logoSrc(logoUrl: string | null | undefined): string {
  return logoUrl && logoUrl.length > 0 ? logoUrl : LOGO_FALLBACK_PATH;
}
