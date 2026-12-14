import { describe, expect, it } from "vitest"

import { pedidoSchema } from "@/lib/schemas/pedido"

const base = { email: "maria@example.com", cpf_cnpj: "529.982.247-25" }
const MSG = "Diga como podemos te chamar. Usamos seu nome na oração."

describe("pedidoSchema", () => {
  it.each(["   ", " a "])("nome %j (só espaços ou uma letra) é inválido, com a mesma mensagem", (nome) => {
    const r = pedidoSchema.safeParse({ ...base, nome })
    expect(r.success).toBe(false)
    expect(r.error?.issues.find((i) => i.path[0] === "nome")?.message).toBe(MSG)
  })

  it("nome válido sai sem os espaços das pontas", () => {
    const r = pedidoSchema.safeParse({ ...base, nome: "  Bia " })
    expect(r.success && r.data.nome).toBe("Bia")
  })
})
