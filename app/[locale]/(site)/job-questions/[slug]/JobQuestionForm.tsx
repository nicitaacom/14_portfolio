"use client"

import { Fragment, useEffect, useId, useRef, useState, type FormEvent } from "react"
import type { IconType } from "react-icons"
import { CiMapPin } from "react-icons/ci"
import { FaGift } from "react-icons/fa6"
import { FiBriefcase, FiClipboard, FiFileText, FiShield, FiUser } from "react-icons/fi"
import { GiConversation } from "react-icons/gi"
import { PiReadCvLogoLight } from "react-icons/pi"
import { TfiWrite } from "react-icons/tfi"

import { Button } from "@/components/Button"
import { Checkbox } from "@/components/Modals/ScheduleAppointment/components/Checkbox"
import { JOB_QUESTION_CV_ID } from "@/libs/jobQuestionCv"
import {
  getOutreachEmailQuestion,
  getOutreachLocationQuestions,
  OUTREACH_AREAS_ID,
  OUTREACH_COUNTRY_ID,
  OUTREACH_EMAIL_ID,
} from "@/libs/jobQuestionOutreach"
import {
  CONSENT_VERSION,
  getJobQuestionFields,
  getJobQuestionInitialAnswers,
  isAvailabilityQuestion,
  JOB_BOARD_ACCOUNTS,
  JOB_QUESTION_CONSENTS,
  JOB_QUESTION_SERVICE_LABELS,
  JOB_QUESTION_SERVICES,
  REGISTRATION_EMAIL_ID,
  REGISTRATION_PASSWORD_ID,
  validateJobQuestionSubmission,
  type JobQuestion,
  type JobQuestionErrors,
  type JobQuestionForm as FormDefinition,
} from "@/libs/jobQuestions"
import { useCurrentLocale } from "@/locales/client"
import { jobQuestionFormCopy, type JobQuestionFormCopy } from "@/locales/jobQuestionForm"

import styles from "./JobQuestionnaire.module.css"
import { JobQuestionCvUpload } from "./JobQuestionCvUpload"
import { choiceCheckboxClass, JobQuestionField } from "./JobQuestionField"
import { submitJobQuestionFormAction } from "./submitJobQuestionFormAction"

type FormStatus = "submitted" | "completed" | "unavailable"
const INITIAL_TITLE_COUNT = 5

const serviceDetails: Record<
  string,
  {
    icon: IconType
    label: keyof JobQuestionFormCopy
    description?: keyof JobQuestionFormCopy
    beta?: boolean
  }
> = {
  [JOB_QUESTION_SERVICE_LABELS.coverLetter]: {
    icon: TfiWrite,
    label: "serviceCoverLetter",
    description: "serviceCoverLetterDetails",
  },
  [JOB_QUESTION_SERVICE_LABELS.hrConversations]: {
    icon: GiConversation,
    label: "serviceHr",
    description: "serviceHrDetails",
    beta: true,
  },
  [JOB_QUESTION_SERVICE_LABELS.cvImprovement]: { icon: PiReadCvLogoLight, label: "serviceCv" },
  [JOB_QUESTION_SERVICE_LABELS.cvRoadmap]: { icon: CiMapPin, label: "serviceRoadmap" },
}

function renderServiceChoice(choice: string, copy: JobQuestionFormCopy) {
  const service = serviceDetails[choice]
  if (!service) return choice
  const { icon: Icon, label, description, beta } = service
  return (
    <span className="flex items-start gap-xs">
      <Icon aria-hidden="true" className="mt-xs shrink-0 text-secondary" size={18} />
      <span className="grid gap-xs">
        <span className="flex flex-wrap items-center gap-xs text-secondary">
          <span>{copy[label]}</span>
          {beta && (
            <span className="rounded-full border border-theme-trim bg-theme-inset-bg px-xs text-xs">{copy.beta}</span>
          )}
        </span>
        {description && <span className="text-xs">{copy[description]}</span>}
      </span>
    </span>
  )
}

