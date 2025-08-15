export function safeParseInt(text?: string): number | undefined {
  if (!text) return undefined;
  const cleaned = text.replace(/,/g, '').trim();
  const n = parseInt(cleaned, 10);
  return Number.isNaN(n) ? undefined : n;
}
