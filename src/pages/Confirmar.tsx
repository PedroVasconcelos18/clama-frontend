import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { StickyNav } from "@/components/clama/StickyNav";
import { Footer } from "@/components/clama/Footer";
import { VerseCard } from "@/components/clama/VerseCard";
import { Button, buttonVariants } from "@/components/ui/button";
import LoadingSpinner from "@/components/utility/LoadingSpinner";
import PastoralAlert from "@/components/utility/PastoralAlert";
import { PastoralApiError } from "@/lib/api";
import { lerTokenETirarDaUrl } from "@/lib/tokenDaUrl";
import { confirmarPedidoGratuito } from "@/lib/api/freemium";
import { cn } from "@/lib/utils";

const pagina = "faixa-noite min-h-screen text-clama-cream";
const conteudo =
  "mx-auto flex max-w-[560px] flex-col items-center gap-[18px] px-4 pb-[72px] pt-14 text-center outline-none";

/**
 * Página /confirmar — tela intermediária do double opt-in.
 * O usuário chega aqui via clique no link do e-mail. O token só é consumido
 * por POST explícito (clique humano), o que blinda contra mail scanners
 * corporativos que fazem GET pre-fetch nos links inbound.
 */
export default function Confirmar() {
  const navigate = useNavigate();
  // O token é uma credencial: vem no fragmento (#token=, que não chega ao servidor), fica só em memória e sai da
  // barra de endereço na hora. `useState` guarda o valor da primeira renderização.
  const [token] = useState(lerTokenETirarDaUrl);

  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleConfirmar = useCallback(async () => {
    if (!token || submitting) return;
    setErro(null);
    setSubmitting(true);
    try {
      const res = await confirmarPedidoGratuito(token);
      navigate(`/confirmacao?pedido_id=${res.id}`, { replace: true, state: { tokenDeSenha: res.tokenDeSenha ?? null } });
    } catch (err) {
      if (err instanceof PastoralApiError) {
        setErro(err.pastoralMessage);
      } else {
        setErro(
          "Não conseguimos confirmar agora. Tente novamente em alguns instantes.",
        );
      }
      setSubmitting(false);
    }
  }, [token, submitting, navigate]);

  if (!token) {
    return (
      <div className={pagina}>
        <StickyNav />
        <main id="conteudo" tabIndex={-1} className={conteudo}>
          <div className="w-full text-left">
            <PastoralAlert variant="error">
              Link de confirmação inválido ou incompleto. Faça um novo
              pedido na{" "}
              <Link to="/" className="underline font-semibold">
                página inicial
              </Link>
              .
            </PastoralAlert>
          </div>
          <Link to="/" className={cn(buttonVariants({ variant: "linha", size: null }))}>
            Fazer um novo pedido
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className={pagina}>
      <StickyNav />

      <main id="conteudo" tabIndex={-1} className={conteudo}>
        <h1 tabIndex={-1} className="font-display text-[clamp(32px,4.5vw,48px)] leading-[1.05] tracking-[-0.015em] outline-none">
          Confirme sua oração
        </h1>

        <p className="text-clama-ink-soft">
          Recebemos seu pedido. Para receber sua oração no e-mail, basta
          confirmar abaixo.
        </p>

        {erro && (
          <div className="w-full text-left">
            <PastoralAlert variant="error">{erro}</PastoralAlert>
          </div>
        )}

        <Button variant="ouro" onClick={handleConfirmar} disabled={submitting} className="w-full">
          {submitting ? (
            <>
              <LoadingSpinner size={20} />
              Confirmando...
            </>
          ) : (
            "Confirmar minha oração"
          )}
        </Button>

        <VerseCard
          className="mt-4"
          verse="Vinde a mim, todos os que estais cansados e oprimidos, que eu vos aliviarei."
          reference="Mateus 11:28"
        />
      </main>

      <Footer />
    </div>
  );
}
