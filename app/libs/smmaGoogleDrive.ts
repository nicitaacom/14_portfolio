import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto"
import type { User } from "@supabase/supabase-js"
import { getGoogleTotalDials, type GoogleTotalDials } from "@/libs/googleTotalDials"

export const SMMA_WORKBOOK_OWNER = "nicitaacom@gmail.com"
export type SMMATotalCalls = GoogleTotalDials | { status: "restricted" | "connect" }

export function isSMMAWorkbookOwner(user: Pick<User, "email" | "email_confirmed_at" | "identities">) {
  return Boolean(user.email_confirmed_at)
    && user.email?.toLowerCase() === SMMA_WORKBOOK_OWNER
    && Boolean(user.identities?.some(identity => {
      const email = identity.identity_data?.email
      return identity.provider === "google"
        && typeof email === "string"
        && email.toLowerCase() === SMMA_WORKBOOK_OWNER
        && identity.identity_data?.email_verified !== false
    }))
}

function refreshTokenKey(userId: string) {
  return `smma:google-drive:${userId}`
}

function storageKey(userId: string) {
  const key = process.env.DEVICE_ID_ENCRYPTION_KEY
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) throw new Error("Missing encryption key")
  return createHmac("sha256", Buffer.from(key, "hex")).update(refreshTokenKey(userId)).digest()
}

export async function setSMMAGoogleToken(userId: string, refreshToken: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", storageKey(userId), iv)
  const ciphertext = Buffer.concat([cipher.update(refreshToken, "utf8"), cipher.final()])
  const sealed = Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url")
  const { redis } = await import("@/libs/redis")
  await redis.set(refreshTokenKey(userId), sealed)
}

async function getSMMAGoogleToken(userId: string) {
  const { redis } = await import("@/libs/redis")
  const sealed = await redis.get<string>(refreshTokenKey(userId))
  if (!sealed) return null

  const payload = Buffer.from(sealed, "base64url")
  const decipher = createDecipheriv("aes-256-gcm", storageKey(userId), payload.subarray(0, 12))
  decipher.setAuthTag(payload.subarray(12, 28))
  return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8")
}

export function getSMMAGoogleOAuthClient() {
  return { clientId: process.env.GOOGLE_DIALS_CLIENT_ID, clientSecret: process.env.GOOGLE_DIALS_CLIENT_SECRET }
}

export async function getSMMATotalCalls(user: User): Promise<SMMATotalCalls> {
  if (!isSMMAWorkbookOwner(user)) return { status: "restricted" }

  return getAdminTotalCalls(user.id)
}

// the dials of 1 admin by id, no session - GET /api/stats/outreach reads it with its bearer token, getSMMATotalCalls
// above adds the workbook owner check for the dashboard
export async function getAdminTotalCalls(adminId: string): Promise<SMMATotalCalls> {
  const client = getSMMAGoogleOAuthClient()
  if (!client.clientId || !client.clientSecret) return { status: "unconfigured" }

  try {
    const getSMMAGoogleTokenResp = await getSMMAGoogleToken(adminId)
    if (!getSMMAGoogleTokenResp) return { status: "connect" }

    return await getGoogleTotalDials({ ...client, refreshToken: getSMMAGoogleTokenResp })
  } catch {
    return { status: "unavailable" }
  }
}
