import { allCountries } from "country-region-data"

import type { JobQuestion, JobQuestionForm } from "@/libs/jobQuestions"
import type { TLocale } from "@/locales/config"

export const OUTREACH_EMAIL_ID = "outreach:email_companies"
export const OUTREACH_COUNTRY_ID = "outreach:country"
export const OUTREACH_AREAS_ID = "outreach:areas"
export const DEFAULT_OUTREACH_COUNTRY = "Germany"

const areasByCountry = new Map<string, string[]>(
  allCountries.map(([name, , regions]) => [name, regions.length ? regions.map(([area]) => area) : ["Entire country"]]),
)
const countries = [...areasByCountry.keys()]

export function getOutreachCountryLabels(locale: TLocale): Record<string, string> {
  const displayNames = new Intl.DisplayNames(locale === "ua" ? "uk" : locale, { type: "region" })
  return Object.fromEntries(allCountries.map(([name, code]) => [name, displayNames.of(code) ?? name]))
}

export function getOutreachEmailQuestion(
  form: JobQuestionForm,
  wording = "Send emails to companies and ask if they are hiring {position}",
): JobQuestion {
  const jobTitle = form.relatedPositionTitles?.[0] || form.title.replace(/\s+questions$/i, "")
  return {
    id: OUTREACH_EMAIL_ID,
    label: wording.replace("{position}", () => jobTitle),
    type: "yes_no",
    required: false,
  }
}

export function getOutreachLocationQuestions(country: unknown, required = true): JobQuestion[] {
  const areas = typeof country === "string" ? (areasByCountry.get(country) ?? []) : []
  return [
    { id: OUTREACH_COUNTRY_ID, label: "Country", type: "select", choices: countries, required },
    {
      id: OUTREACH_AREAS_ID,
      label: "Please specify the area(s) where you want emails to be sent",
      type: "checkboxes",
      choices: areas,
      required,
    },
  ]
}
