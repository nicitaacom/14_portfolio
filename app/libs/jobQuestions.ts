import type { TLocale } from "@/locales/config"
import { jobQuestionFormCopy, type JobQuestionFormCopy } from "@/locales/jobQuestionForm"
import { jobQuestionImportCopy } from "@/locales/jobQuestionImport"
import {
  DEFAULT_OUTREACH_COUNTRY,
  getOutreachEmailQuestion,
  getOutreachLocationQuestions,
  OUTREACH_COUNTRY_ID,
  OUTREACH_EMAIL_ID,
} from "@/libs/jobQuestionOutreach"

const FIELD_TYPES = [
  "text",
  "textarea",
  "number",
  "email",
  "phone",
  "url",
  "date",
  "yes_no",
  "select",
  "radio",
  "checkboxes",
] as const
const CHOICE_TYPES = ["select", "radio", "checkboxes"] as const
type GeneratedFieldType = (typeof FIELD_TYPES)[number]
type FieldType = GeneratedFieldType | "password"
type ChoiceType = (typeof CHOICE_TYPES)[number]

export const JOB_QUESTION_ICONS = [
  "briefcase",
  "calendar",
  "calculator",
  "chart",
  "code",
  "database",
  "documents",
  "globe",
  "graduation",
  "id-card",
  "laptop",
  "link",
  "map-pin",
  "message",
  "people",
  "settings",
  "shield",
  "spreadsheet",
] as const
export type JobQuestionIcon = (typeof JOB_QUESTION_ICONS)[number]

type QuestionFields = { id: string; label: string; required: boolean; helpText?: string; icon?: JobQuestionIcon }
export type JobQuestion = QuestionFields &
  ({ type: ChoiceType; choices: string[] } | { type: Exclude<FieldType, ChoiceType> })
export type JobQuestionForm = { title: string; relatedPositionTitles?: string[]; questions: JobQuestion[] }
export type JobQuestionAnswers = Record<string, string | string[] | null>
export type JobQuestionErrors = Record<string, string>
export type JobQuestionLinkStatus = "available" | "completed" | "revoked"
export type JobQuestionLink = {
  id: string
  title: string
  status: JobQuestionLinkStatus
  createdAt: string
  slug: string | null
  completedAt: string | null
}

export type JobQuestionConsent = { accepted: true; version: number; wording: string }
export type JobQuestionResponse = {
  id: string
  form: JobQuestionForm
  answers: JobQuestionAnswers
  consents: JobQuestionConsent[]
  completedAt: string
  cvFileName?: string
}

// Increment when the wording changes so an already open form cannot accept a newer version.
export const CONSENT_VERSION = 1
export const JOB_QUESTION_CONSENTS = [
  {
    id: "ai",
    wording: jobQuestionFormCopy.en.consentAi,
  },
  {
    id: "applications",
    wording: jobQuestionFormCopy.en.consentApplications,
  },
] as const

const COVER_LETTER_QUESTION = {
  id: "cover_letter_template",
  label: "Insert a template for your cover letter",
  type: "textarea",
  required: true,
} satisfies JobQuestion

export const JOB_QUESTION_SERVICE_LABELS = {
  coverLetter: "We will write personalized cover (if you have CV roadmap)",
  hrConversations: "We will handle conversations with HR for you",
  cvImprovement: "We will not just give advice but improve CV for you",
  cvRoadmap: "We will send you CV roadmap (if you don't have one)",
} as const

export const JOB_QUESTION_SERVICES = {
  id: "services:requested",
  label: "Services for your application",
  type: "checkboxes",
  choices: Object.values(JOB_QUESTION_SERVICE_LABELS),
  required: false,
} satisfies JobQuestion

const FAST_CONTACT_QUESTION = {
  id: "contact:fastest",
  label: "Your fastest contact (phone number, Telegram @username, or email)",
  type: "text",
  required: true,
} satisfies JobQuestion

