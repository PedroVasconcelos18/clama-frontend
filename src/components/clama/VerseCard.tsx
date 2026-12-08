import { cn } from "@/lib/utils";

interface VerseCardProps {
  verse: string;
  reference: string;
  className?: string;
}

/** Versículo do protótipo (`.verse`), para fundo noite. */
export function VerseCard({ verse, reference, className }: VerseCardProps) {
  return (
    <figure
      className={cn(
        "m-0 flex max-w-[460px] flex-col gap-2.5 rounded-2xl border border-clama-line-strong px-[22px] py-5 text-left",
        className,
      )}
    >
      <q className="font-verse text-[19px] italic leading-[1.4] text-clama-ink-soft">{verse}</q>
      <cite className="text-[11px] font-semibold not-italic uppercase tracking-[.28em] text-clama-gold">{reference}</cite>
    </figure>
  );
}
