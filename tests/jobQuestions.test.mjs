import assert from "node:assert/strict"
import { createHmac, randomUUID } from "node:crypto"
import test from "node:test"

import { getJobQuestionCvError, MAX_JOB_QUESTION_CV_BYTES } from "../app/libs/jobQuestionCv.ts"
import { encryptJobQuestionAnswers, readStoredJobQuestionAnswers } from "../app/libs/jobQuestionEncryption.ts"
import { JobQuestionError, readJobQuestionDatabaseResult } from "../app/libs/jobQuestionErrors.ts"
import { getOutreachLocationQuestions } from "../app/libs/jobQuestionOutreach.ts"
import { signJobQuestionLink, verifyJobQuestionLink } from "../app/libs/jobQuestionTokens.ts"
import {
  CONSENT_VERSION,
  getJobQuestionFields,
  getJobQuestionInitialAnswers,
  MAX_JOB_QUESTIONS,
  parseJobQuestionJson,
  REGISTRATION_EMAIL_ID,
  REGISTRATION_PASSWORD_ID,
  validateJobQuestionSubmission,
  withJobQuestionProfile,
} from "../app/libs/jobQuestions.ts"

const examples = [
  ["first_name", "First name", "text", " Ada "],
  ["experience", "Relevant experience", "textarea", "Managed payroll.\nPrepared reports."],
  ["salary", "Expected salary", "number", "-1.25e2"],
  ["email", "Email", "email", "ada@example.com"],
  ["phone", "Phone", "phone", "+49 (30) 123456 ext. 1"],
  ["website", "Portfolio", "url", "https://example.com/"],
  ["start_date", "Start date", "date", "2028-02-29"],
  ["full_time", "Available full time?", "yes_no", "No"],
  ["language", "Preferred language", "select", "English", ["English", "German"]],
  ["format", "Interview format", "radio", "Video", ["Video", "Phone"]],
  ["work_models", "Work models", "checkboxes", ["Remote", "Hybrid"], ["On site", "Hybrid", "Remote"]],
]
const questions = examples.map(([id, label, type, , choices]) => ({
  id,
  label,
  type,
  required: true,
  ...(choices ? { choices } : {}),
}))

function makeForm(entries = questions) {
  const parsed = parseJobQuestionJson(JSON.stringify({ title: "Accountant questions", questions: entries }))
  assert.ok(parsed.ok)
  return parsed.form
}

function makeSubmission() {
  return {
    consentVersion: CONSENT_VERSION,
    consents: { ai: true, applications: true },
    answers: {
      "contact:fastest": "@ada_contact",
      ...Object.fromEntries(examples.map(([id, , , answer]) => [id, answer])),
      cover_letter_template: "Dear {{company}},\nI am applying for {{role}}.",
    },
  }
}

test("question JSON preserves question order and appends exactly one required cover-letter textarea", () => {
  const form = makeForm()
  assert.deepEqual(form.questions.slice(0, -1), questions)
  assert.equal(form.relatedPositionTitles, undefined)
  assert.deepEqual(form.questions.at(-1), {
    id: "cover_letter_template",
    label: "Insert a template for your cover letter",
    type: "textarea",
    required: true,
  })
})

test("the dashboard accepts a pasted JSON code block", () => {
  const json = JSON.stringify({ title: "Accountant questions", questions }, null, 2)
  const pasted = ["", "```json", json, "```", ""].join("\r\n")
  const result = parseJobQuestionJson(pasted)
  assert.ok(result.ok)
  assert.deepEqual(result.form, makeForm())
})

test("generated questions preserve supported icons and accept existing JSON without icons", () => {
  const entries = [
    { id: "erp_skills", label: "ERP experience", type: "textarea", required: false, icon: "database" },
    { id: "reporting", label: "Reporting", type: "select", required: false, choices: ["Monthly"], icon: "chart" },
    { id: "bookkeeping", label: "Bookkeeping", type: "textarea", required: false },
  ]
  const form = makeForm(entries)
  assert.deepEqual(form.questions.slice(0, -1), entries)
  const invalidIcon = parseJobQuestionJson(
    JSON.stringify({
      title: "Test",
      questions: [{ ...entries[0], icon: "<svg>" }],
    }),
  )
  assert.equal(invalidIcon.ok, false)
  assert.match(invalidIcon.errors[0], /supported icon/)
})

