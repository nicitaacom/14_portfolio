import { smmaMonthlyColumns, type SMMAMonthlyMetrics, type SMMAMonthlyReport } from "@/interfaces/SMMAWorkbookReport"
import type { TSMMAMonth } from "../types/TSMMAMonth"

// half a month against a full one would always be red, so these get no change until the month ends
const GROWING_COUNTS: readonly string[] = ["calls", "appointments"]

function buildChanges(metrics: SMMAMonthlyMetrics, previous: SMMAMonthlyMetrics | undefined, isInProgress: boolean) {
  return Object.fromEntries(smmaMonthlyColumns.map(({ key, percent }) => {
    const value = metrics[key]
    const before = previous?.[key] ?? null
    if (value === null || before === null || (isInProgress && GROWING_COUNTS.includes(key))) return [key, null]

    // rounded the way the table shows it, so a change of 0.04 is a gray 0, not a green one
    const scale = percent ? 1000 : 10
    return [key, Math.round((value - before) * scale) / scale]
  })) as SMMAMonthlyMetrics
}

/** @param today "yyyy-mm-dd" - months after it, and months without calls at the end of the report, are left out */
export function buildSMMAMonths(report: SMMAMonthlyReport, allCalls: number, today: string): TSMMAMonth[] {
  const currentMonth = today.slice(0, 7)
  const startedRows = report.rows
    .filter(({ month }) => month <= currentMonth)
    .sort((a, b) => a.month.localeCompare(b.month))
  const lastRow = startedRows.findLastIndex(({ metrics }) => (metrics.calls ?? 0) > 0)
  const rows = startedRows.slice(0, lastRow + 1).map(({ month, metrics }) => {
    const isInProgress = month === currentMonth
    // the workbook divides by all days of the month - a month in progress counts only its days so far
    const callsPerDay = isInProgress && metrics.calls !== null ? metrics.calls / Number(today.slice(8, 10)) : metrics.callsPerDay
    return { month, isInProgress, metrics: { ...metrics, callsPerDay } }
  })

  const reportCalls = rows.reduce((sum, { metrics }) => sum + (metrics.calls ?? 0), 0)
  let callsTotal = Math.max(0, allCalls - reportCalls)
  let appointmentsTotal = 0
  let finishedCalls = 0
  let finishedMonths = 0
  let runningAverage: number | null = null

  return rows.map(({ month, isInProgress, metrics }, index) => {
    callsTotal += metrics.calls ?? 0
    appointmentsTotal += metrics.appointments ?? 0

    let averageCalls: number | null = null
    let averageCallsChange: number | null = null
    if (!isInProgress) {
      finishedCalls += metrics.calls ?? 0
      finishedMonths += 1
      averageCalls = Math.round(finishedCalls / finishedMonths)
      averageCallsChange = runningAverage === null ? null : averageCalls - runningAverage
      runningAverage = averageCalls
    }

    return {
      month,
      isInProgress,
      metrics,
      changes: buildChanges(metrics, rows[index - 1]?.metrics, isInProgress),
      callsTotal,
      appointmentsTotal,
      averageCalls,
      averageCallsChange,
    }
  })
}