// Colons distinguish built-in IDs from IDs entered in the dashboard JSON.
export const JOB_BOARD_ACCOUNTS = [
  { name: "LinkedIn", emailId: "contact:linkedin_email", passwordId: "contact:linkedin_password" },
  { name: "Indeed", emailId: "contact:indeed", passwordId: "contact:indeed_password" },
  { name: "Stepstone", emailId: "contact:stepstone", passwordId: "contact:stepstone_password" },
] as const
const JOB_BOARD_PASSWORD_IDS = JOB_BOARD_ACCOUNTS.map(({ passwordId }) => passwordId)

const CONTACT_QUESTIONS = [
  FAST_CONTACT_QUESTION,
  ...JOB_BOARD_ACCOUNTS.flatMap<JobQuestion>(({ emailId, passwordId }) => [
    { id: emailId, label: jobQuestionFormCopy.en[emailId], type: "email", required: false },
    { id: passwordId, label: jobQuestionFormCopy.en[passwordId], type: "password", required: false },
  ]),
] satisfies JobQuestion[]

const LEGACY_CONTACT_QUESTIONS = [
  FAST_CONTACT_QUESTION,
  { id: "contact:linkedin", label: jobQuestionFormCopy.en["contact:linkedin"], type: "url", required: false },
  ...CONTACT_QUESTIONS.filter(({ id }) => id === "contact:indeed" || id === "contact:stepstone"),
] satisfies JobQuestion[]

export const REGISTRATION_EMAIL_ID = "profile:email"
export const REGISTRATION_PASSWORD_ID = "profile:password"
const START_DATE_QUESTION = {
  id: "profile:availability_date",
  label:
    "Earliest date you can start a new job, taking your personal circumstances and current commitments into account.",
  type: "date",
  required: false,
} satisfies JobQuestion

const PROFILE_QUESTIONS: JobQuestion[] = [
  { id: REGISTRATION_EMAIL_ID, label: "Email for employer accounts", type: "email", required: true },
  { id: REGISTRATION_PASSWORD_ID, label: "New password for employer accounts", type: "password", required: true },
  { id: "profile:first_name", label: "First name", type: "text", required: true },
  { id: "profile:last_name", label: "Last name", type: "text", required: true },
  { id: "profile:preferred_name", label: "Preferred name, if different", type: "text", required: false },
  { id: "profile:salutation", label: "Preferred salutation", type: "text", required: false },
  { id: "profile:gender", label: "Gender", type: "text", required: false },
  { id: "profile:pronouns", label: "Pronouns", type: "text", required: false },
  { id: "profile:date_of_birth", label: "Date of birth", type: "date", required: false },
  { id: "profile:phone_number", label: "Phone number with country code", type: "phone", required: false },
  { id: "profile:country_of_residence", label: "Country of residence", type: "text", required: true },
  { id: "profile:city_of_residence", label: "City or town", type: "text", required: true },
  { id: "profile:state_region", label: "State, province, or region", type: "text", required: false },
  { id: "profile:street_address", label: "Street name", type: "text", required: false },
  { id: "profile:house_number", label: "House number", type: "text", required: false },
  { id: "profile:postal_code", label: "Postcode or ZIP code", type: "text", required: false },
  {
    id: "profile:language_skills",
    label: "Which languages can you use at work, and at what level?",
    helpText: "List each language with its level from A1 to C2, or native.",
    type: "textarea",
    required: true,
  },
  {
    id: "profile:work_models",
    label: "Which working models would you consider?",
    type: "checkboxes",
    choices: ["On-site", "Hybrid", "Remote"],
    required: true,
  },
  START_DATE_QUESTION,
  { id: "profile:citizenship", label: "Which citizenships do you hold?", type: "text", required: false },
  {
    id: "profile:work_authorization_type",
    label: "Where are you authorized to work, and under what permit or status?",
    helpText: "List each country and your permit or status. Enter “None” if you have no current authorization.",
    type: "textarea",
    required: true,
  },
  {
    id: "profile:visa_sponsorship",
    label: "Will you need employer sponsorship for a visa or work permit, now or in the future?",
    type: "yes_no",
    required: true,
  },
  {
    id: "profile:education_history",
    label: "What education and qualifications have you completed or are you pursuing?",
    helpText: "Include each institution, qualification, subject, and dates.",
    type: "textarea",
    required: false,
  },
  {
    id: "profile:past_experience",
    label: "List your current and past roles.",
    helpText:
      "Include each job title, employer, location, dates, and main responsibilities. Enter “None” if you have no work experience yet.",
    type: "textarea",
    required: true,
  },
]

