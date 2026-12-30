import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { buildCodingHours, parseHoursFile } from "../app/[locale]/(site)/admin-dashboard/data/codingHoursStats.ts"
import { getPlanMonths, parseMonthlyPlan, PLAN_TEMPLATE } from "../app/[locale]/(site)/admin-dashboard/data/monthlyPlan.ts"

function hoursFile(month, htmlcss, next, supabase) {
  return `// ${month}-01 until ${month}-30

// a note
export const hours = {
  htmlcss: ${htmlcss},
  next: ${next},
  other: {
    supabase: ${supabase},
  },
}

export const applications = {
  "11.2026": {
    amount_applies: 9917, // Amount applies: 1863
  },
} as const
`
}

test("today's hours-and-applications.ts gives its month and every skill, and no applies", () => {
  const source = readFileSync(new URL("../app/data/hours-and-applications.ts", import.meta.url), "utf8")
  const { month, totals } = parseHoursFile(source)
  assert.match(month, /^\d{4}-\d{2}$/)
  assert.ok(totals.htmlcss > 0 && totals.next > 0 && totals.supabase > 0)
  assert.equal("amount_applies" in totals, false)
})

test("a file with no reporting month in its 1st line is left out", () => {
  assert.equal(parseHoursFile("export const hours = {\n  next: 1,\n}\n"), null)
  assert.deepEqual(buildCodingHours(["", "// 2026-13-01 until 2026-13-30\nexport const hours = {\n  next: 1,\n}\n"]), [])
})

test("coding hours are the skill with the most added hours, with the change against the month before", () => {
  const months = buildCodingHours([
    hoursFile("2026-11", 8190, 6621, 412),
    hoursFile("2026-10", 7920, 6351, 410),
    hoursFile("2026-09", 7570, 6001, 407),
  ])
  assert.deepEqual(months.map(({ month }) => month), ["2026-09", "2026-10", "2026-11"])
  assert.deepEqual(months.map(({ codingHours }) => codingHours), [null, 350, 270])
  assert.deepEqual(months.map(({ codingHoursChange }) => codingHoursChange), [null, null, -80])
  assert.deepEqual(months[2].added, { htmlcss: 270, next: 270, supabase: 2 })
})

test("a month with more commits counts once, with its newest commit", () => {
  const months = buildCodingHours([
    hoursFile("2026-10", 7920, 6351, 410),
    hoursFile("2026-10", 1, 1, 1),
    hoursFile("2026-09", 7570, 6001, 407),
  ])
  assert.equal(months.length, 2)
  assert.equal(months[1].codingHours, 350)
})

test("a gap between 2 months gives no hours for the month after it, a new year is no gap", () => {
  const gap = buildCodingHours([hoursFile("2026-11", 300, 1, 1), hoursFile("2026-09", 100, 1, 1)])
  assert.equal(gap[1].codingHours, null)
  const newYear = buildCodingHours([hoursFile("2027-01", 300, 1, 1), hoursFile("2026-12", 100, 1, 1)])
  assert.equal(newYear[1].codingHours, 200)
})

test("each goal stands on its own row next to its reality", () => {
  const { rows, notes } = parseMonthlyPlan(`Ожидание: 545 total -> 0-10 emails total + ~50 job applies + 1000 CC

Реальность: 133 total + 447 job applies + 1313 CC

Reverse engineer: 3d for 545 | 1d for 50 job applies | 3d for 1000CC (2w max)

Reverse engineer real: 1d for 545 | 2d for 447 job applies | 20d for 1000CC`)
  assert.equal(notes, "")
  assert.deepEqual(rows, [
    ["545 total -> 0-10 emails total", "133 total", "3d for 545", "1d for 545"],
    ["~50 job applies", "447 job applies", "1d for 50 job applies", "2d for 447 job applies"],
    ["1000 CC", "1313 CC", "3d for 1000CC (2w max)", "20d for 1000CC"],
  ])
})

test("a reality still empty shows as a gap, and a + inside a goal stays when | splits the line", () => {
  const { rows } = parseMonthlyPlan("Ожидание: 133 total -> 0 emails | 4000 CC | music + images\n\nРеальность: \n\nReverse engineer: 3d | 8d 500CC/day")
  assert.deepEqual(rows, [
    ["133 total -> 0 emails", null, "3d", null],
    ["4000 CC", null, "8d 500CC/day", null],
    ["music + images", null, null, null],
  ])
})

test("text without a label is a note, the empty template has no rows", () => {
  assert.deepEqual(parseMonthlyPlan("a hard month\nбыло круто"), { rows: [], notes: "a hard month\nбыло круто" })
  assert.deepEqual(parseMonthlyPlan(PLAN_TEMPLATE), { rows: [], notes: "" })
})

test("the months go from the next one back, each one once, over a new year too", () => {
  assert.deepEqual(getPlanMonths(["2026-11", "2026-06"], new Date(2026, 11, 30)), ["2027-01", "2026-12", "2026-11", "2026-06"])
  assert.deepEqual(getPlanMonths([], new Date(2027, 0, 1)), ["2027-02", "2027-01", "2026-12"])
})
