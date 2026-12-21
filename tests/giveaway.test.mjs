import assert from "node:assert/strict"
import test from "node:test"

import { hasGiveawayEnded, parseGiveawayEntry } from "../app/libs/giveaway.ts"
import { validateEmail } from "../app/utils/validateEmail.ts"

test("entries close at the start of 25 December 2026 in Berlin, regardless of visitor time zone", () => {
  const midnight = Date.parse("2026-12-24T23:00:00Z")
  assert.equal(hasGiveawayEnded(midnight - 1), false)
  assert.equal(hasGiveawayEnded(midnight), true)
  assert.equal(hasGiveawayEnded(midnight + 1), true)
})

test("email validation handles the 254-character boundary and rejects malformed addresses", () => {
  assert.equal(validateEmail("dev.name+tag_1@my-domain.example"), true)
  assert.equal(validateEmail("a".repeat(242) + "@example.com"), true)
  for (const email of [
    "",
    "a".repeat(243) + "@example.com",
    "missing",
    "@example.org",
    "dev@",
    "dev@@example.org",
    ".dev@example.org",
    "dev.@example.org",
    "d..ev@example.org",
    "dev@.example.org",
    "dev@example.org.",
    "dev@example..org",
    "d ev@example.org",
    "dev@localhost",
    "dev@site.c",
    "dev@site_name.org",
  ]) {
    assert.equal(typeof validateEmail(email), "string", email)
  }
  assert.match(validateEmail("dev@undefined"), /EEC/)
})

test("email is required and normalized, and GitHub is optional", () => {
  const expected = { email: "dev+tag@example.org", github: null, daily: true }
  assert.deepEqual(parseGiveawayEntry({ email: " Dev+Tag@Example.org ", daily: true }), expected)
  assert.deepEqual(parseGiveawayEntry({ email: expected.email, github: "  ", daily: true }), expected)
  for (const input of [null, [], {}, { email: 123 }, { email: "    " }, { email: "dev@undefined" }]) {
    assert.equal(parseGiveawayEntry(input), "invalidEmail")
  }
})

test("daily Codex use must be explicitly confirmed", () => {
  const email = "dev@example.org"
  assert.equal(parseGiveawayEntry({ email }), "dailyRequired")
  for (const daily of [false, "false", "true", 1, null, undefined]) {
    assert.equal(parseGiveawayEntry({ email, daily }), "dailyRequired")
  }
})

test("entries keep valid GitHub links and checkbox answers, ignoring client-supplied winner or timestamp", () => {
  const email = "dev@example.org"
  for (const github of ["github.com/my-user", "https://github.com/my-user", " HTTP://WWW.GITHUB.COM/my-user "]) {
    assert.deepEqual(parseGiveawayEntry({ email, github, daily: true, winner: true, submittedAt: "fake" }), {
      email,
      github: "https://github.com/my-user",
      daily: true,
    })
  }
  const repo = "https://github.com/my-user/example-repo"
  assert.equal(parseGiveawayEntry({ email, github: repo, daily: true }).github, repo)
})

test("invalid GitHub hosts and dangerous schemes are rejected", () => {
  const email = "dev@example.org"
  for (const github of [
    123,
    false,
    "github.com/",
    "https://github.com.example.org/user",
    "https://github.com@wrong.org/user",
    "javascript:alert(1)",
    "https://example.org/github.com/user",
    "github.com/u ser",
    "github.com/" + "a".repeat(512),
  ]) {
    assert.equal(parseGiveawayEntry({ email, github, daily: true }), "invalidGithub")
  }
})