const profileQuestionIds = new Set([
  ...PROFILE_QUESTIONS.map(question => question.id.replace("profile:", "")),
  "email_address",
  "email_value",
  "emailvalue",
  "registration_email",
  "application_email",
  "password_value",
  "passwordvalue",
  "registration_password",
  "application_password",
  "given_name",
  "firstname",
  "surname",
  "lastname",
  "phone",
  "telephone",
  "mobile_number",
  "birth_date",
  "country",
  "residence_country",
  "city",
  "residence_city",
  "current_city",
  "state",
  "state_name",
  "region",
  "province",
  "street",
  "street_name",
  "address",
  "address_number",
  "postcode",
  "zip",
  "zip_code",
  "languages",
  "languages_spoken",
  "fluent_languages",
  "language_levels",
  "language_proficiency",
  "english_level",
  "german_level",
  "polish_level",
  "russian_level",
  "ukrainian_level",
  "additional_language_levels",
  "work_model",
  "working_models",
  "work_arrangements",
  "on_site_willingness",
  "willing_to_work_onsite",
  "preferred_work_regions",
  "preferred_office_locations",
  "citizenships",
  "nationality",
  "eu_citizenship",
  "has_eu_citizenship",
  "work_authorized",
  "right_to_work_countries",
  "has_valid_work_permit",
  "work_permit_type",
  "work_authorization_details",
  "education",
  "education_level",
  "highest_education",
  "degree_type",
  "field_of_study",
  "previous_roles",
  "work_history",
  "work_experience",
  "total_work_experience_years",
  "similar_experience_years",
])

export function isAvailabilityQuestion({ id, label }: JobQuestion) {
  return (
    id === START_DATE_QUESTION.id ||
    /^(?:(?:earliest_|available_)?start_date|availability_(?:start_)?date|available_from|(?:job_)?start_availability|earliest_start|date_available)$/.test(
      id,
    ) ||
    /earliest (?:possible )?(?:start date|date.{0,30}start)|самая ранняя дата.{0,45}приступить|найраніша дата.{0,45}почат|frühest(?:e[rsn]?)?.{0,35}(?:eintritt|arbeitsbeginn|beginnen)|najwcześniejsz\p{L}*.{0,48}(?:rozpoczę|zacząć)/iu.test(
      label,
    )
  )
}

function isRemoteBackupQuestion({ id, label }: JobQuestion) {
  const mentionsBackup = /backup|fallback|contingenc|redundan|резерв|запасн|ersatz|notfall|awaryjn|zapasow/i
  const mentionsRemoteWork = /remote|wfh|home.?office|удал[её]н|дистанц|віддал|fernarbei|zdaln/i
  const hasBackupInfrastructure =
    /(?:backup|fallback)[_ -](?:internet|power|device|laptop|computer|workplace)|(?:резервн|запасн)\p{L}* (?:интернет|інтернет|питан|живлен|ноутбук)/iu
  return [id, label].some(
    text => hasBackupInfrastructure.test(text) || (mentionsBackup.test(text) && mentionsRemoteWork.test(text)),
  )
}

