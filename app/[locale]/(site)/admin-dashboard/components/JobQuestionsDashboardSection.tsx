"use client"

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react"
import { FiChevronRight, FiCopy } from "react-icons/fi"
import { twMerge } from "tailwind-merge"

import { JOB_QUESTION_LANGUAGE_PARAM, JOB_QUESTIONS_PATH } from "@/consts/JOB_QUESTION_PATHS"
import {
  getJobQuestionFields,
  MAX_JOB_QUESTION_JSON_LENGTH,
  parseJobQuestionJson,
  REGISTRATION_EMAIL_ID,
  REGISTRATION_PASSWORD_ID,
} from "@/libs/jobQuestions"
import type { JobQuestionLink, JobQuestionResponse } from "@/libs/jobQuestions"
import { useCurrentLocale, useScopedI18n } from "@/locales/client"

import type { TLocale } from "@/locales/config"
import { jobQuestionFormCopy } from "@/locales/jobQuestionForm"

import { adminUi } from "./AdminUI"
import { QUESTION_FORM_PROMPT, TAMPERMONKEY_UPDATE_PROMPT } from "./jobQuestionsPrompts"

const API_PATH = "/api/admin/job-questions"
const REFRESH_INTERVAL_MS = 10_000
type List = { links: JobQuestionLink[]; hasMore: boolean }
type Command = { action: "create"; json: string } | { action: "duplicate" | "revoke"; id: string }
type AdminTranslate = ReturnType<typeof useScopedI18n<"jobQuestionAdmin">>
type ApiResult<T> = ({ ok: true } & T) | { ok: false; error?: string; errors?: string[] }

async function jobQuestionsRequest<T>(t: AdminTranslate, query = "", options?: RequestInit): Promise<ApiResult<T>> {
  let response: Response
  try {
    response = await fetch(`${API_PATH}${query}`, { cache: "no-store", ...options })
  } catch {
    return { ok: false, error: t("networkError") }
  }
  const result = await response.json().catch(() => null)
  if (typeof result?.ok !== "boolean") {
    return {
      ok: false,
      error: t("unexpectedResponse", { status: response.status }),
    }
  }
  return result
}

function formatDate(value: string, locale: TLocale) {
  return new Intl.DateTimeFormat(locale === "ua" ? "uk" : locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value))
}

function CopyTextButton({ label, getText, icon }: { label: string; getText: () => string; icon?: ReactNode }) {
  const t = useScopedI18n("jobQuestionAdmin")
  const [copied, setCopied] = useState(false)
  const [manualText, setManualText] = useState("")
  const manual = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (manualText) manual.current?.select()
  }, [manualText])

  async function copy() {
    const text = getText()
    try {
      await navigator.clipboard.writeText(text)
      setManualText("")
      setCopied(true)
    } catch {
      setCopied(false)
      setManualText(text)
    }
  }

  return (
    <>
      <button type="button" className={adminUi.button} onClick={copy}>
        {icon}
        {label}
      </button>
      {copied && (
        <span role="status" className={`self-center text-xs ${adminUi.muted}`}>
          {t("copied")}
        </span>
      )}
      {manualText && (
        <label className={`${adminUi.field} w-full`}>
          {t("clipboardUnavailable")}
          <textarea ref={manual} className={adminUi.input} value={manualText} readOnly rows={4} />
        </label>
      )}
    </>
  )
}

function Prompt({ title, text }: { title: string; text: string }) {
  const t = useScopedI18n("jobQuestionAdmin")
  const previewId = useId()
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="min-w-0 text-xs">
      <div className="flex flex-wrap items-center gap-xs">
        <button
          type="button"
          className="group inline-flex min-h-[40px] laptop:min-h-0 items-center gap-xs rounded-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--3d-dot-c-e8edf1)]"
          aria-controls={previewId}
          aria-expanded={expanded}
          onClick={() => setExpanded(open => !open)}>
          <FiChevronRight size={14} className="shrink-0 group-aria-expanded:rotate-90" aria-hidden="true" />
          {title}
        </button>
        <CopyTextButton label={t("copyPrompt")} getText={() => text} icon={<FiCopy size={14} aria-hidden="true" />} />
      </div>
      <pre
        id={previewId}
        hidden={!expanded}
        lang="en"
        className={`my-xs whitespace-pre-wrap [overflow-wrap:anywhere] ${adminUi.muted}`}>
        {text}
      </pre>
    </div>
  )
}

