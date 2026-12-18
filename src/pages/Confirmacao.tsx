import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";

import { cn } from "@/lib/utils";
import { separarVersiculo } from "@/lib/oracao";
import { lerRascunho, limparRascunho } from "@/lib/rascunho";
import { useSessao } from "@/contexts/SessaoContext";

import { apiFetch, PastoralApiError } from "@/lib/api";
import { formatarDataHora } from "@/lib/datetime";
import type { PixDoPedido, StatusPedido, StatusPublico } from "@/types/pedido-status.types";
import {
  MSG_REAGENDADO,
  MSG_ERRO_DEFINITIVO,
} from "@/lib/pastoral_messages";

import { StickyNav } from "@/components/clama/StickyNav";
import { Footer } from "@/components/clama/Footer";
import { ConviteDeSenha } from "@/components/clama/ConviteDeSenha";
import { buildWhatsAppShareUrl } from "@/lib/whatsapp";
import { Etapas } from "@/components/clama/Etapas";
import { Button, buttonVariants } from "@/components/ui/button";
import PastoralAlert from "@/components/utility/PastoralAlert";
import LoadingSpinner from "@/components/utility/LoadingSpinner";

const MSG_PREPARANDO =
  "Sua oração está sendo preparada. Em alguns instantes, uma oração feita especialmente para você e para o que você está sentindo aparece aqui. Ela também chega no seu e-mail. Pode fechar esta página, nada se perde.";
// Enquanto a oração não chega. Sem status ainda é só o carregando (não sabemos se é Pix).
const EM_ORACAO: (StatusPedido | undefined)[] = ["PAGO", "GERANDO_ORACAO", "ORACAO_GERADA", "AGUARDANDO_NOVA_TENTATIVA"];
const linha = cn(buttonVariants({ variant: "linha", size: null }));
const texto = cn(buttonVariants({ variant: "texto", size: null }));
const badge = "inline-flex items-center rounded-full border px-[13px] py-1.5 text-[11.5px] font-semibold uppercase tracking-[.14em]";
const POLL_INTERVAL_MS = 5000;
// ~15 min: enquanto aguarda o pagamento Pix e a oração, seguimos consultando o status.
const MAX_POLL_ATTEMPTS = 180;
const TERMINAIS: (StatusPedido | undefined)[] = ["ENVIADA", "ERRO", "CONFIRMACAO_EXPIRADA"];
// Pagamento confirmado: o rascunho que a Entrega guardou para o pedido pago já pode sair.
const DEPOIS_DO_PAGAMENTO: (StatusPedido | undefined)[] = [...EM_ORACAO, "ENVIADA", "ERRO"];
const MAX_INTERVALO_MS = 60_000;
// Com a oração na tela, o que dizer do e-mail.
const SOBRE_O_EMAIL: Partial<Record<StatusPedido, string>> = {
  ENVIADA: "Ela também chegou no seu e-mail.",
  ORACAO_GERADA: "Ela também está a caminho do seu e-mail.",
  ERRO: "O e-mail não saiu desta vez, mas sua oração está aqui. Já fomos avisados e vamos reenviar.",
};
const FALHAS_PARA_AVISAR = 3;

interface StatusInfo {
  title: string;
  message: string;
  isComplete: boolean;
  isError: boolean;
  isWaiting: boolean;
}

function getStatusMessage(status: StatusPedido | undefined, pastoralMessage?: string | null): StatusInfo {
  switch (status) {
    case "AGUARDANDO_PAGAMENTO":
      return {
        title: "Quase lá — pague com Pix",
        message:
          "Escaneie o QR code ou copie o código Pix abaixo. Assim que o pagamento cair, sua oração começa a ser preparada — esta tela atualiza sozinha.",
        isComplete: false,
        isError: false,
        isWaiting: false,
      };
    case "AGUARDANDO_CONFIRMACAO_EMAIL":
      return {
        title: "Confirme seu e-mail",
        message:
          "Mandamos um link de confirmação para o seu e-mail. Clique nele para receber sua oração. O link vale 24 horas.",
        isComplete: false,
        isError: false,
        isWaiting: false,
      };
    case "CONFIRMACAO_EXPIRADA":
      return {
        title: "O link de confirmação venceu",
        message: "O link de confirmação vale 24 horas e o pedido expirou, depois de 48 horas, sem a confirmação. Faça um novo pedido na página inicial.",
        isComplete: true,
        isError: false,
        isWaiting: false,
      };
    case "PAGO":
    case "GERANDO_ORACAO":
    case "ORACAO_GERADA":
      return {
        title: "Seu clamor foi recebido",
        message: MSG_PREPARANDO,
        isComplete: false,
        isError: false,
        isWaiting: false,
      };
    case "ENVIADA":
      return {
        title: "Sua oração foi entregue",
        message: "Ela também chegou no seu e-mail.",
        isComplete: true,
        isError: false,
        isWaiting: false,
      };
    case "AGUARDANDO_NOVA_TENTATIVA":
      return {
        title: "Aguardando...",
        message: MSG_REAGENDADO,
        isComplete: false,
        isError: false,
        isWaiting: true,
      };
    case "ERRO":
      return {
        title: "Tivemos um soluço",
        message: pastoralMessage || MSG_ERRO_DEFINITIVO,
        isComplete: false,
        isError: true,
        isWaiting: false,
      };
    default:
      return {
        title: "Seu clamor foi recebido",
        message: MSG_PREPARANDO,
        isComplete: false,
        isError: false,
        isWaiting: false,
      };
  }
}

