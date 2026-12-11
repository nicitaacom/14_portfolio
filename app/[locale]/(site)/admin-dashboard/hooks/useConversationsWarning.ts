"use client"

import type { SMMACallCounts } from "@/interfaces/SMMAWorkbookReport"
import { useScopedI18n } from "@/locales/client"
import { useStatFormatters } from "./useStatFormatters"

/** More conversations than pickups = a wrong formula in the workbook, shown in red. */
export function useConversationsWarning() {
  const t = useScopedI18n("adminConsole")
  const { formatNumber } = useStatFormatters()

  return ({ conversations, pickups }: SMMACallCounts) => {
    if (conversations === null || pickups === null || conversations <= pickups) return undefined
    return t("smmaReport.conversationsExceedPickups", { count: formatNumber(conversations - pickups) })
  }
}