test("start date belongs to the standard profile and open forms omit remote backup questions", () => {
  const form = makeForm([
    { id: "remote_backup", label: "Remote work backup arrangements", type: "textarea", required: false },
    {
      id: "infrastructure",
      label: "Какие резервные возможности для удалённой работы у вас имеются?",
      type: "textarea",
      required: true,
    },
    { id: "start_date", label: "Start date", type: "date", required: true },
    { id: "financial_backups", label: "How do you back up financial records?", type: "text", required: false },
  ])
  const current = withJobQuestionProfile(form)
  assert.equal(current.questions.filter(question => question.id === "profile:availability_date").length, 1)
  assert.deepEqual(
    current.questions.slice(-2).map(question => question.id),
    ["financial_backups", "cover_letter_template"],
  )
  const open = getJobQuestionFields(form)
  assert.ok(open.some(question => question.id === "start_date" && question.required))
  assert.ok(!open.some(question => question.id === "remote_backup" || question.id === "infrastructure"))
  assert.ok(
    getJobQuestionFields(form, { remote_backup: "Previously submitted" }).some(
      question => question.id === "remote_backup",
    ),
  )
})

test("public validation translates messages while retaining original answer values", () => {
  const form = makeForm()
  const payload = makeSubmission()
  const invalid = validateJobQuestionSubmission(form, { ...payload, consents: {} }, "ru")
  assert.equal(invalid.ok, false)
  assert.equal(invalid.errors["consent:ai"], "Это согласие обязательно.")
  assert.deepEqual(
    validateJobQuestionSubmission(form, payload, "ru"),
    validateJobQuestionSubmission(form, payload, "en"),
  )
})

test("new questionnaires put registration before the common profile and keep only additional imported questions", () => {
  const form = makeForm([
    ...[
      "first_name",
      "last_name",
      "preferred_name",
      "salutation",
      "gender",
      "education",
      "phone_number",
      "english_level",
      "work_models",
    ].map(id => ({ id, label: "Импортированное поле", type: "text", required: false })),
    { id: "erp_skills", label: "ERP experience", type: "textarea", required: false },
  ])
  const withProfile = withJobQuestionProfile(form)
  assert.deepEqual(
    withProfile.questions.slice(0, 4).map(question => question.id),
    [REGISTRATION_EMAIL_ID, REGISTRATION_PASSWORD_ID, "profile:first_name", "profile:last_name"],
  )
  assert.deepEqual(
    withProfile.questions.slice(-2).map(question => question.id),
    ["erp_skills", "cover_letter_template"],
  )
  assert.deepEqual(withJobQuestionProfile(withProfile), withProfile)
  assert.equal(
    getJobQuestionFields(form).some(question => question.id === REGISTRATION_PASSWORD_ID),
    false,
  )

  const answers = {
    ...makeSubmission().answers,
    [REGISTRATION_EMAIL_ID]: "applicant@example.test",
    [REGISTRATION_PASSWORD_ID]: " fictional-test-password ",
    "profile:first_name": "Ada",
    "profile:last_name": "Example",
    "profile:country_of_residence": "Germany",
    "profile:city_of_residence": "Hamburg",
    "profile:language_skills": "German, B2",
    "profile:work_models": ["On-site", "Hybrid"],
    "profile:work_authorization_type": "Germany, work permit",
    "profile:visa_sponsorship": "No",
    "profile:past_experience": "None",
  }
  const submitted = validateJobQuestionSubmission(withProfile, { ...makeSubmission(), answers })
  assert.ok(submitted.ok)
  assert.equal(submitted.answers[REGISTRATION_PASSWORD_ID], answers[REGISTRATION_PASSWORD_ID])
  assert.deepEqual(submitted.answers["profile:work_models"], ["On-site", "Hybrid"])
  const missingPassword = validateJobQuestionSubmission(withProfile, {
    ...makeSubmission(),
    answers: { ...answers, [REGISTRATION_PASSWORD_ID]: "" },
  })
  assert.equal(missingPassword.ok, false)
  assert.ok(missingPassword.errors[REGISTRATION_PASSWORD_ID])
})

test("CV attachments accept PDF files and reject other formats and oversized files", async () => {
  assert.equal(await getJobQuestionCvError(new File(["%PDF-1.7"], "cv.PDF")), null)
  assert.equal(await getJobQuestionCvError(new File(["not a PDF"], "cv.pdf")), "invalidCv")
  assert.equal(await getJobQuestionCvError(new File(["%PDF-1.7"], "cv.docx")), "invalidCv")
  assert.equal(
    await getJobQuestionCvError(new File([new Uint8Array(MAX_JOB_QUESTION_CV_BYTES + 1)], "cv.pdf")),
    "largeCv",
  )
})

