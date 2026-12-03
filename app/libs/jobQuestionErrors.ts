import type { PostgrestSingleResponse } from "@supabase/supabase-js"

// Messages on this error are written by the app and safe to show to an authenticated admin.
export class JobQuestionError extends Error {}

type KeyVariable = "JOB_QUESTIONS_SIGNING_SECRET" | "JOB_QUESTIONS_ENCRYPTION_KEY"

export function requireJobQuestionHexKey(variable: KeyVariable, value: string | undefined) {
  if (!value) {
    throw new JobQuestionError(
      `${variable} is missing from the server environment. Set it to a value generated with openssl rand -hex 32, then restart or redeploy the server.`,
    )
  }
  if (value.length !== 64 || !/^[0-9a-f]{64}$/i.test(value)) {
    throw new JobQuestionError(
      `${variable} is set but invalid. It must contain exactly 64 hexadecimal characters with no extra whitespace.`,
    )
  }
  return Buffer.from(value, "hex")
}

export function readJobQuestionDatabaseResult<T>(operation: string, result: PostgrestSingleResponse<T>): T {
  if (!result.error) return result.data

  const { status, error } = result
  if (status === 0) {
    throw new JobQuestionError(
      `The server could not connect to Supabase while ${operation}. Check NEXT_PUBLIC_SUPABASE_URL and server connectivity.`,
    )
  }
  const code = /^(?:PGRST\d{3}|[0-9A-Z]{5})$/.test(error.code) ? error.code : null
  const reason = `while ${operation} (HTTP ${status}${code ? `, ${code}` : ""}).`
  if (code === "42501" || status === 403) {
    throw new JobQuestionError(
      `Supabase denied access to public.job_question_links ${reason} Verify that SUPABASE_SERVICE_ROLE_KEY uses the service_role and that this role has grants on the table.`,
    )
  }
  if (status === 401) {
    throw new JobQuestionError(
      `Supabase rejected the server credential ${reason} Verify that SUPABASE_SERVICE_ROLE_KEY belongs to the project in NEXT_PUBLIC_SUPABASE_URL.`,
    )
  }

  switch (code) {
    case "PGRST205":
      throw new JobQuestionError(
        `Supabase’s schema cache is missing public.job_question_links ${reason} Check that NEXT_PUBLIC_SUPABASE_URL points to the project where the SQL was run, then reload its API schema cache.`,
      )
    case "42P01":
      throw new JobQuestionError(
        `PostgreSQL could not find public.job_question_links ${reason} Check that NEXT_PUBLIC_SUPABASE_URL points to the project where the SQL was run.`,
      )
    case "PGRST204":
    case "42703": {
      const column =
        /'([a-z][a-z0-9_]{0,62})' column/.exec(error.message)?.[1] ??
        /column "([a-z][a-z0-9_]{0,62})"/.exec(error.message)?.[1] ??
        /column (?:job_question_links\.)?([a-z][a-z0-9_]{0,62}) does not exist/.exec(error.message)?.[1]
      const field = column ? `column "${column}"` : "a required column"
      const source = code === "PGRST204" ? "Supabase’s schema cache" : "PostgreSQL"
      throw new JobQuestionError(
        `${source} could not find ${field} on public.job_question_links ${reason} Compare that table with 20261202000000_job_question_links.sql.`,
      )
    }
    case "23514": {
      const constraint = /constraint "([a-z][a-z0-9_]{0,62})"/.exec(error.message)?.[1]
      throw new JobQuestionError(
        constraint
          ? `PostgreSQL rejected the row because the "${constraint}" check failed ${reason}`
          : `A PostgreSQL check rejected the row ${reason}`,
      )
    }
    case "23505":
      throw new JobQuestionError(`PostgreSQL reported a duplicate value for a unique field ${reason}`)
    case "PGRST116":
      throw new JobQuestionError(`Supabase returned an unexpected number of rows ${reason}`)
    default:
      throw new JobQuestionError(`Supabase returned an error ${reason}`)
  }
}
