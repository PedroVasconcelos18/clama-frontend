import { Link } from "react-router-dom";

export const INSTAGRAM_URL = "https://www.instagram.com/clama.me/";
export const FACEBOOK_URL =
  "https://www.facebook.com/profile.php?id=61589680407500";

export function InstagramIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-clama-line bg-clama-night px-6 pb-[calc(2.5rem+60px+env(safe-area-inset-bottom,0px))] pt-11 text-center md:pb-11">
      {/* Logo */}
      <Link
        to="/"
        className="font-display text-[28px] leading-none text-clama-gold inline-block mb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clama-gold rounded"
      >
        Clama<span className="text-white">.</span>
      </Link>

      {/* Tagline */}
      <p className="font-sans text-[11px] uppercase tracking-[0.26em] text-clama-ink-mute">
        Oração, justiça e ternura
      </p>

      {/* Redes sociais */}
      <nav
        aria-label="Redes sociais"
        className="mt-4 flex justify-center gap-4"
      >
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram do Clama"
          className="text-clama-ink-mute hover:text-clama-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clama-gold rounded"
        >
          <InstagramIcon />
        </a>
        <a
          href={FACEBOOK_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Facebook do Clama"
          className="text-clama-ink-mute hover:text-clama-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clama-gold rounded"
        >
          <FacebookIcon />
        </a>
      </nav>

      {/* Content links */}
      <nav
        aria-label="Conteúdo"
        className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 font-sans text-[0.78rem]"
      >
        <a
          href="/blog"
          rel="external"
          className="text-clama-ink-mute hover:text-clama-gold underline-offset-4 hover:underline"
        >
          Blog
        </a>
        <Link
          to="/sobre"
          className="text-clama-ink-mute hover:text-clama-gold underline-offset-4 hover:underline"
        >
          Sobre
        </Link>
      </nav>

      {/* Legal links */}
      <nav
        aria-label="Links legais"
        className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 font-sans text-[0.78rem]"
      >
        <Link
          to="/termos"
          className="text-clama-ink-mute hover:text-clama-gold underline-offset-4 hover:underline"
        >
          Termos de Uso
        </Link>
        <span className="text-clama-line-strong">·</span>
        <Link
          to="/privacidade"
          className="text-clama-ink-mute hover:text-clama-gold underline-offset-4 hover:underline"
        >
          Política de Privacidade
        </Link>
        <span className="text-clama-line-strong">·</span>
        <Link
          to="/contato"
          className="text-clama-ink-mute hover:text-clama-gold underline-offset-4 hover:underline"
        >
          Contato
        </Link>
      </nav>

      {/* Legal notice */}
      <p className="mt-6 font-sans text-[0.72rem] text-clama-ink-mute leading-relaxed max-w-[520px] mx-auto">
        O Clama é uma plataforma de conteúdo de apoio espiritual motivacional.
        Não é uma instituição religiosa ou serviço de aconselhamento profissional.
      </p>
      <p className="mt-3 font-sans text-[0.82rem] text-clama-ink-mute leading-relaxed max-w-[560px] mx-auto">
        Se você está pensando em tirar a própria vida, ligue para o CVV: <strong className="font-bold text-clama-gold">188</strong>, gratuito, 24 horas, ou converse pelo chat em cvv.org.br. Em perigo agora, ligue 192 (SAMU).
      </p>

      {/* Copyright */}
      <p className="mt-4 font-sans text-[0.7rem] text-clama-ink-mute">
        © {new Date().getFullYear()} Clama. Todos os direitos reservados.
      </p>
    </footer>
  );
}
