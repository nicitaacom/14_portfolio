"use client"

import { useCallback, useEffect, useState } from "react"

const STORAGE_KEY = "admin-dashboard-monthly-plans"

/** { "2026-11": "Ожидание: ..." } - the texts of the "Plan vs reality" tab, in localStorage of this browser. */
export function useMonthlyPlans() {
  const [plans, setPlans] = useState<Record<string, string>>({})

  useEffect(() => {
    try {
      setPlans(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"))
    } catch {
      // storage turned off, or a broken value - the tab starts empty
    }
  }, [])

  /** An empty text removes the month. false = the browser refused, so the text stays in the field. */
  const setPlan = useCallback(
    (month: string, text: string) => {
      const nextPlans = { ...plans }
      if (text.trim()) nextPlans[month] = text
      else delete nextPlans[month]

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPlans))
      } catch {
        return false
      }
      setPlans(nextPlans)
      return true
    },
    [plans],
  )

  return { plans, setPlan }
}
