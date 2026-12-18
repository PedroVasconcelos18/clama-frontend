import type { PageContext } from "vike/types"
import { paginaDe } from "./seo"

export default (pageContext: PageContext) => paginaDe(pageContext.urlPathname).description
