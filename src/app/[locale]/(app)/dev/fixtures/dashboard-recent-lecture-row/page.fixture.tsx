import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  RecentLectureRow,
  type RecentLectureRowProps,
  type RecentLectureRowSize,
} from "@/features/dashboard/components/RecentLectureRow";
import type { StatusBadgeStatus } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";

/*
 * Development-only FIXTURE for the Recent Lecture Row (Dashboard D2, package M-02; owner-approved
 * exception 2026-12-05, limited to this one path).
 * - Not a route in production: `.fixture.tsx` is a page extension only outside production
 *   (next.config.ts). The `notFound()` below is a second guard.
 * - Layout: a fixture-only wrapper drawn like the Figma Recent Lectures card (`2482:1488`): the
 *   shared `Card` `surface` with `padding="md"` (Obsidian 88%, Sky 14%, radius 20, padding 16),
 *   holding a `<ul>` with gap 10. The real section container and its header belong to the main
 *   workstream.
 * - `?variant=`: `default` (the three Figma samples, `size="auto"`) | `statuses` (one row per
 *   status, including Failed) | `wide` / `compact` (the default rows forced to that size) | `long`
 *   (140-character Arabic title with a long Latin course, 140-character Latin title, and a row with
 *   neither course nor date).
 * - Every value is a labelled SAMPLE: Figma's own example rows (`2482:1489`, `2482:1501`,
 *   `2482:1511`, master `2482:1464`) or long test text. None is user data and nothing calls or
 *   simulates a backend. Arabic copy is verbatim from Figma; English copy and English dates are
 *   PROPOSED (README U-09) and formatted here, never by the component.
 */

export const metadata: Metadata = {
  title: "Fixture · Recent Lecture Row",
  robots: { index: false, follow: false },
};

type Variant = "default" | "statuses" | "wide" | "compact" | "long";
const VARIANTS: readonly Variant[] = ["default", "statuses", "wide", "compact", "long"];
type Lang = "ar" | "en";

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

/* Arabic: Figma 2482:1468 and Status Badge 2258:1026, verbatim. English: PROPOSED. */
const OPEN_LABEL = { ar: "فتح", en: "Open" } as const;
const STATUS_LABEL: Record<Lang, Record<StatusBadgeStatus, string>> = {
  ar: {
    ready: "جاهزة",
    processing: "قيد المعالجة",
    pending: "في الانتظار",
    failed: "فشلت المعالجة",
  },
  en: { ready: "Ready", processing: "Processing", pending: "Pending", failed: "Failed" },
};

interface SampleRow {
  title: string;
  courseLabel?: string;
  date?: { ar: string; en: string; dateTime: string };
  status: StatusBadgeStatus;
}

/* SAMPLE rows: the Figma Desktop / Tablet frames (2482:1489, 2482:1501, 2482:1511). */
const FIGMA_ROWS: readonly SampleRow[] = [
  {
    title: "Lecture 2: Derivatives",
    courseLabel: "MATH101 — Calculus",
    date: { ar: "28 أكتوبر 2026", en: "Oct 28, 2026", dateTime: "2026-10-28" },
    status: "processing",
  },
  {
    title: "Lecture 3: Inheritance",
    courseLabel: "CS202 — Object-Oriented Programming",
    date: { ar: "24 أكتوبر 2026", en: "Oct 24, 2026", dateTime: "2026-10-24" },
    status: "ready",
  },
  {
    title: "Lecture 5: AVL Trees",
    courseLabel: "CS201 — Data Structures",
    date: { ar: "22 أكتوبر 2026", en: "Oct 22, 2026", dateTime: "2026-10-22" },
    status: "pending",
  },
];

/* SAMPLE: the master `Size=Wide` content (2482:1464), shown here with the Failed status. */
const FAILED_ROW: SampleRow = {
  title: "Lecture 4: Binary Search Trees",
  courseLabel: "CS201 — Data Structures",
  date: { ar: "26 أكتوبر 2026", en: "Oct 26, 2026", dateTime: "2026-10-26" },
  status: "failed",
};

/* SAMPLE long text (140 characters per title) for the clamp and overflow checks. Not Figma copy. */
const LONG_ROWS: readonly SampleRow[] = [
  {
    title:
      "مقدمة شاملة في هياكل البيانات المتقدمة: أشجار البحث الثنائية المتوازنة، وأشجار AVL، والأشجار الحمراء والسوداء، مع تحليل تعقيد الإدراج والحذف",
    courseLabel:
      "CS201 — Data Structures and Algorithms for Computer Science and Engineering Students, Fall Semester, Section 3",
    date: { ar: "26 أكتوبر 2026", en: "Oct 26, 2026", dateTime: "2026-10-26" },
    status: "processing",
  },
  {
    title:
      "An In-Depth Introduction to Advanced Data Structures: Balanced Binary Search Trees, AVL Trees, and Red-Black Trees, with Complexity Analysis",
    courseLabel: "CS201 — Data Structures",
    date: { ar: "24 أكتوبر 2026", en: "Oct 24, 2026", dateTime: "2026-10-24" },
    status: "ready",
  },
  { title: "Lecture 5: AVL Trees", status: "pending" },
];

function rowsFor(variant: Variant): { rows: readonly SampleRow[]; size: RecentLectureRowSize } {
  switch (variant) {
    case "statuses":
      return { rows: [...FIGMA_ROWS, FAILED_ROW], size: "auto" };
    case "wide":
      return { rows: FIGMA_ROWS, size: "wide" };
    case "compact":
      return { rows: FIGMA_ROWS, size: "compact" };
    case "long":
      return { rows: LONG_ROWS, size: "auto" };
    case "default":
      return { rows: FIGMA_ROWS, size: "auto" };
  }
}

function propsFor(row: SampleRow, lang: Lang, size: RecentLectureRowSize): RecentLectureRowProps {
  return {
    copy: { openLabel: OPEN_LABEL[lang], statusLabel: STATUS_LABEL[lang][row.status] },
    title: row.title,
    status: row.status,
    size,
    ...(row.courseLabel ? { courseLabel: row.courseLabel } : {}),
    ...(row.date ? { dateLabel: row.date[lang], dateTime: row.date.dateTime } : {}),
  };
}

export default async function RecentLectureRowFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ variant: variantParam }, locale] = await Promise.all([searchParams, getLocale()]);
  const variant = VARIANTS.find((v) => v === variantParam) ?? "default";
  const lang: Lang = locale === "en" ? "en" : "ar";
  const { rows, size } = rowsFor(variant);

  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-surface-void-black"
      >
        {BANNER[lang]}
      </p>
      <Card padding="md">
        <ul className="flex flex-col gap-[10px]">
          {rows.map((row) => (
            <RecentLectureRow key={row.title} {...propsFor(row, lang, size)} />
          ))}
        </ul>
      </Card>
    </div>
  );
}