export function withJobQuestionProfile(form: JobQuestionForm): JobQuestionForm {
  return {
    ...form,
    questions: [
      ...PROFILE_QUESTIONS,
      ...form.questions.filter(
        question =>
          !question.id.startsWith("profile:") &&
          !profileQuestionIds.has(question.id) &&
          !isAvailabilityQuestion(question) &&
          !isRemoteBackupQuestion(question),
      ),
    ],
  }
}

export function getJobQuestionInitialAnswers(form: JobQuestionForm): Record<string, string | string[]> {
  const answers: Record<string, string | string[]> = {
    [JOB_QUESTION_SERVICES.id]: [JOB_QUESTION_SERVICE_LABELS.coverLetter],
    [OUTREACH_COUNTRY_ID]: DEFAULT_OUTREACH_COUNTRY,
  }

  for (const question of form.questions) {
    const offersNo =
      question.type === "yes_no" ||
      ("choices" in question && question.type !== "checkboxes" && question.choices.includes("No"))
    if (!offersNo) continue

    const previousEmploymentId =
      /^(?:has_)?worked_(?:here|for_us|(?:for|at|in)_(?:(?:our|this|the)_)?company)(?:_before|_previously)?$/.test(
        question.id,
      )
    const previousEmploymentLabel =
      /^(?:(?:have|had) you (?:(?:ever|already|previously) )?(?:worked|been employed)|did you (?:(?:ever|previously) )?work|were you (?:ever )?employed)\s+(?:here\b|(?:for|at|in|by|with)\s+(?:us\b|(?:our|this|the) company\b))/i.test(
        question.label,
      )
    if (previousEmploymentId || previousEmploymentLabel) answers[question.id] = "No"
  }

  return answers
}

function screeningQuestion(question: JobQuestion): JobQuestion {
  const houseNumberId =
    /(?:^|[:_])(?:house_?number|street_?number|building_?number|hausnummer|numer_domu)(?:_?value)?$/i.test(question.id)
  const houseNumberLabel =
    /(?:^|[^\p{L}\p{N}])(?:house[\s-]*number|street[\s-]*number|hausnummer|numer domu|номер дома|номер будинку)(?=$|[^\p{L}\p{N}])/iu.test(
      question.label,
    )
  if (!houseNumberId && !houseNumberLabel) return question

  return {
    id: question.id,
    label: question.label,
    ...(question.icon ? { icon: question.icon } : {}),
    type: "text",
    required: false,
    helpText: jobQuestionFormCopy.en["help:profile:house_number"],
  }
}

export function getJobQuestionFields(form: JobQuestionForm, savedAnswers?: JobQuestionAnswers) {
  // Only include built-in questions that existed when this response was saved.
  let contacts = CONTACT_QUESTIONS
  if (savedAnswers && !Object.hasOwn(savedAnswers, FAST_CONTACT_QUESTION.id)) {
    contacts = []
  } else if (savedAnswers && !JOB_BOARD_PASSWORD_IDS.some(id => Object.hasOwn(savedAnswers, id))) {
    contacts = LEGACY_CONTACT_QUESTIONS
  }
  const services = !savedAnswers || Object.hasOwn(savedAnswers, JOB_QUESTION_SERVICES.id) ? [JOB_QUESTION_SERVICES] : []
  let formQuestions = form.questions
  if (!savedAnswers) {
    const availability =
      form.questions.find(question => question.id === START_DATE_QUESTION.id) ??
      form.questions.find(isAvailabilityQuestion)
    formQuestions = form.questions.filter(
      question => question === availability || (!isAvailabilityQuestion(question) && !isRemoteBackupQuestion(question)),
    )
    if (!availability) {
      formQuestions = [START_DATE_QUESTION, ...formQuestions]
    } else if (availability.type !== "date") {
      formQuestions = formQuestions.map(question =>
        question === availability
          ? { ...START_DATE_QUESTION, id: availability.id, required: availability.required }
          : question,
      )
    }
  } else if (
    Object.hasOwn(savedAnswers, START_DATE_QUESTION.id) &&
    !formQuestions.some(question => question.id === START_DATE_QUESTION.id)
  ) {
    formQuestions = [START_DATE_QUESTION, ...formQuestions]
  }
  const questions = [...services, ...contacts, ...formQuestions.map(screeningQuestion)]
  if (savedAnswers && !Object.hasOwn(savedAnswers, OUTREACH_EMAIL_ID)) return questions

  const locations =
    savedAnswers?.[OUTREACH_EMAIL_ID] === "Yes" ? getOutreachLocationQuestions(savedAnswers[OUTREACH_COUNTRY_ID]) : []
  return [...questions.slice(0, -1), getOutreachEmailQuestion(form), ...locations, ...questions.slice(-1)]
}