function CompletedResponse({ response, onClose }: { response: JobQuestionResponse; onClose: () => void }) {
  const locale = useCurrentLocale()
  const t = useScopedI18n("jobQuestionAdmin")
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [response.id])
  const answeredAt = formatDate(response.completedAt, locale)
  const copy: Partial<Record<string, string>> = jobQuestionFormCopy[locale]
  const questions = getJobQuestionFields(response.form, response.answers).map(({ id, type, label }) => ({
    id,
    type,
    label,
    answer: response.answers[id],
  }))
  const registrationEmail = response.answers[REGISTRATION_EMAIL_ID]
  const registrationPassword = response.answers[REGISTRATION_PASSWORD_ID]

  return (
    <section className={adminUi.panel} aria-labelledby="job-question-response-title">
      <header className={adminUi.panelHeader}>
        <h3
          id="job-question-response-title"
          ref={heading}
          tabIndex={-1}
          className={`${adminUi.heading} [overflow-wrap:anywhere]`}>
          {t("completedResponse", { title: response.form.title })}
        </h3>
        <button type="button" className={adminUi.button} onClick={onClose}>
          {t("closeResponse")}
        </button>
      </header>
      <div className={`text-xs ${adminUi.muted}`}>{t("submitted", { date: answeredAt })}</div>
      <dl className="my-sm grid gap-sm text-sm">
        {questions.map(({ id, label, type, answer }) => (
          <div key={id} className="min-w-0 [overflow-wrap:anywhere]">
            <dt className="font-medium">{copy[id] ?? label}</dt>
            <dd className={`whitespace-pre-wrap ${adminUi.muted}`}>
              {type === "password" && answer
                ? t("saved")
                : Array.isArray(answer)
                  ? answer.join("\n") || t("noAnswer")
                  : (answer ?? t("noAnswer"))}
            </dd>
          </div>
        ))}
      </dl>
      <details className="mb-sm text-xs">
        <summary className="w-fit cursor-pointer py-xs">{t("recordedAgreements")}</summary>
        <ul className="grid gap-xs pt-xs">
          {response.consents.map(consent => (
            <li key={consent.wording} className={adminUi.muted}>
              {t("accepted", { version: consent.version, wording: consent.wording })}
            </li>
          ))}
        </ul>
      </details>
      <div className="flex flex-wrap gap-xs">
        <CopyTextButton
          key={response.id}
          label={t("copyResponse")}
          getText={() =>
            JSON.stringify(
              { title: response.form.title, answers: questions.filter(question => question.type !== "password") },
              null,
              2,
            )
          }
        />
        {typeof registrationEmail === "string" && typeof registrationPassword === "string" && (
          <CopyTextButton
            label={t("copyRegistration")}
            getText={() =>
              `const passwordValue = ${JSON.stringify(registrationPassword)};\nconst emailValue = ${JSON.stringify(registrationEmail)};`
            }
          />
        )}
        {response.cvFileName && (
          <a className={adminUi.button} href={`${API_PATH}?id=${response.id}&cv=1`} download={response.cvFileName}>
            {t("downloadCv")}
          </a>
        )}
      </div>
    </section>
  )
}

