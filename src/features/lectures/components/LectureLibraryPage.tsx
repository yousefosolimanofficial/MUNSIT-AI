import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import { Button } from "@/shared/ui/Button";
import { Icon } from "@/shared/ui/Icon";

import type { LectureLibraryState } from "../model/library";
import type { LectureDetailPath, LecturesCopy } from "./LectureCard";
import { LectureLibrary } from "./LectureLibrary";
import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * Lecture Library page (Phase 10 P10-1; Figma Desktop `2256:1463`, Tablet `2256:1661`, Mobile
 * `2256:1852`). Inside the app shell. Main content gap 24.
 *
 * Page Header (`2263:1415`; Mobile `2269:2062`): title `Dashboard/Title L`, subtitle
 * `Dashboard/Body` Text Secondary (Mobile draws the short subtitle), and the Upload Button
 * "+ إضافة محاضرة" — upload is deferred (D-P10-4), so it renders with the unavailable look and
 * no handler. Desktop / Tablet: title block at the inline start, button at the inline end;
 * Mobile: stacked, full-width button, gap 14.
 */

export function LectureLibraryPage({
  state,
  copy,
  locale,
  detailPath,
  recordPath,
}: {
  state: LectureLibraryState;
  copy: LecturesCopy;
  locale: string;
  /** Dev demo only: ready cards link to the Lecture Details fixture. */
  detailPath?: LectureDetailPath;
  /** Dev demo only: links to the Live Recording fixture. */
  recordPath?: (typeof ROUTES)["dev.recordingFixture"];
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-lectures-page="">
      <header className="flex flex-col gap-[14px] rail:flex-row rail:flex-wrap rail:items-center rail:justify-between rail:gap-[24px]">
        <div className="flex flex-col gap-[6px] max-rail:gap-[14px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
          <p className="text-dashboard-body text-text-secondary">
            <span className="rail:hidden">{copy.subtitleShort}</span>
            <span className="hidden rail:inline">{copy.subtitle}</span>
          </p>
        </div>
        <div className="flex w-full flex-col gap-[10px] rail:w-auto rail:flex-row">
          {recordPath ? (
            <Link
              href={recordPath}
              className="inline-flex h-[44px] shrink-0 items-center justify-center gap-[8px] rounded-md border border-accent-coral-pulse/45 bg-accent-coral-pulse/10 px-[16px] text-dashboard-button text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
              data-lectures-record=""
            >
              <Icon name="mic" size={18} className="text-accent-coral-pulse" />
              {copy.record}
            </Link>
          ) : null}
          <Button
            aria-disabled="true"
            aria-description={copy.unavailableAction}
            data-lectures-upload=""
            className={`w-full shrink-0 rail:w-auto ${UNAVAILABLE_ACTION.primary}`}
          >
            {copy.upload}
          </Button>
        </div>
      </header>
      <LectureLibrary state={state} copy={copy} locale={locale} detailPath={detailPath} />
    </div>
  );
}