export const MAX_JOB_QUESTION_JSON_LENGTH = 100_000
export const MAX_JOB_QUESTIONS = 120
export const JOB_QUESTION_TEXT_LIMIT = 1_000
export const JOB_QUESTION_TEXTAREA_LIMIT = 5_000
export const YES_NO_CHOICES = ["Yes", "No"] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function readText(value: unknown, limit: number, trim = true) {
  if (typeof value !== "string" || value.length > limit || value.includes("\0") || /[\uD800-\uDFFF]/u.test(value))
    return null
  return trim ? value.trim() : value
}

function isFieldType(value: unknown): value is GeneratedFieldType {
  return FIELD_TYPES.some(type => type === value)
}

function isQuestionIcon(value: unknown): value is JobQuestionIcon {
  return JOB_QUESTION_ICONS.some(icon => icon === value)
}

function isChoiceType(value: FieldType): value is ChoiceType {
  return CHOICE_TYPES.some(type => type === value)
}

export function parseJobQuestionJson(
  source: string,
  locale: TLocale = "en",
): { ok: true; form: JobQuestionForm } | { ok: false; errors: string[] } {
  const copy = jobQuestionImportCopy[locale]
  function format(key: keyof typeof copy, tokens: Record<string, string | number>) {
    return copy[key].replace(/\{(\w+)\}/g, (_, token) => String(tokens[token]))
  }
  if (source.length > MAX_JOB_QUESTION_JSON_LENGTH) {
    return { ok: false, errors: [copy.length] }
  }

  let value: unknown
  try {
    const codeBlock = /^```json[ \t]*\r?\n([\s\S]*)\r?\n[ \t]*```$/i.exec(source.trim())
    value = JSON.parse(codeBlock?.[1] ?? source)
  } catch {
    return { ok: false, errors: [copy.malformed] }
  }

  if (!isRecord(value)) return { ok: false, errors: [copy.shape] }
  const title = readText(value.title, 160)
  const errors: string[] = []
  if (!title) errors.push(copy.title)

  const relatedPositionTitles = new Map<string, string>()
  const rawTitles = value.relatedPositionTitles
  if (Array.isArray(rawTitles)) {
    for (const [index, rawTitle] of rawTitles.entries()) {
      const positionTitle = readText(rawTitle, 160)?.replace(/\s+/g, " ")
      if (!positionTitle) {
        errors.push(format("positionTitle", { index: index + 1 }))
        continue
      }
      const key = positionTitle.toLowerCase()
      if (!relatedPositionTitles.has(key)) relatedPositionTitles.set(key, positionTitle)
    }
  } else if (rawTitles !== undefined) {
    errors.push(copy.positionList)
  }

  if (!Array.isArray(value.questions) || value.questions.length === 0) {
    return {
      ok: false,
      errors: [...errors, copy.missingQuestions],
    }
  }
  if (value.questions.length > MAX_JOB_QUESTIONS) {
    return {
      ok: false,
      errors: [...errors, format("tooManyQuestions", { count: value.questions.length, limit: MAX_JOB_QUESTIONS })],
    }
  }

  const ids = new Set([COVER_LETTER_QUESTION.id])
  const questions: JobQuestion[] = []
  for (const [index, rawQuestion] of value.questions.entries()) {
    const position = format("question", { index: index + 1 })
    if (!isRecord(rawQuestion)) {
      errors.push(`${position}: ${copy.itemShape}`)
      continue
    }

    const { id, type, required, choices: rawChoices, icon } = rawQuestion
    const label = readText(rawQuestion.label, 300)
    const name = label ? format("questionLabel", { question: position, label }) : position
    const errorCount = errors.length
    if (typeof id !== "string" || !/^[a-z][a-z0-9_]{0,63}$/.test(id) || id === "constructor") {
      errors.push(`${name}: ${copy.invalidId}`)
    } else if (ids.has(id)) {
      errors.push(`${name}: ${format("duplicateId", { id })}`)
    } else {
      ids.add(id)
    }
    if (!label) errors.push(`${name}: ${copy.invalidLabel}`)
    if (!isFieldType(type)) errors.push(`${name}: ${format("invalidType", { types: FIELD_TYPES.join(", ") })}`)
    if (typeof required !== "boolean") errors.push(`${name}: ${copy.invalidRequired}`)
    if (icon !== undefined && !isQuestionIcon(icon)) {
      errors.push(`${name}: ${format("invalidIcon", { icons: JOB_QUESTION_ICONS.join(", ") })}`)
    }
    if (
      errors.length !== errorCount ||
      typeof id !== "string" ||
      !label ||
      !isFieldType(type) ||
      typeof required !== "boolean"
    )
      continue

    const question = { id, label, required, ...(isQuestionIcon(icon) ? { icon } : {}) }
    if (isChoiceType(type)) {
      if (!Array.isArray(rawChoices) || rawChoices.length < 1 || rawChoices.length > 30) {
        errors.push(`${name}: ${copy.missingChoices}`)
        continue
      }
      const choices = rawChoices.map(choice => readText(choice, 200))
      if (choices.some(choice => !choice) || new Set(choices).size !== choices.length) {
        errors.push(`${name}: ${copy.invalidChoices}`)
        continue
      }
      questions.push({
        ...question,
        type,
        choices: choices.filter((choice): choice is string => choice !== null),
      })
    } else if (rawChoices !== undefined) {
      errors.push(`${name}: ${copy.unexpectedChoices}`)
    } else {
      questions.push({ ...question, type })
    }
  }

  if (!title || errors.length) return { ok: false, errors }
  return {
    ok: true,
    form: {
      title,
      ...(relatedPositionTitles.size > 0 && { relatedPositionTitles: [...relatedPositionTitles.values()] }),
      questions: [...questions.map(screeningQuestion), COVER_LETTER_QUESTION],
    },
  }
}

