import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

import { StickyNav } from "@/components/clama/StickyNav";
import { Footer } from "@/components/clama/Footer";
import { buttonVariants } from "@/components/ui/button";
import PastoralAlert from "@/components/utility/PastoralAlert";
import { cn } from "@/lib/utils";

const titulo = "font-display text-[clamp(32px,4.5vw,48px)] leading-[1.05] tracking-[-0.015em] outline-none";

function Pagina({ children }: { children: ReactNode }) {
  return (
    <div className="faixa-noite min-h-screen text-clama-cream">
      <StickyNav />
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto flex max-w-[560px] flex-col items-center gap-[18px] px-4 pb-[72px] pt-14 text-center outline-none"
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}

/**
 * Página /confirmado — depois do pedido gratuito sem conta: "Confira seu e-mail" (o link de confirmação).
 * Quem confirma vai de `/confirmar` direto para `/confirmacao`.
 */
export default function Confirmado() {
  // Freemium: o e-mail chega só pelo state do router (nunca pela URL).
  const email = (useLocation().state as { email?: string } | null)?.email;

  if (email) {
    return (
      <Pagina>
        <h1 tabIndex={-1} className={titulo}>Confira seu e-mail</h1>
        <p className="text-clama-ink-soft">
          Enviamos um link de confirmação para <strong className="text-clama-cream">{email}</strong>. Ele vale por 24 horas. Se não
          encontrar, olhe a caixa de spam.
        </p>
      </Pagina>
    );
  }

  return (
    <Pagina>
      <div className="w-full text-left">
        <PastoralAlert variant="error">
          Link inválido ou incompleto. Faça um novo pedido na{" "}
          <Link to="/" className="underline font-semibold">
            página inicial
          </Link>
          .
        </PastoralAlert>
      </div>
      <Link to="/" className={cn(buttonVariants({ variant: "linha", size: null }))}>
        Fazer um novo pedido
      </Link>
    </Pagina>
  );
}
