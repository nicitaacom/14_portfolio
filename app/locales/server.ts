import { cookies, headers } from "next/headers"
import { createI18nServer } from "next-international/server"
import { DEFAULT_LOCALE, localeLoaders } from "./config"
import { isLocale, NEXT_LOCALE_COOKIE_NAME } from "./helpers"

export const { getI18n, getScopedI18n, getStaticParams, getCurrentLocale } = createI18nServer(localeLoaders)

export async function resolveRequestLocale() {
  const locale = (await headers()).get("X-Next-Locale") ?? (await cookies()).get(NEXT_LOCALE_COOKIE_NAME)?.value
  return locale && isLocale(locale) ? locale : DEFAULT_LOCALE
}
