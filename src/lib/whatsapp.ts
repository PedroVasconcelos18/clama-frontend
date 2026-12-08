const CLAMA_URL = "https://clama.me"

/** Link `wa.me` para compartilhar a oração recebida (o WhatsApp não é canal de entrega). */
export function buildWhatsAppShareUrl(oracaoTexto: string): string {
  const mensagem = `Recebi essa oração através do Clama:\n\n"${oracaoTexto}"\n\nFaça também seu pedido: ${CLAMA_URL}`
  return `https://wa.me/?text=${encodeURIComponent(mensagem)}`
}
