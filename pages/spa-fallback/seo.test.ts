import { describe, expect, it } from "vitest"
import { paginaDe } from "./seo"

describe("paginaDe", () => {
  it("página pública tem canonical nela mesma", () => {
    expect(paginaDe("/sobre").url).toBe("https://clama.me/sobre")
  })

  it("/fazer-pedido é a home com outro título: canonical na home", () => {
    expect(paginaDe("/fazer-pedido").url).toBe("https://clama.me/")
    expect(paginaDe("/fazer-pedido").title).toContain("pedido de oração")
  })

  it("rota fora da lista (conta, admin, 404) cai no cabeçalho da home", () => {
    expect(paginaDe("/conta")).toMatchObject({ url: "https://clama.me/", title: paginaDe("/").title })
  })
})
