import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"
import { getPublicOrigin } from "@/authCallbackRoute"
import { parseAdminUserIdArr } from "@/libs/adminAuth"
import { getGoogleTotalDials } from "@/libs/googleTotalDials"
import { getSMMAGoogleOAuthClient, isSMMAWorkbookOwner, setSMMAGoogleToken, SMMA_WORKBOOK_OWNER } from "@/libs/smmaGoogleDrive"
import supabaseServer from "@/libs/supabaseServer"
import { DEFAULT_LOCALE, type TLocale } from "@/locales/config"
import { isLocale, localizePath, NEXT_LOCALE_COOKIE_NAME } from "@/locales/helpers"

const CALLBACK_PATH = "/api/admin/smma/google"
const VERIFIER_COOKIE = "smma-google-pkce"
const STORAGE_KEY = "smma-google"
const VERIFIER_KEY = `${STORAGE_KEY}-code-verifier`

async function getOwner() {
  const { data: { user }, error } = await (await supabaseServer()).auth.getUser()
  const allowed = parseAdminUserIdArr(process.env.ADMIN_USER_ID_ARR)
  return !error && user && allowed.includes(user.id) && isSMMAWorkbookOwner(user) ? user : null
}

function createGoogleSignIn(initialVerifier: string | null = null) {
  let verifier = initialVerifier
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: {
      flowType: "pkce",
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: STORAGE_KEY,
      // Only carry the PKCE verifier across requests. The secondary login never replaces the portfolio session.
      storage: {
        getItem: key => key === VERIFIER_KEY ? verifier : null,
        setItem: (key, value) => { if (key === VERIFIER_KEY) verifier = value },
        removeItem: key => { if (key === VERIFIER_KEY) verifier = null },
      },
    },
  })

  return { auth: supabase.auth, getVerifier: () => verifier }
}

function getLocale(request: NextRequest) {
  const locale = request.cookies.get(NEXT_LOCALE_COOKIE_NAME)?.value
  return locale && isLocale(locale) ? locale : DEFAULT_LOCALE
}

function verifierCookieOptions(origin: string) {
  return { path: CALLBACK_PATH, httpOnly: true, secure: origin.startsWith("https:"), sameSite: "lax" as const }
}

function returnToSMMA(origin: string, locale: TLocale, error?: "connection" | "credentials") {
  const url = new URL(localizePath("/admin-dashboard", locale), origin)
  if (error) url.searchParams.set("driveError", error)
  const response = NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store" } })
  response.cookies.set(VERIFIER_COOKIE, "", { ...verifierCookieOptions(origin), maxAge: 0 })
  return response
}

export async function POST(request: NextRequest) {
  const origin = getPublicOrigin(request)
  if (request.headers.get("origin") !== origin) return new NextResponse(null, { status: 403 })

  const user = await getOwner()
  if (!user) return new NextResponse(null, { status: 403 })

  const locale = getLocale(request)
  const client = getSMMAGoogleOAuthClient()
  if (!client.clientId || !client.clientSecret) return returnToSMMA(origin, locale, "credentials")

  const { auth, getVerifier } = createGoogleSignIn()
  const { data, error } = await auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL(CALLBACK_PATH, origin).href,
      scopes: "https://www.googleapis.com/auth/drive.readonly",
      queryParams: { access_type: "offline", prompt: "select_account consent", login_hint: SMMA_WORKBOOK_OWNER },
      skipBrowserRedirect: true,
    },
  })

  const verifier = getVerifier()
  if (error || !data.url || !verifier) return returnToSMMA(origin, locale, "connection")

  const response = NextResponse.redirect(data.url, { status: 303, headers: { "Cache-Control": "no-store" } })
  response.cookies.set(VERIFIER_COOKIE, JSON.stringify({ userId: user.id, verifier }), {
    ...verifierCookieOptions(origin),
    maxAge: 600,
  })
  return response
}

export async function GET(request: NextRequest) {
  const origin = getPublicOrigin(request)
  const locale = getLocale(request)
  const code = request.nextUrl.searchParams.get("code")
  const cookie = request.cookies.get(VERIFIER_COOKIE)?.value

  try {
    const user = await getOwner()
    if (!user || !code || !cookie) return returnToSMMA(origin, locale, "connection")

    const pending = JSON.parse(cookie)
    if (pending?.userId !== user.id || typeof pending.verifier !== "string") {
      return returnToSMMA(origin, locale, "connection")
    }

    const { auth } = createGoogleSignIn(pending.verifier)
    const { data, error } = await auth.exchangeCodeForSession(code)
    const refreshToken = data.session?.provider_refresh_token
    if (error || data.user?.id !== user.id || !isSMMAWorkbookOwner(data.user) || !refreshToken) {
      return returnToSMMA(origin, locale, "connection")
    }

    const total = await getGoogleTotalDials({
      ...getSMMAGoogleOAuthClient(),
      refreshToken,
    })
    if (total.status !== "ready") {
      return returnToSMMA(origin, locale, total.status === "reconnect" || total.status === "unconfigured" ? "credentials" : "connection")
    }

    await setSMMAGoogleToken(user.id, refreshToken)
    return returnToSMMA(origin, locale)
  } catch {
    return returnToSMMA(origin, locale, "connection")
  }
}