function validateTextAnswer(type: FieldType, answer: string, copy: JobQuestionFormCopy) {
  switch (type) {
    case "number":
      return /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(answer) && Number.isFinite(Number(answer))
        ? null
        : copy.badNumber
    case "email":
      return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(answer) ? null : copy.badEmail
    case "phone": {
      const match = /^(\+?[\d(). -]+)(?: *(?:x|ext\.?) *\d{1,8})?$/i.exec(answer)
      const digits = match?.[1].replace(/\D/g, "").length ?? 0
      return digits >= 5 && digits <= 15 ? null : copy.badPhone
    }
    case "url": {
      try {
        const url = new URL(answer)
        if ((url.protocol === "https:" || url.protocol === "http:") && /^https?:\/\//i.test(answer)) return null
      } catch {
        /* The same error applies to malformed and unsupported URLs. */
      }
      return copy.badUrl
    }
    case "date": {
      const stamp = Date.parse(`${answer}T00:00:00.000Z`)
      return /^\d{4}-\d{2}-\d{2}$/.test(answer) &&
        !answer.startsWith("0000") &&
        Number.isFinite(stamp) &&
        new Date(stamp).toISOString().slice(0, 10) === answer
        ? null
        : copy.badDate
    }
    default:
      return null
  }
}

function validateFastContact(answer: string, copy: JobQuestionFormCopy) {
  const telegramHandle = /^@[a-z0-9_]{1,32}$/i.test(answer)
  const telegramLink = /^(?:https?:\/\/)?(?:t\.me\/(?:[a-z0-9_]{1,32}|\+\d{5,15})|[a-z0-9_]{1,32}\.t\.me)\/?$/i.test(
    answer,
  )
  if (
    telegramHandle ||
    telegramLink ||
    !validateTextAnswer("phone", answer, copy) ||
    !validateTextAnswer("email", answer, copy)
  ) {
    return null
  }
  return copy.badContact
}

export function validateJobQuestionSubmission(
  form: JobQuestionForm,
  payload: unknown,
  locale: TLocale = "en",
): { ok: true; answers: JobQuestionAnswers } | { ok: false; errors: JobQuestionErrors; message: string } {
  const copy = jobQuestionFormCopy[locale]
  if (!isRecord(payload) || !isRecord(payload.answers) || !isRecord(payload.consents)) {
    return { ok: false, errors: {}, message: copy.badForm }
  }
  if (payload.consentVersion !== CONSENT_VERSION) {
    return {
      ok: false,
      errors: {},
      message: copy.consentChanged,
    }
  }

  const errors: JobQuestionErrors = {}
  const answers: JobQuestionAnswers = {}
  for (const consent of JOB_QUESTION_CONSENTS) {
    if (payload.consents[consent.id] !== true) errors[`consent:${consent.id}`] = copy.consentRequired
  }
  const questions = getJobQuestionFields(form)
  if (readText(payload.answers[OUTREACH_EMAIL_ID], JOB_QUESTION_TEXT_LIMIT) === "Yes") {
    const country = readText(payload.answers[OUTREACH_COUNTRY_ID], JOB_QUESTION_TEXT_LIMIT)
    questions.splice(questions.length - 1, 0, ...getOutreachLocationQuestions(country))
  }
  for (const question of questions) {
    const { id, type, required } = question
    const raw = Object.hasOwn(payload.answers, id) ? payload.answers[id] : undefined
    if (type === "checkboxes") {
      const selected = raw === undefined ? [] : raw
      if (
        !Array.isArray(selected) ||
        selected.length > question.choices.length ||
        !selected.every(choice => question.choices.includes(choice)) ||
        new Set(selected).size !== selected.length
      ) {
        errors[id] = copy.invalidChoice
      } else if (required && selected.length === 0) {
        errors[id] = copy.oneChoice
      } else {
        answers[id] = question.choices.filter(choice => selected.includes(choice))
      }
      continue
    }

    const limit = type === "textarea" ? JOB_QUESTION_TEXTAREA_LIMIT : JOB_QUESTION_TEXT_LIMIT
    const answer = raw === undefined ? "" : readText(raw, limit, type !== "password")
    const choices = "choices" in question ? question.choices : type === "yes_no" ? YES_NO_CHOICES : null
    if (answer === null)
      errors[id] = copy.textLimit.replace("{limit}", limit.toLocaleString(locale === "ua" ? "uk" : locale))
    else if (!answer && required) errors[id] = choices ? copy.choiceRequired : copy.answerRequired
    else if (!answer) answers[id] = null
    else if (choices && !choices.some(choice => choice === answer)) errors[id] = copy.invalidChoice
    else {
      const error =
        id === FAST_CONTACT_QUESTION.id ? validateFastContact(answer, copy) : validateTextAnswer(type, answer, copy)
      if (error) errors[id] = error
      else answers[id] = answer
    }
  }

  for (const { emailId, passwordId } of JOB_BOARD_ACCOUNTS) {
    if (answers[passwordId] && !answers[emailId] && !errors[emailId]) {
      errors[emailId] = copy.accountEmailRequired
    }
  }

  return Object.keys(errors).length ? { ok: false, errors, message: copy.correctFields } : { ok: true, answers }
}
