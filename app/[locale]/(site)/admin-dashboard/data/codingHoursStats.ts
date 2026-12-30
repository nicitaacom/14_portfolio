import type { TCodingHoursMonth, TSkillHours } from "../types/TCodingHoursMonth"

/**
 * hours-and-applications.ts as text (one commit of it) -> its month + the hours of every skill.
 * The month is the 1st line "// 2026-11-01 until 2026-11-30", never the commit date: WakaTime emails come days later.
 */
export function parseHoursFile(source: string): { month: string; totals: TSkillHours } | null {
  const month = /^\/\/ (\d{4}-(?:0[1-9]|1[0-2]))-\d{2} until /.exec(source)?.[1]
  const hoursBlock = /export const hours = \{([\s\S]*?)\n\}/.exec(source)?.[1]
  if (!month || !hoursBlock) return null

  const totals = Object.fromEntries(
    [...hoursBlock.matchAll(/(\w+): (\d+)/g)].map(([, skill, hours]) => [skill, Number(hours)]),
  )
  return Object.keys(totals).length ? { month, totals } : null
}

function isNextMonth(previous: string, month: string) {
  const [previousYear, previousMonth] = previous.split("-").map(Number)
  const [year, monthNumber] = month.split("-").map(Number)
  return year * 12 + monthNumber - (previousYear * 12 + previousMonth) === 1
}

/** @param sources the file at every commit, newest commit first - a month's newest commit is the one that counts */
export function buildCodingHours(sources: string[]): TCodingHoursMonth[] {
  const totalsByMonth = new Map<string, TSkillHours>()
  for (const source of sources) {
    const parsed = parseHoursFile(source)
    if (parsed && !totalsByMonth.has(parsed.month)) totalsByMonth.set(parsed.month, parsed.totals)
  }

  const months: TCodingHoursMonth[] = []
  for (const [month, totals] of [...totalsByMonth].sort(([a], [b]) => a.localeCompare(b))) {
    const previous = months.at(-1)
    if (!previous || !isNextMonth(previous.month, month)) {
      months.push({ month, totals, added: null, codingHours: null, codingHoursChange: null })
      continue
    }

    const added = Object.fromEntries(
      Object.entries(totals).map(([skill, hours]) => [skill, hours - (previous.totals[skill] ?? 0)]),
    )
    // 1 hour of a Next.js project counts for HTML & CSS, Next.js and TypeScript at once, so a sum would triple it
    const codingHours = Math.max(...Object.values(added))
    const codingHoursChange = previous.codingHours === null ? null : codingHours - previous.codingHours
    months.push({ month, totals, added, codingHours, codingHoursChange })
  }

  return months
}
