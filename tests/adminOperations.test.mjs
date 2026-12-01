import assert from "node:assert/strict"
import test from "node:test"
import ExcelJS from "exceljs"

import { buildJobSearchStats, jobSearchStats, jobSearchStatsError } from "../app/[locale]/(site)/admin-dashboard/data/jobSearchStats.ts"
import { getBookingTimestamp, splitBookingsByTime } from "../app/[locale]/(site)/admin-dashboard/utils/bookingTime.ts"
import { formatDate, formatDateTime } from "../app/[locale]/(site)/admin-dashboard/utils/adminFormatters.ts"
import { applications } from "../app/data/hours-and-applications.ts"
import { getGoogleTotalDials } from "../app/libs/googleTotalDials.ts"
import { getSMMATotalCalls, isSMMAWorkbookOwner, SMMA_WORKBOOK_OWNER } from "../app/libs/smmaGoogleDrive.ts"

const dialsCredentials = { clientId: "test-client", clientSecret: "test-secret", refreshToken: "test-refresh" }

test("SMMA requires a confirmed workbook owner with a matching Google identity", async t => {
  const owner = {
    id: "owner-id",
    email: SMMA_WORKBOOK_OWNER,
    email_confirmed_at: "2026-01-01T00:00:00Z",
    identities: [{ provider: "google", identity_data: { email: SMMA_WORKBOOK_OWNER, email_verified: true } }],
  }
  assert.equal(isSMMAWorkbookOwner(owner), true)
  assert.equal(isSMMAWorkbookOwner({ ...owner, email_confirmed_at: undefined }), false)
  assert.equal(isSMMAWorkbookOwner({ ...owner, identities: [{ provider: "github", identity_data: { email: SMMA_WORKBOOK_OWNER } }] }), false)
  const otherAdmin = { ...owner, email: "someone-else@example.test" }
  const fetchMock = t.mock.method(globalThis, "fetch")
  assert.deepEqual(await getSMMATotalCalls(otherAdmin), { status: "restricted" })
  assert.equal(fetchMock.mock.callCount(), 0)
})

test("expired Google authorization requests a reconnect before downloading the workbook", async t => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "invalid_grant" }, { status: 400 }),
  )

  assert.deepEqual(await getGoogleTotalDials(dialsCredentials), { status: "reconnect" })
  assert.equal(fetchMock.mock.callCount(), 1)
})

function addDialsSheet(workbook, name, value) {
  const sheet = workbook.addWorksheet(name)
  sheet.getCell("B1").value = "Cold calls"
  sheet.getCell("A381").value = "Total"
  sheet.getCell("B381").value = value
  return sheet
}

test("Google Drive uses OAuth to read the CC totals, rates and both monthly summaries", async t => {
  const workbook = new ExcelJS.Workbook()
  workbook.addWorksheet("Notes").getCell("B381").value = 999
  addDialsSheet(workbook, "2025", 999)
  const sheet = addDialsSheet(workbook, "CC", { formula: "SUM(B372:B380)", result: 14205 })
  const cells = {
    A372: 2024, B372: 2592, C372: 985, D372: 877, H372: 20,
    A373: 2025, B373: 9051, G373: 1835, I373: 73, K373: 1411, M373: 180,
    A374: 2026, B374: 2562, G374: 0,
    C381: 5647, D381: 5698, G381: 1835, H381: 81, I381: 73, J381: 234, K381: 1411, L381: 606, M381: 180,
    B382: 14, B386: 0.4011, B387: "1.42%", B388: 0.1728, B389: 0,
    O373: "01.2026", P373: "57.23%", Q373: 0, R373: 0, S373: 5, T373: 166, U373: 0,
    O374: new Date("2026-02-01T00:00:00Z"), T374: 762, U374: 2,
    O385: "Average", P385: 0.3837, T385: 213.5,
    T391: "inbox sample", U391: "v32 offer",
    O402: "10.2025", P402: 0.25, S402: 2, T402: 56, U402: 0,
    O405: "Average", S405: 1.57, T405: 47.33, U405: 0,
  }
  for (const [address, value] of Object.entries(cells)) sheet.getCell(address).value = value
  const bytes = await workbook.xlsx.writeBuffer()
  const fetchMock = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.cache, "no-store")
    if (url === "https://oauth2.googleapis.com/token") {
      assert.equal(init.method, "POST")
      assert.equal(init.body.get("grant_type"), "refresh_token")
      assert.equal(init.body.get("client_id"), "test-client")
      assert.equal(init.body.get("client_secret"), "test-secret")
      assert.equal(init.body.get("refresh_token"), "test-refresh")
      return Response.json({ access_token: "test-bearer" })
    }

    assert.equal(url, "https://www.googleapis.com/drive/v3/files/1-nD_XyUhW_NBWwY1qHyeC4IGoL5bu2ra?alt=media&supportsAllDrives=true")
    assert.equal(init.headers.Authorization, "Bearer test-bearer")
    return new Response(bytes)
  })

  const result = await getGoogleTotalDials(dialsCredentials)
  assert.equal(result.status, "ready")
  const report = result.report
  assert.equal(report.totals.calls, 14205)
  assert.equal(report.totals.pickups, 5647)
  assert.equal(report.totals.doNotCall, null)
  assert.equal(report.salesCalls, 14)
  assert.equal(report.closed, null)
  assert.deepEqual(
    Object.values(report.rates).map(rate => Math.round(rate * 10000)),
    [4011, 142, 1728, 0],
  )
  assert.deepEqual(report.annual.map(row => [row.year, row.counts.calls, row.counts.noAnswer]), [
    ["2024", 2592, null], ["2025", 9051, 1835], ["2026", 2562, 0],
  ])
  assert.deepEqual(report.monthly[0].rows.map(row => [row.month, row.metrics.calls, row.metrics.appointments]), [
    ["2026-01", 166, 0], ["2026-02", 762, 2],
  ])
  assert.equal(Math.round(report.monthly[0].rows[0].metrics.pickupRate * 10000), 5723)
  assert.equal(report.monthly[0].average.calls, 213.5)
  assert.equal(report.monthly[1].filtered, true)
  assert.equal(report.monthly[1].script, "inbox sample")
  assert.equal(report.monthly[1].offer, "v32 offer")
  assert.equal(report.monthly[1].rows[0].month, "2025-10")
  assert.equal(report.monthly[1].average.callsPerDay, 1.57)
  assert.equal(fetchMock.mock.callCount(), 2)
})

