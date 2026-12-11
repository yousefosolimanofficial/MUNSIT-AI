import { Link } from "@/i18n/navigation";
import { ROUTES } from "@/i18n/routes";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { StatusBadge } from "@/shared/ui/Badge";
import { Card } from "@/shared/ui/Card";
import { Icon } from "@/shared/ui/Icon";

import { type LectureDetailHeader, type LectureDetailState } from "../model/detail";
import { formatDuration, formatLectureDate } from "../model/format";
import {
  LectureWorkspace,
  type LectureDetailCopy,
  type LectureQuestionBankPath,
  type LectureSummaryLink,
} from "./LectureWorkspace";
import { LectureFavoriteButton } from "./LectureFavoriteButton";
import { unavailableProps } from "./unavailable-action";

/*
 * Lecture Details page (Phase 11, Batch 01; Figma Desktop `2277:2`, Tablet `2277:74`, Mobile
 * `2277:143`). Server Component: breadcrumb, header and the state switch.
 * - `unavailable` (production): the honest notice only — never sample content.
 * - `loading` / `error`: shared Skeleton / ErrorCard patterns.
 * - `processing`: header + a processing notice; tools stay hidden until analysis finishes.
 * - `ready`: header + the client workspace (player, tools, assistant).
 */

type LectureTutorPath = (typeof ROUTES)["dev.tutorFixture"];

type LectureBackPath = (typeof ROUTES)["lectures"] | (typeof ROUTES)["dev.lecturesFixture"];

const ACTION =
  "inline-flex h-[44px] cursor-not-allowed items-center justify-center gap-[8px] rounded-md border border-accent-electric-sky/20 px-[16px] text-dashboard-button text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky";

function Breadcrumb({
  copy,
  lecture,
  backPath,
}: {
  copy: LectureDetailCopy;
  lecture?: LectureDetailHeader;
  backPath: LectureBackPath;
}) {
  return (
    <nav aria-label={copy.breadcrumbLabel} className="flex items-center gap-[16px]">
      <Link
        href={backPath}
        className="inline-flex h-[36px] items-center gap-[8px] rounded-[10px] border border-accent-electric-sky/14 bg-text-primary/4 px-[12px] text-dashboard-caption text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
        data-lecture-back=""
      >
        <Icon name="arrowLeft" size={16} className="rtl:rotate-180" />
        {copy.back}
      </Link>
      {lecture ? (
        <p className="hidden text-dashboard-caption text-text-muted-readable rail:block">
          {copy.libraryCrumb} / <span dir="ltr">{lecture.course.name}</span> /{" "}
          <span dir="ltr" aria-current="page" className="text-text-secondary">
            {lecture.title}
          </span>
        </p>
      ) : null}
    </nav>
  );
}

function Header({
  lecture,
  copy,
  locale,
  ready,
  tutorPath,
  demoFavorite = false,
}: {
  lecture: LectureDetailHeader;
  copy: LectureDetailCopy;
  locale: string;
  ready: boolean;
  tutorPath?: LectureTutorPath;
  /** Dev demo: the star toggles the shared favourites demo store (Batch 05). */
  demoFavorite?: boolean;
}) {
  const date = formatLectureDate(lecture.date, locale);
  const duration = formatDuration(lecture.durationSeconds);
  return (
    <header className="flex flex-col gap-md xl:flex-row xl:items-start xl:justify-between">
      <div className="flex min-w-0 flex-col gap-[8px]">
        <h1 dir="ltr" className="text-start text-dashboard-stat text-text-primary">
          {lecture.title}
        </h1>
        <p dir="ltr" className="text-start text-dashboard-meta text-accent-electric-sky">
          {lecture.course.code} — {lecture.course.name}
        </p>
        <ul className="flex flex-wrap items-center gap-[14px] text-dashboard-caption text-text-secondary">
          <li className="flex items-center gap-[6px]">
            <Icon name="mic" size={14} />
            {copy.recording}
          </li>
          {date ? <li>{date}</li> : null}
          {duration ? (
            <li className="flex items-center gap-[6px]">
              <Icon name="clock" size={14} />
              <span dir="ltr">{duration}</span>
            </li>
          ) : null}
          <li>
            <StatusBadge status={ready ? "ready" : "processing"}>
              {ready ? copy.ready : copy.states.processingTitle}
            </StatusBadge>
          </li>
        </ul>
      </div>
      <div className="grid grid-cols-3 gap-[8px] rail:flex">
        {tutorPath ? (
          <Link
            href={tutorPath}
            className="col-span-3 inline-flex h-[44px] items-center justify-center gap-[8px] rounded-md bg-accent-electric-sky px-[16px] text-dashboard-button text-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
            data-lecture-tutor=""
          >
            <Icon name="sparkles" size={18} />
            {copy.openTutor}
          </Link>
        ) : null}
        <LectureFavoriteButton
          lectureId={lecture.id}
          demo={demoFavorite}
          label={copy.favorite}
          unavailableLabel={copy.unavailableAction}
          className={ACTION}
        />
        <button type="button" {...unavailableProps(copy)} className={ACTION}>
          <Icon name="download" size={18} />
          <span className="sr-only rail:not-sr-only">{copy.download}</span>
        </button>
        <button
          type="button"
          aria-label={copy.more}
          {...unavailableProps(copy)}
          className={`${ACTION} rail:w-[44px] rail:px-0`}
        >
          <Icon name="more" size={18} />
        </button>
      </div>
    </header>
  );
}

