"use client"

import { FiPhone } from "react-icons/fi"
import { useSearchParams } from "next/navigation"
import type { SMMATotalCalls } from "@/libs/smmaGoogleDrive"
import type { OutreachToolSentEmails } from "@/libs/outreachToolSentEmails"
import { useScopedI18n } from "@/locales/client"
import { adminUi } from "./AdminUI"
import { SMMASentEmailsSection } from "./SMMASentEmailsSection"
import { SMMAWorkbookSummary } from "./SMMAWorkbookSummary"
import { StatCardHeader } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

const statusMessage = {
  connect: "smmaDriveConnectHint",
  reconnect: "smmaDriveExpired",
  restricted: "smmaDriveOwnerRequired",
  unavailable: "totalDialsUnavailable",
  unconfigured: "totalDialsSetupRequired",
} as const

export function SMMADashboardSection({ totalDials, sentEmails }: { totalDials: SMMATotalCalls; sentEmails: OutreachToolSentEmails }) {
  const t = useScopedI18n("adminConsole")
  const driveError = useSearchParams().get("driveError")
  const canConnect = totalDials.status !== "restricted" && totalDials.status !== "unconfigured"
  const connectButton = canConnect && (
    <form method="post" action="/api/admin/smma/google">
      <button type="submit" className={adminUi.button}>{t("smmaDriveConnect")}</button>
    </form>
  )

  return (
    <div className={styles.dashboard}>
      <h1 className="sr-only">{t("smma")}</h1>
      {totalDials.status === "ready" ? (
        <>
          <SMMAWorkbookSummary report={totalDials.report} sentEmails={sentEmails} />
          {connectButton}
        </>
      ) : (
        <>
          <section className={`${styles.chartCard} ${styles.statRow}`} data-tone="lime">
            <StatCardHeader icon={FiPhone} label={t("totalDials")}>
              <p className={styles.snapshot}>{t(statusMessage[totalDials.status])}</p>
            </StatCardHeader>
            {connectButton}
          </section>
          <SMMASentEmailsSection sentEmails={sentEmails} />
        </>
      )}
      {canConnect && driveError && (
        <p className={adminUi.error} role="alert">
          {t(driveError === "credentials" ? "smmaDriveCredentialsMismatch" : "smmaDriveConnectionError")}
        </p>
      )}
    </div>
  )
}
