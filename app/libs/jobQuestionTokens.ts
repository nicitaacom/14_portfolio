import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto"

import { requireJobQuestionHexKey } from "@/libs/jobQuestionErrors"

const UUID_V4 = "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}"
const idPattern = new RegExp(`^${UUID_V4}$`)
const slugPattern = new RegExp(`^(${UUID_V4})\\.([A-Za-z0-9_-]{43})$`)

export function isJobQuestionLinkId(id: unknown): id is string {
  return typeof id === "string" && idPattern.test(id)
}

function deriveLinkSigningKey(encryptionKey: string | undefined) {
  const masterKey = requireJobQuestionHexKey("JOB_QUESTIONS_ENCRYPTION_KEY", encryptionKey)
  return Buffer.from(hkdfSync("sha256", masterKey, Buffer.alloc(0), "job-questions:link-signing:v1", 32))
}

function linkSignature(id: string, key: Buffer) {
  return createHmac("sha256", key).update(`job-questions:v1:${id}`).digest("base64url")
}

export function signJobQuestionLink(id: string, encryptionKey: string | undefined) {
  return `${id}.${linkSignature(id, deriveLinkSigningKey(encryptionKey))}`
}

export function verifyJobQuestionLink(slug: string, encryptionKey: string | undefined, legacySigningSecret?: string) {
  const match = slugPattern.exec(slug)
  if (!match || match[0] !== slug) return null
  const [, id, signature] = match
  const received = Buffer.from(signature)
  const matchesKey = (key: Buffer) => timingSafeEqual(received, Buffer.from(linkSignature(id, key)))

  if (encryptionKey && matchesKey(deriveLinkSigningKey(encryptionKey))) return id
  if (
    legacySigningSecret &&
    matchesKey(requireJobQuestionHexKey("JOB_QUESTIONS_SIGNING_SECRET", legacySigningSecret))
  ) {
    return id
  }
  return null
}
