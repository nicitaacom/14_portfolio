"use client"

import { useEffect, useState, type FormEvent } from "react"
import { FiArrowRight, FiCheckCircle, FiMail } from "react-icons/fi"
import { FaGithub } from "react-icons/fa"

import { GIVEAWAY_END, hasGiveawayEnded, parseGiveawayEntry } from "@/libs/giveaway"
import { useScopedI18n } from "@/locales/client"
import { submitGiveawayAction } from "./actions"
import { GiveawayAds } from "./GiveawayAds"
import styles from "./Giveaway.module.css"

type Status = "idle" | "pending" | Awaited<ReturnType<typeof submitGiveawayAction>>

export function GiveawayForm() {
  const t = useScopedI18n("giveaway")
  const [submission, setSubmission] = useState<Status>("idle")
  // Keep the form disabled until the browser has checked the deadline.
  const [deadlinePassed, setDeadlinePassed] = useState<boolean | null>(null)
  const status = deadlinePassed ? "ended" : submission
  const pending = status === "pending"
  const ended = status === "ended"
  const disabled = pending || ended || deadlinePassed === null

  useEffect(() => {
    if (ended) return

    let timer: number
    function checkDeadline() {
      window.clearTimeout(timer)
      const now = Date.now()
      const expired = hasGiveawayEnded(now)
      setDeadlinePassed(expired)
      if (!expired) timer = window.setTimeout(checkDeadline, Math.min(GIVEAWAY_END - now, 2_147_483_647))
    }

    checkDeadline()
    document.addEventListener("visibilitychange", checkDeadline)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener("visibilitychange", checkDeadline)
    }
  }, [ended])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    if (hasGiveawayEnded()) {
      setDeadlinePassed(true)
      return
    }

    const form = event.currentTarget
    const data = new FormData(form)
    const input = { email: data.get("email"), github: data.get("github"), daily: data.has("daily") }
    const result = parseGiveawayEntry(input)
    if (typeof result === "string") {
      setSubmission(result)
      const field = { invalidEmail: "#email", invalidGithub: "#github", dailyRequired: "#daily" }[result]
      form.querySelector<HTMLInputElement>(field)?.focus()
      return
    }

    setSubmission("pending")
    try {
      setSubmission(await submitGiveawayAction(input))
    } catch {
      setSubmission("failed")
    }
  }

  if (typeof submission === "object") {
    return (
      <section className={styles.form} role="status">
        <FiCheckCircle className={styles.check} size={42} aria-hidden="true" />
        <h2>{t("success")}</h2>
        <p>{t("successMessage")}</p>
        {submission.transactionId && <GiveawayAds transactionId={submission.transactionId} />}
      </section>
    )
  }

  return (
    <form
      className={styles.form}
      method="post"
      noValidate
      onSubmit={submit}
      onInput={() => {
        if (!disabled) setSubmission("idle")
      }}
      aria-busy={pending}>
      <h2>{t("entry")}</h2>
      <p>{t("delivery")}</p>
      <label htmlFor="email">
        {t("email")}{" "}
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      </label>
      <div className={styles.input}>
        <FiMail aria-hidden="true" />
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          disabled={disabled}
          aria-invalid={status === "invalidEmail"}
          aria-describedby={status === "invalidEmail" ? "email-error" : undefined}
        />
      </div>
      {status === "invalidEmail" && (
        <p id="email-error" role="alert">
          {t("invalidEmail")}
        </p>
      )}
      <label htmlFor="github">
        {t("github")} <small>{t("optional")}</small>
      </label>
      <div className={styles.input}>
        <FaGithub aria-hidden="true" />
        <input
          id="github"
          name="github"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t("githubPlaceholder")}
          maxLength={512}
          disabled={disabled}
          aria-invalid={status === "invalidGithub"}
          aria-describedby={status === "invalidGithub" ? "github-error" : undefined}
        />
      </div>
      {status === "invalidGithub" && (
        <p id="github-error" role="alert">
          {t("invalidGithub")}
        </p>
      )}
      <label className={styles.daily}>
        <input
          id="daily"
          type="checkbox"
          name="daily"
          required
          disabled={disabled}
          aria-invalid={status === "dailyRequired"}
          aria-describedby={status === "dailyRequired" ? "daily-error" : undefined}
        />
        <span>
          {t("daily")}{" "}
          <span className={styles.required} aria-hidden="true">
            *
          </span>
        </span>
      </label>
      {status === "dailyRequired" && (
        <p id="daily-error" role="alert">
          {t("dailyRequired")}
        </p>
      )}
      <button type="submit" disabled={disabled} aria-live="polite">
        {t(ended ? "ended" : pending ? "submitting" : "submit")}
        {!ended && <FiArrowRight aria-hidden="true" />}
      </button>
      {status === "rateLimited" && <p role="alert">{t("rateLimited")}</p>}
      {status === "failed" && <p role="alert">{t("failed")}</p>}
    </form>
  )
}