test("the dials reader handles missing credentials, denied access, and ambiguous worksheet matches", async t => {
  const workbook = new ExcelJS.Workbook()
  addDialsSheet(workbook, "2025", 500)
  addDialsSheet(workbook, "2026", 0)
  let bytes = await workbook.xlsx.writeBuffer()
  let canDownload = false
  const fetchMock = t.mock.method(globalThis, "fetch", async url => {
    if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "test-bearer" })
    return canDownload ? new Response(bytes) : new Response(null, { status: 403 })
  })

  assert.deepEqual(await getGoogleTotalDials({}), { status: "unconfigured" })
  assert.equal(fetchMock.mock.callCount(), 0)
  assert.deepEqual(await getGoogleTotalDials(dialsCredentials), { status: "unavailable" })
  canDownload = true
  assert.deepEqual(await getGoogleTotalDials(dialsCredentials), { status: "unavailable" })
  workbook.getWorksheet("2026").name = "CC"
  bytes = await workbook.xlsx.writeBuffer()
  const result = await getGoogleTotalDials(dialsCredentials)
  assert.equal(result.status, "ready")
  assert.equal(result.report.totals.calls, 0)
})

test("job-search source uses interviews and keeps the first cumulative snapshot out of monthly results", () => {
  assert.equal(jobSearchStatsError, null)
  const baseline = jobSearchStats[0]
  const [baselineYear, baselineMonth] = baseline.month.split("-")
  const baselineSource = applications[baselineMonth + "." + baselineYear]
  assert.equal(baseline.totalApplications, baselineSource.amount_applies)
  assert.equal(baseline.totalInterviews, baselineSource.interviews)
  assert.equal(jobSearchStats[0].applicationsAdded, null)
  assert.equal(jobSearchStats[0].interviewsAdded, null)
  assert.equal(jobSearchStats[0].conversionRate, null)
  for (const snapshot of jobSearchStats) {
    const [year, month] = snapshot.month.split("-")
    const source = applications[month + "." + year]
    assert.equal(snapshot.totalApplications, source.amount_applies)
    assert.equal(snapshot.totalInterviews, source.interviews)
    assert.ok(Number.isFinite(snapshot.totalInterviews))
  }
})

test("job-search snapshots sort chronologically and zero applications do not produce an infinite conversion rate", () => {
  const { data, error } = buildJobSearchStats({
    "02.2026": { amount_applies: 100, interviews: 2 },
    "01.2026": { amount_applies: 100, interviews: 1 },
    "03.2026": { amount_applies: 150, interviews: 3 },
  })
  assert.equal(error, null)
  assert.deepEqual(data.map(month => month.month), ["2026-01", "2026-02", "2026-03"])
  assert.equal(data[1].applicationsAdded, 0)
  assert.equal(data[1].interviewsAdded, 1)
  assert.equal(data[1].conversionRate, null)
  assert.equal(data[2].conversionRate, 2)
})

test("job-search gaps are not presented as single-month growth, including across year boundaries", () => {
  const { data, error } = buildJobSearchStats({
    "11.2025": { amount_applies: 100, interviews: 1 },
    "01.2026": { amount_applies: 300, interviews: 3 },
    "02.2026": { amount_applies: 350, interviews: 4 },
  })
  assert.equal(error, null)
  assert.equal(data[1].totalApplications, 300)
  assert.equal(data[1].applicationsAdded, null)
  assert.equal(data[1].conversionRate, null)
  assert.equal(data[2].applicationsAdded, 50)
  assert.equal(data[2].interviewsAdded, 1)
})

