"use client"

import { FiPhone } from "react-icons/fi"
import { useSearchParams } from "next/navigation"
import type { SMMATotalCalls } from "@/libs/smmaGoogleDrive"
import type { OutreachToolSentEmails } from "@/libs/outreachToolSentEmails"
import { useCurrentLocale, useScopedI18n } from "@/locales/client"
import { adminUi, PanelRelief } from "./AdminUI"
import { SMMAWorkbookSummary } from "./SMMAWorkbookSummary"
import styles from "./SMMAWorkbookSummary.module.css"

const statusMessage = {
  connect: "smmaDriveConnectHint",
  reconnect: "smmaDriveExpired",
  restricted: "smmaDriveOwnerRequired",
  unavailable: "totalDialsUnavailable",
  unconfigured: "totalDialsSetupRequired",
} as const

const sentEmailsMessage = {
  connect: "outreachToolConnectHint",
  login: "outreachToolLogin",
  unavailable: "sentEmailsUnavailable",
  unconfigured: "sentEmailsSetupRequired",
} as const

// month_sent + sent from outreach-tool statsJSON (user redis) - the same look as the "Overall totals and rates" section
function SentEmailsSection({ sentEmails }: { sentEmails: OutreachToolSentEmails }) {
  const t = useScopedI18n("adminConsole")
  const locale = useCurrentLocale()
  const number = new Intl.NumberFormat(locale === "ua" ? "uk" : locale)
  const outreachToolError = useSearchParams().get("outreachToolError")
  const canConnect = sentEmails.status === "connect" || sentEmails.status === "login"

  return (
    <div className={styles.report}>
      <section className={styles.card}>
        <h2 className={styles.heading}>{t("sentEmails")}</h2>
        {sentEmails.status === "ready" ? (
          <dl className={styles.metrics}>
            <div><dt>{t("sentEmailsThisMonth")}</dt><dd>{number.format(sentEmails.month_sent)}</dd></div>
            <div><dt>{t("sentEmailsTotal")}</dt><dd>{number.format(sentEmails.sent)}</dd></div>
          </dl>
        ) : <p className={`${adminUi.muted} text-sm`}>{t(sentEmailsMessage[sentEmails.status])}</p>}
        {canConnect && (
          <form className="mt-sm" method="post" action="/api/admin/smma/outreach-tool">
            <button type="submit" className={adminUi.button}>{t("outreachToolConnect")}</button>
          </form>
        )}
        {canConnect && outreachToolError && (
          <p className={`${adminUi.error} mt-sm`} role="alert">
            {t(outreachToolError === "login" ? "outreachToolLogin" : "outreachToolConnectionError")}
          </p>
        )}
      </section>
    </div>
  )
}

export function SMMADashboardSection({ totalDials, sentEmails }: { totalDials: SMMATotalCalls; sentEmails: OutreachToolSentEmails }) {
  const t = useScopedI18n("adminConsole")
  const driveError = useSearchParams().get("driveError")
  const canConnect = totalDials.status !== "restricted" && totalDials.status !== "unconfigured"

  return (
    <div className={adminUi.stack}>
      <SentEmailsSection sentEmails={sentEmails} />
      {totalDials.status === "ready" ? <SMMAWorkbookSummary report={totalDials.report} /> : (
        <div className={`${adminUi.panel} max-w-[25rem]`}>
          <PanelRelief />
          <dl className="relative">
            <dt className="flex items-center gap-xs text-sm font-medium text-[var(--3d-dot-c-dce2e7)]">
              <FiPhone aria-hidden="true" />
              {t("totalDials")}
            </dt>
            <dd className={`${adminUi.muted} mt-xs text-sm`}>{t(statusMessage[totalDials.status])}</dd>
          </dl>
        </div>
      )}
      {canConnect && (
        <form className="relative mt-sm" method="post" action="/api/admin/smma/google">
          <button type="submit" className={adminUi.button}>{t("smmaDriveConnect")}</button>
        </form>
      )}
      {canConnect && driveError && (
        <p className={`${adminUi.error} relative mt-sm`} role="alert">
          {t(driveError === "credentials" ? "smmaDriveCredentialsMismatch" : "smmaDriveConnectionError")}
        </p>
      )}
    </div>
  )
}
