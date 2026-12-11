import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { applications } from "@/data/hours-and-applications"
import { parseAdminUserIdArr } from "@/libs/adminAuth"
import { getOutreachToolSentEmails } from "@/libs/outreachToolSentEmails"
import { getAdminTotalCalls } from "@/libs/smmaGoogleDrive"

// read-only outreach totals for Nikita's own scripts (Claude Code's monthly ritual reads it) - no session, only the
// bearer token he generated himself and keeps in OUTREACH_STATS_API_TOKEN. Totals only, never a row
function isStatsTokenFn(authorization: string | null) {
  const expectedToken = process.env.OUTREACH_STATS_API_TOKEN
  const givenToken = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : ""
  if (!expectedToken || !givenToken) return false

  const expectedBuffer = Buffer.from(expectedToken)
  const givenBuffer = Buffer.from(givenToken)
  return expectedBuffer.length === givenBuffer.length && timingSafeEqual(expectedBuffer, givenBuffer)
}

// the admin whose Google Drive / outreach-tool is connected - the 1st admin id that is not "connect"
async function readFirstConnectedFn<TResp extends { status: string }>(
  adminIds: string[],
  readFn: (adminId: string) => Promise<TResp>,
): Promise<TResp | { status: "connect" }> {
  for (const adminId of adminIds) {
    const readFnResp = await readFn(adminId)
    if (readFnResp.status !== "connect") return readFnResp
  }
  return { status: "connect" }
}

// the newest "MM.YYYY" month of app/data/hours-and-applications.ts - he updates it once a month
function latestApplicationsMonthFn() {
  const months = Object.keys(applications).sort((leftMonth, rightMonth) => {
    const [leftMm, leftYyyy] = leftMonth.split(".")
    const [rightMm, rightYyyy] = rightMonth.split(".")
    return `${rightYyyy}-${rightMm}`.localeCompare(`${leftYyyy}-${leftMm}`)
  })
  const month = months[0]
  return month ? { month, ...applications[month as keyof typeof applications] } : null
}

export async function GET(request: Request) {
  if (!isStatsTokenFn(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } })
  }

  const adminIds = parseAdminUserIdArr(process.env.ADMIN_USER_ID_ARR)
  const [totalCalls, sentEmails] = await Promise.all([
    readFirstConnectedFn(adminIds, getAdminTotalCalls),
    readFirstConnectedFn(adminIds, getOutreachToolSentEmails),
  ])

  return NextResponse.json(
    {
      dials:
        totalCalls.status === "ready"
          ? {
              status: "ready",
              totals: totalCalls.report.totals,
              salesCalls: totalCalls.report.salesCalls,
              closed: totalCalls.report.closed,
            }
          : { status: totalCalls.status },
      sentEmails,
      applications: latestApplicationsMonthFn(),
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}