test("offer deltas require offer totals in consecutive months and preserve measured zeros", () => {
  const { data, error } = buildJobSearchStats({
    "01.2026": { amount_applies: 100, interviews: 1 },
    "02.2026": { amount_applies: 110, interviews: 1, job_offers: 0 },
    "03.2026": { amount_applies: 120, interviews: 1, job_offers: 0 },
    "05.2026": { amount_applies: 160, interviews: 3, job_offers: 2 },
    "06.2026": { amount_applies: 170, interviews: 4, job_offers: 3 },
  })

  assert.equal(error, null)
  assert.deepEqual(data.map(month => month.totalJobOffers), [null, 0, 0, 2, 3])
  assert.deepEqual(data.map(month => month.jobOffersAdded), [null, null, 0, null, 1])
})

test("the running applications average includes measured zeros and skips gaps", () => {
  const { data, error } = buildJobSearchStats({
    "01.2026": { amount_applies: 100, interviews: 1 },
    "02.2026": { amount_applies: 200, interviews: 1 },
    "03.2026": { amount_applies: 200, interviews: 1 },
    "05.2026": { amount_applies: 500, interviews: 2 },
    "06.2026": { amount_applies: 600, interviews: 2 },
  })

  assert.equal(error, null)
  assert.deepEqual(data.map(month => month.averageApplications), [null, 100, 50, 50, 200 / 3])
  assert.deepEqual(data.map(month => month.averageApplicationsChange), [null, null, -50, null, 200 / 3 - 50])
})

test("job-search invalid months, missing interviews, nonfinite values, and decreasing totals return an error", () => {
  const invalidSources = [
    { "13.2026": { amount_applies: 100, interviews: 1 } },
    { "01.2026": { amount_applies: 100, appointments: 1 } },
    { "01.2026": { amount_applies: Number.NaN, interviews: 1 } },
    { "01.2026": { amount_applies: 100, interviews: -1 } },
    { "01.2026": { amount_applies: 100, interviews: 1, job_offers: -1 } },
    { "01.2026": { amount_applies: 100, interviews: 2 }, "02.2026": { amount_applies: 99, interviews: 3 } },
    { "01.2026": { amount_applies: 100, interviews: 2 }, "02.2026": { amount_applies: 110, interviews: 1 } },
    { "01.2026": { amount_applies: 100, interviews: 2, job_offers: 1 }, "03.2026": { amount_applies: 110, interviews: 2, job_offers: 0 } },
  ]
  for (const source of invalidSources) {
    const result = buildJobSearchStats(source)
    assert.ok(result.error)
    assert.deepEqual(result.data, [])
  }
  assert.deepEqual(buildJobSearchStats({}), { data: [], error: null })
})

function booking(id, date, time) {
  return { id, booking_date: date, booking_time_MSK: time, channel: "google-meets", created_at: "2026-01-01T00:00:00Z" }
}

test("booking grouping uses Moscow time in every browser timezone and sorts upcoming/past correctly", () => {
  const originalTimezone = process.env.TZ
  const bookings = [
    booking("future-later", "2026-09-15", "18:00:00"),
    booking("past-older", "2026-09-14", "23:00:00"),
    booking("boundary", "2026-09-15", "15:00:00"),
    booking("past-recent", "2026-09-15", "14:59:59"),
  ]
  try {
    for (const timezone of ["UTC", "Europe/Berlin", "America/Los_Angeles", "Asia/Tokyo"]) {
      process.env.TZ = timezone
      assert.equal(getBookingTimestamp(bookings[2]), Date.parse("2026-09-15T12:00:00Z"))
      const split = splitBookingsByTime(bookings, Date.parse("2026-09-15T12:00:00Z"))
      assert.deepEqual(split.upcomingBookings.map(item => item.id), ["boundary", "future-later"])
      assert.deepEqual(split.pastBookings.map(item => item.id), ["past-recent", "past-older"])
      assert.equal(formatDate("2026-09-15"), "15 Sept 2026")
    }
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ
    else process.env.TZ = originalTimezone
  }
  assert.equal(bookings[0].id, "future-later", "grouping must not reorder server props")
})

test("Moscow midnight and DST transition days retain the fixed UTC+03:00 offset", () => {
  assert.equal(getBookingTimestamp(booking("midnight", "2026-09-15", "00:30")), Date.parse("2026-09-14T21:30:00Z"))
  assert.equal(getBookingTimestamp(booking("dst", "2026-03-29", "04:00:00")), Date.parse("2026-03-29T01:00:00Z"))
  assert.match(formatDateTime("2026-09-15T12:00:00Z"), /UTC/)
  assert.equal(formatDateTime(null, "No runs"), "No runs")
  assert.equal(formatDateTime("invalid", "No runs"), "No runs")
})
