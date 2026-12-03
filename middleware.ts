import { Database } from "@/interfaces/types_db"
import { createI18nMiddleware } from "next-international/middleware"
import { isJobQuestionPath, JOB_QUESTION_LANGUAGE_PARAM } from "@/consts/JOB_QUESTION_PATHS"
import { consumeRateLimit, getRateLimitHeaders, getRequestIp } from "@/libs/rateLimitServer"
import { DEFAULT_LOCALE, LOCALES, TLocale } from "@/locales/config"
import { isLocale, NEXT_LOCALE_COOKIE_NAME, stripLocalePrefix } from "@/locales/helpers"
import { createMiddlewareClient } from "@supabase/auth-helpers-nextjs"
import { NextResponse } from "next/server"

import type { NextRequest } from "next/server"

const I18nMiddleware = createI18nMiddleware({
  locales: [...LOCALES] as TLocale[],
  defaultLocale: DEFAULT_LOCALE,
  urlMappingStrategy: "rewriteDefault",
  resolveLocaleFromRequest: () => DEFAULT_LOCALE,
})

function respondWithLocale(req: NextRequest, locale: TLocale, pathname = req.nextUrl.pathname) {
  const headers = new Headers(req.headers)
  headers.set("X-Next-Locale", locale)
  const request = { headers }
  const url = req.nextUrl.clone()
  url.pathname = pathname
  const response = pathname === req.nextUrl.pathname ? NextResponse.next({ request }) : NextResponse.rewrite(url, { request })
  response.headers.set("X-Next-Locale", locale)
  if (req.cookies.get(NEXT_LOCALE_COOKIE_NAME)?.value !== locale) {
    response.cookies.set(NEXT_LOCALE_COOKIE_NAME, locale, { path: "/", sameSite: "lax" })
  }
  return response
}

export async function middleware(req: NextRequest) {
  const questionnairePath = stripLocalePrefix(req.nextUrl.pathname)
  const requestedLocale = req.nextUrl.searchParams.get(JOB_QUESTION_LANGUAGE_PARAM)
  if (requestedLocale && isLocale(requestedLocale) && isJobQuestionPath(questionnairePath)) {
    return respondWithLocale(req, requestedLocale, `/${requestedLocale}${questionnairePath}`)
  }

  const pathnameLocale = req.nextUrl.pathname.split("/")[1]
  if (isLocale(pathnameLocale) && pathnameLocale !== DEFAULT_LOCALE) {
    return respondWithLocale(req, pathnameLocale)
  }

  const i18nResult = I18nMiddleware(req)
  if (i18nResult instanceof Response) return i18nResult

  if (req.method === "GET" || req.method === "HEAD") {
    const ip = getRequestIp(req.headers)
    const rateLimitResult = await consumeRateLimit({
      limiterName: "pageRequest",
      ip,
    })

    if (!rateLimitResult.success) {
      return new NextResponse("Too many requests. Please try again later.", {
        status: 429,
        headers: getRateLimitHeaders(rateLimitResult),
      })
    }
  }

  const res = NextResponse.next()
  const supabase = createMiddlewareClient<Database>(
    { req, res },
    {
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
  )
  await supabase.auth.getSession()
  return res
}

export const config = {
  matcher: [
    {
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|WEB.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|wav|ogg|m4a)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