test("the dashboard accepts 61 generated questions and questionnaires up to the configured limit", () => {
  const fields = Array.from({ length: MAX_JOB_QUESTIONS + 1 }, (_, index) => ({
    id: `screening_${index + 1}`,
    label: `Screening question ${index + 1}`,
    type: "text",
    required: false,
  }))
  for (const count of [61, MAX_JOB_QUESTIONS]) {
    const entries = fields.slice(0, count)
    const form = makeForm(entries)
    assert.equal(form.questions.length, count + 1)
    assert.deepEqual(form.questions.slice(0, -1), entries)
    assert.equal(form.questions.at(-1).id, "cover_letter_template")
  }

  const result = parseJobQuestionJson(
    JSON.stringify({
      title: "Many screening questions",
      questions: fields,
    }),
  )
  assert.equal(result.ok, false)
  assert.deepEqual(result.errors, [
    `The questions array contains ${MAX_JOB_QUESTIONS + 1} questions. The limit is ${MAX_JOB_QUESTIONS} before the automatic cover letter question.`,
  ])
})

test("house numbers are optional text inputs for new and existing screening forms", () => {
  const original = { id: "address_number", label: "Hausnummer", type: "number", required: true }
  const form = makeForm([original])
  const houseNumber = form.questions[0]
  assert.equal(houseNumber.required, false)
  assert.equal(houseNumber.type, "text")
  assert.match(houseNumber.helpText, /optional for the first screening.*placeholder/)

  const legacyForm = { ...form, questions: [original, form.questions.at(-1)] }
  const payload = makeSubmission()
  for (const [input, expected] of [
    ["", null],
    ["12A", "12A"],
    ["placeholder", "placeholder"],
  ]) {
    const result = validateJobQuestionSubmission(legacyForm, {
      ...payload,
      answers: { ...payload.answers, address_number: input },
    })
    assert.ok(result.ok)
    assert.equal(result.answers.address_number, expected)
  }
})

test("previous employment defaults to No and a changed answer still saves", () => {
  const form = makeForm([
    {
      id: "has_worked_for_company_before",
      label: "Haben Sie schon bei uns gearbeitet?",
      type: "yes_no",
      required: true,
    },
    { id: "company_experience", label: "Did you work in our company?", type: "yes_no", required: true },
    { id: "motivation", label: "Would you like to work for us?", type: "yes_no", required: false },
  ])
  const initial = getJobQuestionInitialAnswers(form)
  assert.equal(initial.has_worked_for_company_before, "No")
  assert.equal(initial.company_experience, "No")
  assert.equal(initial.motivation, undefined)

  const payload = makeSubmission()
  const result = validateJobQuestionSubmission(form, {
    ...payload,
    answers: { ...initial, ...payload.answers, company_experience: "Yes" },
  })
  assert.ok(result.ok)
  assert.equal(result.answers.has_worked_for_company_before, "No")
  assert.equal(result.answers.company_experience, "Yes")
})

test("related job titles keep the original position first and preserve distinct title variants", () => {
  const result = parseJobQuestionJson(
    JSON.stringify({
      title: "WEB developer questions",
      relatedPositionTitles: [
        "WEB developer",
        " web  developer ",
        "Software Engineer",
        "Full Stack Developer",
        "Full-Stack Developer",
        "TypeScript Engineer",
      ],
      questions,
    }),
  )
  assert.ok(result.ok)
  assert.deepEqual(result.form.relatedPositionTitles, [
    "WEB developer",
    "Software Engineer",
    "Full Stack Developer",
    "Full-Stack Developer",
    "TypeScript Engineer",
  ])
})

test("invalid related titles identify the affected array entries", () => {
  const result = parseJobQuestionJson(
    JSON.stringify({
      title: "WEB developer questions",
      relatedPositionTitles: ["WEB developer", 42, "  "],
      questions,
    }),
  )
  assert.equal(result.ok, false)
  assert.deepEqual(result.errors, [
    "Related position title 2: enter a job title of 1–160 characters.",
    "Related position title 3: enter a job title of 1–160 characters.",
  ])
})

