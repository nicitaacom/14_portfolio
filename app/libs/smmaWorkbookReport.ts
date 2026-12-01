import ExcelJS from "exceljs"
import {
  smmaCallColumns,
  smmaMonthlyColumns,
  smmaRateCells,
  type SMMACallCounts,
  type SMMAMonthlyMetrics,
  type SMMAMonthlyReport,
  type SMMAWorkbookReport,
} from "@/interfaces/SMMAWorkbookReport"

const WORKSHEET_ID = 182130474
const TOTAL_ROW = 381

function isColdCallsWorksheet(sheet: ExcelJS.Worksheet) {
  return sheet.getCell("B1").text.trim().toLowerCase() === "cold calls"
    && sheet.getCell(`A${TOTAL_ROW}`).text.trim().toLowerCase() === "total"
}

function cellResult(cell: ExcelJS.Cell) {
  const value = cell.value
  return value && typeof value === "object" && "result" in value ? value.result : value
}

function readNumber(cell: ExcelJS.Cell, percent = false): number | null {
  const value = cellResult(cell)
  let number = value
  if (typeof value === "string") {
    const text = value.trim().replaceAll(",", "")
    if (!/^\d+(?:\.\d+)?%?$/.test(text)) return null
    number = percent && text.endsWith("%") ? Number(text.slice(0, -1)) / 100 : Number(text)
  }
  return typeof number === "number" && Number.isFinite(number) && number >= 0 ? number : null
}

function readCallCounts(sheet: ExcelJS.Worksheet, row: number): SMMACallCounts {
  return Object.fromEntries(smmaCallColumns.map(({ key, column }) => [
    key, readNumber(sheet.getCell(`${column}${row}`)),
  ])) as SMMACallCounts
}

function readMonth(cell: ExcelJS.Cell): string | null {
  const value = cellResult(cell)
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.toISOString().slice(0, 7)
  const match = /^(0?[1-9]|1[0-2])[./](\d{4})$/.exec(String(value ?? "").trim())
  return match ? `${match[2]}-${match[1].padStart(2, "0")}` : null
}

function readMonthlyMetrics(sheet: ExcelJS.Worksheet, row: number): SMMAMonthlyMetrics {
  return Object.fromEntries(smmaMonthlyColumns.map(({ key, column, percent }) => [
    key, readNumber(sheet.getCell(`${column}${row}`), percent),
  ])) as SMMAMonthlyMetrics
}

function readMonthlyReport(sheet: ExcelJS.Worksheet, firstRow: number, filtered = false): SMMAMonthlyReport {
  const rows = Array.from({ length: 12 }, (_, index) => {
    const row = firstRow + index
    const month = readMonth(sheet.getCell(`O${row}`))
    return month ? [{ month, metrics: readMonthlyMetrics(sheet, row) }] : []
  }).flat()
  const averageRow = firstRow + 12

  return {
    filtered,
    script: filtered ? sheet.getCell(`T${firstRow - 2}`).text.trim() : "",
    offer: filtered ? sheet.getCell(`U${firstRow - 2}`).text.trim() : "",
    rows,
    average: sheet.getCell(`O${averageRow}`).text.trim().toLowerCase() === "average"
      ? readMonthlyMetrics(sheet, averageRow)
      : null,
  }
}

export async function readSMMAWorkbookReport(buffer: ArrayBuffer): Promise<SMMAWorkbookReport | null> {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)

  const candidates = workbook.worksheets.filter(isColdCallsWorksheet)
  // Drive's tab ID can differ from the Excel worksheet ID.
  const sheet = candidates.find(candidate => candidate.name === "CC")
    ?? candidates.find(candidate => candidate.id === WORKSHEET_ID)
    ?? (candidates.length === 1 ? candidates[0] : undefined)
  if (!sheet) return null

  const totals = readCallCounts(sheet, TOTAL_ROW)
  const calls = totals.calls
  if (calls === null || !Number.isSafeInteger(calls)) return null

  return {
    totals: { ...totals, calls },
    salesCalls: readNumber(sheet.getCell("B382")),
    closed: readNumber(sheet.getCell("B383")),
    rates: Object.fromEntries(smmaRateCells.map(({ key, cell }) => [
      key, readNumber(sheet.getCell(cell), true),
    ])) as SMMAWorkbookReport["rates"],
    annual: Array.from({ length: TOTAL_ROW - 372 }, (_, index) => {
      const row = 372 + index
      const year = sheet.getCell(`A${row}`).text.trim()
      return /^\d{4}$/.test(year) ? [{ year, counts: readCallCounts(sheet, row) }] : []
    }).flat(),
    monthly: [readMonthlyReport(sheet, 373), readMonthlyReport(sheet, 393, true)].filter(report => report.rows.length > 0),
  }
}
