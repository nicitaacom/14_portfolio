import assert from "node:assert/strict"
import test from "node:test"
import { buildSMMAMonths } from "../app/[locale]/(site)/admin-dashboard/data/smmaStats.ts"

function row(month, calls, callsPerDay = null, appointments = 0, pickupRate = null) {
  return { month, metrics: { calls, callsPerDay, appointments, pickupRate, bookingRate: null, bookingRatePerCall: null } }
}

function report(...rows) {
  return { filtered: false, script: "", offer: "", rows, average: null }
}

test("a month shows its change against the month before, plus or minus", () => {
  const [january, february, march] = buildSMMAMonths(
    report(row("2026-01", 100, 3.2, 1, 0.5), row("2026-02", 300, 10.7, 2, 0.55), row("2026-03", 250, 8.1, 0, 0.4)),
    1000,
    "2026-04-02",
  )
  assert.equal(january.changes.calls, null)
  assert.deepEqual([february.changes.calls, march.changes.calls], [200, -50])
  assert.deepEqual([february.changes.callsPerDay, march.changes.callsPerDay], [7.5, -2.6])
  assert.deepEqual([february.changes.pickupRate, march.changes.pickupRate], [0.05, -0.15])
  assert.equal(march.changes.appointments, -2)
})

test("the running average goes up and down with the finished months", () => {
  const months = buildSMMAMonths(report(row("2026-01", 100), row("2026-02", 300), row("2026-03", 50)), 450, "2026-04-02")
  assert.deepEqual(months.map(({ averageCalls }) => averageCalls), [100, 200, 150])
  assert.deepEqual(months.map(({ averageCallsChange }) => averageCallsChange), [null, 100, -50])
})

test("the total chart ends on the workbook's total of all years", () => {
  const months = buildSMMAMonths(report(row("2026-01", 100), row("2026-02", 300)), 14658, "2026-03-05")
  assert.deepEqual(months.map(({ callsTotal }) => callsTotal), [14358, 14658])
})

test("a month in progress gets no red count, and its calls per day count only the days so far", () => {
  const [, december] = buildSMMAMonths(report(row("2026-11", 620, 20.7), row("2026-12", 110, 3.5)), 730, "2026-12-11")
  assert.equal(december.isInProgress, true)
  assert.equal(december.changes.calls, null)
  assert.equal(december.metrics.callsPerDay, 10)
  assert.equal(december.changes.callsPerDay, -10.7)
  assert.equal(december.averageCalls, null)
})

test("months that did not start yet, or hold no calls at the end, are left out", () => {
  const months = buildSMMAMonths(report(row("2026-10", 0), row("2026-11", 40), row("2026-12", 0), row("2027-01", 9)), 40, "2026-12-11")
  assert.deepEqual(months.map(({ month }) => month), ["2026-10", "2026-11"])
  assert.deepEqual(buildSMMAMonths(report(row("2026-01", null)), 14658, "2026-01-02"), [])
})