test("JSON errors identify each question needing correction and reject duplicate or reserved IDs", () => {
  for (const raw of ["", "not JSON", "[]", '{"title":"X","questions":[]}']) {
    assert.equal(parseJobQuestionJson(raw).ok, false)
  }
  const first = questions[0]
  const result = parseJobQuestionJson(
    JSON.stringify({
      title: "Accountant questions",
      questions: [
        first,
        { ...first, label: "Duplicate name" },
        { ...first, id: "cover_letter_template", label: "Custom cover letter" },
        { ...first, id: "bad_type", label: "Unsupported type", type: "file", required: "true" },
        { ...first, id: "skills", label: "Skills", type: "select", choices: ["Excel", " Excel "] },
        { ...first, id: "contact", label: "Contact", type: "radio" },
      ],
    }),
  )
  assert.equal(result.ok, false)
  for (const [index, label] of [
    [2, "Duplicate name"],
    [3, "Custom cover letter"],
    [4, "Unsupported type"],
    [5, "Skills"],
    [6, "Contact"],
  ]) {
    assert.ok(result.errors.some(error => error.includes(`Question ${index}`) && error.includes(label)))
  }
})

test("submission validates and preserves answers for all types, in form order for checkbox choices", () => {
  const result = validateJobQuestionSubmission(makeForm(), makeSubmission())
  assert.ok(result.ok)
  assert.deepEqual(result.answers, {
    "services:requested": [],
    "contact:fastest": "@ada_contact",
    "contact:linkedin_email": null,
    "contact:linkedin_password": null,
    "contact:indeed": null,
    "contact:indeed_password": null,
    "contact:stepstone": null,
    "contact:stepstone_password": null,
    first_name: "Ada",
    experience: "Managed payroll.\nPrepared reports.",
    salary: "-1.25e2",
    email: "ada@example.com",
    phone: "+49 (30) 123456 ext. 1",
    website: "https://example.com/",
    start_date: "2028-02-29",
    full_time: "No",
    language: "English",
    format: "Video",
    work_models: ["Hybrid", "Remote"],
    "outreach:email_companies": null,
    cover_letter_template: "Dear {{company}},\nI am applying for {{role}}.",
  })
})

test("invalid answers, each unchecked consent, and an empty cover letter fail independently", () => {
  const payload = makeSubmission()
  payload.consents = { ai: "true", applications: false }
  const invalid = {
    "contact:fastest": "Telegram",
    first_name: " ",
    experience: "\0",
    salary: "Infinity",
    email: "ada@",
    phone: "12abc",
    website: "javascript:alert(1)",
    start_date: "2026-02-29",
    full_time: "Maybe",
    language: "French",
    format: "",
    work_models: ["Remote", "Remote"],
    cover_letter_template: " ",
  }
  const result = validateJobQuestionSubmission(makeForm(), { ...payload, answers: invalid })
  assert.equal(result.ok, false)
  assert.deepEqual(
    Object.keys(result.errors).sort(),
    ["consent:ai", "consent:applications", ...Object.keys(invalid)].sort(),
  )

  for (const consent of ["ai", "applications"]) {
    const submission = makeSubmission()
    submission.consents[consent] = false
    const rejected = validateJobQuestionSubmission(makeForm(), submission)
    assert.equal(rejected.ok, false)
    assert.deepEqual(Object.keys(rejected.errors), [`consent:${consent}`])
  }
  assert.equal(validateJobQuestionSubmission(makeForm(), { ...makeSubmission(), consentVersion: 0 }).ok, false)
})

test("optional questions accept blanks without accepting invalid nonempty answers", () => {
  const form = makeForm(questions.map(question => ({ ...question, required: false })))
  const payload = makeSubmission()
  payload.answers = {
    "contact:fastest": "ada@example.com",
    cover_letter_template: "My cover letter",
    injected_answer: "Ignore this",
  }
  const result = validateJobQuestionSubmission(form, payload)
  assert.ok(result.ok)
  assert.equal(result.answers.first_name, null)
  assert.deepEqual(result.answers.work_models, [])
  assert.equal(Object.hasOwn(result.answers, "injected_answer"), false)
  assert.equal(
    validateJobQuestionSubmission(form, { ...payload, answers: { ...payload.answers, email: "bad" } }).ok,
    false,
  )
})

