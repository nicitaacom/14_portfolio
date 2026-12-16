"use client"

import { useState, type FormEvent } from "react"
import { FiArrowRight, FiCheckCircle, FiMail } from "react-icons/fi"
import { FaGithub } from "react-icons/fa"

import { parseGiveawayEntry } from "@/libs/giveaway"
import { useScopedI18n } from "@/locales/client"
import { submitGiveawayAction } from "./actions"
import { GiveawayAds } from "./GiveawayAds"
import styles from "./Giveaway.module.css"

type Status = "idle" | "pending" | Awaited<ReturnType<typeof submitGiveawayAction>>

export function GiveawayForm() {
  const t = useScopedI18n("giveaway")
  const [status, setStatus] = useState<Status>("idle")
  const pending = status === "pending"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const input = { email: data.get("email"), github: data.get("github"), daily: data.has("daily") }
    const result = parseGiveawayEntry(input)
    if (typeof result === "string") {
      setStatus(result)
      const field = { invalidEmail: "#email", invalidGithub: "#github", dailyRequired: "#daily" }[result]
      form.querySelector<HTMLInputElement>(field)?.focus()
      return
    }

    setStatus("pending")
    try {
      setStatus(await submitGiveawayAction(input))
    } catch {
      setStatus("failed")
    }
  }

  if (typeof status === "object") {
    return (
      <section className={styles.form} role="status">
        <FiCheckCircle className={styles.check} size={42} aria-hidden="true" />
        <h2>{t("success")}</h2>
        <p>{t("successMessage")}</p>
        {status.transactionId && <GiveawayAds transactionId={status.transactionId} />}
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
        if (!pending) setStatus("idle")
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
          disabled={pending}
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
          disabled={pending}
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
          disabled={pending}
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
      <button type="submit" disabled={pending}>
        {t(pending ? "submitting" : "submit")}
        <FiArrowRight aria-hidden="true" />
      </button>
      {status === "rateLimited" && <p role="alert">{t("rateLimited")}</p>}
      {status === "failed" && <p role="alert">{t("failed")}</p>}
    </form>
  )
}
