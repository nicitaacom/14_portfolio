import type { SMMAWorkbookReport } from "@/interfaces/SMMAWorkbookReport"
import { readSMMAWorkbookReport } from "@/libs/smmaWorkbookReport"

const WORKBOOK_ID = "1-nD_XyUhW_NBWwY1qHyeC4IGoL5bu2ra"

export type GoogleTotalDials =
  | { status: "ready"; report: SMMAWorkbookReport }
  | { status: "unconfigured" | "unavailable" | "reconnect" }

type GoogleDialsConfig = {
  clientId?: string
  clientSecret?: string
  refreshToken?: string
}

export async function getGoogleTotalDials({ clientId, clientSecret, refreshToken }: GoogleDialsConfig): Promise<GoogleTotalDials> {
  if (!clientId || !clientSecret || !refreshToken) return { status: "unconfigured" }

  try {
    const request = { cache: "no-store", signal: AbortSignal.timeout(6000) } as const
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      ...request,
      method: "POST",
      redirect: "error",
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    })
    if (!tokenResponse.ok) {
      const error = await tokenResponse.json().catch(() => null)
      return { status: error?.error === "invalid_grant" ? "reconnect" : "unavailable" }
    }

    const token = await tokenResponse.json()
    if (typeof token?.access_token !== "string" || !token.access_token) return { status: "unavailable" }

    const workbookResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${WORKBOOK_ID}?alt=media&supportsAllDrives=true`, {
      ...request,
      headers: { Authorization: `Bearer ${token.access_token}` },
    })
    if (!workbookResponse.ok) return { status: "unavailable" }

    const report = await readSMMAWorkbookReport(await workbookResponse.arrayBuffer())
    return report ? { status: "ready", report } : { status: "unavailable" }
  } catch {
    return { status: "unavailable" }
  }
}
