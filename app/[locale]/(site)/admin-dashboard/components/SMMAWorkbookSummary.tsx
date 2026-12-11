"use client"

import { useState } from "react"
import { smmaRateCells, type SMMAWorkbookReport } from "@/interfaces/SMMAWorkbookReport"
import type { OutreachToolSentEmails } from "@/libs/outreachToolSentEmails"
import { useScopedI18n } from "@/locales/client"
import { buildSMMAMonths } from "../data/smmaStats"
import { useConversationsWarning } from "../hooks/useConversationsWarning"
import { useStatFormatters } from "../hooks/useStatFormatters"
import { SMMAMonthlyHistory } from "./SMMAMonthlyHistory"
import { SMMASentEmailsSection } from "./SMMASentEmailsSection"
import { SMMATrendCharts } from "./SMMATrendCharts"
import { SMMAYearlyTable } from "./SMMAYearlyTable"
import { StatSummary } from "./StatsUI"

export function SMMAWorkbookSummary({ report, sentEmails }: { report: SMMAWorkbookReport; sentEmails: OutreachToolSentEmails }) {
  const t = useScopedI18n("adminConsole")
  const { formatNumber, formatPercent } = useStatFormatters()
  const getConversationsWarning = useConversationsWarning()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const { totals, rates, annual } = report
  const monthly = report.monthly.map(monthlyReport => ({
    report: monthlyReport,
    months: buildSMMAMonths(monthlyReport, totals.calls, today),
  }))
  const months = monthly.find(({ report }) => !report.filtered)?.months ?? []
  const average = report.monthly.find(({ filtered }) => !filtered)?.average

  return (
    <>
      <SMMATrendCharts months={months} />
      <SMMASentEmailsSection sentEmails={sentEmails} />

      {average && (
        <StatSummary items={[
          { label: t("smmaReport.avgCalls"), value: formatNumber(average.calls) },
          { label: t("smmaReport.avgCallsPerDay"), value: formatNumber(average.callsPerDay) },
          { label: t("smmaReport.avgPickupRate"), value: formatPercent(average.pickupRate) },
          { label: t("smmaReport.avgAppointments"), value: formatNumber(average.appointments) },
        ]} />
      )}

      <h2 className="sr-only">{t("smmaReport.totals")}</h2>
      <StatSummary items={[
        // the 1st chart card holds this total already
        ...(months.length ? [] : [{ label: t("totalDials"), value: formatNumber(totals.calls) }]),
        { label: t("smmaReport.pickups"), value: formatNumber(totals.pickups) },
        { label: t("smmaReport.conversations"), value: formatNumber(totals.conversations), warning: getConversationsWarning(totals) },
        { label: t("smmaReport.salesCalls"), value: formatNumber(report.salesCalls) },
        { label: t("smmaReport.closed"), value: formatNumber(report.closed) },
        ...smmaRateCells.map(({ key }) => ({ label: t(`smmaReport.${key}`), value: formatPercent(rates[key]) })),
      ]} />

      {monthly.map(({ report, months }) => (
        <SMMAMonthlyHistory key={report.filtered ? "filtered" : "overall"} report={report} months={months} />
      ))}
      <SMMAYearlyTable annual={annual} totals={totals} />
    </>
  )
}