export function JobQuestionFormStatus({ status, focus = false }: { status: FormStatus; focus?: boolean }) {
  const copy = jobQuestionFormCopy[useCurrentLocale()]
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) heading.current?.focus()
  }, [focus])
  return (
    <section className={`${styles.card} grid gap-xs`}>
      <h1 ref={heading} tabIndex={focus ? -1 : undefined} className={`${styles.title} scroll-mt-[96px]`}>
        {status === "submitted" ? copy.thanks : copy.closed}
      </h1>
      <p className="text-sm text-secondary-foreground">{copy[status]}</p>
    </section>
  )
}

export function JobQuestionForm({
  form,
  slug,
  countryLabels,
}: {
  form: FormDefinition
  slug: string
  countryLabels: Record<string, string>
}) {
  const locale = useCurrentLocale()
  const copy = jobQuestionFormCopy[locale]
  const [answers, setAnswers] = useState(() => getJobQuestionInitialAnswers(form))
  const [cv, setCv] = useState<File | null>(null)
  const [consents, setConsents] = useState({ ai: false, applications: false })
  const [failure, setFailure] = useState<{ errors: JobQuestionErrors; message: string } | null>(null)
  const [pending, setPending] = useState(false)
  const [status, setStatus] = useState<FormStatus | null>(null)
  const [showAllTitles, setShowAllTitles] = useState(false)
  const feedback = useRef<HTMLParagraphElement>(null)
  const titleListId = useId()
  const positionTitles = form.relatedPositionTitles ?? []
  const visibleTitles = showAllTitles ? positionTitles : positionTitles.slice(0, INITIAL_TITLE_COUNT)
  const outreachEnabled = answers[OUTREACH_EMAIL_ID] === "Yes"
  const outreachLocationFields = getOutreachLocationQuestions(answers[OUTREACH_COUNTRY_ID], outreachEnabled)
  const fields = getJobQuestionFields(form)
  const registrationFields = fields.filter(
    question => question.id === REGISTRATION_EMAIL_ID || question.id === REGISTRATION_PASSWORD_ID,
  )
  const profileFields = fields.filter(
    question =>
      question.id.startsWith("profile:") || question.id.startsWith("contact:") || isAvailabilityQuestion(question),
  )
  const supportFields = fields.filter(
    ({ id }) => id === JOB_QUESTION_SERVICES.id || id === OUTREACH_EMAIL_ID || id === "cover_letter_template",
  )
  const roleFields = fields.filter(question => !profileFields.includes(question) && !supportFields.includes(question))
  const workModelChoices: Record<string, string> = { "On-site": copy.onsite, Hybrid: copy.hybrid, Remote: copy.remote }

  function renderField(question: JobQuestion) {
    const isArea = question.id === OUTREACH_AREAS_ID
    const isCountry = question.id === OUTREACH_COUNTRY_ID
    const wording: Readonly<Partial<Record<string, string>>> = copy
    const label =
      question.id === OUTREACH_EMAIL_ID
        ? getOutreachEmailQuestion(form, copy[OUTREACH_EMAIL_ID]).label
        : isAvailabilityQuestion(question)
          ? copy["profile:availability_date"]
          : (wording[question.id] ?? question.label)
    const helpText =
      wording[`help:${question.id}`] ??
      (question.helpText === jobQuestionFormCopy.en["help:profile:house_number"]
        ? copy["help:profile:house_number"]
        : question.helpText)

    function renderChoice(choice: string) {
      if (question.id === JOB_QUESTION_SERVICES.id) return renderServiceChoice(choice, copy)
      if (choice === "Yes" || choice === "No") return choice === "Yes" ? copy.yes : copy.no
      if (isCountry) return countryLabels[choice] ?? choice
      if (isArea && choice === "Entire country") return copy.entireCountry
      if (question.id === "profile:work_models") return workModelChoices[choice] ?? choice
      return choice
    }

    return (
      <JobQuestionField
        key={question.id}
        question={{ ...question, label, helpText }}
        builtIn={!roleFields.includes(question)}
        value={answers[question.id]}
        error={outreachEnabled || (!isArea && !isCountry) ? failure?.errors[question.id] : undefined}
        choicesClassName={isArea ? "grid max-h-[20rem] gap-xs overflow-y-auto p-xs tablet:grid-cols-2" : undefined}
        requiredText={copy.required}
        selectPlaceholder={copy.selectOption}
        renderChoiceLabel={renderChoice}
        onChange={value => {
          setAnswers(previous => ({
            ...previous,
            [question.id]: value,
            ...(isCountry && { [OUTREACH_AREAS_ID]: [] }),
          }))
        }}
      />
    )
  }

  useEffect(() => {
    if (failure) feedback.current?.focus()
  }, [failure])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const payload = { answers, consents, consentVersion: CONSENT_VERSION }
    const validation = validateJobQuestionSubmission(form, payload, locale)
    const badNumbers = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input[type=number]"))
      .filter(field => field.validity.badInput)
      .map(field => [field.name, copy.badNumber])
    if (!validation.ok || badNumbers.length) {
      setFailure({
        message: !validation.ok ? validation.message : copy.correctFields,
        errors: { ...(!validation.ok ? validation.errors : {}), ...Object.fromEntries(badNumbers) },
      })
      return
    }

    setFailure(null)
    setPending(true)
    try {
      const result = await submitJobQuestionFormAction(slug, payload, cv, locale)
      if (result.status === "error") setFailure(result)
      else setStatus(result.status)
    } catch {
      setFailure({ message: copy.sendError, errors: {} })
    } finally {
      setPending(false)
    }
  }

  if (status) return <JobQuestionFormStatus status={status} focus />

  return (
    <section aria-labelledby="job-question-title">
      <header className={`${styles.card} ${styles.header}`}>
        <div className={styles.titleRow}>
          <span className={styles.headingIcon}>
            <FiClipboard aria-hidden="true" size={24} />
          </span>
          <h1 id="job-question-title" className={styles.title}>
            {form.title}
          </h1>
        </div>
        {positionTitles.length > 0 && (
          <div className={styles.jobTitles}>
            <p id={`${titleListId}-label`} className="text-sm text-secondary-foreground">
              {copy.jobTitles}
            </p>
            <ul id={titleListId} aria-labelledby={`${titleListId}-label`} className="flex flex-wrap gap-xs">
              {visibleTitles.map(title => (
                <li key={title} className={styles.badge}>
                  {title}
                </li>
              ))}
            </ul>
            {positionTitles.length > INITIAL_TITLE_COUNT && (
              <button
                type="button"
                aria-controls={titleListId}
                aria-expanded={showAllTitles}
                className="min-h-[44px] w-fit rounded px-xs text-sm text-secondary underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cta"
                onClick={() => setShowAllTitles(expanded => !expanded)}>
                {showAllTitles
                  ? copy.showLess
                  : copy.showMore.replace("{count}", String(positionTitles.length - INITIAL_TITLE_COUNT))}
              </button>
            )}
          </div>
        )}
      </header>
      <form className="mt-md" method="post" noValidate onSubmit={submit} aria-busy={pending}>
        {failure && (
          <p
            ref={feedback}
            role="alert"
            tabIndex={-1}
            className="questionnaire-feedback questionnaire-feedback-summary scroll-mt-[96px]">
            {failure.message}
          </p>
        )}
        <fieldset disabled={pending} className="grid min-w-0 gap-md">
          <section className={styles.card} aria-labelledby="job-question-consent-heading">
            <h2 id="job-question-consent-heading" className={styles.sectionHeading}>
              <FiShield aria-hidden="true" size={20} /> {copy.agreements}
            </h2>
            <fieldset aria-labelledby="job-question-consent-heading" className="grid min-w-0 gap-xs">
              {JOB_QUESTION_CONSENTS.map(consent => {
                const error = failure?.errors[`consent:${consent.id}`]
                const errorId = `agreement-${consent.id}-error`
                return (
                  <div key={consent.id}>
                    <Checkbox
                      label={consent.id === "ai" ? copy.consentAi : copy.consentApplications}
                      required
                      isChecked={consents[consent.id]}
                      className={choiceCheckboxClass}
                      onChange={() => setConsents(previous => ({ ...previous, [consent.id]: !previous[consent.id] }))}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? errorId : undefined}
                    />
                    {error && (
                      <p id={errorId} className="questionnaire-feedback mt-xs">
                        {error}
                      </p>
                    )}
                  </div>
                )
              })}
            </fieldset>
            <a href="#job-question-privacy" className={styles.privacyLink}>
              {copy.privacy}
            </a>
          </section>

          <section className={styles.card} aria-labelledby="job-question-profile-heading">
            <h2 id="job-question-profile-heading" className={styles.sectionHeading}>
              <FiUser aria-hidden="true" size={20} /> {copy.profileSection}
            </h2>
            <JobQuestionCvUpload
              file={cv}
              onChange={file => {
                setCv(file)
                setFailure(previous => (previous?.errors[JOB_QUESTION_CV_ID] ? null : previous))
              }}
              disabled={pending}
              serverError={failure?.errors[JOB_QUESTION_CV_ID]}
              copy={copy}
            />
            {profileFields.map(question => {
              const account = JOB_BOARD_ACCOUNTS.find(
                ({ emailId, passwordId }) => question.id === emailId || question.id === passwordId,
              )
              if (account) {
                if (question.id === account.passwordId) return null
                const accountFields = profileFields.filter(
                  field => field.id === account.emailId || field.id === account.passwordId,
                )
                return (
                  <fieldset key={question.id} aria-label={account.name} className="grid min-w-0 gap-xs">
                    {accountFields.map(renderField)}
                  </fieldset>
                )
              }
              if (question.id === REGISTRATION_PASSWORD_ID) return null
              if (question.id === REGISTRATION_EMAIL_ID) {
                return (
                  <fieldset key={question.id} className={`${styles.registration} grid min-w-0 gap-sm`}>
                    <legend className="mb-xs text-sm font-medium">{copy.registration}</legend>
                    <p className="text-sm text-secondary-foreground">{copy.registrationIntro}</p>
                    {registrationFields.map(renderField)}
                    <p className="text-sm text-secondary-foreground">{copy.registrationForwarding}</p>
                  </fieldset>
                )
              }
              return renderField(question)
            })}
          </section>

          {roleFields.length > 0 && (
            <section className={`${styles.card} ${styles.roleCard}`} aria-labelledby="job-question-role-heading">
              <h2 id="job-question-role-heading" className={styles.sectionHeading}>
                <FiBriefcase aria-hidden="true" size={20} /> {copy.roleSection}
              </h2>
              {roleFields.map(renderField)}
            </section>
          )}

          <section className={styles.card} aria-labelledby="job-question-services-heading">
            <h2 id="job-question-services-heading" className={styles.sectionHeading}>
              <FiFileText aria-hidden="true" size={20} /> {copy.servicesSection}
            </h2>
            {supportFields.map(question => {
              if (question.id !== OUTREACH_EMAIL_ID) return renderField(question)
              return (
                <Fragment key={question.id}>
                  {renderField(question)}
                  <p className="flex items-start gap-xs text-sm text-secondary-foreground">
                    <FaGift aria-hidden="true" className="mt-xs shrink-0 text-secondary" size={16} />
                    <span>{copy.outreachDetails}</span>
                  </p>
                  <fieldset
                    aria-label={copy.outreachLocation}
                    disabled={!outreachEnabled}
                    className="grid min-w-0 gap-sm disabled:opacity-60">
                    {outreachLocationFields.map(renderField)}
                  </fieldset>
                </Fragment>
              )
            })}
          </section>
          <Button
            type="submit"
            className={`${styles.submit} min-h-[44px] w-fit focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cta`}
            disabled={pending}
            isDisabled={pending}>
            {pending ? copy.submitting : copy.submit}
          </Button>
        </fieldset>
      </form>
    </section>
  )
}
