import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  ContinueLearningCard,
  type ContinueLearningCardProps,
} from "@/features/dashboard/components/ContinueLearningCard";

/*
 * Development-only FIXTURE for the Continue Learning card (Dashboard D2, package M-01; owner-approved
 * exception 2026-12-05, limited to this one path).
 * - Not a route in production: `.fixture.tsx` is a page extension only outside production
 *   (next.config.ts). The `notFound()` below is a second guard.
 * - `?variant=`: `default` (Figma sample, no image) | `minimal` (title only) | `long` (140-character
 *   title: Arabic on `/`, Latin on `/en`; long course line; progress 7) | `image` (`default` plus
 *   the existing Welcome Hero render as a labelled sample thumbnail).
 * - Every value below is a labelled SAMPLE: Figma's own example (`2217:178`) or long test text.
 *   None is user data, nothing calls or simulates a backend, and none of it reaches a production
 *   path. Arabic copy is verbatim from Figma; English copy is PROPOSED (README U-09) until the
 *   translation keys are added by the main workstream.
 */

export const metadata: Metadata = {
  title: "Fixture · Continue Learning",
  robots: { index: false, follow: false },
};

type Variant = "default" | "minimal" | "long" | "image";
const VARIANTS: readonly Variant[] = ["default", "minimal", "long", "image"];

const BANNER = {
  ar: "معاينة تطوير فقط — بيانات تجريبية وليست بيانات مستخدم حقيقية.",
  en: "Development preview only — sample fixtures, not real user data.",
} as const;

/* Arabic: Figma 2217:183 / 2217:180, verbatim. English: PROPOSED (COMPONENT-CONTRACT). */
const COPY = {
  ar: { heading: "تابع من حيث توقفت", actionLabel: "متابعة المحاضرة" },
  en: { heading: "Continue where you left off", actionLabel: "Continue lecture" },
} as const;

/* SAMPLE values: Figma's example lecture (2217:184, 2217:185, 2217:187, 2217:218). */
const SAMPLE = {
  courseLabel: "CS201 — Data Structures",
  lectureTitle: "Lecture 4: Binary Search Trees",
  progress: 65,
  durationLabel: "42:18",
} as const;

/* SAMPLE long text (140 characters each) for the overflow and clamp checks. Not Figma copy. */
const LONG_TITLE = {
  ar: "مقدمة شاملة في هياكل البيانات المتقدمة: أشجار البحث الثنائية المتوازنة، وأشجار AVL، والأشجار الحمراء والسوداء، مع تحليل تعقيد الإدراج والحذف",
  en: "An In-Depth Introduction to Advanced Data Structures: Balanced Binary Search Trees, AVL Trees, and Red-Black Trees, with Complexity Analysis",
} as const;
const LONG_COURSE =
  "CS201 — Data Structures and Algorithms for Computer Science and Engineering Students, Fall Semester, Section 3";

/* SAMPLE thumbnail: an existing public file (the Welcome Hero render), not lecture artwork. */
const SAMPLE_THUMBNAIL = { src: "/images/dashboard/welcome-student.png", width: 340, height: 222 };

function propsFor(variant: Variant, lang: "ar" | "en"): ContinueLearningCardProps {
  const copy = COPY[lang];
  switch (variant) {
    case "minimal":
      return { copy, lectureTitle: SAMPLE.lectureTitle };
    case "long":
      return {
        copy,
        lectureTitle: LONG_TITLE[lang],
        courseLabel: LONG_COURSE,
        progress: 7,
        durationLabel: SAMPLE.durationLabel,
      };
    case "image":
      return { copy, ...SAMPLE, thumbnail: SAMPLE_THUMBNAIL };
    case "default":
      return { copy, ...SAMPLE };
  }
}

export default async function ContinueLearningFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ variant: variantParam }, locale] = await Promise.all([searchParams, getLocale()]);
  const variant = VARIANTS.find((v) => v === variantParam) ?? "default";
  const lang = locale === "en" ? "en" : "ar";

  return (
    <div className="flex flex-col gap-[16px]">
      <p
        role="note"
        data-fixture-banner=""
        className="rounded-md bg-semantic-warning px-md py-xs text-center text-dashboard-button text-surface-void-black"
      >
        {BANNER[lang]}
      </p>
      <ContinueLearningCard {...propsFor(variant, lang)} />
    </div>
  );
}
