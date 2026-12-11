import type { SMMAMonthlyMetrics } from "@/interfaces/SMMAWorkbookReport"

export interface TSMMAMonth {
  /** ISO year-month, e.g. "2026-06" */
  month: string
  /** Today is inside this month, so its counts still grow. */
  isInProgress: boolean
  metrics: SMMAMonthlyMetrics
  /** Against the month before. null for the first month, and for the counts of a month in progress. */
  changes: SMMAMonthlyMetrics
  /** Cold calls of all years until the end of this month. */
  callsTotal: number
  /** Appointments since the first month of the report. */
  appointmentsTotal: number
  /** Running mean of the calls of finished months. */
  averageCalls: number | null
  averageCallsChange: number | null
}
