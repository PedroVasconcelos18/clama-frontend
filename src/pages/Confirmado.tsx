import type { ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";

import { StickyNav } from "@/components/clama/StickyNav";
import { Footer } from "@/components/clama/Footer";
import { VerseCard } from "@/components/clama/VerseCard";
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
 * Página /confirmado — sucesso pós-confirmação do double opt-in.
 * O backend já rodou a saga (conta, bloqueio, status e geração da oração)
 * antes de a página `/confirmar` navegar pra cá. A página
 * só apresenta o estado e linka pra `/confirmacao?pedido_id=X` (polling).
 */
export default function Confirmado() {
  const [searchParams] = useSearchParams();
  const pedidoId = searchParams.get("pedido_id");
  // Freemium: o e-mail chega só pelo state do router (nunca pela URL).
  const email = (useLocation().state as { email?: string } | null)?.email;

  if (!pedidoId && email) {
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

  if (!pedidoId) {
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

  return (
    <Pagina>
      <div className="arco mb-4" aria-hidden="true">
        <span className="beam"></span>
        <span className="floor"></span>
        <span className="knob">
          <i></i>
          <i></i>
          <i></i>
        </span>
      </div>
      <h1 tabIndex={-1} className={titulo}>Sua oração está sendo preparada</h1>
      <p className="text-clama-ink-soft">
        Sua oração chega no seu e-mail em instantes. Se for a sua primeira vez, o e-mail leva o link para criar sua senha.
        Pode fechar esta página, nada se perde.
      </p>
      <VerseCard
        verse="O Espírito do Senhor está sobre mim, pelo que me ungiu para evangelizar os pobres; enviou-me para proclamar libertação aos cativos."
        reference="Lucas 4:18 (ARA)"
      />
      <Link to={`/confirmacao?pedido_id=${pedidoId}`} className={cn(buttonVariants({ variant: "ouro", size: null }))}>
        Acompanhar minha oração
      </Link>
    </Pagina>
  );
}
