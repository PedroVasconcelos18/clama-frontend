import { useCallback, useEffect, type RefObject } from "react";

/** O formulário do clamor tem URL própria; o antigo `/#fazer-pedido` continua levando até ele. */
export const CAMINHO_PEDIDO = "/fazer-pedido";
const HASH_ANTIGO = "#fazer-pedido";

export function useScrollToPedido(
  ref: RefObject<HTMLElement | null>,
): () => void {
  const scrollToPedido = useCallback(() => {
    window.history.replaceState(null, "", CAMINHO_PEDIDO);
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [ref]);

  useEffect(() => {
    const { pathname, hash } = window.location;
    if (pathname === CAMINHO_PEDIDO || hash === HASH_ANTIGO) {
      if (hash === HASH_ANTIGO) window.history.replaceState(null, "", CAMINHO_PEDIDO);
      ref.current?.scrollIntoView({ behavior: "auto", block: "start" });
    }
    // Intencionalmente dispara uma vez no mount — mudanças de ref/URL em runtime não devem re-rolar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return scrollToPedido;
}
