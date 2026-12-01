export const smmaCallColumns = [
  { key: "calls", column: "B" },
  { key: "pickups", column: "C" },
  { key: "conversations", column: "D" },
  { key: "noAnswer", column: "G" },
  { key: "notInterested", column: "H" },
  { key: "interested", column: "I" },
  { key: "callBack", column: "J" },
  { key: "sendEmail", column: "K" },
  { key: "invalid", column: "L" },
  { key: "notQualified", column: "M" },
  { key: "doNotCall", column: "N" },
] as const

export const smmaMonthlyColumns = [
  { key: "pickupRate", column: "P", percent: true },
  { key: "bookingRatePerCall", column: "Q", percent: true },
  { key: "bookingRate", column: "R", percent: true },
  { key: "callsPerDay", column: "S", percent: false },
  { key: "calls", column: "T", percent: false },
  { key: "appointments", column: "U", percent: false },
] as const

export const smmaRateCells = [
  { key: "conversationRate", cell: "B386" },
  { key: "bookingRate", cell: "B387" },
  { key: "showUpRate", cell: "B388" },
  { key: "closingRate", cell: "B389" },
] as const

export type SMMACallCounts = Record<typeof smmaCallColumns[number]["key"], number | null>
export type SMMAMonthlyMetrics = Record<typeof smmaMonthlyColumns[number]["key"], number | null>

export interface SMMAMonthlyReport {
  filtered: boolean
  script: string
  offer: string
  rows: { month: string; metrics: SMMAMonthlyMetrics }[]
  average: SMMAMonthlyMetrics | null
}

export interface SMMAWorkbookReport {
  totals: SMMACallCounts & { calls: number }
  salesCalls: number | null
  closed: number | null
  rates: Record<typeof smmaRateCells[number]["key"], number | null>
  annual: { year: string; counts: SMMACallCounts }[]
  monthly: SMMAMonthlyReport[]
}