export function LectureDetailPage({
  state,
  copy,
  locale,
  backPath = ROUTES.lectures,
  summaryLink,
  questionBankPath,
  tutorPath,
  demoAudio = false,
}: {
  state: LectureDetailState;
  copy: LectureDetailCopy;
  locale: string;
  /** Dev demo only: back to the Lecture Library fixture. */
  backPath?: LectureBackPath;
  /** Dev demo only: Summary tool links to the Summary Reader fixture. */
  summaryLink?: LectureSummaryLink;
  /** Dev demo only: Questions tool links to the Quiz Generator fixture. */
  questionBankPath?: LectureQuestionBankPath;
  /** Dev demo only: opens the AI Tutor fixture. */
  tutorPath?: LectureTutorPath;
  /** Dev demo only: offer playing a locally chosen audio file. */
  demoAudio?: boolean;
}) {
  const lecture = state.kind === "ready" || state.kind === "processing" ? state.lecture : undefined;
  return (
    <div className="flex flex-col gap-[24px]" data-lecture-detail={state.kind}>
      <Breadcrumb copy={copy} lecture={lecture} backPath={backPath} />
      {lecture ? null : <h1 className="sr-only">{copy.pageTitle}</h1>}
      {state.kind === "unavailable" ? (
        <Card padding="md">
          <ErrorCard layout="section" title={copy.states.unavailable} headingLevel={2} />
        </Card>
      ) : state.kind === "error" ? (
        <ErrorCard
          title={copy.states.errorTitle}
          description={copy.states.errorBody}
          headingLevel={2}
        />
      ) : state.kind === "loading" ? (
        <SkeletonRegion label={copy.states.loading}>
          <div className="flex flex-col gap-[24px]">
            <SkeletonText lines={2} />
            <Skeleton height={160} />
            <Skeleton height={44} />
            <Skeleton height={360} />
          </div>
        </SkeletonRegion>
      ) : state.kind === "processing" ? (
        <>
          <Header lecture={state.lecture} copy={copy} locale={locale} ready={false} />
          <Card padding="md" data-lecture-processing="">
            <div className="flex flex-col items-center gap-[10px] py-lg text-center" role="status">
              <span className="flex size-[48px] items-center justify-center rounded-[14px] bg-accent-electric-sky/12 text-accent-electric-sky">
                <Icon name="sparkles" size={22} />
              </span>
              <h2 className="text-dashboard-title-m text-text-primary">
                {copy.states.processingTitle}
              </h2>
              <p className="text-dashboard-body text-text-secondary">
                {copy.states.processingBody}
              </p>
            </div>
          </Card>
        </>
      ) : (
        <>
          <Header
            lecture={state.lecture}
            copy={copy}
            locale={locale}
            ready
            tutorPath={tutorPath}
            demoFavorite={demoAudio}
          />
          <LectureWorkspace
            lecture={state.lecture}
            copy={copy}
            summaryLink={summaryLink}
            questionBankPath={questionBankPath}
            demoAudio={demoAudio}
          />
        </>
      )}
    </div>
  );
}