export function JobQuestionsDashboardSection() {
  const locale = useCurrentLocale()
  const t = useScopedI18n("jobQuestionAdmin")
  const [json, setJson] = useState("")
  const [errors, setErrors] = useState<string[]>([])
  const [list, setList] = useState<List | null>(null)
  const [page, setPage] = useState(0)
  const [refresh, setRefresh] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ text: string; error?: true } | null>(null)
  const [response, setResponse] = useState<JobQuestionResponse | null>(null)
  const activeResponseButton = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    let active = true
    let request: AbortController | null = null

    async function loadLinks(showLoading: boolean) {
      if (request) return
      const controller = new AbortController()
      request = controller
      const timeout = window.setTimeout(() => controller.abort(), REFRESH_INTERVAL_MS)
      if (showLoading) {
        setLoading(true)
        setLoadError("")
      }

      try {
        const jobQuestionsRequestResp = await jobQuestionsRequest<List>(t, `?page=${page}`, {
          signal: controller.signal,
        })
        if (!active) return
        if (jobQuestionsRequestResp.ok) {
          setList(jobQuestionsRequestResp)
          setLoadError("")
        } else if (showLoading) {
          setLoadError(jobQuestionsRequestResp.error ?? t("loadFailed"))
        }
      } finally {
        window.clearTimeout(timeout)
        request = null
        if (showLoading && active) setLoading(false)
      }
    }

    function refreshWhenVisible() {
      if (document.visibilityState === "visible") void loadLinks(false)
    }

    void loadLinks(true)
    const timer = window.setInterval(refreshWhenVisible, REFRESH_INTERVAL_MS)
    window.addEventListener("focus", refreshWhenVisible)
    document.addEventListener("visibilitychange", refreshWhenVisible)
    return () => {
      active = false
      request?.abort()
      window.clearInterval(timer)
      window.removeEventListener("focus", refreshWhenVisible)
      document.removeEventListener("visibilitychange", refreshWhenVisible)
    }
  }, [page, refresh, t])

  async function changeLink(command: Command) {
    if (busy) return
    setBusy(true)
    setFeedback(null)
    try {
      const result = await jobQuestionsRequest<{ link?: JobQuestionLink }>(t, "", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Next-Locale": locale },
        body: JSON.stringify(command),
      })
      if (!result.ok) {
        if (result.errors) setErrors(result.errors)
        else setFeedback({ text: result.error ?? t("saveFailed"), error: true })
        return
      }
      if (result.link) setPage(0)
      setFeedback({ text: result.link ? t("linkCreated") : t("linkRevoked") })
      setRefresh(current => current + 1)
    } catch {
      setFeedback({ text: t("saveResponseFailed"), error: true })
    } finally {
      setBusy(false)
    }
  }

  function createLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)
    const parsed = parseJobQuestionJson(json, locale)
    setErrors(parsed.ok ? [] : parsed.errors)
    if (parsed.ok) void changeLink({ action: "create", json })
  }

  async function viewResponse(id: string, opener: HTMLButtonElement) {
    if (busy) return
    setBusy(true)
    setFeedback(null)
    try {
      const result = await jobQuestionsRequest<{ response: JobQuestionResponse }>(t, `?id=${id}`)
      if (result.ok) {
        activeResponseButton.current = opener
        setResponse(result.response)
      } else {
        setFeedback({ text: result.error ?? t("loadResponseFailed"), error: true })
      }
    } catch {
      setFeedback({ text: t("loadResponseFailed"), error: true })
    } finally {
      setBusy(false)
    }
  }

  function closeResponse() {
    setResponse(null)
    activeResponseButton.current?.focus()
  }

  return (
    <div className={adminUi.stack}>
      <section className={adminUi.panel} aria-labelledby="job-question-create-title">
        <h3 id="job-question-create-title" className={`${adminUi.heading} mb-xs`}>
          {t("createQuestionnaire")}
        </h3>
        <Prompt title={t("questionPrompt")} text={QUESTION_FORM_PROMPT} />
        <form className="mt-sm grid gap-xs" onSubmit={createLink}>
          <label className={adminUi.field}>
            {t("questionJson")}
            <textarea
              className={`${adminUi.input} font-mono`}
              spellCheck={false}
              rows={8}
              value={json}
              onChange={event => setJson(event.target.value)}
              maxLength={MAX_JOB_QUESTION_JSON_LENGTH}
              aria-invalid={errors.length ? true : undefined}
              aria-describedby={errors.length ? "job-question-json-errors" : undefined}
            />
          </label>
          {errors.length > 0 && (
            <ul id="job-question-json-errors" className={`${adminUi.error} grid gap-xs`} role="alert">
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          )}
          <button type="submit" className={`${adminUi.button} w-fit`} disabled={busy}>
            {t("createLink")}
          </button>
        </form>
      </section>

      <section className={adminUi.panel} aria-labelledby="job-question-links-title" aria-busy={loading}>
        <header className={adminUi.panelHeader}>
          <h3 id="job-question-links-title" className={adminUi.heading}>
            {t("links")}
          </h3>
          <button
            type="button"
            className={adminUi.button}
            disabled={loading || busy}
            onClick={() => setRefresh(current => current + 1)}>
            {t("refreshLinks")}
          </button>
        </header>
        {feedback && (
          <p
            role={feedback.error ? "alert" : "status"}
            className={`mb-xs ${feedback.error ? adminUi.error : adminUi.muted}`}>
            {feedback.text}
          </p>
        )}
        {loadError && (
          <p role="alert" className={adminUi.error}>
            {loadError}
          </p>
        )}
        {loading && (
          <p role="status" className={adminUi.empty}>
            {t("loadingLinks")}
          </p>
        )}
        {!loading && !loadError && list?.links.length === 0 && <p className={adminUi.empty}>{t("noLinks")}</p>}
        {!loading && !loadError && Boolean(list?.links.length) && (
          <ul className="grid gap-xs">
            {list?.links.map(link => {
              const completed = link.status === "completed"
              const href = link.slug
                ? `${JOB_QUESTIONS_PATH}/${link.slug}?${JOB_QUESTION_LANGUAGE_PARAM}=${locale}`
                : null
              return (
                <li
                  key={link.id}
                  className={twMerge(
                    "grid min-w-0 gap-xs rounded border border-[var(--3d-dot-c-383e43)] px-sm py-xs",
                    completed &&
                      "border-[var(--3d-dot-c-415b4e)] bg-[color-mix(in_srgb,var(--3d-dot-c-20322a)_35%,transparent)]",
                  )}>
                  <div className="flex min-w-0 flex-wrap items-center gap-xs">
                    <span className="text-sm font-medium [overflow-wrap:anywhere]">{link.title}</span>
                    <span
                      aria-live="polite"
                      className={twMerge(
                        adminUi.badge,
                        completed &&
                          "border-[var(--3d-dot-c-415b4e)] bg-[var(--3d-dot-c-20322a)] text-[var(--3d-dot-c-a7c8b6)]",
                      )}>
                      {t(link.status)}
                    </span>
                  </div>
                  <p className={`text-xs ${adminUi.muted}`}>
                    <time dateTime={link.createdAt}>{t("created", { date: formatDate(link.createdAt, locale) })}</time>
                    {" · "}
                    <span className={adminUi.mono}>{link.id.slice(0, 8)}</span>
                    {completed && link.completedAt && (
                      <>
                        {" · "}
                        <time dateTime={link.completedAt}>
                          {t("submitted", { date: formatDate(link.completedAt, locale) })}
                        </time>
                      </>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-xs">
                    {href && (
                      <>
                        <a className={adminUi.button} href={href} target="_blank" rel="noreferrer">
                          {t("openForm")}
                        </a>
                        <CopyTextButton
                          label={t("copyLink")}
                          getText={() => new URL(href, window.location.origin).href}
                        />
                      </>
                    )}
                    {completed && (
                      <button
                        type="button"
                        className={adminUi.button}
                        disabled={busy}
                        onClick={event => void viewResponse(link.id, event.currentTarget)}>
                        {t("viewResponse")}
                      </button>
                    )}
                    <button
                      type="button"
                      className={adminUi.button}
                      disabled={busy}
                      onClick={() => void changeLink({ action: "duplicate", id: link.id })}>
                      {t("duplicate")}
                    </button>
                    {link.status === "available" && (
                      <button
                        type="button"
                        className={adminUi.button}
                        disabled={busy}
                        onClick={() => void changeLink({ action: "revoke", id: link.id })}>
                        {t("revoke")}
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {(page > 0 || list?.hasMore) && (
          <div className="mt-xs flex flex-wrap items-center gap-xs text-xs">
            <button
              type="button"
              className={adminUi.button}
              disabled={loading || busy || page === 0}
              onClick={() => setPage(current => current - 1)}>
              {t("previous")}
            </button>
            <span>{t("page", { page: page + 1 })}</span>
            <button
              type="button"
              className={adminUi.button}
              disabled={loading || busy || !list?.hasMore || Boolean(loadError)}
              onClick={() => setPage(current => current + 1)}>
              {t("next")}
            </button>
          </div>
        )}
      </section>

      {response && <CompletedResponse response={response} onClose={closeResponse} />}
      <section className={adminUi.panel} aria-label={t("workflow")}>
        <Prompt title={t("updatePrompt")} text={TAMPERMONKEY_UPDATE_PROMPT} />
      </section>
    </div>
  )
}
