const assert = require("node:assert/strict")
const test = require("node:test")
const { Linter } = require("eslint")
const rule = require("../eslint-rules/require-i18n")

function lint(code, options = {}) {
  const linter = new Linter()
  linter.defineRule("require-i18n", rule)
  return linter.verify(code, {
    parserOptions: { ecmaVersion: 2022, ecmaFeatures: { jsx: true } },
    rules: { "require-i18n": ["error", options] },
  })
}

test("require-i18n rejects literal JSX content, expressions, and accessible names", () => {
  const messages = lint(`
    <div title={ready ? "Done" : t("loading")} aria-label="Öffnen">
      Required
      {ready && "Gotowe"}
      {\`Show more (\${count})\`}
      <input placeholder={"Введіть адресу"} />
      <span>{label ?? "Будь ласка"}</span>
    </div>
  `)
  assert.equal(messages.length, 7)
  assert.ok(messages.every(message => message.messageId === "untranslated"))
})

test("require-i18n allows translations, links, technical attributes, and approved proper names", () => {
  const messages = lint(
    `<a href="/job" className={enabled ? "active" : "muted"} title={t("help")}>
      {enabled ? t("open") : data.label}
      {"https://example.com"}
      {"legal@example.com"}
      <span>GitHub</span>
      <span>{` +
      "`" +
      `\${date} · \${time}` +
      "`" +
      `}</span>
    </a>`,
    { ignore: ["GitHub"] },
  )
  assert.deepEqual(messages, [])
})
