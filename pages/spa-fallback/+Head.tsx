import { usePageContext } from "vike-react/usePageContext"
import { paginaDe } from "./seo"

export default function Head() {
  const { url } = paginaDe(usePageContext().urlPathname)
  return (
    <>
      <link rel="canonical" href={url} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Clama" />
      <meta property="og:locale" content="pt_BR" />
    </>
  )
}
