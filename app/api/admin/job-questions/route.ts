import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"

import { parseAdminUserIdArr } from "@/libs/adminAuth"
import { JobQuestionError } from "@/libs/jobQuestionErrors"
import { isJobQuestionLinkId } from "@/libs/jobQuestionTokens"
import { parseJobQuestionJson } from "@/libs/jobQuestions"
import {
  createJobQuestionLink,
  duplicateJobQuestionLink,
  listJobQuestionLinks,
  readJobQuestionCv,
  readJobQuestionResponse,
  revokeJobQuestionLink,
} from "@/libs/jobQuestionsDatabase"
import supabaseServer from "@/libs/supabaseServer"
import { DEFAULT_LOCALE } from "@/locales/config"
import { isLocale } from "@/locales/helpers"

const headers = { "Cache-Control": "private, no-store" }

function failure(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status, headers })
}

function operationFailure(operation: string, error: unknown) {
  if (error instanceof JobQuestionError) return failure(error.message, 503)

  const reference = randomUUID()
  const stackFrames =
    error instanceof Error
      ? error.stack
          ?.split("\n")
          .slice(1)
          .filter(line => /^\s+at /.test(line))
      : undefined
  console.error("Unexpected Job Questions server error", { reference, operation, stackFrames })
  return failure(
    `An unexpected server error occurred while ${operation}. Look up ${reference} in the server logs.`,
    500,
  )
}

async function authorizeAdmin() {
  const { data, error } = await (await supabaseServer()).auth.getUser()
  if (error || !data.user?.id) return failure("Authentication required.", 401)
  if (!parseAdminUserIdArr(process.env.ADMIN_USER_ID_ARR).includes(data.user.id)) {
    return failure("Admin access required.", 403)
  }
  return null
}

export async function GET(request: Request) {
  const denied = await authorizeAdmin()
  if (denied) return denied

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  try {
    if (id !== null) {
      if (!isJobQuestionLinkId(id)) return failure("Invalid link ID.", 400)
      if (searchParams.get("cv") === "1") {
        const cv = await readJobQuestionCv(id)
        if (!cv) return failure("CV not found for this response.", 404)
        const name = encodeURIComponent(cv.fileName).replace(
          /[!'()*]/g,
          character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
        )
        return new NextResponse(cv.bytes, {
          headers: {
            ...headers,
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="CV.pdf"; filename*=UTF-8''${name}`,
            "X-Content-Type-Options": "nosniff",
          },
        })
      }
      const response = await readJobQuestionResponse(id)
      if (!response) return failure("Completed response not found.", 404)
      return NextResponse.json({ ok: true, response }, { headers })
    }

    const rawPage = searchParams.get("page") ?? "0"
    const page = Number(rawPage)
    if (!/^\d{1,8}$/.test(rawPage)) return failure("Invalid page.", 400)
    const list = await listJobQuestionLinks(page)
    return NextResponse.json({ ok: true, ...list }, { headers })
  } catch (error) {
    return operationFailure(id === null ? "loading questionnaire links" : "loading a completed response", error)
  }
}

export async function POST(request: Request) {
  const denied = await authorizeAdmin()
  if (denied) return denied
  const origin = request.headers.get("origin")
  if (origin && origin !== new URL(request.url).origin) return failure("Cross-origin request rejected.", 403)
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return failure("Send a JSON request.", 415)
  }

  let input: { action?: unknown; json?: unknown; id?: unknown }
  try {
    const value: unknown = await request.json()
    if (!value || typeof value !== "object" || Array.isArray(value)) return failure("Invalid request.", 400)
    input = value
  } catch {
    return failure("Invalid JSON request.", 400)
  }

  try {
    if (input.action === "create") {
      if (typeof input.json !== "string") return failure("Paste the question JSON.", 400)
      const language = request.headers.get("X-Next-Locale")
      const locale = language && isLocale(language) ? language : DEFAULT_LOCALE
      const parsed = parseJobQuestionJson(input.json, locale)
      if (!parsed.ok) {
        return NextResponse.json({ ok: false, errors: parsed.errors }, { status: 400, headers })
      }
      const link = await createJobQuestionLink(parsed.form)
      return NextResponse.json({ ok: true, link }, { status: 201, headers })
    }

    if (!isJobQuestionLinkId(input.id)) return failure("Invalid link ID.", 400)
    if (input.action === "duplicate") {
      const link = await duplicateJobQuestionLink(input.id)
      if (!link) return failure("Link not found.", 404)
      return NextResponse.json({ ok: true, link }, { status: 201, headers })
    }
    if (input.action === "revoke") {
      const revoked = await revokeJobQuestionLink(input.id)
      if (!revoked) return failure("This link is no longer available. Refresh the list to see its current status.", 409)
      return NextResponse.json({ ok: true }, { headers })
    }
    return failure("Invalid action.", 400)
  } catch (error) {
    const operation = input.action === "revoke" ? "revoking a questionnaire link" : "creating a questionnaire link"
    return operationFailure(operation, error)
  }
}
