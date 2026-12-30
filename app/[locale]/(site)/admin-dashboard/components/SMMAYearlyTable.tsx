"use client"

import { smmaCallColumns, type SMMACallCounts, type SMMAWorkbookReport } from "@/interfaces/SMMAWorkbookReport"
import { useScopedI18n } from "@/locales/client"
import { useConversationsWarning } from "../hooks/useConversationsWarning"
import { useStatFormatters } from "../hooks/useStatFormatters"
import { StatChange } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

// more of these is better - more "No answer" or "Invalid" is not, so those get no green +nn
const CHANGE_KEYS: readonly string[] = ["calls", "pickups", "conversations"]

export function SMMAYearlyTable({ annual, totals }: Pick<SMMAWorkbookReport, "annual" | "totals">) {
  const t = useScopedI18n("adminConsole")
  const { formatNumber, formatChange } = useStatFormatters()
  const getConversationsWarning = useConversationsWarning()
  const columns = smmaCallColumns.filter(({ key }) => totals[key] !== null || annual.some(({ counts }) => counts[key] !== null))

  const renderCounts = (counts: SMMACallCounts, previous?: SMMACallCounts) => columns.map(({ key }) => {
    const value = counts[key]
    const before = previous?.[key] ?? null
    const change = CHANGE_KEYS.includes(key) && value !== null && before !== null ? value - before : null
    const warning = key === "conversations" ? getConversationsWarning(counts) : undefined

    return (
      <td key={key} className={`${styles.historyValue} ${warning ? styles.invalidValue : ""}`} data-label={t(`smmaReport.${key}`)} title={warning}>
        {formatNumber(value)}
        <StatChange value={change} format={formatChange} label={t("smmaReport.previousYearChange")} />
        {warning && <span className="sr-only"> {warning}</span>}
      </td>
    )
  })

  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}><h2>{t("smmaReport.yearly")}</h2></header>
      <div className={styles.historyScroll} tabIndex={0} role="region" aria-label={t("smmaReport.yearly")}>
        <table className={styles.historyTable}>
          <thead>
            <tr>
              <th scope="col">{t("smmaReport.year")}</th>
              {columns.map(({ key }) => <th scope="col" key={key}>{t(`smmaReport.${key}`)}</th>)}
            </tr>
          </thead>
          <tbody>
            {annual.map(({ year, counts }, index) => (
              <tr key={year}>
                <th scope="row">{year}</th>
                {renderCounts(counts, annual[index - 1]?.counts)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">{t("smmaReport.total")}</th>
              {renderCounts(totals)}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}
