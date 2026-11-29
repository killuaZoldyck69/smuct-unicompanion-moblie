export interface ConsultationSlotInput {
  day?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}

export interface ConsultationSlotDisplay {
  day: string;
  time: string;
}

const MERIDIEM_PATTERN = /\b(am|pm)\b/gi;

/** Normalizes "10:00 am" / "01:00 PM" into consistent uppercase meridiem text. */
export function normalizeTimeText(value?: string | null): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return "";
  return trimmed.replace(MERIDIEM_PATTERN, (match) => match.toUpperCase());
}

/** Converts structured consultation slots into display rows (one per day). */
export function toConsultationRows(
  slots?: readonly ConsultationSlotInput[] | null,
): ConsultationSlotDisplay[] {
  if (!Array.isArray(slots)) return [];
  const rows: ConsultationSlotDisplay[] = [];
  for (const slot of slots) {
    const day = slot?.day?.trim();
    if (!day) continue;
    const start = normalizeTimeText(slot.startTime);
    const end = normalizeTimeText(slot.endTime);
    const time = start && end ? `${start} – ${end}` : start || "Time not set";
    rows.push({ day, time });
  }
  return rows;
}

/** Keeps only digits and a leading "+" so the value is safe for a tel: URL. */
export function sanitizePhoneForDial(phone?: string | null): string {
  const trimmed = phone?.trim() ?? "";
  if (!trimmed) return "";
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 5) return "";
  return hasPlus ? `+${digits}` : digits;
}

/** Basic email shape check before opening a mailto: URL. */
export function isDialableEmail(email?: string | null): boolean {
  const trimmed = email?.trim() ?? "";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/** Joins non-empty parts with a middle dot, e.g. "Lecturer · CSE". */
export function joinMetaParts(
  parts: readonly (string | null | undefined)[],
): string {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}

/** Returns "Batch 31 · Sec B", "Batch 31", "Sec B", or "" when both missing. */
export function formatBatchSection(
  batch?: string | null,
  section?: string | null,
): string {
  const b = batch?.trim();
  const s = section?.trim();
  return joinMetaParts([b ? `Batch ${b}` : "", s ? `Sec ${s}` : ""]);
}
