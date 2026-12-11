"use client"

import { FiCalendar, FiPhoneCall, FiTrendingUp } from "react-icons/fi"
import { useScopedI18n } from "@/locales/client"
import { useStatFormatters } from "../hooks/useStatFormatters"
import type { TSMMAMonth } from "../types/TSMMAMonth"
import { StatTrendChart } from "./StatTrendChart"
import { StatCardHeader, StatValue } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

export function SMMATrendCharts({ months }: { months: TSMMAMonth[] }) {
  const t = useScopedI18n("adminConsole")
  const { formatNumber, formatChange, formatMonth } = useStatFormatters()
  const latest = months.at(-1)
  if (!latest) return null

  const trends = [
    {
      tone: "lime",
      icon: FiPhoneCall,
      label: t("smmaReport.calls"),
      changeLabel: t("monthlyChange"),
      points: months.map(({ month, callsTotal, metrics }) => ({ month, total: callsTotal, added: metrics.calls })),
    },
    {
      tone: "cyan",
      icon: FiTrendingUp,
      label: t("smmaReport.callsPerDay"),
      changeLabel: t("smmaReport.previousMonthChange"),
      points: months.map(({ month, metrics, changes }) => ({ month, total: metrics.callsPerDay ?? 0, added: changes.callsPerDay })),
    },
    {
      tone: "purple",
      icon: FiCalendar,
      label: `${t("smmaReport.appointments")} ${latest.month.slice(0, 4)}`,
      changeLabel: t("monthlyChange"),
      points: months.map(({ month, appointmentsTotal, metrics }) => ({ month, total: appointmentsTotal, added: metrics.appointments })),
    },
  ] as const

  return (
    <div className={styles.charts}>
      {trends.map(({ tone, icon, label, changeLabel, points }) => {
        const last = points[points.length - 1]

        return (
          <section className={styles.chartCard} data-tone={tone} key={tone}>
            <StatCardHeader icon={icon} label={label}>
              <StatValue value={formatNumber(last.total)} change={{ value: last.added, label: changeLabel, format: formatChange }} />
            </StatCardHeader>
            <StatTrendChart
              label={label}
              points={points}
              monthlyChange={changeLabel}
              formatMonth={formatMonth}
              formatNumber={formatNumber}
              formatDelta={formatChange}
            />
          </section>
        )
      })}
    </div>
  )
}
