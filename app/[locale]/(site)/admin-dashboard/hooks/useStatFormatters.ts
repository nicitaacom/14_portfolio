"use client"

import { useCurrentLocale } from "@/locales/client"

/** Numbers, percents and months of the "SMMA" tab in the visitor's language. A missing value is "—". */
export function useStatFormatters() {
  const locale = useCurrentLocale()
  const intlLocale = locale === "ua" ? "uk" : locale
  const number = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 })
  const percent = new Intl.NumberFormat(intlLocale, { style: "percent", maximumFractionDigits: 2 })
  const change = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1, signDisplay: "exceptZero" })
  const percentChange = new Intl.NumberFormat(intlLocale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" })
  const date = new Intl.DateTimeFormat(intlLocale, { month: "short", year: "numeric", timeZone: "UTC" })

  return {
    formatNumber: (value: number | null) => value === null ? "—" : number.format(value),
    formatPercent: (value: number | null) => value === null ? "—" : percent.format(value),
    formatChange: (value: number) => change.format(value),
    formatPercentChange: (value: number) => percentChange.format(value),
    formatMonth: (month: string) => date.format(new Date(`${month}-01T00:00:00Z`)),
  }
}
