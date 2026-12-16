"use client"

import { useState } from "react"
import { useScopedI18n } from "@/locales/client"
import styles from "./Giveaway.module.css"

const tagId = "AW-17555532523"

function measureEntry(transactionId: string) {
  const browser = window as Window & { dataLayer?: unknown[] }
  const queue = (browser.dataLayer ??= [])
  function gtag(..._args: unknown[]) {
    queue.push(arguments)
  }

  gtag("consent", "default", {
    ad_storage: "granted",
    ad_user_data: "granted",
    ad_personalization: "denied",
    analytics_storage: "denied",
  })
  gtag("js", new Date())
  gtag("config", tagId, { send_page_view: false, allow_enhanced_conversions: false })
  gtag("event", "conversion", { send_to: `${tagId}/jjyLCO2R8M0dEOvVkLNB`, transaction_id: transactionId })
  const script = document.createElement("script")
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${tagId}`
  document.head.appendChild(script)
}

export function GiveawayAds({ transactionId }: { transactionId: string }) {
  const t = useScopedI18n("giveaway")
  const [answered, setAnswered] = useState(false)
  if (answered) return null

  return (
    <aside className={styles.measurement}>
      <p>{t("adsPermission")}</p>
      <div>
        <button type="button" onClick={() => setAnswered(true)}>
          {t("declineAds")}
        </button>
        <button
          type="button"
          onClick={() => {
            setAnswered(true)
            measureEntry(transactionId)
          }}>
          {t("allowAds")}
        </button>
      </div>
    </aside>
  )
}
