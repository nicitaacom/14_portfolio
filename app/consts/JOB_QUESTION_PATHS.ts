export const JOB_QUESTIONS_PATH = "/job"
export const JOB_QUESTION_PATHS = [JOB_QUESTIONS_PATH, "/job-questions"] as const
export const JOB_QUESTION_LANGUAGE_PARAM = "lng"

export function isJobQuestionPath(pathname: string) {
  return JOB_QUESTION_PATHS.some(path => pathname.startsWith(`${path}/`))
}
