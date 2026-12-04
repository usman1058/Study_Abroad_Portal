export function parsePassportExpiry(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export const PASSPORT_EXPIRY_MESSAGE = "Enter a passport expiry date more than one year from today.";

export function hasValidPassportExpiry(value: string | Date | null | undefined, today = new Date()) {
  if (!value) return false;
  const expiry = typeof value === "string" ? parsePassportExpiry(value) : value;
  if (!expiry) return false;
  const year = today.getUTCFullYear() + 1;
  const month = today.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cutoff = Date.UTC(year, month, Math.min(today.getUTCDate(), lastDay));
  return expiry.getTime() > cutoff;
}
