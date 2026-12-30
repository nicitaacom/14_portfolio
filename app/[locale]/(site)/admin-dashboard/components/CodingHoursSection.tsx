"use client"

import { FiClock, FiCode } from "react-icons/fi"
import { useScopedI18n } from "@/locales/client"
import { useStatFormatters } from "../hooks/useStatFormatters"
import type { TCodingHoursMonth } from "../types/TCodingHoursMonth"
import { StatTrendChart } from "./StatTrendChart"
import { StatCardHeader, StatChange, StatHeading, StatValue } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

const skills = [
  { key: "htmlcss", label: "HTML & CSS" },
  { key: "next", label: "Next.js" },
  { key: "typescript", label: "TypeScript" },
  { key: "supabase", label: "Supabase" },
  { key: "zustand", label: "Zustand" },
  { key: "devops", label: "DevOps" },
] as const

export function CodingHoursSection({ months }: { months: TCodingHoursMonth[] }) {
  const t = useScopedI18n("adminConsole")
  const { formatNumber, formatChange, formatMonth } = useStatFormatters()
  const previousMonth = t("smmaReport.previousMonthChange")
  const formatHours = (hours: number) => t("hoursValue", { hours: formatNumber(hours) })
  const points = months.flatMap(({ month, codingHours, codingHoursChange }) =>
    codingHours === null ? [] : { month, total: codingHours, added: codingHoursChange },
  )
  const latest = points.at(-1)
  if (!latest) return null

  return (
    <>
      <section className={styles.chartCard} data-tone="lime">
        <StatCardHeader icon={FiCode} label={`${t("codingHours")} · ${formatMonth(latest.month)}`}>
          <StatValue
            value={formatHours(latest.total)}
            change={{ value: latest.added, label: previousMonth, format: formatChange }}
          />
        </StatCardHeader>
        <StatTrendChart
          label={t("codingHours")}
          formatMonth={formatMonth}
          formatNumber={formatNumber}
          formatDelta={formatChange}
          monthlyChange={previousMonth}
          points={points}
        />
      </section>

      <section className={styles.history}>
        <h2>{t("jobSearchHistory")}</h2>
        <p className={styles.baselineDescription}>{t("codingHoursNote")}</p>
        <div className={styles.historyScroll} tabIndex={0} role="region" aria-label={t("codingHours")}>
          <table className={styles.historyTable}>
            <thead>
              <tr>
                <StatHeading label={t("month")} icon={FiClock} />
                <StatHeading label={t("codingHours")} icon={FiCode} tone="lime" />
                {skills.map(({ key, label }) => (
                  <th scope="col" key={key}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...months].reverse().map(({ month, totals, added, codingHours, codingHoursChange }) => (
                <tr key={month}>
                  <th scope="row">
                    {formatMonth(month)}
                    {codingHours === null && <small> · {t("baseline")}</small>}
                  </th>
                  <td className={styles.historyValue} data-label={t("codingHours")} data-tone="lime">
                    {codingHours === null ? "—" : formatHours(codingHours)}
                    <StatChange value={codingHoursChange} format={formatChange} label={previousMonth} />
                  </td>
                  {skills.map(({ key, label }) => (
                    <td className={styles.historyValue} key={key} data-label={label}>
                      {formatNumber(totals[key] ?? null)}
                      <StatChange value={added?.[key] ?? null} format={formatChange} label={t("monthlyChange")} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
