"use server"

import { after } from "next/server"

import {
  getJobQuestionCvError,
  JOB_QUESTION_CV_DATA_ID,
  JOB_QUESTION_CV_ID,
  JOB_QUESTION_CV_NAME_ID,
} from "@/libs/jobQuestionCv"
import { completeJobQuestionLink, readPublicJobQuestionLink } from "@/libs/jobQuestionsDatabase"
import { validateJobQuestionSubmission, type JobQuestionErrors } from "@/libs/jobQuestions"

import { DEFAULT_LOCALE, type TLocale } from "@/locales/config"
import { isLocale } from "@/locales/helpers"
import { jobQuestionFormCopy } from "@/locales/jobQuestionForm"
import { sendTelegramMessage } from "@/utils/sendTelegramMessage"

type SubmitResult =
  | { status: "submitted" | "completed" | "unavailable" }
  | { status: "error"; message: string; errors: JobQuestionErrors }

async function notifyQuestionnaireCompleted(id: string) {
  const message = `Questionnaire filled out · <code>${id.slice(0, 8)}</code>\nOpen Admin Dashboard → Job Questions to view the response.`
  const telegramResp = await sendTelegramMessage(message, AbortSignal.timeout(5_000)).catch(() => null)
  if (!telegramResp?.ok) {
    console.error("Questionnaire completion notification failed", { linkId: id, status: telegramResp?.status })
  }
}

export async function submitJobQuestionFormAction(
  slug: string,
  payload: unknown,
  cv?: File | null,
  language: TLocale = DEFAULT_LOCALE,
): Promise<SubmitResult> {
  if (typeof slug !== "string") return { status: "unavailable" }

  const locale = isLocale(language) ? language : DEFAULT_LOCALE
  const copy = jobQuestionFormCopy[locale]

  try {
    const link = await readPublicJobQuestionLink(slug)
    if (!link) return { status: "unavailable" }
    if (link.status === "completed") return { status: "completed" }

    const validated = validateJobQuestionSubmission(link.question_set, payload, locale)
    if (!validated.ok) return { status: "error", message: validated.message, errors: validated.errors }
    if (cv != null) {
      const error = await getJobQuestionCvError(cv)
      if (error) {
        return {
          status: "error",
          message: copy.correctFields,
          errors: { [JOB_QUESTION_CV_ID]: error },
        }
      }
      validated.answers[JOB_QUESTION_CV_NAME_ID] = cv.name
      validated.answers[JOB_QUESTION_CV_DATA_ID] = Buffer.from(await cv.arrayBuffer()).toString("base64")
    }
    const completed = await completeJobQuestionLink(link.id, validated.answers, locale)
    if (completed) {
      after(() => notifyQuestionnaireCompleted(link.id))
      return { status: "submitted" }
    }

    const current = await readPublicJobQuestionLink(slug)
    return { status: current?.status === "completed" ? "completed" : "unavailable" }
  } catch {
    return { status: "error", message: copy.saveError, errors: {} }
  }
}