/**
 * Status do pedido (`GET /api/pedidos/{id}` a cada 5 s). Em `AGUARDANDO_PAGAMENTO`
 * pede o Pix (`POST /api/pedidos/{id}/pix`, idempotente: devolve a cobrança vigente
 * ou recria a vencida). Tentar de novo só repete o Pix: o pedido nunca é recriado.
 */
export default function Confirmacao() {
  const [searchParams] = useSearchParams();
  const pedidoId = searchParams.get("pedido_id");
  // O token de senha chega só pelo state do router (nunca pela URL).
  const estado = useLocation().state as { tokenDeSenha?: string | null; nome?: string; mural?: string } | null;
  const tokenDeSenha = estado?.tokenDeSenha;
  const estadoNome = estado?.nome;
  const { usuario } = useSessao();
  // Veio da confirmação do freemium (a chave existe) e a conta já tinha senha: o token é null.
  const jaTemConta = estado !== null && "tokenDeSenha" in estado && !tokenDeSenha;

  const [pedido, setPedido] = useState<StatusPublico | null>(null);
  const [pix, setPix] = useState<PixDoPedido | null>(null);
  const [erroPix, setErroPix] = useState<string | null>(null);
  const [gerandoPix, setGerandoPix] = useState(false);
  const [pixCopiado, setPixCopiado] = useState(false);
  const [error, setError] = useState<string | null>(
    pedidoId ? null : "Pedido não encontrado. Retorne à página inicial e tente novamente.",
  );

  const [aviso, setAviso] = useState<string | null>(null);
  // O polling bateu o teto sem status final; o "Atualizar" incrementa `rodada` e reinicia a consulta.
  const [esgotado, setEsgotado] = useState(false);
  const [rodada, setRodada] = useState(0);
  // Erro definitivo (sem id, 404) ou, antes do primeiro status, falhas seguidas.
  const erroNaTela = error ?? (pedido ? null : aviso);

  const status = pedido?.status;
  const oracaoGerada = pedido?.oracaoGerada ?? "";
  const pixQrCode = pix?.copiaECola ?? null;
  const isLoading = !pedido && !erroNaTela;

  const copiarPix = async () => {
    if (!pixQrCode) return;
    try {
      await navigator.clipboard.writeText(pixQrCode);
      setPixCopiado(true);
      window.setTimeout(() => setPixCopiado(false), 2500);
    } catch {
      // Clipboard indisponível (http/permite): silencioso — o usuário ainda
      // pode selecionar o código manualmente.
    }
  };

  // expiraEm que o servidor devolveu de novo (cobrança aberta reaproveitada): o relógio do navegador está adiantado.
  const [vencimentoIgnorado, setVencimentoIgnorado] = useState<string | null>(null);
  const expiraEmAtual = useRef<string | undefined>(undefined);

  const pedirPix = useCallback(async () => {
    setErroPix(null);
    setGerandoPix(true);
    try {
      const novo = await apiFetch<PixDoPedido>(`/api/pedidos/${pedidoId}/pix`, { method: "POST", showToast: false });
      if (novo.expiraEm && novo.expiraEm === expiraEmAtual.current) setVencimentoIgnorado(novo.expiraEm);
      expiraEmAtual.current = novo.expiraEm;
      setPix(novo);
    } catch (err) {
      // Já pago (409 pedido_ja_pago): o polling mostra o status novo.
      if ((err as PastoralApiError).code !== "pedido_ja_pago") {
        setErroPix((err as PastoralApiError).pastoralMessage);
      }
    } finally {
      setGerandoPix(false);
    }
  }, [pedidoId]);

  // A cobrança vence com a tela aberta: o status público não informa, então comparamos o `expiraEm` do Pix com o relógio.
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (!pix?.expiraEm) return
    const t = window.setInterval(() => setAgora(Date.now()), 15_000)
    return () => window.clearInterval(t)
  }, [pix?.expiraEm])
  const pixVencido = !!pix?.expiraEm && new Date(pix.expiraEm).getTime() <= agora && pix.expiraEm !== vencimentoIgnorado

  // Pede o Pix uma vez, quando o status chega em AGUARDANDO_PAGAMENTO.
  const pixPedido = useRef(false);
  useEffect(() => {
    if (status !== "AGUARDANDO_PAGAMENTO" || pixPedido.current) return;
    pixPedido.current = true;
    void pedirPix();
  }, [status, pedirPix]);

  // Polling com backoff: 5 s enquanto responde; cada falha dobra o intervalo (teto de 60 s)
  // e o 429 vai direto ao teto. Sem nenhum status ainda, 3 falhas seguidas viram aviso na tela
  // (a consulta continua e o aviso some quando o status chega).
  useEffect(() => {
    if (!pedidoId) return;
    setEsgotado(false);
    let ativo = true;
    let attempts = 0;
    let falhas = 0;
    let temStatus = false;
    let intervalo = POLL_INTERVAL_MS;
    let timer: number | undefined;

    const poll = async () => {
      attempts += 1;
      try {
        const data = await apiFetch<StatusPublico>(`/api/pedidos/${pedidoId}`, { showToast: false });
        if (!ativo) return;
        setPedido(data);
        setAviso(null);
        temStatus = true;
        falhas = 0;
        intervalo = POLL_INTERVAL_MS;
        if (TERMINAIS.includes(data.status)) return;
      } catch (err) {
        if (!ativo) return;
        const e = err as PastoralApiError;
        if (e.httpStatus === 404) {
          setError(e.pastoralMessage);
          return;
        }
        falhas += 1;
        intervalo = e.httpStatus === 429 ? MAX_INTERVALO_MS : Math.min(intervalo * 2, MAX_INTERVALO_MS);
        if (!temStatus && falhas >= FALHAS_PARA_AVISAR) setAviso(e.pastoralMessage);
      }
      if (!ativo) return;
      if (attempts < MAX_POLL_ATTEMPTS) timer = window.setTimeout(poll, intervalo);
      else setEsgotado(true);
    };

    void poll();
    return () => {
      ativo = false;
      window.clearTimeout(timer);
    };
  }, [pedidoId, rodada]);

  useEffect(() => {
    if (DEPOIS_DO_PAGAMENTO.includes(status)) limparRascunho();
  }, [status]);

  const statusInfo = getStatusMessage(status, pedido?.mensagemPastoral);
  // O Pix não saiu: sem código para pagar, nada de "escaneie" nem de "atualizando".
  const falhaPix = status === "AGUARDANDO_PAGAMENTO" && !!erroPix && !pixQrCode;

  // O nome vem do state da Entrega, da sessão ou do pedido (link do freemium); só o primeiro.
  const primeiroNome = (estadoNome || usuario?.nomeCompleto || pedido?.primeiroNome || "").trim().split(/\s+/)[0];
  // A oração existe (gerada, enviada ou com falha no e-mail): ela vence qualquer outro aviso.
  const entregue = !!oracaoGerada;
  const emOracao = EM_ORACAO.includes(status);
  const { oracao, nota, versiculo } = separarVersiculo(oracaoGerada);

  return (
    <div className="faixa-noite min-h-screen text-clama-cream">
      <StickyNav />

      <main id="conteudo" tabIndex={-1} className="outline-none">
        {/* O stepper foi desenhado para fundo creme. */}
        {!erroNaTela && (
          <div className="faixa-creme">
            <div className="mx-auto max-w-[680px] px-4 pt-6 md:px-8">
              <Etapas atual={3} />
            </div>
          </div>
        )}

        <section className={cn(entregue ? "faixa-hero" : "faixa-noite", "px-4 pb-[72px] pt-14 md:px-8")}>
          <div className="mx-auto flex max-w-[680px] flex-col items-center gap-[18px] text-center">
            {erroNaTela ? (
              <>
                <div className="w-full text-left">
                  <PastoralAlert variant="error">{erroNaTela}</PastoralAlert>
                </div>
                <Link to="/" className={linha}>
                  Voltar para o início
                </Link>
              </>
            ) : isLoading ? (
              <LoadingSpinner size={32} className="py-20" />
            ) : (
              <>
                {(emOracao || entregue) && (
                  <div className={cn("arco mb-4", entregue && "feito")} aria-hidden="true">
                    <span className="beam"></span>
                    <span className="floor"></span>
                    <span className="knob">
                      <i></i>
                      <i></i>
                      <i></i>
                    </span>
                  </div>
                )}
                {entregue ? (
                  <span className={cn(badge, "border-[rgba(52,211,153,.45)] bg-[rgba(52,211,153,.1)] text-clama-ok")}>
                    Oração entregue
                  </span>
                ) : (
                  emOracao &&
                  status && (
                    <span className={cn(badge, "border-clama-lilac/50 bg-clama-lilac/[.14] text-clama-lilac-pale")}>Em oração</span>
                  )
                )}

                {entregue ? (
                  <>
                    {/* É o que a impressão (PDF) leva. */}
                    <article data-imprimir className="cartao-oracao mt-2 w-full" aria-labelledby="oracao-titulo">
                      <h1
                        id="oracao-titulo"
                        tabIndex={-1}
                        className="text-[11.5px] font-semibold uppercase tracking-[.3em] text-clama-gold outline-none"
                      >
                        Sua oração
                      </h1>
                      <div className="txt">
                        {oracao.split(/\n\s*\n/).map((p, i) => (
                          <p key={i} className="whitespace-pre-line">
                            {p}
                          </p>
                        ))}
                      </div>
                      {nota && (
                        <aside className="nota">
                          <p className="rotulo">Uma palavra de cuidado</p>
                          {nota.split(/\n\s*\n/).map((p, i) => (
                            <p key={i} className="whitespace-pre-line">
                              {p}
                            </p>
                          ))}
                        </aside>
                      )}
                      {versiculo && <p className="vs whitespace-pre-line">{versiculo}</p>}
                      <p className="mt-6 text-[12.5px] text-clama-ink-mute">
                        Oração personalizada para o seu clamor.
                      </p>
                    </article>
                    <div className="flex flex-wrap justify-center gap-x-[18px] gap-y-1">
                      <Button variant="texto" type="button" onClick={() => window.print()}>
                        Imprimir ou salvar em PDF
                      </Button>
                      <a href={buildWhatsAppShareUrl(oracaoGerada)} target="_blank" rel="noopener noreferrer" className={texto}>
                        Compartilhar no WhatsApp
                      </a>
                    </div>
                    {status && SOBRE_O_EMAIL[status] && (
                      <p className="text-[12.5px] text-clama-ink-mute">{SOBRE_O_EMAIL[status]}</p>
                    )}
                    {estado?.mural && estado.mural !== "SO_EU" && (
                      <p className="text-[12.5px] text-clama-ink-mute">
                        Seu clamor vai para o <Link to="/mural" className="underline">mural</Link> depois que nossa equipe ler.
                        Você acompanha na sua jornada.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <h1
                      tabIndex={-1}
                      className="font-display text-[clamp(36px,5vw,56px)] leading-[1.05] tracking-[-0.015em] outline-none"
                    >
                      {emOracao ? (
                        <>
                          Seu clamor foi recebido
                          {primeiroNome && (
                            <>
                              , <em className="text-clama-gold">{primeiroNome}</em>
                            </>
                          )}
                          .
                        </>
                      ) : (
                        statusInfo.title
                      )}
                    </h1>

                    {falhaPix ? null : statusInfo.isError || statusInfo.isWaiting ? (
                      <div className="w-full text-left">
                        <PastoralAlert variant={statusInfo.isError ? "error" : "info"}>{statusInfo.message}</PastoralAlert>
                      </div>
                    ) : (
                      <p className="max-w-[46ch] text-clama-ink-soft">{statusInfo.message}</p>
                    )}

                    {/* Pix — QR + copia-e-cola enquanto aguardando o pagamento */}
                    {status === "AGUARDANDO_PAGAMENTO" && pixQrCode && (
                      <div className="w-full max-w-[480px] border-[1.5px] border-clama-gold/50 rounded-xl p-6 bg-[#fffbee]">
                        {pix?.qrBase64 && (
                          <img
                            src={`data:image/png;base64,${pix.qrBase64}`}
                            alt="QR code Pix para pagamento"
                            className="w-52 h-52 mx-auto mb-4 rounded-lg bg-white p-2"
                          />
                        )}
                        <p className="font-sans text-[#666] text-[0.8rem] mb-2">
                          Ou copie o código Pix (copia e cola):
                        </p>
                        <div className="flex items-stretch gap-2">
                          <code className="flex-1 min-w-0 truncate text-left font-mono text-[0.75rem] text-clama-night bg-white border border-[#e0d8f0] rounded-lg px-3 py-2">
                            {pixQrCode}
                          </code>
                          <button
                            type="button"
                            onClick={copiarPix}
                            className="shrink-0 bg-clama-night text-white text-[0.8rem] font-semibold font-sans rounded-lg px-4 hover:bg-clama-night/90 transition-colors"
                          >
                            {pixCopiado ? "Copiado!" : "Copiar"}
                          </button>
                        </div>
                        <p className="font-sans text-[#666] text-[0.72rem] mt-3">
                          Pague no app do seu banco. A confirmação é automática — esta
                          tela avança sozinha.
                          {pix?.expiraEm && <> Este Pix vale até {formatarDataHora(pix.expiraEm)}.</>}
                        </p>
                        <p className="font-sans text-[#666] text-[0.72rem] mt-2">
                          Pode fechar esta página: se o pagamento não cair em 30 minutos, mandamos o link deste Pix para o seu e-mail.
                        </p>
                        {erroPix && <div className="mt-4"><PastoralAlert variant="error">{erroPix}</PastoralAlert></div>}
                        {pixVencido && (
                          <div className="mt-4">
                            <p className="font-sans text-[#666] text-[0.8rem] mb-2">Este Pix venceu. Gere um novo para pagar.</p>
                            <button
                              type="button"
                              onClick={() => void pedirPix()}
                              disabled={gerandoPix}
                              className="bg-clama-night text-white py-[0.7rem] px-6 text-[0.9rem] font-semibold font-sans rounded-full hover:bg-clama-night/90 transition-colors disabled:opacity-60"
                            >
                              Gerar novo Pix
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {status === "AGUARDANDO_PAGAMENTO" && !pixQrCode && (
                      erroPix ? (
                        <>
                          <div className="w-full text-left">
                            <PastoralAlert variant="error">{erroPix}</PastoralAlert>
                          </div>
                          <Button variant="linha" type="button" onClick={() => void pedirPix()} disabled={gerandoPix}>
                            Tentar de novo
                          </Button>
                          {lerRascunho() && (
                            <Link to="/entrega" className={texto}>
                              Voltar e editar meu clamor
                            </Link>
                          )}
                        </>
                      ) : (
                        <div className="flex items-center justify-center gap-2 text-clama-ink-mute text-sm">
                          <LoadingSpinner size={16} />
                          <span>Gerando seu Pix...</span>
                        </div>
                      )
                    )}

                    {/* Indicador do polling */}
                    {!statusInfo.isComplete && !statusInfo.isError && !isLoading && !falhaPix && (
                      esgotado ? (
                        <>
                          <p className="text-clama-ink-soft text-sm">
                            {status === "AGUARDANDO_PAGAMENTO"
                              ? "Ainda não vimos seu pagamento. Se você já pagou, toque em Atualizar."
                              : "Sua oração ainda está sendo preparada e chegará no seu e-mail. Você pode fechar esta página."}
                          </p>
                          <Button variant="linha" type="button" onClick={() => setRodada((r) => r + 1)}>
                            Atualizar
                          </Button>
                        </>
                      ) : (
                        <div className="flex items-center justify-center gap-2 text-clama-ink-mute text-sm">
                          <LoadingSpinner size={16} />
                          <span>Preparando sua oração...</span>
                        </div>
                      )
                    )}

                    {statusInfo.isError && pedidoId && (
                      <a href={`mailto:contato@clama.me?subject=Pedido%20${pedidoId.slice(0, 8)}`} className={linha}>
                        Falar com a gente
                      </a>
                    )}

                    <div className="my-2 flex flex-col items-center gap-[5px]" aria-hidden="true">
                      <i className="h-px w-[140px] bg-clama-gold" />
                      <i className="h-px w-[96px] bg-clama-gold opacity-60" />
                      <i className="h-px w-[52px] bg-clama-gold opacity-35" />
                    </div>
                  </>
                )}

                {(entregue ||
                  (status && !["AGUARDANDO_PAGAMENTO", "AGUARDANDO_CONFIRMACAO_EMAIL", "CONFIRMACAO_EXPIRADA", "ERRO"].includes(status))) && (
                  <div className="w-full max-w-[480px] text-clama-night">
                    <ConviteDeSenha tokenDeSenha={tokenDeSenha} jaTemConta={jaTemConta} />
                  </div>
                )}

                <Link to="/" className={texto}>
                  Fazer um novo clamor
                </Link>
              </>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
