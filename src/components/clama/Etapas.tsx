const ETAPAS = ["Clamor", "Entrega", "Oração"] as const

/** Stepper do fluxo (protótipo `.stepper`); estilos em `.etapas` no index.css. */
export function Etapas({ atual }: { atual: 1 | 2 | 3 }) {
  return (
    <ol className="etapas" aria-label="Etapas">
      {ETAPAS.map((nome, i) => (
        <li
          key={nome}
          className={i + 1 < atual ? "feita" : undefined}
          aria-current={i + 1 === atual ? "step" : undefined}
        >
          {nome}
        </li>
      ))}
    </ol>
  )
}
