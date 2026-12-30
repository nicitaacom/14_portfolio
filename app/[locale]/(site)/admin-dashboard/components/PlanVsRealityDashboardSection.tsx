"use client"

import { useScopedI18n } from "@/locales/client"
import { useCodingHours } from "../hooks/useCodingHours"
import { adminUi } from "./AdminUI"
import { CodingHoursSection } from "./CodingHoursSection"
import { MonthlyPlanSection } from "./MonthlyPlanSection"
import styles from "./StatsDashboard.module.css"

export function PlanVsRealityDashboardSection() {
  const t = useScopedI18n("adminConsole")
  const { months, status } = useCodingHours()

  return (
    <div className={styles.dashboard}>
      <h1 className="sr-only">{t("planVsReality")}</h1>
      <MonthlyPlanSection hoursMonths={months} />
      {status === "pending" && (
        <div className={`${adminUi.skeleton} min-h-[260px]`} role="status" aria-label={t("refreshing")} />
      )}
      {status === "failed" && (
        <p className={adminUi.error} role="alert">
          {t("codingHoursUnavailable")}
        </p>
      )}
      <CodingHoursSection months={months} />
    </div>
  )
}
