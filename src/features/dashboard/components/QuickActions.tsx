import { Icon } from "@/shared/ui/Icon";
import { Ltr } from "@/shared/ui/Ltr";

/*
 * Quick Actions and the AI Motivation Card (Figma Desktop `2217:150`, Tablet in `2224:419`, Mobile
 * in `2238:768`). Values: docs/design-values.md §18.
 *
 * Upload Lecture card (`2217:151`):
 * - Radius 20, padding 18 / 20, gap 14; Electric Sky → Cobalt Edge gradient (Figma angle about
 *   104° in RTL, mirrored in LTR). Icon tile 48, radius 14, white 18%, `cloudUpload` 26.
 * - UNAVAILABLE until Phase 10 (owner decision 2026-12-04): a real button with
 *   `aria-disabled="true"` that does nothing (no unapproved copy, no redirect, no placeholder
 *   workflow) and stays focusable so the state is announced. It is drawn muted (D1-6, below).
 *
 * AI Motivation Card (`2217:161`): static approved copy. Radius 20, padding 16 / 18, gap 14,
 * Obsidian 88%, 1px Sky 14%; icon tile 44, radius 14, Sky 14%, `book` 22.
 *
 * Layout: Desktop a 300-wide column of two equal cards; Tablet one row of two equal cards (102
 * high); Mobile stacked (Upload 84, Motivation 100).
 */

export interface QuickActionsCopy {
  uploadTitle: string;
  uploadFormats: string;
  motivation: string;
  signature: string;
}

/*
 * DOM order Upload, Motivation (Desktop column top to bottom, Mobile stack). The Tablet row draws
 * Upload at the inline end (left in RTL, Figma `2224:419`), hence `flex-row-reverse` there.
 */
const WRAPPER = [
  "flex flex-col gap-[20px]",
  "rail:flex-row-reverse xl:w-[300px] xl:shrink-0 xl:flex-col",
].join(" ");

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

/*
 * Unavailable look (owner decision D1-6, 2026-12-05): no pointer cursor (`not-allowed`), no hover
 * or pressed state, and the gradient on its own layer at a local 50% opacity, so the card reads as
 * inactive while its text and the focus ring stay at full strength. No Figma disabled variant
 * exists for this card; 50% is a local constant pending visual approval.
 */
const UPLOAD = [
  "relative isolate flex min-w-0 bg-surface-void-black items-center gap-[14px] rail:flex-1",
  "rounded-xl px-[20px] py-[18px] rail:min-h-[102px]",
  "text-start cursor-not-allowed",
  FOCUS_RING,
].join(" ");

const UPLOAD_GRADIENT = [
  "pointer-events-none absolute inset-0 -z-10 rounded-xl opacity-50",
  "from-accent-electric-sky to-accent-cobalt-edge rtl:bg-linear-104 ltr:bg-linear-256",
].join(" ");

const UPLOAD_TILE =
  "flex size-[48px] shrink-0 items-center justify-center rounded-[14px] bg-text-primary/18 text-text-primary";

const MOTIVATION = [
  "flex min-w-0 items-center gap-[14px] rail:flex-1",
  "rounded-xl border border-accent-electric-sky/14 bg-surface-obsidian/88",
  "px-[18px] py-[16px] min-h-[100px] rail:min-h-[102px]",
].join(" ");

const MOTIVATION_TILE =
  "flex size-[44px] shrink-0 items-center justify-center rounded-[14px] bg-accent-electric-sky/14 text-accent-electric-sky";

export function QuickActions({ copy }: { copy: QuickActionsCopy }) {
  return (
    <div data-dashboard-quick-actions="" className={WRAPPER}>
      {/* Icon tile at the inline start, then the text (Figma draws RTL: tile on the right). */}
      <button
        type="button"
        aria-disabled="true"
        data-dashboard-upload=""
        data-theme="dark"
        className={UPLOAD}
      >
        <span aria-hidden="true" className={UPLOAD_GRADIENT} />
        <span className={UPLOAD_TILE}>
          <Icon name="cloudUpload" size={26} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <span className="text-dashboard-card-title text-text-primary">{copy.uploadTitle}</span>
          <span className="text-dashboard-caption text-text-primary/85">{copy.uploadFormats}</span>
        </span>
      </button>
      <div data-dashboard-motivation="" className={MOTIVATION}>
        <span className={MOTIVATION_TILE}>
          <Icon name="book" size={22} />
        </span>
        <p className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <span className="text-dashboard-body-medium text-text-primary">{copy.motivation}</span>
          <span className="text-dashboard-label-en text-accent-electric-sky">
            <Ltr>{copy.signature}</Ltr>
          </span>
        </p>
      </div>
    </div>
  );
}
