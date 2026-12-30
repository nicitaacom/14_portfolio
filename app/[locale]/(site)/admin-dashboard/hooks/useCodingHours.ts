"use client"

import { useEffect, useState } from "react"
import { getCodingHoursAction } from "../actions/getCodingHoursAction"
import type { TCodingHoursMonth } from "../types/TCodingHoursMonth"

/** Coding hours per month from the commits of hours-and-applications.ts on GitHub. */
export function useCodingHours() {
  const [months, setMonths] = useState<TCodingHoursMonth[]>([])
  const [status, setStatus] = useState<"pending" | "ready" | "failed">("pending")

  useEffect(() => {
    let isOpen = true
    getCodingHoursAction()
      .catch(() => null)
      .then(getCodingHoursResp => {
        if (!isOpen) return
        setMonths(getCodingHoursResp ?? [])
        setStatus(getCodingHoursResp ? "ready" : "failed")
      })

    return () => {
      isOpen = false
    }
  }, [])

  return { months, status }
}
