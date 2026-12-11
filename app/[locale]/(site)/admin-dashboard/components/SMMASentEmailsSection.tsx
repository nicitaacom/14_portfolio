"use client"

import { FiMail } from "react-icons/fi"
import { useSearchParams } from "next/navigation"
import type { OutreachToolSentEmails } from "@/libs/outreachToolSentEmails"
import { useScopedI18n } from "@/locales/client"
import { useStatFormatters } from "../hooks/useStatFormatters"
import { adminUi } from "./AdminUI"
import { StatCardHeader, StatValue } from "./StatsUI"
import styles from "./StatsDashboard.module.css"

const sentEmailsMessage = {
  connect: "outreachToolConnectHint",
  login: "outreachToolLogin",
  unavailable: "sentEmailsUnavailable",
} as const

// sent + month_sent from outreach-tool statsJSON (user redis)
export function SMMASentEmailsSection({ sentEmails }: { sentEmails: OutreachToolSentEmails }) {
  const t = useScopedI18n("adminConsole")
  const { formatNumber, formatChange } = useStatFormatters()
  const outreachToolError = useSearchParams().get("outreachToolError")
  const canConnect = sentEmails.status === "connect" || sentEmails.status === "login"

  return (
    <section className={`${styles.chartCard} ${styles.statRow}`} data-tone="lime">
      <StatCardHeader icon={FiMail} label={t("sentEmails")}>
        {sentEmails.status === "ready" ? (
          <StatValue value={formatNumber(sentEmails.sent)} change={{ value: sentEmails.month_sent, label: t("sentEmailsThisMonth"), format: formatChange }} />
        ) : <p className={styles.snapshot}>{t(sentEmailsMessage[sentEmails.status])}</p>}
      </StatCardHeader>
      {canConnect && (
        <form method="post" action="/api/admin/smma/outreach-tool">
          <button type="submit" className={adminUi.button}>{t("outreachToolConnect")}</button>
        </form>
      )}
      {canConnect && outreachToolError && (
        <p className={`${adminUi.error} w-full`} role="alert">
          {t(outreachToolError === "login" ? "outreachToolLogin" : "outreachToolConnectionError")}
        </p>
      )}
    </section>
  )
}
