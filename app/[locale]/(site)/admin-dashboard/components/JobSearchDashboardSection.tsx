"use client"

import { memo } from "react"
import { FiBriefcase, FiCalendar, FiFileText, FiUser } from "react-icons/fi"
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

const metrics = [
  ...trendMetrics,
  { tone: "offers", label: "jobOffers", icon: FiBriefcase, total: "totalJobOffers", added: "jobOffersAdded" },
] as const

function MonthlyDelta({ value, label, format }: { value: number | null; label: string; format: (value: number) => string }) {
  if (value === null) return null

  return (
    <span className={styles.delta} data-zero={value === 0} title={label}>
      <span className="sr-only"> {label} </span>{format(value)}
    </span>
  )
}

function JobSearchIllustration() {
  return (
    <div className={styles.illustration} aria-hidden="true">
      <div className={styles.illustrationWindow}>
        <div className={styles.illustrationControls}><i /><i /><i /></div>
        {metrics.map(({ tone, icon: Icon }) => (
          <div className={styles.illustrationRow} data-tone={tone} key={tone}>
            <span className={styles.illustrationAvatar}><FiUser /></span>
            <span className={styles.illustrationLines}><i /><i /></span>
            <span className={styles.illustrationStatus}><Icon /></span>
          </div>
        ))}
      </div>
      <div className={styles.illustrationLens}><FiBriefcase /></div>
    </div>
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
  const average = (values: number[], formatter: Intl.NumberFormat, scale = 1) => values.length
    ? formatter.format(values.reduce((sum, value) => sum + value, 0) / values.length / scale)
    : "—"
  const summary = [
    { label: "monthsTracked", value: number.format(jobSearchStats.length) },
    { label: "avgApplications", value: average(jobSearchStats.flatMap(month => month.applicationsAdded ?? []), number) },
    { label: "avgInterviews", value: average(jobSearchStats.flatMap(month => month.interviewsAdded ?? []), number) },
    { label: "avgConversionRate", value: average(jobSearchStats.flatMap(month => month.conversionRate ?? []), percentage, 100) },
  ] as const
  const formatCount = (value: number | null) => value === null ? "—" : number.format(value)
  const formatDelta = (value: number | null) => value === null ? "—" : signed.format(value)
  const monthlyChange = t("monthlyChange")

  return (
    <div className={styles.dashboard}>
      <div className={styles.hero}>
        <header className={styles.heroHeader}>
          <div className={styles.titleGroup}>
            <span className={styles.titleIcon}><FiBriefcase aria-hidden="true" /></span>
            <div>
              <h1 className={styles.title}>{t("jobSearchTitle")}</h1>
              {latest && <p className={styles.snapshot}>{t("jobSearchDataAsOf", { date: monthLabel(latest.month) })}</p>}
            </div>
          </div>
          <a className={`${adminUi.button} ${styles.profileLink}`} href={AVATAR_DOC_URL} rel="noopener noreferrer" target="_blank">
            {t("avatarDocLink")}
          </a>
        </header>

        {jobSearchStatsError ? <p className={adminUi.error} role="alert">{t("jobSearchInvalidData")}</p> : !latest ? (
          <p className={adminUi.empty}>{t("noJobSearchData")}</p>
        ) : (
          <div className={styles.heroBody}>
            <dl className={styles.metrics}>
              {metrics.map(({ tone, label, icon: Icon, total, added }) => (
                <div className={styles.metric} data-tone={tone} key={tone}>
                  <dt><span className={styles.metricIcon}><Icon aria-hidden="true" /></span>{t(label)}</dt>
                  <dd className={styles.metricValue}>
                    <span>{formatCount(latest[total])}</span>
                    <MonthlyDelta value={latest[added]} label={monthlyChange} format={signed.format} />
                  </dd>
                </div>
              ))}
            </dl>
            <JobSearchIllustration />
          </div>
        )}
      </div>

      {latest && !jobSearchStatsError && (
        <>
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

          <dl className={styles.summary}>
            {summary.map(({ label, value }) => (
              <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>
            ))}
          </dl>

          <section className={styles.history}>
            <h2>{t("jobSearchHistory")}</h2>
            <p>{t("baselineDescription")}</p>
            <div className={styles.historyScroll} tabIndex={0} role="region" aria-label={t("jobSearchHistory")}>
              <table className={styles.historyTable}>
                <thead>
                  <tr>
                    <th scope="col">{t("month")}</th>
                    <th scope="col">{t("monthlyApplications")}</th>
                    <th scope="col">{t("monthlyInterviews")}</th>
                    <th scope="col">{t("monthlyJobOffers")}</th>
                    <th scope="col">{t("conversionRate")}</th>
                    <th scope="col">{t("cumulativeApplications")}</th>
                    <th scope="col">{t("cumulativeInterviews")}</th>
                    <th scope="col">{t("cumulativeJobOffers")}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...jobSearchStats].reverse().map(month => (
                    <tr key={month.month}>
                      <th scope="row">{monthLabel(month.month)}{month.applicationsAdded === null && <small> · {t("baseline")}</small>}</th>
                      {metrics.map(({ tone, added }) => (
                        <td data-tone={tone} data-positive={(month[added] ?? 0) > 0} key={tone}>{formatDelta(month[added])}</td>
                      ))}
                      <td>{month.conversionRate === null ? "—" : percentage.format(month.conversionRate / 100)}</td>
                      {metrics.map(({ tone, total }) => <td key={tone}>{formatCount(month[total])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
})
