import "server-only"

import { randomUUID } from "node:crypto"
import type { SupabaseClient } from "@supabase/supabase-js"

import type { JobQuestionsDatabase } from "@/interfaces/JobQuestionsDatabase"
import { JOB_QUESTION_CV_DATA_ID, JOB_QUESTION_CV_NAME_ID } from "@/libs/jobQuestionCv"
import {
  encryptJobQuestionAnswers,
  readStoredJobQuestionAnswers,
  requireJobQuestionEncryptionKey,
} from "@/libs/jobQuestionEncryption"
import { JobQuestionError, readJobQuestionDatabaseResult } from "@/libs/jobQuestionErrors"
import { CONSENT_VERSION, JOB_QUESTION_CONSENTS, withJobQuestionProfile } from "@/libs/jobQuestions"
import type { JobQuestionAnswers, JobQuestionForm, JobQuestionLink, JobQuestionResponse } from "@/libs/jobQuestions"
import { signJobQuestionLink, verifyJobQuestionLink } from "@/libs/jobQuestionTokens"
import type { TLocale } from "@/locales/config"
import { jobQuestionFormCopy } from "@/locales/jobQuestionForm"

const LINK_LIST_COLUMNS = "id, title:question_set->>title, status, created_at, completed_at"
const PAGE_SIZE = 25

async function getJobQuestionDatabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key?.trim()) {
    throw new JobQuestionError(
      "SUPABASE_SERVICE_ROLE_KEY is missing from the server environment. Set the Supabase server key for this project and restart or redeploy the server.",
    )
  }
  if (/\s/.test(key)) {
    throw new JobQuestionError(
      "SUPABASE_SERVICE_ROLE_KEY contains whitespace. Copy the full server key from Supabase into the server environment and restart the app.",
    )
  }
  const { default: supabaseAdmin } = await import("@/libs/supabaseAdmin")
  return supabaseAdmin as unknown as SupabaseClient<JobQuestionsDatabase>
}

export async function readPublicJobQuestionLink(slug: string) {
  const id = verifyJobQuestionLink(
    slug,
    process.env.JOB_QUESTIONS_ENCRYPTION_KEY,
    process.env.JOB_QUESTIONS_SIGNING_SECRET,
  )
  if (!id) return null

  const db = await getJobQuestionDatabase()
  const data = readJobQuestionDatabaseResult(
    "loading the public questionnaire",
    await db.from("job_question_links").select("id, status, question_set").eq("id", id).maybeSingle(),
  )
  if (data?.status === "available") requireJobQuestionEncryptionKey(process.env.JOB_QUESTIONS_ENCRYPTION_KEY)
  return data?.status === "revoked" ? null : data
}

export async function completeJobQuestionLink(id: string, answers: JobQuestionAnswers, locale: TLocale) {
  const encryptedAnswers = encryptJobQuestionAnswers(id, answers, process.env.JOB_QUESTIONS_ENCRYPTION_KEY)
  const copy = jobQuestionFormCopy[locale]
  const [aiConsent, applicationsConsent] = JOB_QUESTION_CONSENTS.map(({ id }) => ({
    accepted: true as const,
    version: CONSENT_VERSION,
    wording: id === "ai" ? copy.consentAi : copy.consentApplications,
  }))
  const db = await getJobQuestionDatabase()
  return readJobQuestionDatabaseResult(
    "saving a questionnaire response",
    await db.rpc("submit_job_question_link", {
      p_id: id,
      p_answers: encryptedAnswers,
      p_ai_consent: aiConsent,
      p_applications_consent: applicationsConsent,
    }),
  )
}

export async function listJobQuestionLinks(page: number) {
  const first = page * PAGE_SIZE
  const db = await getJobQuestionDatabase()
  const data = readJobQuestionDatabaseResult(
    "loading questionnaire links",
    await db
      .from("job_question_links")
      .select(LINK_LIST_COLUMNS)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(first, first + PAGE_SIZE),
  )

  const links: JobQuestionLink[] = data.slice(0, PAGE_SIZE).map(row => ({
    id: row.id,
    title: row.title,
    status: row.status,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    slug: row.status === "available" ? signJobQuestionLink(row.id, process.env.JOB_QUESTIONS_ENCRYPTION_KEY) : null,
  }))
  return { links, hasMore: data.length > PAGE_SIZE }
}

export async function createJobQuestionLink(form: JobQuestionForm): Promise<JobQuestionLink> {
  const id = randomUUID()
  const slug = signJobQuestionLink(id, process.env.JOB_QUESTIONS_ENCRYPTION_KEY)
  const db = await getJobQuestionDatabase()
  const data = readJobQuestionDatabaseResult(
    "creating a questionnaire link",
    await db
      .from("job_question_links")
      .insert({ id, question_set: withJobQuestionProfile(form) })
      .select("created_at")
      .single(),
  )
  return { id, slug, title: form.title, status: "available", createdAt: data.created_at, completedAt: null }
}

export async function duplicateJobQuestionLink(id: string) {
  const db = await getJobQuestionDatabase()
  const data = readJobQuestionDatabaseResult(
    "reading the questionnaire to create another link",
    await db.from("job_question_links").select("question_set").eq("id", id).maybeSingle(),
  )
  return data ? createJobQuestionLink(data.question_set) : null
}

export async function revokeJobQuestionLink(id: string) {
  const db = await getJobQuestionDatabase()
  const data = readJobQuestionDatabaseResult(
    "revoking a questionnaire link",
    await db
      .from("job_question_links")
      .update({ status: "revoked" })
      .eq("id", id)
      .eq("status", "available")
      .select("id")
      .maybeSingle(),
  )
  return data !== null
}

async function readCompletedJobQuestionResponse(id: string): Promise<JobQuestionResponse | null> {
  const db = await getJobQuestionDatabase()
  const data = readJobQuestionDatabaseResult(
    "loading a completed questionnaire response",
    await db
      .from("job_question_links")
      .select("question_set, answers, ai_consent, applications_consent, completed_at")
      .eq("id", id)
      .eq("status", "completed")
      .maybeSingle(),
  )
  if (!data?.answers || !data.ai_consent || !data.applications_consent || !data.completed_at) return null
  return {
    id,
    form: data.question_set,
    answers: readStoredJobQuestionAnswers(id, data.answers, process.env.JOB_QUESTIONS_ENCRYPTION_KEY),
    consents: [data.ai_consent, data.applications_consent],
    completedAt: data.completed_at,
  }
}

export async function readJobQuestionResponse(id: string): Promise<JobQuestionResponse | null> {
  const response = await readCompletedJobQuestionResponse(id)
  if (!response) return null

  const answers = { ...response.answers }
  const cvFileName = answers[JOB_QUESTION_CV_NAME_ID]
  delete answers[JOB_QUESTION_CV_NAME_ID]
  delete answers[JOB_QUESTION_CV_DATA_ID]
  return { ...response, answers, ...(typeof cvFileName === "string" && { cvFileName }) }
}

export async function readJobQuestionCv(id: string) {
  const response = await readCompletedJobQuestionResponse(id)
  const fileName = response?.answers[JOB_QUESTION_CV_NAME_ID]
  const data = response?.answers[JOB_QUESTION_CV_DATA_ID]
  return typeof fileName === "string" && typeof data === "string"
    ? { fileName, bytes: new Uint8Array(Buffer.from(data, "base64")) }
    : null
}
