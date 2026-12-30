/** Total hours per skill, e.g. { htmlcss: 8190, next: 6621, supabase: 412 } */
export type TSkillHours = Record<string, number>

export interface TCodingHoursMonth {
  /** ISO year-month from the 1st line of hours-and-applications.ts, e.g. "2026-11" */
  month: string
  totals: TSkillHours
  /** Hours added in this month per skill. null without the month before. */
  added: TSkillHours | null
  /** Hours coded in this month. null without the month before. */
  codingHours: number | null
  /** codingHours against the month before, plus or minus. */
  codingHoursChange: number | null
}
