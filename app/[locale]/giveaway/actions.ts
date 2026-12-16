"use server"

import { headers } from "next/headers"
import { redisKey } from "@/classes/RedisKey/RedisKey"
import { parseGiveawayEntry } from "@/libs/giveaway"
import { consumeRateLimit, getRequestIp } from "@/libs/rateLimitServer"
import { redis } from "@/libs/redis"

export async function submitGiveawayAction(input: unknown) {
  const entry = parseGiveawayEntry(input)
  if (typeof entry === "string") return entry

  try {
    const limit = await consumeRateLimit({ limiterName: "giveawaySubmit", ip: getRequestIp(await headers()) })
    if (!limit.success) return "rateLimited"

    const { email, ...answers } = entry
    // Keep the first submission without revealing who entered on subsequent requests.
    await redis.hsetnx(redisKey.getGiveawayEntriesKey(), email, { ...answers, submittedAt: new Date().toISOString() })
    return "success"
  } catch {
    // Upstash errors can include the entire command, including the entrant's email.
    console.error("Could not save giveaway entry")
    return "failed"
  }
}
