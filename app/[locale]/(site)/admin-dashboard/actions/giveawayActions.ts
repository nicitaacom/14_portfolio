"use server"

import { redisKey } from "@/classes/RedisKey/RedisKey"
import { asAdmin } from "@/libs/asAdmin"
import type { GiveawayEntry, GiveawayResults } from "@/libs/giveaway"
import { redis } from "@/libs/redis"
import { validateEmail } from "@/utils/validateEmail"

const entriesKey = redisKey.getGiveawayEntriesKey()
const winnerKey = redisKey.getGiveawayWinnerKey()

export async function loadGiveawayAction(): Promise<GiveawayResults | null> {
  return asAdmin(async () => {
    const [answers, winner] = await Promise.all([
      redis.hgetall<Record<string, Omit<GiveawayEntry, "email">>>(entriesKey),
      redis.get<string>(winnerKey),
    ])
    const entries = Object.entries(answers ?? {}).map(([email, { github, daily, submittedAt }]) => ({
      email,
      github,
      daily,
      submittedAt,
    }))
    entries.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    return { entries, winner }
  })
}

export async function chooseGiveawayWinnerAction(email: string) {
  return asAdmin(async () => {
    if (typeof email !== "string" || validateEmail(email) !== true || !(await redis.hget(entriesKey, email))) {
      return false
    }
    await redis.set(winnerKey, email)
    return true
  })
}
