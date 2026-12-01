// DEPENDS ON outreach-tool app/api/accounts/stats/connect/route.ts (the jump, sends back ?token to ?redirect_uri)
// and app/api/accounts/stats/get-sent/route.ts (token -> sent counts)
export const OUTREACH_TOOL_CONNECT_PATH = "/api/accounts/stats/connect"
const SENT_STATS_PATH = "/api/accounts/stats/get-sent"

// `sent` = all-time sent, `month_sent` = sent this month - the names outreach-tool's statsJSON (user redis) uses
export type OutreachToolSentEmails =
  | { status: "ready"; sent: number; month_sent: number }
  | { status: "unconfigured" | "unavailable" | "connect" | "login" }

// the token opens the sent counts only - outreach-tool keeps the eprt
function tokenKey(adminId: string) {
  return `smma:outreach-tool:${adminId}`
}

export async function setOutreachToolToken(adminId: string, token: string) {
  const { redis } = await import("@/libs/redis")
  await redis.set(tokenKey(adminId), token)
}

export async function getOutreachToolSentEmails(adminId: string): Promise<OutreachToolSentEmails> {
  if (!process.env.OUTREACH_TOOL_URL) return { status: "unconfigured" }

  try {
    const { redis } = await import("@/libs/redis")
    const token = await redis.get<string>(tokenKey(adminId))
    if (!token) return { status: "connect" }

    const response = await fetch(new URL(SENT_STATS_PATH, process.env.OUTREACH_TOOL_URL), {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
    const body = await response.json().catch(() => null)
    // 401 = no eprt in outreach-tool, or Google refuses it -> "Please login to outreach-tool"
    if (response.status === 401) return { status: "login" }
    // 403 = the token does not match (PRT_ENCRYPTION_KEY changed) -> Connect outreach-tool again
    if (response.status === 403) return { status: "connect" }
    if (!response.ok) {
      console.error(`[outreachToolSentEmails] ${SENT_STATS_PATH} answered ${response.status}: ${body?.error}`)
      return { status: "unavailable" }
    }

    const { sent, month_sent } = body?.sentStats ?? {}
    if (typeof sent !== "number" || typeof month_sent !== "number") return { status: "unavailable" }
    return { status: "ready", sent, month_sent }
  } catch {
    return { status: "unavailable" }
  }
}
