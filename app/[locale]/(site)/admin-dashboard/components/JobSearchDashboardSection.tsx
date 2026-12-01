"use client"

import { memo } from "react"
import type { IconType } from "react-icons"
import { FiActivity, FiBriefcase, FiCalendar, FiClock, FiFileText, FiPercent } from "react-icons/fi"
import { useCurrentLocale, useScopedI18n } from "@/locales/client"
import { jobSearchStats, jobSearchStatsError } from "../data/jobSearchStats"
import { adminUi } from "./AdminUI"
import { JobSearchTrendChart } from "./JobSearchTrendChart"
import styles from "./JobSearchDashboardSection.module.css"

const AVATAR_DOC_URL = "https://docs.google.com/document/d/1KnNw5OJ6iL7-ZSGpE74MYBMUUARHin3KnETWWKDuywc/edit?tab=t.0"

const trendMetrics = [
  { tone: "applications", label: "jobSearchApplications", icon: FiFileText, total: "totalApplications", added: "applicationsAdded" },
  { tone: "interviews", label: "interviews", icon: FiCalendar, total: "totalInterviews", added: "interviewsAdded" },
] as const

function MonthlyDelta({ value, label, format }: { value: number | null; label: string; format: (value: number) => string }) {
  if (value === null) return null

  return (
    <span className={styles.delta} data-zero={value === 0} title={label}>
      <span className="sr-only"> {label} </span>{format(value)}
    </span>
  )
}

function HistoryHeading({ label, icon: Icon, tone }: {
  label: string
  icon: IconType
  tone?: "applications" | "interviews" | "offers"
}) {
  return (
    <th scope="col" data-tone={tone}>
      <span className={styles.historyHeading}><Icon aria-hidden="true" />{label}</span>
    </th>
  )
}

function HistoryChange({ value, format, label }: {
  value: number | null
  format: (value: number) => string
  label?: string
}) {
  if (value === null) return null

  return (
    <sup className={styles.historyChange} data-positive={value > 0} data-negative={value < 0} title={label}>
      {label && <span className="sr-only"> {label} </span>}
      {format(value)}
    </sup>
  )
}

