import type { EncryptedJobQuestionAnswers, StoredJobQuestionAnswers } from "@/libs/jobQuestionEncryption"
import type { JobQuestionConsent, JobQuestionForm, JobQuestionLinkStatus } from "@/libs/jobQuestions"

type LinkRow = {
  id: string
  status: JobQuestionLinkStatus
  question_set: JobQuestionForm
  answers: StoredJobQuestionAnswers | null
  ai_consent: JobQuestionConsent | null
  applications_consent: JobQuestionConsent | null
  created_at: string
  completed_at: string | null
}

// Local schema types mirror the migration without editing the generated Supabase types.
export interface JobQuestionsDatabase {
  public: {
    Tables: {
      job_question_links: {
        Row: LinkRow
        Insert: Pick<LinkRow, "id" | "question_set">
        Update: { status?: "revoked" }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      submit_job_question_link: {
        Args: {
          p_id: string
          p_answers: EncryptedJobQuestionAnswers
          p_ai_consent: JobQuestionConsent
          p_applications_consent: JobQuestionConsent
        }
        Returns: boolean
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
