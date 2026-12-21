"use server"

import { headers } from "next/headers"
import { redisKey } from "@/classes/RedisKey/RedisKey"
import { hasGiveawayEnded, parseGiveawayEntry } from "@/libs/giveaway"
import { consumeRateLimit, getRequestIp } from "@/libs/rateLimitServer"
import { redis } from "@/libs/redis"

export async function submitGiveawayAction(input: unknown) {
  if (hasGiveawayEnded()) return "ended"

  const entry = parseGiveawayEntry(input)
  if (typeof entry === "string") return entry

  try {
    const limit = await consumeRateLimit({ limiterName: "giveawaySubmit", ip: getRequestIp(await headers()) })
    if (!limit.success) return "rateLimited"

    const { email, ...answers } = entry
    // Reuse a random ID on retries so Google can deduplicate without receiving an email.
    const key = redisKey.getGiveawayEntriesKey()
    const transactionId = crypto.randomUUID()
    const inserted = await redis.hsetnx(key, email, {
      ...answers,
      submittedAt: new Date().toISOString(),
      transactionId,
    })
    if (inserted) return { transactionId }
    const original = await redis.hget<{ transactionId?: string }>(key, email)
    return { transactionId: original?.transactionId ?? null }
  } catch {
    // Upstash errors can include the entire command, including the entrant's email.
    console.error("Could not save giveaway entry")
    return "failed"
  }
}
