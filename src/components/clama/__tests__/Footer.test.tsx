import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { describe, it, expect } from "vitest"
import { Footer } from "../Footer"

describe("Footer", () => {
  it("destaca o CVV 188 e mantém os links legais", () => {
    render(<MemoryRouter><Footer /></MemoryRouter>)
    expect(screen.getByText("188").tagName).toBe("STRONG")
    expect(screen.getByRole("link", { name: /termos de uso/i })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Blog" })).toBeInTheDocument()
  })
})
