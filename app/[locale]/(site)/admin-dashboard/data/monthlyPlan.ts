export const PLAN_LABELS = ["Ожидание", "Реальность", "Reverse engineer", "Reverse engineer real"] as const
export type TPlanLabel = (typeof PLAN_LABELS)[number]

export const PLAN_TEMPLATE = PLAN_LABELS.map(label => `${label}: `).join("\n\n")

const LABEL_LINE_REGEX = new RegExp(`^\\s*(${PLAN_LABELS.join("|")})\\s*:(.*)$`, "i")

/** "0 emails | 4000 CC | music" or "0 emails + 1000 CC" -> 1 item per goal */
function splitItems(text: string) {
  const separator = / \| /.test(text) ? /\s+\|\s+/ : /\s+\+\s+/
  return text.split(separator).map(item => item.trim()).filter(Boolean)
}

/**
 * The text of a month, the way he types it -> table rows, 1 goal per row:
 * item 1 of "Ожидание" stands next to item 1 of "Реальность", "Reverse engineer" and "Reverse engineer real".
 * Lines above the 1st label are notes.
 */
export function parseMonthlyPlan(text: string) {
  const items: Record<TPlanLabel, string[]> = {
    "Ожидание": [],
    "Реальность": [],
    "Reverse engineer": [],
    "Reverse engineer real": [],
  }
  const notes: string[] = []
  let current: TPlanLabel | null = null

  for (const line of text.split("\n")) {
    const match = LABEL_LINE_REGEX.exec(line)
    if (match) current = PLAN_LABELS.find(label => label.toLowerCase() === match[1].toLowerCase()) ?? null
    const content = (match ? match[2] : line).trim()
    if (!content) continue
    if (current) items[current].push(...splitItems(content))
    else notes.push(content)
  }

  const rowCount = Math.max(...PLAN_LABELS.map(label => items[label].length))
  const rows = Array.from({ length: rowCount }, (_, index) => PLAN_LABELS.map(label => items[label][index] ?? null))
  return { rows, notes: notes.join("\n") }
}

/** The months to choose from, newest first: the next one to plan it, this one, the last one, and every one with data. */
export function getPlanMonths(monthsWithData: string[], today: Date) {
  const nearMonths = [1, 0, -1].map(offset =>
    new Date(Date.UTC(today.getFullYear(), today.getMonth() + offset, 1)).toISOString().slice(0, 7),
  )
  return [...new Set([...nearMonths, ...monthsWithData])].sort().reverse()
}
