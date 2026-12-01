"use client"

import { useCurrentLocale, useScopedI18n } from "@/locales/client"
import {
  smmaCallColumns,
  smmaMonthlyColumns,
  smmaRateCells,
  type SMMACallCounts,
  type SMMAMonthlyReport,
  type SMMAWorkbookReport,
} from "@/interfaces/SMMAWorkbookReport"
import styles from "./SMMAWorkbookSummary.module.css"

function MonthlyActivityTable({ report, formatNumber, formatPercent, formatMonth }: {
  report: SMMAMonthlyReport
  formatNumber: (value: number | null) => string
  formatPercent: (value: number | null) => string
  formatMonth: (month: string) => string
}) {
  const t = useScopedI18n("adminConsole")
  const year = report.rows[0].month.slice(0, 4)
  const title = t(report.filtered ? "smmaReport.filteredMonthly" : "smmaReport.monthly", { year })
  const average = report.average

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>{title}</h2>
      {(report.script || report.offer) && (
        <dl className={styles.filters}>
          {report.script && <div><dt>{t("smmaReport.script")}</dt><dd>{report.script}</dd></div>}
          {report.offer && <div><dt>{t("smmaReport.offer")}</dt><dd>{report.offer}</dd></div>}
        </dl>
      )}
      <div className={styles.scrollRegion} role="region" tabIndex={0} aria-label={title}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">{t("month")}</th>
              {smmaMonthlyColumns.map(({ key }) => <th scope="col" key={key}>{t(`smmaReport.${key}`)}</th>)}
            </tr>
          </thead>
          <tbody>
            {report.rows.map(({ month, metrics }) => (
              <tr key={month}>
                <th scope="row">{formatMonth(month)}</th>
                {smmaMonthlyColumns.map(({ key, percent }) => (
                  <td key={key}>{(percent ? formatPercent : formatNumber)(metrics[key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
          {average && (
            <tfoot>
              <tr>
                <th scope="row">{t("smmaReport.average")}</th>
                {smmaMonthlyColumns.map(({ key, percent }) => (
                  <td key={key}>{(percent ? formatPercent : formatNumber)(average[key])}</td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  )
}

export function SMMAWorkbookSummary({ report }: { report: SMMAWorkbookReport }) {
  const t = useScopedI18n("adminConsole")
  const locale = useCurrentLocale()
  const intlLocale = locale === "ua" ? "uk" : locale
  const number = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 2 })
  const percentage = new Intl.NumberFormat(intlLocale, { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const date = new Intl.DateTimeFormat(intlLocale, { month: "short", year: "numeric", timeZone: "UTC" })
  const formatNumber = (value: number | null) => value === null ? "—" : number.format(value)
  const formatPercent = (value: number | null) => value === null ? "—" : percentage.format(value)
  const formatMonth = (month: string) => date.format(new Date(`${month}-01T00:00:00Z`))
  const conversationWarning = (counts: SMMACallCounts) => {
    const { conversations, pickups } = counts
    if (conversations === null || pickups === null || conversations <= pickups) return undefined
    return t("smmaReport.conversationsExceedPickups", { count: number.format(conversations - pickups) })
  }
  const renderCallCounts = (counts: SMMACallCounts) => smmaCallColumns.map(({ key }) => {
    const warning = key === "conversations" ? conversationWarning(counts) : undefined
    return (
      <td key={key} className={warning ? styles.invalidValue : undefined} title={warning}>
        {formatNumber(counts[key])}
        {warning && <span className="sr-only"> {warning}</span>}
      </td>
    )
  })
  const totals = [
    { label: t("totalDials"), value: report.totals.calls },
    { label: t("smmaReport.pickups"), value: report.totals.pickups },
    { label: t("smmaReport.conversations"), value: report.totals.conversations, warning: conversationWarning(report.totals) },
    { label: t("smmaReport.salesCalls"), value: report.salesCalls },
    { label: t("smmaReport.closed"), value: report.closed },
  ]

  return (
    <div className={styles.report}>
      <section className={styles.card}>
        <h2 className={styles.heading}>{t("smmaReport.totals")}</h2>
        <dl className={styles.metrics}>
          {totals.map(({ label, value, warning }) => (
            <div key={label} data-invalid={Boolean(warning)}>
              <dt>{label}</dt>
              <dd>
                {formatNumber(value)}
                {warning && <small className={styles.metricWarning}>{warning}</small>}
              </dd>
            </div>
          ))}
        </dl>
        <dl className={`${styles.metrics} ${styles.rates}`}>
          {smmaRateCells.map(({ key }) => (
            <div key={key}><dt>{t(`smmaReport.${key}`)}</dt><dd>{formatPercent(report.rates[key])}</dd></div>
          ))}
        </dl>
      </section>

      <section className={styles.card}>
        <h2 className={styles.heading}>{t("smmaReport.yearly")}</h2>
        <div className={styles.scrollRegion} role="region" tabIndex={0} aria-label={t("smmaReport.yearly")}>
          <table className={`${styles.table} ${styles.outcomes}`}>
            <thead>
              <tr>
                <th scope="col">{t("smmaReport.year")}</th>
                {smmaCallColumns.map(({ key }) => <th scope="col" key={key}>{t(`smmaReport.${key}`)}</th>)}
              </tr>
            </thead>
            <tbody>
              {report.annual.map(({ year, counts }) => (
                <tr key={year}>
                  <th scope="row">{year}</th>
                  {renderCallCounts(counts)}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">{t("smmaReport.total")}</th>
                {renderCallCounts(report.totals)}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {report.monthly.map(monthly => (
        <MonthlyActivityTable
          key={monthly.filtered ? "filtered" : "overall"}
          report={monthly}
          formatNumber={formatNumber}
          formatPercent={formatPercent}
          formatMonth={formatMonth}
        />
      ))}
    </div>
  )
}