test("the public form puts optional job board account emails and passwords before imported questions", () => {
  const form = makeForm()
  const fields = getJobQuestionFields(form)
  assert.deepEqual(
    fields.slice(1, 8).map(({ id, type, required }) => [id, type, required]),
    [
      ["contact:fastest", "text", true],
      ["contact:linkedin_email", "email", false],
      ["contact:linkedin_password", "password", false],
      ["contact:indeed", "email", false],
      ["contact:indeed_password", "password", false],
      ["contact:stepstone", "email", false],
      ["contact:stepstone_password", "password", false],
    ],
  )
  assert.deepEqual(fields.slice(8, -2), form.questions.slice(0, -1))
  assert.deepEqual(getJobQuestionFields(form, { first_name: "Earlier respondent" }), form.questions)
})

test("completed forms with a legacy LinkedIn URL still show the original contact fields", () => {
  const savedFields = getJobQuestionFields(makeForm(), {
    "contact:fastest": "ada@example.test",
    "contact:linkedin": "https://example.test/profile",
    "contact:indeed": "ada@example.test",
    "contact:stepstone": null,
  })
  assert.deepEqual(
    savedFields.slice(0, 4).map(({ id, type }) => [id, type]),
    [
      ["contact:fastest", "text"],
      ["contact:linkedin", "url"],
      ["contact:indeed", "email"],
      ["contact:stepstone", "email"],
    ],
  )
  assert.ok(!savedFields.some(question => question.type === "password"))
})

test("job board credentials preserve password whitespace and require a matching account email", () => {
  const form = makeForm()
  const payload = makeSubmission()
  const accounts = [
    ["contact:linkedin_email", "contact:linkedin_password"],
    ["contact:indeed", "contact:indeed_password"],
    ["contact:stepstone", "contact:stepstone_password"],
  ]
  for (const [email, password] of accounts) {
    const answers = { ...payload.answers, [password]: " sample password " }
    const invalid = validateJobQuestionSubmission(form, { ...payload, answers }, "ru")
    assert.equal(invalid.ok, false)
    assert.equal(invalid.errors[email], "Укажите электронную почту аккаунта для этого пароля.")
    const valid = validateJobQuestionSubmission(form, {
      ...payload,
      answers: { ...answers, [email]: " ada@example.test " },
    })
    assert.ok(valid.ok)
    assert.equal(valid.answers[email], "ada@example.test")
    assert.equal(valid.answers[password], " sample password ")
    assert.equal(getJobQuestionFields(form, valid.answers).find(question => question.id === password)?.type, "password")
  }
})

test("service choices precede contact details and allow all options to be unchecked", () => {
  const form = makeForm()
  const payload = makeSubmission()
  const serviceQuestion = getJobQuestionFields(form)[0]
  assert.equal(serviceQuestion.id, "services:requested")
  assert.equal(serviceQuestion.required, false)
  assert.equal(serviceQuestion.choices.length, 4)
  const hr = "We will handle conversations with HR for you"
  const cv = "We will not just give advice but improve CV for you"

  for (const choices of [[], [hr, cv]]) {
    const result = validateJobQuestionSubmission(form, {
      ...payload,
      answers: { ...payload.answers, "services:requested": choices },
    })
    assert.ok(result.ok)
    assert.deepEqual(result.answers["services:requested"], choices)
    assert.equal(getJobQuestionFields(form, result.answers)[0].id, serviceQuestion.id)
  }
})

test("the optional outreach question uses the original position and precedes the final cover letter", () => {
  const form = {
    ...makeForm(),
    title: "Application questionnaire",
    relatedPositionTitles: ["WEB developer", "Engineer"],
  }
  const fields = getJobQuestionFields(form)
  assert.deepEqual(fields.at(-2), {
    id: "outreach:email_companies",
    label: "Send emails to companies and ask if they are hiring WEB developer",
    type: "yes_no",
    required: false,
  })
  assert.equal(fields.at(-1).id, "cover_letter_template")
  assert.match(getJobQuestionFields(makeForm()).at(-2).label, /hiring Accountant$/)

  const [, germany] = getOutreachLocationQuestions("Germany")
  const [, poland] = getOutreachLocationQuestions("Poland")
  assert.equal(germany.choices.length, 16)
  assert.ok(germany.choices.includes("Schleswig-Holstein") && germany.choices.includes("Hamburg"))
  assert.ok(poland.choices.includes("Mazowieckie"))
  assert.ok(!poland.choices.includes("Hamburg"))
})

