import type { ReactNode } from "react";

import { Button } from "@/shared/ui/Button";

import type { LectureLibraryState } from "../model/library";
import type { LecturesCopy } from "./LectureCard";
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
 *
 * `uploadAction` / `notice` / `children`: development local library only (production passes
 * none). `uploadAction` replaces the unavailable button; `notice` sits under the header;
 * `children` replaces the default library body.
 */

export function LectureLibraryPage({
  state,
  copy,
  locale,
  uploadAction,
  notice,
  children,
}: {
  state: LectureLibraryState;
  copy: LecturesCopy;
  locale: string;
  uploadAction?: ReactNode;
  notice?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-lectures-page="">
      <header className="flex flex-col gap-[14px] rail:flex-row rail:items-center rail:justify-between rail:gap-[24px]">
        <div className="flex flex-col gap-[6px] max-rail:gap-[14px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
          <p className="text-dashboard-body text-text-secondary">
            <span className="rail:hidden">{copy.subtitleShort}</span>
            <span className="hidden rail:inline">{copy.subtitle}</span>
          </p>
        </div>
        {uploadAction ?? (
          <Button
            aria-disabled="true"
            aria-description={copy.unavailableAction}
            data-lectures-upload=""
            className={`w-full shrink-0 rail:w-auto ${UNAVAILABLE_ACTION.primary}`}
          >
            {copy.upload}
          </Button>
        )}
      </header>
      {notice}
      {children ?? <LectureLibrary state={state} copy={copy} locale={locale} />}
    </div>
  );
}
