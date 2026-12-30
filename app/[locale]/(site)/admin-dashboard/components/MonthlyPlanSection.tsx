"use client"

import { useState } from "react"
import { FiCheckCircle, FiClock, FiEdit2, FiFlag, FiRotateCcw } from "react-icons/fi"
import { useScopedI18n } from "@/locales/client"
import { getPlanMonths, parseMonthlyPlan, PLAN_LABELS, PLAN_TEMPLATE } from "../data/monthlyPlan"
import { useMonthlyPlans } from "../hooks/useMonthlyPlans"
import { useStatFormatters } from "../hooks/useStatFormatters"
import type { TCodingHoursMonth } from "../types/TCodingHoursMonth"
import { adminUi } from "./AdminUI"
import { StatChange, StatHeading } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

const planHeadings = {
  "Ожидание": { icon: FiFlag, tone: "cyan" },
  "Реальность": { icon: FiCheckCircle, tone: "lime" },
  "Reverse engineer": { icon: FiRotateCcw, tone: "cyan" },
  "Reverse engineer real": { icon: FiClock, tone: "lime" },
} as const

export function MonthlyPlanSection({ hoursMonths }: { hoursMonths: TCodingHoursMonth[] }) {
  const t = useScopedI18n("adminConsole")
  const { formatNumber, formatChange, formatMonth } = useStatFormatters()
  const { plans, setPlan } = useMonthlyPlans()
  const months = getPlanMonths([...Object.keys(plans), ...hoursMonths.map(({ month }) => month)], new Date())
  // the 1st one is next month
  const [month, setMonth] = useState(months[1])
  const [draft, setDraft] = useState<string | null>(null)
  const [isRefused, setIsRefused] = useState(false)
  const { rows, notes } = parseMonthlyPlan(plans[month] ?? "")
  const hours = hoursMonths.find(hoursMonth => hoursMonth.month === month)

  function closeDraft() {
    setDraft(null)
    setIsRefused(false)
  }

  function confirmDraft() {
    const text = draft?.trim() === PLAN_TEMPLATE.trim() ? "" : (draft ?? "")
    if (setPlan(month, text)) closeDraft()
    else setIsRefused(true)
  }

  return (
    <section className={styles.history}>
      <header className={styles.historyHeader}>
        <div className={styles.historyTitle}>
          <h2>{t("planVsReality")}</h2>
          <select
            className={`${adminUi.input} themed-select !w-[150px]`}
            aria-label={t("month")}
            value={month}
            disabled={draft !== null}
            onChange={event => setMonth(event.target.value)}>
            {months.map(option => (
              <option key={option} value={option}>
                {formatMonth(option)}
              </option>
            ))}
          </select>
          {hours && hours.codingHours !== null && (
            <span className={styles.snapshot}>
              {t("codingHours")}: {t("hoursValue", { hours: formatNumber(hours.codingHours) })}
              <StatChange
                value={hours.codingHoursChange}
                format={formatChange}
                label={t("smmaReport.previousMonthChange")}
              />
            </span>
          )}
        </div>
        {draft === null && (
          <button type="button" className={adminUi.button} onClick={() => setDraft(plans[month] ?? PLAN_TEMPLATE)}>
            <FiEdit2 aria-hidden="true" />
            {t("editPlan")}
          </button>
        )}
      </header>

      {draft !== null ? (
        <div className={`${adminUi.stack} mt-sm`}>
          <textarea
            className={`${adminUi.input} ${styles.planField}`}
            aria-label={t("planVsReality")}
            value={draft}
            rows={12}
            autoFocus
            onChange={event => setDraft(event.target.value)}
          />
          <p className={styles.snapshot}>{t("planHint")}</p>
          {isRefused && (
            <p className={adminUi.error} role="alert">
              {t("actionFailed")}
            </p>
          )}
          <div className="flex flex-wrap gap-xs">
            <button type="button" className={adminUi.button} onClick={confirmDraft}>
              {t("saveBooking")}
            </button>
            <button type="button" className={adminUi.button} onClick={closeDraft}>
              {t("cancelEditing")}
            </button>
          </div>
        </div>
      ) : (
        <>
          {notes && <p className={styles.planNotes}>{notes}</p>}
          {rows.length > 0 && (
            <div className={styles.historyScroll} tabIndex={0} role="region" aria-label={t("planVsReality")}>
              <table className={`${styles.historyTable} ${styles.planTable}`}>
                <thead>
                  <tr>
                    {PLAN_LABELS.map(label => (
                      <StatHeading key={label} label={label} {...planHeadings[label]} />
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index}>
                      {row.map((item, column) => (
                        <td key={PLAN_LABELS[column]} data-label={PLAN_LABELS[column]}>
                          {item ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!notes && !rows.length && <p className={adminUi.empty}>{t("emptyPlan", { date: formatMonth(month) })}</p>}
        </>
      )}
    </section>
  )
}
