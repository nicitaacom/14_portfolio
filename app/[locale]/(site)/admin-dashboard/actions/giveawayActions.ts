"use server"

import { redisKey } from "@/classes/RedisKey/RedisKey"
import { AdminAnalyticsAccessError, withAdminAnalyticsAccess } from "@/libs/adminAnalyticsAccess"
import type { GiveawayEntry, GiveawayResults } from "@/libs/giveaway"
import { redis } from "@/libs/redis"
import supabaseServer from "@/libs/supabaseServer"
import { validateEmail } from "@/utils/validateEmail"

const entriesKey = redisKey.getGiveawayEntriesKey()
const winnerKey = redisKey.getGiveawayWinnerKey()

async function asAdmin<T>(operation: () => Promise<T>) {
  const client = await supabaseServer()
  try {
    return await withAdminAnalyticsAccess(() => client.auth.getUser(), process.env.ADMIN_USER_ID_ARR, operation)
  } catch (error) {
    if (error instanceof AdminAnalyticsAccessError) return null
    throw error
  }
}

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
