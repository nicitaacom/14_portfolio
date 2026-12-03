export const MAX_JOB_QUESTION_CV_BYTES = 5 * 1024 * 1024
export const JOB_QUESTION_CV_ID = "attachment:cv"
export const JOB_QUESTION_CV_NAME_ID = "attachment:cv_name"
export const JOB_QUESTION_CV_DATA_ID = "attachment:cv_data"

export async function getJobQuestionCvError(file: unknown): Promise<"invalidCv" | "largeCv" | null> {
  if (
    !(file instanceof File) ||
    !/\.pdf$/i.test(file.name) ||
    /[/\\\p{Cc}]/u.test(file.name) ||
    file.name.length > 200
  ) {
    return "invalidCv"
  }
  if (file.size > MAX_JOB_QUESTION_CV_BYTES) return "largeCv"
  return (await file.slice(0, 5).text()) === "%PDF-" ? null : "invalidCv"
}
