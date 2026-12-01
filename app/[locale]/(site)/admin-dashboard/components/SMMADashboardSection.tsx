"use client"

import { FiPhone } from "react-icons/fi"
import { useSearchParams } from "next/navigation"
import type { SMMATotalCalls } from "@/libs/smmaGoogleDrive"
import { useScopedI18n } from "@/locales/client"
import { adminUi, PanelRelief } from "./AdminUI"
import { SMMAWorkbookSummary } from "./SMMAWorkbookSummary"

const statusMessage = {
  connect: "smmaDriveConnectHint",
  reconnect: "smmaDriveExpired",
  restricted: "smmaDriveOwnerRequired",
  unavailable: "totalDialsUnavailable",
  unconfigured: "totalDialsSetupRequired",
} as const

export function SMMADashboardSection({ totalDials }: { totalDials: SMMATotalCalls }) {
  const t = useScopedI18n("adminConsole")
  const driveError = useSearchParams().get("driveError")
  const canConnect = totalDials.status !== "restricted" && totalDials.status !== "unconfigured"

  return (
    <div className={adminUi.stack}>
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
