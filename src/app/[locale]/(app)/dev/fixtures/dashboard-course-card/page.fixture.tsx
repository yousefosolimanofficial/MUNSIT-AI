import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  CourseCard,
  type CourseCardIcon,
  type CourseCardProps,
} from "@/features/dashboard/components/CourseCard";

/*
 * Development-only FIXTURE for the My Course Card (Dashboard D4, package M-03; owner-approved
 * exception 2026-12-05, limited to this one path).
 * - Not a route in production: `.fixture.tsx` is a page extension only outside production
 *   (next.config.ts). The `notFound()` below is a second guard.
 * - Layout: a fixture-only grid shaped like the Figma "مقرراتي" section (Desktop `2219:221`,
 *   Tablet `2224:486`, Mobile `2238:834`): 1 column with gap 12 below `rail:`, 2 columns with gap
 *   20 from `rail:`, 4 columns from `xl:`. Cells align to the start, so each card keeps its own
 *   (content) height. The real section, its header and its grid belong to the
 *   main workstream.
 * - `?variant=`: `default` (the four Figma samples, `interactive=false`, `index` 0–3) |
 *   `interactive` (the same with `interactive=true`, labelled as a future state, U-07) | `edge`
 *   (a 90-character name with a 14-character code, one card without progress, one without
 *   lectures, one with neither).
 * - Every value is a labelled SAMPLE: Figma's own example cards (`2219:222`, `2219:249`,
 *   `2219:274`, `2219:297`) or long test text. None is user data and nothing calls or simulates a
 *   backend. Icons are chosen explicitly per sample, as drawn (U-06). Arabic copy is verbatim from
 *   Figma; English copy is PROPOSED (README U-09).
 */

export const metadata: Metadata = {
  title: "Fixture · My Course Card",
  robots: { index: false, follow: false },
};

type Variant = "default" | "interactive" | "edge";
const VARIANTS: readonly Variant[] = ["default", "interactive", "edge"];
type Lang = "ar" | "en";

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

/* TEST-PLAN wording for the `interactive` variant, kept verbatim (development label). */
const INTERACTIVE_NOTE =
  "Hover preview: future state, not used while the action is unavailable (U-07)";

/* Arabic: Figma 2210:207, verbatim. English: PROPOSED. */
const ACTION_LABEL = { ar: "فتح المقرر", en: "Open course" } as const;

interface SampleCard {
  code: string;
  name: { ar: string; en: string };
  icon: CourseCardIcon;
  lectures?: { ar: string; en: string };
  progress?: number;
}

/* SAMPLE cards: the Figma Desktop / Tablet frames, values as drawn (FIGMA.md). */
const FIGMA_CARDS: readonly SampleCard[] = [
  {
    code: "CS201",
    name: { ar: "Data Structures", en: "Data Structures" },
    icon: "network",
    lectures: { ar: "24 محاضرة", en: "24 lectures" },
    progress: 65,
  },
  {
    code: "CS202",
    name: { ar: "Object-Oriented Programming", en: "Object-Oriented Programming" },
    icon: "box",
    lectures: { ar: "18 محاضرة", en: "18 lectures" },
    progress: 48,
  },
  {
    code: "MATH101",
    name: { ar: "Calculus", en: "Calculus" },
    icon: "sigma",
    lectures: { ar: "20 محاضرة", en: "20 lectures" },
    progress: 82,
  },
  {
    code: "AI301",
    name: { ar: "Artificial Intelligence", en: "Artificial Intelligence" },
    icon: "cpu",
    lectures: { ar: "16 محاضرة", en: "16 lectures" },
    progress: 30,
  },
];

/*
 * SAMPLE edge cases (long test text, not Figma copy): a 90-character name (Arabic on `/`, Latin on
 * `/en`) with a 14-character code; then the Figma samples without progress, without lectures, and
 * with neither.
 */
const EDGE_CARDS: readonly SampleCard[] = [
  {
    code: "CS201-ADV-2026",
    name: {
      ar: "مقدمة شاملة في هياكل البيانات المتقدمة وتحليل الخوارزميات وتطبيقاتها العملية في علوم النظم",
      en: "A Comprehensive Introduction to Advanced Data Structures and Algorithmic Analysis in Depth",
    },
    icon: "network",
    lectures: { ar: "24 محاضرة", en: "24 lectures" },
    progress: 7,
  },
  {
    code: "CS202",
    name: { ar: "Object-Oriented Programming", en: "Object-Oriented Programming" },
    icon: "box",
    lectures: { ar: "18 محاضرة", en: "18 lectures" },
  },
  {
    code: "MATH101",
    name: { ar: "Calculus", en: "Calculus" },
    icon: "sigma",
    progress: 82,
  },
  {
    code: "AI301",
    name: { ar: "Artificial Intelligence", en: "Artificial Intelligence" },
    icon: "cpu",
  },
];

function propsFor(
  card: SampleCard,
  lang: Lang,
  index: number,
  interactive: boolean,
): CourseCardProps {
  return {
    copy: { actionLabel: ACTION_LABEL[lang] },
    code: card.code,
    name: card.name[lang],
    icon: card.icon,
    interactive,
    index,
    ...(card.lectures ? { lecturesLabel: card.lectures[lang] } : {}),
    ...(card.progress !== undefined ? { progress: card.progress } : {}),
  };
}

export default async function CourseCardFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ variant: variantParam }, locale] = await Promise.all([searchParams, getLocale()]);
  const variant = VARIANTS.find((v) => v === variantParam) ?? "default";
  const lang: Lang = locale === "en" ? "en" : "ar";
  const cards = variant === "edge" ? EDGE_CARDS : FIGMA_CARDS;
  const interactive = variant === "interactive";

  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-surface-void-black"
      >
        {BANNER[lang]}
      </p>
      {interactive ? (
        <p
          role="note"
          lang="en"
          dir="ltr"
          className="rounded-md border border-semantic-warning px-md py-xs text-center text-dashboard-caption text-text-primary"
        >
          {INTERACTIVE_NOTE}
        </p>
      ) : null}
      <div
        data-fixture-grid=""
        className="grid grid-cols-1 items-start gap-[12px] rail:grid-cols-2 rail:gap-[20px] xl:grid-cols-4"
      >
        {cards.map((card, index) => (
          <CourseCard key={card.code} {...propsFor(card, lang, index, interactive)} />
        ))}
      </div>
    </div>
  );
}
