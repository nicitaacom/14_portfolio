import { validateEmail } from "@/utils/validateEmail"

export type GiveawayEntry = {
  email: string
  github: string | null
  daily: boolean
  submittedAt: string
}

export type GiveawayResults = {
  entries: GiveawayEntry[]
  winner: string | null
}

export function parseGiveawayEntry(input: unknown) {
  if (!input || typeof input !== "object" || !("email" in input) || typeof input.email !== "string") {
    return "invalidEmail"
  }
  const email = input.email.trim()
  if (validateEmail(email) !== true) return "invalidEmail"

  const github = "github" in input ? input.github : ""
  if (typeof github !== "string" || github.length > 512) return "invalidGithub"
  const link = github.trim()
  const path = link.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([a-z\d][a-z\d-]*(?:[/?#][^\s\\]*)?)$/i)?.[1]
  if (link && !path) return "invalidGithub"

  if (!("daily" in input) || input.daily !== true) return "dailyRequired"

  return { email: email.toLowerCase(), github: path ? `https://github.com/${path}` : null, daily: input.daily }
}
