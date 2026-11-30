/**
 * Strips personal identifiers from text before it is sent to the AI provider.
 * Every Gemini call goes through this (see generateAIResponse), so no route or
 * component can forget it. Clinical content (rates, rhythms, findings) is kept.
 */
const PATTERNS: Array<[RegExp, string]> = [
  // Email addresses
  [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]"],
  // UUIDs (user, course, institution, attempt IDs)
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, "[id]"],
  // JSON fields that carry identity or IDs
  [
    /("(?:student_?name|student_?email|educator_?name|educator_?email|full_?name|first_?name|last_?name|display_?name|email|user_?id|student_?id|institution_?id|course_?id|attempt_?id)"\s*:\s*)"[^"]*"/gi,
    '$1"[redacted]"',
  ],
  // URLs (may carry tokens or names in the path/query)
  [/https?:\/\/\S+/gi, "[url]"],
  // Phone numbers
  [/(?<!\d)\+?\d[\d\s().-]{8,}\d(?!\d)/g, "[phone]"],
  // Long digit runs such as student numbers or MRNs (7+ digits)
  [/\b\d{7,}\b/g, "[number]"],
  // Self-introductions: "my name is Jane Doe", "I'm Jane Doe"
  [/\b(my name is|i am called|this is)\s+[A-Z][A-Za-zÀ-ɏ'-]+(?:\s+[A-Z][A-Za-zÀ-ɏ'-]+){0,2}/g, "$1 [name]"],
]

export function redactPII(text: string): string {
  if (!text) return text
  return PATTERNS.reduce((out, [re, sub]) => out.replace(re, sub), text)
}