test("outreach areas are required only for Yes and must belong to the selected country", () => {
  const form = makeForm()
  const payload = makeSubmission()
  const submit = fields =>
    validateJobQuestionSubmission(form, { ...payload, answers: { ...payload.answers, ...fields } })
  const location = { "outreach:country": "Germany", "outreach:areas": ["Schleswig-Holstein", "Hamburg"] }

  for (const optIn of [undefined, "No"]) {
    const result = submit({ "outreach:email_companies": optIn, ...location })
    assert.ok(result.ok)
    assert.equal(result.answers["outreach:email_companies"], optIn ?? null)
    assert.equal(Object.hasOwn(result.answers, "outreach:country"), false)
    assert.equal(Object.hasOwn(result.answers, "outreach:areas"), false)
  }

  const yes = { "outreach:email_companies": "Yes", ...location }
  const missing = submit({ ...yes, "outreach:areas": [] })
  assert.equal(missing.ok, false)
  assert.equal(missing.errors["outreach:areas"], "Choose at least one option.")

  const mismatch = submit({ ...yes, "outreach:country": "Poland" })
  assert.equal(mismatch.ok, false)
  assert.equal(mismatch.errors["outreach:areas"], "Choose from the listed options.")

  const valid = submit(yes)
  assert.ok(valid.ok)
  assert.equal(valid.answers["outreach:country"], "Germany")
  assert.deepEqual(valid.answers["outreach:areas"], ["Hamburg", "Schleswig-Holstein"])
  assert.deepEqual(
    getJobQuestionFields(form, valid.answers)
      .slice(-4)
      .map(({ id }) => id),
    ["outreach:email_companies", "outreach:country", "outreach:areas", "cover_letter_template"],
  )
})

test("fastest contact accepts a phone number, Telegram contact, or email", () => {
  const form = makeForm()
  const payload = makeSubmission()
  for (const contact of ["+49 (30) 123456", "@ada_contact", "https://t.me/ada_contact", "ada@example.com"]) {
    const result = validateJobQuestionSubmission(form, {
      ...payload,
      answers: { ...payload.answers, "contact:fastest": contact },
    })
    assert.ok(result.ok)
    assert.equal(result.answers["contact:fastest"], contact)
  }
  for (const contact of ["", "Telegram", "https://example.com/ada_contact"]) {
    const rejected = validateJobQuestionSubmission(form, {
      ...payload,
      answers: { ...payload.answers, "contact:fastest": contact },
    })
    assert.equal(rejected.ok, false)
    assert.deepEqual(Object.keys(rejected.errors), ["contact:fastest"])
  }
})

test("saved answers encrypt the entire response and use a fresh nonce each time", () => {
  const id = randomUUID()
  const key = "a1".repeat(32)
  const answers = { "contact:fastest": "applicant@example.test", experience: "Buchhaltung · Софія", skills: ["Excel"] }
  const encrypted = encryptJobQuestionAnswers(id, answers, key)
  assert.deepEqual(Object.keys(encrypted).sort(), ["_encrypted", "data"])
  assert.ok(!JSON.stringify(encrypted).includes(answers["contact:fastest"]))
  assert.notEqual(encrypted.data, encryptJobQuestionAnswers(id, answers, key).data)
  assert.deepEqual(readStoredJobQuestionAnswers(id, encrypted, key), answers)
})

test("wrong keys, swapped responses, and modified ciphertext fail authentication", () => {
  const id = randomUUID()
  const key = "a1".repeat(32)
  const stored = encryptJobQuestionAnswers(id, { first_name: "Test applicant" }, key)
  const modified = Buffer.from(stored.data, "base64url")
  modified[modified.length - 1] ^= 1
  assert.throws(() => readStoredJobQuestionAnswers(id, stored, "b2".repeat(32)))
  assert.throws(() => readStoredJobQuestionAnswers(randomUUID(), stored, key))
  assert.throws(() => readStoredJobQuestionAnswers(id, { ...stored, data: modified.toString("base64url") }, key))
  assert.throws(() => readStoredJobQuestionAnswers(id, { ...stored, _encrypted: "unsupported" }, key))
})

