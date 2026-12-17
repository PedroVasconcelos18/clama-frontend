import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useSessao } from "@/contexts/SessaoContext";

interface StickyNavProps {
  onCtaClick?: () => void;
  showCta?: boolean;
  /** Depois do logout (default: volta para "/"). */
  onAfterLogout?: () => void;
}

const foco =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clama-gold";
const navLink =
  "rounded-full px-[14px] py-[10px] text-[14.5px] font-medium text-clama-ink-soft transition-colors hover:text-clama-gold-pale aria-[current=page]:bg-clama-gold/10 aria-[current=page]:text-clama-gold " +
  foco;

const icone = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function StickyNav({ onCtaClick, showCta = true, onAfterLogout }: StickyNavProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { usuario, logout } = useSessao();
  const isAuthenticated = !!usuario;
  const inicial = usuario?.nomeCompleto?.trim().charAt(0).toUpperCase() || "C";

  // Autenticado → o clamor nasce na home. Anônimo → ancora da LP (form gratuito).
  const destinoClamar = isAuthenticated ? "/" : "/#fazer-pedido";
  // O fluxo do clamor depois da home também é "Clamar".
  const noClamor = ["/entrega", "/confirmar", "/confirmado", "/confirmacao"].includes(pathname);
  const handleCtaClick = () => {
    if (onCtaClick) return onCtaClick();
    navigate(destinoClamar);
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Até logo. Que sua paz seja preservada.");
    if (onAfterLogout) onAfterLogout();
    else navigate("/");
  };

  const tab = (ativo: boolean) =>
    cn(
      "flex min-h-[60px] flex-col items-center justify-center gap-[3px] text-[11.5px] font-medium text-clama-ink-mute",
      ativo && "text-clama-gold",
      foco,
    );

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-clama-line bg-[rgba(26,10,46,.92)] backdrop-blur-[10px]">
        <div className="mx-auto flex min-h-[68px] max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link
            to="/"
            aria-label="Clama, início"
            className={cn("rounded font-display text-[28px] leading-none text-clama-gold", foco)}
          >
            Clama<span className="text-white">.</span>
          </Link>

          <nav aria-label="Principal" className="ml-auto hidden gap-1 md:flex">
            <NavLink to="/" end className={navLink}>
              Fazer um clamor
            </NavLink>
            <NavLink to="/mural" className={navLink}>
              Mural
            </NavLink>
            <NavLink to="/como-funciona" className={navLink}>
              Como funciona
            </NavLink>
            <a href="/blog" rel="external" className={navLink}>
              Blog
            </a>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 md:ml-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/conta"
                  className={cn(
                    "inline-flex min-h-[42px] items-center gap-2 rounded-full px-3 text-[14.5px] font-medium text-clama-ink-soft hover:text-clama-gold-pale",
                    foco,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full bg-clama-gold text-[13px] font-bold text-clama-night"
                  >
                    {inicial}
                  </span>
                  <span className="sr-only sm:not-sr-only">Sua jornada</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  // Abaixo de sm some para o CTA caber em 360px; o Sair segue em /conta.
                  className={cn(
                    "hidden min-h-[42px] rounded-full px-3 text-[14px] text-clama-ink-mute hover:text-clama-gold-pale sm:inline-block",
                    foco,
                  )}
                >
                  Sair
                </button>
              </>
            ) : (
              <Link
                to="/login?aba=entrar"
                className={cn(
                  "inline-flex min-h-[42px] items-center rounded-full px-3 text-[14.5px] font-medium text-clama-ink-soft hover:text-clama-gold-pale",
                  foco,
                )}
              >
                Entrar
              </Link>
            )}

            <button
              onClick={handleCtaClick}
              aria-hidden={!showCta}
              tabIndex={showCta ? 0 : -1}
              className={cn(
                "min-h-[42px] whitespace-nowrap rounded-full border-[1.5px] border-transparent bg-clama-gold px-[18px] text-[14px] font-semibold text-clama-night transition-colors hover:bg-clama-gold-pale",
                foco,
                // No celular, oculto não ocupa espaço (senão empurra o "Entrar" para o meio); no desktop, sem salto no layout.
                !showCta && "pointer-events-none opacity-0 max-md:hidden",
              )}
            >
              Clamar agora
            </button>
          </div>
        </div>
      </header>

      {/* Tabbar do celular (<768px). O Footer reserva o espaço dela. */}
      <nav
        aria-label="Atalhos"
        className="fixed inset-x-0 bottom-0 z-[25] grid grid-cols-5 border-t border-clama-line bg-[rgba(17,7,32,.96)] pb-[env(safe-area-inset-bottom,0px)] pl-[max(8px,env(safe-area-inset-left,0px))] pr-[max(8px,env(safe-area-inset-right,0px))] backdrop-blur-[10px] md:hidden"
      >
        <Link to="/" aria-current={pathname === "/" ? "page" : undefined} className={tab(pathname === "/")}>
          <svg {...icone}>
            <path d="M3 11l9-8 9 8" />
            <path d="M5 10v10h14V10" />
          </svg>
          Início
        </Link>
        <Link
          to={destinoClamar}
          onClick={(e) => {
            if (onCtaClick) {
              e.preventDefault();
              onCtaClick();
            }
          }}
          aria-current={noClamor ? "page" : undefined}
          className={tab(noClamor)}
        >
          <svg {...icone}>
            <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
            <path d="M13.5 6.5l4 4" />
          </svg>
          Clamar
        </Link>
        <Link to="/mural" aria-current={pathname === "/mural" ? "page" : undefined} className={tab(pathname === "/mural")}>
          <svg {...icone}>
            <path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z" />
          </svg>
          Mural
        </Link>
        <Link
          to="/conta"
          aria-current={pathname === "/conta" ? "page" : undefined}
          className={tab(pathname === "/conta")}
        >
          <svg {...icone}>
            <path d="M12 3c2 3 4 4.5 4 7.5a4 4 0 0 1-8 0C8 7.5 10 6 12 3z" />
            <path d="M8 19h8M10 22h4" />
          </svg>
          Jornada
        </Link>
        <Link
          to="/como-funciona"
          aria-current={pathname === "/como-funciona" ? "page" : undefined}
          className={tab(pathname === "/como-funciona")}
        >
          <svg {...icone}>
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17.5v.01" />
          </svg>
          Como funciona
        </Link>
      </nav>
    </>
  );
}
