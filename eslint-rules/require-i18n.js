/** Flags user-facing JSX literals that bypass the locale system. */
module.exports = {
  meta: {
    type: "problem",
    docs: { description: "Require translations for user-facing JSX text" },
    schema: [
      {
        type: "object",
        properties: { ignore: { type: "array", items: { type: "string" } } },
        additionalProperties: false,
      },
    ],
    messages: { untranslated: "User-facing text must come from the locale system." },
  },

  create(context) {
    const configuredIgnore = new Set(context.options[0]?.ignore ?? [])
    const userFacingAttributes = new Set([
      "alt",
      "aria-description",
      "aria-label",
      "aria-placeholder",
      "aria-roledescription",
      "aria-valuetext",
      "ariaLabel",
      "badge",
      "deadline",
      "description",
      "emptyLabel",
      "emptyText",
      "heading",
      "helpText",
      "label",
      "labelText",
      "message",
      "placeholder",
      "selectPlaceholder",
      "subtitle",
      "taskLabel",
      "text",
      "title",
      "tooltip",
      "tooltiptext",
    ])

    function reportText(node, value) {
      const text = value?.trim()
      if (!text || configuredIgnore.has(text) || !/\p{L}/u.test(text)) return
      if (/^(?:(?:https?:\/\/|mailto:|tel:|\/)[^\s]*|#[\w-]+)$/i.test(text)) return
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return
      context.report({ node, messageId: "untranslated" })
    }

    function checkExpression(node) {
      switch (node?.type) {
        case "Literal":
          if (typeof node.value === "string") reportText(node, node.value)
          break
        case "TemplateLiteral":
          for (const part of node.quasis) reportText(part, part.value.cooked)
          for (const expression of node.expressions) checkExpression(expression)
          break
        case "ConditionalExpression":
          checkExpression(node.consequent)
          checkExpression(node.alternate)
          break
        case "LogicalExpression":
          if (node.operator !== "&&") checkExpression(node.left)
          checkExpression(node.right)
          break
        case "BinaryExpression":
          if (node.operator === "+") {
            checkExpression(node.left)
            checkExpression(node.right)
          }
          break
        case "ArrayExpression":
          for (const element of node.elements) checkExpression(element)
          break
        case "TSAsExpression":
        case "TSTypeAssertion":
        case "TSNonNullExpression":
        case "TSSatisfiesExpression":
          checkExpression(node.expression)
          break
      }
    }

    return {
      JSXText(node) {
        reportText(node, node.value)
      },
      JSXExpressionContainer(node) {
        if (node.parent.type !== "JSXAttribute") checkExpression(node.expression)
      },
      JSXAttribute(node) {
        if (!userFacingAttributes.has(node.name.name)) return
        checkExpression(node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value)
      },
    }
  },
}
