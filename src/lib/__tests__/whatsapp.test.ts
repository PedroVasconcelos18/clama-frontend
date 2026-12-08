import { describe, it, expect } from "vitest"

import { buildWhatsAppShareUrl } from "../whatsapp"

describe("buildWhatsAppShareUrl", () => {
  it("encodes the prayer text and clama link into a wa.me URL", () => {
    const url = buildWhatsAppShareUrl("Senhor, abençoa minha família.");

    expect(url.startsWith("https://wa.me/?text=")).toBe(true);

    const decoded = decodeURIComponent(url.replace("https://wa.me/?text=", ""));
    expect(decoded).toContain("Recebi essa oração através do Clama:");
    expect(decoded).toContain('"Senhor, abençoa minha família."');
    expect(decoded).toContain("Faça também seu pedido: https://clama.me");
  });

  it("preserves real newlines (not literal backslash-n) in the encoded payload", () => {
    const url = buildWhatsAppShareUrl("Texto curto.");
    const decoded = decodeURIComponent(url.replace("https://wa.me/?text=", ""));

    expect(decoded.includes("\n")).toBe(true);
    expect(decoded.includes("\\n")).toBe(false);
  });
});