export const JobSearchDashboardSection = memo(function JobSearchDashboardSection() {
  const t = useScopedI18n("adminConsole")
  const locale = useCurrentLocale()
  const intlLocale = locale === "ua" ? "uk" : locale
  const number = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 })
  const signed = new Intl.NumberFormat(intlLocale, { signDisplay: "exceptZero" })
  const percentage = new Intl.NumberFormat(intlLocale, { style: "percent", maximumFractionDigits: 2 })
  const date = new Intl.DateTimeFormat(intlLocale, { month: "short", year: "numeric", timeZone: "UTC" })
  const monthLabel = (month: string) => date.format(new Date(`${month}-01T00:00:00Z`))
  const latest = jobSearchStats.at(-1)
  const hasJobOffers = jobSearchStats.some(month => (month.totalJobOffers ?? 0) > 0)
  const formatCount = (value: number | null) => value === null ? "—" : number.format(value)
  const formatDelta = (value: number | null) => value === null ? "—" : signed.format(value)
  const average = (values: number[], formatter: Intl.NumberFormat, scale = 1) => values.length
    ? formatter.format(values.reduce((sum, value) => sum + value, 0) / values.length / scale)
    : "—"
  const summary = [
    { label: "monthsTracked", value: number.format(jobSearchStats.length) },
    { label: "avgApplications", value: formatCount(latest?.averageApplications ?? null) },
    { label: "avgInterviews", value: average(jobSearchStats.flatMap(month => month.interviewsAdded ?? []), number) },
    { label: "avgConversionRate", value: average(jobSearchStats.flatMap(month => month.conversionRate ?? []), percentage, 100) },
  ] as const
  const monthlyChange = t("monthlyChange")

  return (
    <div className={styles.dashboard}>
      <h1 className="sr-only">{t("jobSearchTitle")}</h1>

      {latest && !jobSearchStatsError && (
        <div className={styles.charts}>
          {trendMetrics.map(({ tone, label, icon: Icon, total, added }) => (
            <section className={styles.chartCard} data-tone={tone} key={tone}>
              <header className={styles.chartHeader}>
                <span className={styles.metricIcon}><Icon aria-hidden="true" /></span>
                <div>
                  <h2>{t(label)}</h2>
                  <p className={styles.metricValue}>
                    <span>{formatCount(latest[total])}</span>
                    <MonthlyDelta value={latest[added]} label={monthlyChange} format={signed.format} />
                  </p>
                </div>
              </header>
              <JobSearchTrendChart
                label={t(label)}
                formatMonth={monthLabel}
                formatNumber={number.format}
                formatDelta={signed.format}
                monthlyChange={monthlyChange}
                points={jobSearchStats.map(month => ({ month: month.month, total: month[total], added: month[added] }))}
              />
            </section>
          ))}
        </div>
      )}

      {latest && !jobSearchStatsError && (
        <dl className={styles.summary}>
          {summary.map(({ label, value }) => (
            <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}

      <section className={styles.history}>
        <header className={styles.historyHeader}>
          <div className={styles.historyTitle}>
            <h2>{t("jobSearchHistory")}</h2>
            {latest && <span className={styles.snapshot}>{t("jobSearchDataAsOf", { date: monthLabel(latest.month) })}</span>}
          </div>
          <a className={`${adminUi.button} ${styles.profileLink}`} href={AVATAR_DOC_URL} rel="noopener noreferrer" target="_blank">
            {t("avatarDocLink")}
          </a>
        </header>
        {jobSearchStatsError ? <p className={adminUi.error} role="alert">{t("jobSearchInvalidData")}</p> : !latest ? (
          <p className={adminUi.empty}>{t("noJobSearchData")}</p>
        ) : (
          <>
            <p className={styles.baselineDescription}>{t("baselineDescription")}</p>
            <div className={styles.historyScroll} tabIndex={0} role="region" aria-label={t("jobSearchHistory")}>
              <table className={styles.historyTable}>
                <thead>
                  <tr>
                    <HistoryHeading label={t("month")} icon={FiClock} />
                    <HistoryHeading label={t("cumulativeApplications")} icon={FiFileText} tone="applications" />
                    <HistoryHeading label={t("runningApplicationsAverage")} icon={FiActivity} tone="applications" />
                    <HistoryHeading label={t("monthlyInterviews")} icon={FiCalendar} tone="interviews" />
                    <HistoryHeading label={t("conversionRate")} icon={FiPercent} />
                    <HistoryHeading label={t("cumulativeInterviews")} icon={FiCalendar} tone="interviews" />
                    {hasJobOffers && <HistoryHeading label={t("cumulativeJobOffers")} icon={FiBriefcase} tone="offers" />}
                  </tr>
                </thead>
                <tbody>
                  {[...jobSearchStats].reverse().map(month => {
                    const average = month.applicationsAdded === null ? null : month.averageApplications
                    const change = month.averageApplicationsChange === null ? null : Math.trunc(month.averageApplicationsChange)

                    return (
                      <tr key={month.month}>
                        <th scope="row">{monthLabel(month.month)}{month.applicationsAdded === null && <small> · {t("baseline")}</small>}</th>
                        <td className={styles.historyValue} data-tone="applications">
                          {formatCount(month.totalApplications)}
                          <HistoryChange value={month.applicationsAdded} format={signed.format} label={t("monthlyApplications")} />
                        </td>
                        <td className={styles.historyValue} data-tone="applications">
                          {formatCount(average === null ? null : Math.trunc(average))}
                          <HistoryChange value={change} format={signed.format} />
                        </td>
                        <td data-tone="interviews" data-positive={(month.interviewsAdded ?? 0) > 0}>
                          {formatDelta(month.interviewsAdded)}
                        </td>
                        <td>{month.conversionRate === null ? "—" : percentage.format(month.conversionRate / 100)}</td>
                        <td>{formatCount(month.totalInterviews)}</td>
                        {hasJobOffers && (
                          <td className={styles.historyValue} data-tone="offers">
                            {formatCount(month.totalJobOffers)}
                            <HistoryChange value={month.jobOffersAdded} format={signed.format} label={t("monthlyJobOffers")} />
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
})
