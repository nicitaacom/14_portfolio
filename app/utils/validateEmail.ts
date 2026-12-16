export function validateEmail(email: string): true | string {
  if (!email || email.length > 254) return "It's no email or it's length more than 254 characters"

  if (email.endsWith("@undefined")) {
    return (
      `Looks like your EEC environment is not set yet.\nPlease click "Account" -> "Remove SK" -> refresh page` +
      ` -> "Forgot secret key??".
    Received: ${email}`
    )
  }

  const emailParts = email.split("@")
  if (emailParts.length !== 2) return "Email must have exactly 1 @ symbol"
  const [localPart, domainPart] = emailParts

  if (!localPart?.trim()) return "Email part must exist e.g email@domain.com"
  if (localPart.includes("..")) return "Email part should not contain consecutive dots (..)"
  if (localPart.startsWith(".") || localPart.endsWith(".")) return "Email part must not start or end with a dot"

  if (!domainPart?.trim()) return "Domain part must exist e.g email@domain.com"
  if (domainPart.includes("..")) return "Domain part should not contain consecutive dots (..)"
  if (domainPart.startsWith(".") || domainPart.endsWith(".")) return "Domain part must not start or end with a dot"

  if (!/^[a-zA-Z0-9._%+-]+$/.test(localPart)) return "Email part contains invalid characters"
  if (!/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(domainPart)) return "Domain part is invalid e.g domain.com"

  return true
}
