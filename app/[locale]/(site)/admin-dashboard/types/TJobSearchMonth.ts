export interface TJobSearchMonth {
  /** ISO year-month, e.g. "2026-06" — used as key, for sorting, and for the label */
  month: string
  totalApplications: number
  totalInterviews: number
  totalJobOffers: number | null
  /** Monthly additions require adjacent snapshots with counts for the metric. */
  applicationsAdded: number | null
  interviewsAdded: number | null
  jobOffersAdded: number | null
  /** Running mean of measured monthly application additions. */
  averageApplications: number | null
  averageApplicationsChange: number | null
  /** Interviews added / applications added × 100. null for baseline or no applications. */
  conversionRate: number | null
}