test("new saves require the encryption key and legacy responses still open", () => {
  const id = randomUUID()
  const answers = { first_name: "Earlier applicant", data: "An ordinary question answer" }
  assert.deepEqual(readStoredJobQuestionAnswers(id, answers, undefined), answers)
  assert.throws(() => encryptJobQuestionAnswers(id, answers, undefined), /JOB_QUESTIONS_ENCRYPTION_KEY/)
  assert.throws(() => encryptJobQuestionAnswers(id, answers, "invalid"), /JOB_QUESTIONS_ENCRYPTION_KEY/)
  const stored = encryptJobQuestionAnswers(id, answers, "a1".repeat(32))
  assert.throws(() => readStoredJobQuestionAnswers(id, stored, undefined), /JOB_QUESTIONS_ENCRYPTION_KEY/)
})

test("encryption and link signing both report a missing or invalid encryption key without showing its value", () => {
  const id = randomUUID()
  for (const operation of [
    value => signJobQuestionLink(id, value),
    value => encryptJobQuestionAnswers(id, { first_name: "Test" }, value),
  ]) {
    assert.throws(
      () => operation(undefined),
      error => {
        assert.ok(error instanceof JobQuestionError)
        assert.ok(error.message.includes("JOB_QUESTIONS_ENCRYPTION_KEY is missing"))
        return true
      },
    )
    const invalid = "fake secret value"
    assert.throws(
      () => operation(invalid),
      error => {
        assert.ok(error instanceof JobQuestionError)
        assert.ok(error.message.includes("JOB_QUESTIONS_ENCRYPTION_KEY is set but invalid"))
        assert.ok(!error.message.includes(invalid))
        return true
      },
    )
  }
})

test("Supabase save failures report a specific cause and keep provider details out of the dashboard", () => {
  const failures = [
    [401, "", "Invalid API key", /rejected the server credential.*SUPABASE_SERVICE_ROLE_KEY/],
    [
      403,
      "42501",
      "permission denied for table job_question_links",
      /denied access to public\.job_question_links.*42501/,
    ],
    [404, "PGRST205", "table not found", /schema cache is missing public\.job_question_links.*PGRST205/],
    [400, "PGRST204", "Could not find the 'question_set' column", /column "question_set".*PGRST204/],
    [400, "42703", "column job_question_links.question_set does not exist", /column "question_set".*42703/],
    [
      400,
      "23514",
      'check constraint "job_question_link_submission_check" failed',
      /job_question_link_submission_check.*23514/,
    ],
    [0, "", "TypeError: fetch failed", /could not connect to Supabase.*NEXT_PUBLIC_SUPABASE_URL/],
  ]
  for (const [status, code, message, expected] of failures) {
    const details = "sensitive provider diagnostics"
    assert.throws(
      () =>
        readJobQuestionDatabaseResult("creating a questionnaire link", { status, error: { code, message, details } }),
      error => {
        assert.ok(error instanceof JobQuestionError)
        assert.match(error.message, expected)
        assert.match(error.message, /creating a questionnaire link/)
        assert.ok(!error.message.includes(details))
        return true
      },
    )
  }
})

test("signatures bind the assigned link ID to the signing key and reject modified or malformed slugs", () => {
  const secret = "1a".repeat(32)
  const id = randomUUID()
  const slug = signJobQuestionLink(id, secret)
  assert.equal(verifyJobQuestionLink(slug, secret), id)
  assert.equal(verifyJobQuestionLink(slug, "2b".repeat(32)), null)
  assert.notEqual(signJobQuestionLink(randomUUID(), secret), slug)
  assert.equal(verifyJobQuestionLink(`${randomUUID()}.${slug.split(".")[1]}`, secret), null)
  for (const altered of [id, slug.slice(0, -1), `${slug}\n`, slug.replace(".", "/"), slug.toUpperCase()]) {
    assert.equal(verifyJobQuestionLink(altered, secret), null)
  }
  assert.throws(() => signJobQuestionLink(id, "short test key"), /ENCRYPTION_KEY/)
})

test("links signed before key derivation still work when the old secret is configured", () => {
  const id = randomUUID()
  const encryptionKey = "a1".repeat(32)
  const legacySecret = "b2".repeat(32)
  const legacySignature = createHmac("sha256", Buffer.from(legacySecret, "hex"))
    .update(`job-questions:v1:${id}`)
    .digest("base64url")
  const legacySlug = `${id}.${legacySignature}`
  assert.equal(verifyJobQuestionLink(legacySlug, encryptionKey, legacySecret), id)
  assert.equal(verifyJobQuestionLink(legacySlug, encryptionKey), null)
  const newSlug = signJobQuestionLink(id, encryptionKey)
  assert.equal(verifyJobQuestionLink(newSlug, encryptionKey, legacySecret), id)
})
