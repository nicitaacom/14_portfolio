"use client"

import { memo } from "react"
import { FiActivity, FiBriefcase, FiCalendar, FiClock, FiFileText, FiPercent } from "react-icons/fi"
import { useCurrentLocale, useScopedI18n } from "@/locales/client"
import { jobSearchStats, jobSearchStatsError } from "../data/jobSearchStats"
import { adminUi } from "./AdminUI"
import { StatTrendChart } from "./StatTrendChart"
import { StatCardHeader, StatChange, StatHeading, StatSummary, StatValue } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

const AVATAR_DOC_URL = "https://docs.google.com/document/d/1KnNw5OJ6iL7-ZSGpE74MYBMUUARHin3KnETWWKDuywc/edit?tab=t.0"

const trendMetrics = [
  { tone: "lime", label: "jobSearchApplications", icon: FiFileText, total: "totalApplications", added: "applicationsAdded" },
  { tone: "cyan", label: "interviews", icon: FiCalendar, total: "totalInterviews", added: "interviewsAdded" },
] as const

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
          {trendMetrics.map(({ tone, label, icon, total, added }) => (
            <section className={styles.chartCard} data-tone={tone} key={tone}>
              <StatCardHeader icon={icon} label={t(label)}>
                <StatValue value={formatCount(latest[total])} change={{ value: latest[added], label: monthlyChange, format: signed.format }} />
              </StatCardHeader>
              <StatTrendChart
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
        <StatSummary items={summary.map(({ label, value }) => ({ label: t(label), value }))} />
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
                    <StatHeading label={t("month")} icon={FiClock} />
                    <StatHeading label={t("cumulativeApplications")} icon={FiFileText} tone="lime" />
                    <StatHeading label={t("runningApplicationsAverage")} icon={FiActivity} tone="lime" />
                    <StatHeading label={t("monthlyInterviews")} icon={FiCalendar} tone="cyan" />
                    <StatHeading label={t("conversionRate")} icon={FiPercent} />
                    <StatHeading label={t("cumulativeInterviews")} icon={FiCalendar} tone="cyan" />
                    {hasJobOffers && <StatHeading label={t("cumulativeJobOffers")} icon={FiBriefcase} tone="purple" />}
                  </tr>
                </thead>
                <tbody>
                  {[...jobSearchStats].reverse().map(month => {
                    const average = month.applicationsAdded === null ? null : month.averageApplications
                    const change = month.averageApplicationsChange === null ? null : Math.trunc(month.averageApplicationsChange)

                    return (
                      <tr key={month.month}>
                        <th scope="row">{monthLabel(month.month)}{month.applicationsAdded === null && <small> · {t("baseline")}</small>}</th>
                        <td className={styles.historyValue} data-label={t("cumulativeApplications")} data-tone="lime">
                          {formatCount(month.totalApplications)}
                          <StatChange value={month.applicationsAdded} format={signed.format} label={t("monthlyApplications")} />
                        </td>
                        <td className={styles.historyValue} data-label={t("runningApplicationsAverage")} data-tone="lime">
                          {formatCount(average === null ? null : Math.trunc(average))}
                          <StatChange value={change} format={signed.format} />
                        </td>
                        <td data-label={t("monthlyInterviews")} data-tone="cyan" data-positive={(month.interviewsAdded ?? 0) > 0}>
                          {formatDelta(month.interviewsAdded)}
                        </td>
                        <td data-label={t("conversionRate")}>
                          {month.conversionRate === null ? "—" : percentage.format(month.conversionRate / 100)}
                        </td>
                        <td data-label={t("cumulativeInterviews")}>{formatCount(month.totalInterviews)}</td>
                        {hasJobOffers && (
                          <td className={styles.historyValue} data-label={t("cumulativeJobOffers")} data-tone="purple">
                            {formatCount(month.totalJobOffers)}
                            <StatChange value={month.jobOffersAdded} format={signed.format} label={t("monthlyJobOffers")} />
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
