import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

import { JobQuestionError, requireJobQuestionHexKey } from "@/libs/jobQuestionErrors"
import type { JobQuestionAnswers } from "@/libs/jobQuestions"

const FORMAT = "aes-256-gcm-v1"
const IV_LENGTH = 12
const TAG_LENGTH = 16

// The leading underscore is reserved for storage metadata and cannot occur in a question ID.
export type EncryptedJobQuestionAnswers = { _encrypted: typeof FORMAT; data: string }
export type StoredJobQuestionAnswers = EncryptedJobQuestionAnswers | JobQuestionAnswers

export function requireJobQuestionEncryptionKey(secret: string | undefined) {
  return requireJobQuestionHexKey("JOB_QUESTIONS_ENCRYPTION_KEY", secret)
}

function answerContext(id: string) {
  return Buffer.from(`job-questions:answers:${FORMAT}:${id}`)
}

export function encryptJobQuestionAnswers(
  id: string,
  answers: JobQuestionAnswers,
  secret: string | undefined,
): EncryptedJobQuestionAnswers {
  const key = requireJobQuestionEncryptionKey(secret)
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_LENGTH })
  cipher.setAAD(answerContext(id))
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(answers), "utf8"), cipher.final()])
  return {
    _encrypted: FORMAT,
    data: Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64url"),
  }
}

export function readStoredJobQuestionAnswers(
  id: string,
  stored: StoredJobQuestionAnswers,
  secret: string | undefined,
): JobQuestionAnswers {
  // Submissions saved before encryption keep their original response format.
  if (!Object.hasOwn(stored, "_encrypted")) return stored
  if (stored._encrypted !== FORMAT || typeof stored.data !== "string" || !/^[A-Za-z0-9_-]+$/.test(stored.data)) {
    throw new JobQuestionError("The stored questionnaire response has an invalid or unsupported encryption format.")
  }

  const payload = Buffer.from(stored.data, "base64url")
  const ciphertextOffset = IV_LENGTH + TAG_LENGTH
  if (payload.length <= ciphertextOffset) {
    throw new JobQuestionError("The stored questionnaire response is truncated and cannot be decrypted.")
  }

  const key = requireJobQuestionEncryptionKey(secret)
  const decipher = createDecipheriv("aes-256-gcm", key, payload.subarray(0, IV_LENGTH), { authTagLength: TAG_LENGTH })
  decipher.setAAD(answerContext(id))
  decipher.setAuthTag(payload.subarray(IV_LENGTH, ciphertextOffset))
  let plaintext: Buffer
  try {
    plaintext = Buffer.concat([decipher.update(payload.subarray(ciphertextOffset)), decipher.final()])
  } catch {
    throw new JobQuestionError(
      "The stored response failed authentication. Verify that JOB_QUESTIONS_ENCRYPTION_KEY is the same key used to save it. A modified response will also fail this check.",
    )
  }
  return JSON.parse(plaintext.toString("utf8"))
}
