import { randomBytes } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { getPublicOrigin } from "@/authCallbackRoute"
import { parseAdminUserIdArr } from "@/libs/adminAuth"
import { OUTREACH_TOOL_CONNECT_PATH, setOutreachToolToken } from "@/libs/outreachToolSentEmails"
import supabaseServer from "@/libs/supabaseServer"
import { DEFAULT_LOCALE } from "@/locales/config"
import { isLocale, localizePath, NEXT_LOCALE_COOKIE_NAME } from "@/locales/helpers"

// DEPENDS ON outreach-tool app/api/accounts/stats/connect/route.ts - it sends the tab back to ?redirect_uri (this path)
const CALLBACK_PATH = "/api/admin/smma/outreach-tool"
const STATE_COOKIE = "smma-outreach-tool-state"

async function getAdmin() {
  const { data: { user }, error } = await (await supabaseServer()).auth.getUser()
  return !error && user && parseAdminUserIdArr(process.env.ADMIN_USER_ID_ARR).includes(user.id) ? user : null
}

function stateCookieOptions(origin: string) {
  return { path: CALLBACK_PATH, httpOnly: true, secure: origin.startsWith("https:"), sameSite: "lax" as const }
}

function returnToSMMA(request: NextRequest, origin: string, error?: "login" | "connection") {
  const cookieLocale = request.cookies.get(NEXT_LOCALE_COOKIE_NAME)?.value
  const url = new URL(localizePath("/admin-dashboard", cookieLocale && isLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE), origin)
  if (error) url.searchParams.set("outreachToolError", error)
  const response = NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store" } })
  response.cookies.set(STATE_COOKIE, "", { ...stateCookieOptions(origin), maxAge: 0 })
  return response
}

// "Connect outreach-tool" button -> the tab jumps to outreach-tool itself, so the browser sends its eprt cookie there
export async function POST(request: NextRequest) {
  const origin = getPublicOrigin(request)
  if (request.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 })

  const getAdminResp = await getAdmin()
  if (!getAdminResp) return new NextResponse(null, { status: 403 })
  if (!process.env.OUTREACH_TOOL_URL) return returnToSMMA(request, origin, "connection")

  const state = randomBytes(16).toString("hex")
  const url = new URL(OUTREACH_TOOL_CONNECT_PATH, process.env.OUTREACH_TOOL_URL)
  url.searchParams.set("redirect_uri", new URL(CALLBACK_PATH, origin).href)
  url.searchParams.set("state", state)
  const response = NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store" } })
  response.cookies.set(STATE_COOKIE, JSON.stringify({ adminId: getAdminResp.id, state }), { ...stateCookieOptions(origin), maxAge: 600 })
  return response
}

// outreach-tool sends the tab back here: ?token (its eprt cookie was there) or ?error=login (no eprt / not logged in)
export async function GET(request: NextRequest) {
  const origin = getPublicOrigin(request)

  try {
    const getAdminResp = await getAdmin()
    const pending = JSON.parse(request.cookies.get(STATE_COOKIE)?.value ?? "null")
    const state = request.nextUrl.searchParams.get("state")
    if (!getAdminResp || pending?.adminId !== getAdminResp.id || !state || pending.state !== state) {
      return returnToSMMA(request, origin, "connection")
    }
    if (request.nextUrl.searchParams.get("error") === "login") return returnToSMMA(request, origin, "login")

    const token = request.nextUrl.searchParams.get("token")
    if (!token) return returnToSMMA(request, origin, "connection")
    await setOutreachToolToken(getAdminResp.id, token)
    return returnToSMMA(request, origin)
  } catch {
    return returnToSMMA(request, origin, "connection")
  }
}
