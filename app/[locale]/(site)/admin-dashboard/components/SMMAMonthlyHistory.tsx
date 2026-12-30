"use client"

import { FiActivity, FiCalendar, FiClock, FiPercent, FiPhoneCall, FiTrendingUp } from "react-icons/fi"
import type { SMMAMonthlyReport } from "@/interfaces/SMMAWorkbookReport"
import { useScopedI18n } from "@/locales/client"
import { useStatFormatters } from "../hooks/useStatFormatters"
import type { TSMMAMonth } from "../types/TSMMAMonth"
import { adminUi } from "./AdminUI"
import { StatChange, StatHeading } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

export function SMMAMonthlyHistory({ report, months }: { report: SMMAMonthlyReport; months: TSMMAMonth[] }) {
  const t = useScopedI18n("adminConsole")
  const { formatNumber, formatPercent, formatChange, formatPercentChange, formatMonth } = useStatFormatters()
  const latest = months.at(-1)
  if (!latest) return null

  const title = t(report.filtered ? "smmaReport.filteredMonthly" : "smmaReport.monthly", { year: latest.month.slice(0, 4) })
  const previousMonth = t("smmaReport.previousMonthChange")
  const filters = [
    { label: t("smmaReport.script"), value: report.script },
    { label: t("smmaReport.offer"), value: report.offer },
  ].filter(({ value }) => value)

  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}>
        <div className={styles.historyTitle}>
          <h2>{title}</h2>
          <span className={styles.snapshot}>{t("jobSearchDataAsOf", { date: formatMonth(latest.month) })}</span>
          {filters.map(({ label, value }) => <span className={adminUi.badge} key={label}>{label}: {value}</span>)}
        </div>
      </header>
      <div className={styles.historyScroll} tabIndex={0} role="region" aria-label={title}>
        <table className={styles.historyTable}>
          <thead>
            <tr>
              <StatHeading label={t("month")} icon={FiClock} />
              <StatHeading label={t("smmaReport.calls")} icon={FiPhoneCall} tone="lime" />
              <StatHeading label={t("smmaReport.runningAverage")} icon={FiActivity} tone="lime" />
              <StatHeading label={t("smmaReport.callsPerDay")} icon={FiTrendingUp} tone="cyan" />
              <StatHeading label={t("smmaReport.pickupRate")} icon={FiPercent} />
              <StatHeading label={t("smmaReport.appointments")} icon={FiCalendar} tone="purple" />
              <StatHeading label={t("smmaReport.bookingRatePerCall")} icon={FiPercent} />
              <StatHeading label={t("smmaReport.bookingRate")} icon={FiPercent} />
            </tr>
          </thead>
          <tbody>
            {[...months].reverse().map(({ month, isInProgress, metrics, changes, averageCalls, averageCallsChange }) => (
              <tr key={month}>
                <th scope="row">{formatMonth(month)}{isInProgress && <small> · {t("smmaReport.monthInProgress")}</small>}</th>
                <td className={styles.historyValue} data-label={t("smmaReport.calls")}>
                  {formatNumber(metrics.calls)}
                  <StatChange value={changes.calls} format={formatChange} label={previousMonth} />
                </td>
                <td className={styles.historyValue} data-label={t("smmaReport.runningAverage")}>
                  {formatNumber(averageCalls)}
                  <StatChange value={averageCallsChange} format={formatChange} label={previousMonth} />
                </td>
                <td className={styles.historyValue} data-label={t("smmaReport.callsPerDay")}>
                  {formatNumber(metrics.callsPerDay)}
                  <StatChange value={changes.callsPerDay} format={formatChange} label={previousMonth} />
                </td>
                <td className={styles.historyValue} data-label={t("smmaReport.pickupRate")}>
                  {formatPercent(metrics.pickupRate)}
                  <StatChange value={changes.pickupRate} format={formatPercentChange} label={previousMonth} />
                </td>
                <td className={styles.historyValue} data-label={t("smmaReport.appointments")}>
                  {formatNumber(metrics.appointments)}
                  <StatChange value={changes.appointments} format={formatChange} label={previousMonth} />
                </td>
                <td data-label={t("smmaReport.bookingRatePerCall")}>{formatPercent(metrics.bookingRatePerCall)}</td>
                <td data-label={t("smmaReport.bookingRate")}>{formatPercent(metrics.bookingRate)}</td>
              </tr>
            ))}
          </tbody>
          {report.average && (
            <tfoot>
              <tr>
                <th scope="row">{t("smmaReport.average")}</th>
                <td data-label={t("smmaReport.calls")}>{formatNumber(report.average.calls)}</td>
                <td />
                <td data-label={t("smmaReport.callsPerDay")}>{formatNumber(report.average.callsPerDay)}</td>
                <td data-label={t("smmaReport.pickupRate")}>{formatPercent(report.average.pickupRate)}</td>
                <td data-label={t("smmaReport.appointments")}>{formatNumber(report.average.appointments)}</td>
                <td data-label={t("smmaReport.bookingRatePerCall")}>{formatPercent(report.average.bookingRatePerCall)}</td>
                <td data-label={t("smmaReport.bookingRate")}>{formatPercent(report.average.bookingRate)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  )
}
