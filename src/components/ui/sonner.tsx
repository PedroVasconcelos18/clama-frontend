import { Toaster as Sonner, type ToasterProps } from "sonner"
import type { CSSProperties } from "react"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light" // toast creme: descrição/ações no esquema claro do Sonner
      // Protótipo v2 `.toast`: centralizado, acima da tabbar no celular.
      position="bottom-center"
      offset={{ bottom: 28 }}
      mobileOffset={{ bottom: "calc(76px + env(safe-area-inset-bottom, 0px))" }}
      style={{ "--width": "min(520px, calc(100vw - 32px))" } as CSSProperties}
      toastOptions={{
        style: {
          padding: "14px 16px",
          borderRadius: 16,
          border: 0,
          background: "#fdf8f0",
          color: "#1a0a2e",
          boxShadow: "0 0 0 1px rgba(240,192,64,.5), 0 0 40px rgba(240,192,64,.18)",
          gap: 12,
          fontSize: "14.5px",
          lineHeight: 1.45,
        },
      }}
      duration={5000}
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      {...props}
    />
  )
}

export { Toaster }
