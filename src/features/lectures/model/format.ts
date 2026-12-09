/*
 * Display formatting for lecture metadata. Figma draws "42:18" (Geist Mono) and "26 أكتوبر 2026"
 * (Arabic month, Latin digits). English dates are PROPOSED ("Oct 26, 2026", as on the Dashboard).
 */

/** "m:ss" under an hour, "h:mm:ss" from one hour. `null` for missing or invalid input. */
export function formatDuration(seconds: number | null): string | null {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return null;
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

const DATE_FORMATS = {
  ar: new Intl.DateTimeFormat("ar-u-nu-latn", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }),
  en: new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }),
} as const;

/** Formats an ISO `YYYY-MM-DD` date; `null` when it does not parse. */
export function formatLectureDate(isoDate: string, locale: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return (locale === "en" ? DATE_FORMATS.en : DATE_FORMATS.ar).format(date);
}

/** "CS201 — Data Structures", or the name alone without a code. */
export function courseLabel(course: { code?: string; name: string }): string {
  return course.code ? `${course.code} — ${course.name}` : course.name;
}

/** "12.4 MB" / "820 KB": Latin digits, one decimal from 1 MB. */
export function formatFileSize(bytes: number): string {
  const mb = 1024 * 1024;
  if (bytes >= mb) return `${(bytes / mb).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
