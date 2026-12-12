"use client";

import { useState, type ReactNode } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import { ROUTES } from "@/i18n/routes";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { SkeletonRegion, SkeletonText, Skeleton } from "@/shared/patterns/Skeleton";
import {
  AssistantShell,
  AssistantSuggestion,
  AssistantWelcome,
} from "@/shared/patterns/AssistantShell";
import { collectionKey } from "@/shared/collections/collections";
import { useDemoFavorite } from "@/shared/collections/collections-demo-store.fixture";
import { useToast } from "@/shared/patterns/Toast";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Tab, TabList, TabPanel, Tabs } from "@/shared/ui/Tabs";

import { SUMMARY_TYPES, type SummaryType } from "../model/library";
import {
  summaryToText,
  type ReaderBlock,
  type SummaryDocument,
  type SummaryReaderState,
  type TreeDiagramData,
} from "../model/reader";

/*
 * Summary Reader (Phase 14, Batch 01; Figma Reader Desktop `2388:3947`, Tablet `2388:4591`, Mobile
 * `2388:5223`; Export `2392:4580`; Generate Questions `2392:4648`; Summary Dialog `2389:4080`).
 * - Breadcrumb row, header (title, course, source lecture, actions), type selector, smart actions,
 *   document panel (main + side column; stacks below `xl`).
 * - Works locally: type selector, favourite toggle, copy content, export dialog (copy fallback, as
 *   Figma), question preview dialog, source-lecture link or "unavailable" dialog.
 * - No backend: "Ask Munsit", "Simplify" and "More" render unavailable (`aria-disabled`).
 */

export type SummaryReaderCopy = AppMessages["summaries"];

/** Dev-demo links; omitted in production, where links use the real (unavailable) routes. */
export interface SummaryReaderLinks {
  /** Where "back" goes. */
  readonly back: (typeof ROUTES)["summaries"] | (typeof ROUTES)["dev.summariesFixture"];
  /** Lecture Details route for "open source lecture" (`?id=`), or null when not linkable. */
  readonly lecture: (typeof ROUTES)["dev.lectureDetailsFixture"] | null;
  /** Quiz Generator route for "continue" in the questions dialog, or omitted. */
  readonly questions?: (typeof ROUTES)["dev.questionGeneratorFixture"];
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
const CHIP_BUTTON = `inline-flex h-[40px] items-center justify-center gap-[8px] rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 px-[14px] text-dashboard-body-medium text-text-primary ${FOCUS}`;
const ICON_BUTTON = `inline-flex size-[40px] shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-primary ${FOCUS}`;
const UNAVAILABLE = "cursor-not-allowed opacity-60";

function unavailable(copy: SummaryReaderCopy) {
  return { "aria-disabled": true, "aria-description": copy.unavailableAction } as const;
}

/* ---------- Tree diagram (Figma `Tree Diagram` `2374:368`) ---------- */

/** Node centres in the Large (520×230) frame, level order. */
const TREE_POINTS = [
  [259, 45],
  [129, 114],
  [389, 114],
  [64, 183],
  [194, 183],
  [324, 183],
  [454, 183],
] as const;
const TREE_EDGES = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
] as const;

export function TreeDiagram({
  tree,
  size,
  label,
}: {
  tree: TreeDiagramData;
  size: "large" | "small";
  label: string;
}) {
  const on = (i: number) => tree.path.includes(tree.values[i] ?? Number.NaN);
  return (
    <figure className="flex w-full flex-col items-center gap-[10px] rounded-[16px] border border-accent-electric-sky/14 bg-accent-electric-sky/5 p-[16px]">
      {/* Left/right carry meaning in a BST: the diagram never mirrors. */}
      <div
        dir="ltr"
        className={`w-full rounded-[14px] border border-accent-electric-sky/14 bg-text-primary/2 ${size === "large" ? "max-w-[520px]" : "max-w-[318px]"}`}
      >
        <svg
          viewBox="0 0 520 230"
          role="img"
          aria-label={`${label}: ${tree.caption}`}
          className="block h-auto w-full"
        >
          {TREE_EDGES.map(([a, b]) => {
            const [x1, y1] = TREE_POINTS[a];
            const [x2, y2] = TREE_POINTS[b];
            const hot = on(a) && on(b);
            return (
              <line
                key={`${a}-${b}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth={hot ? 3 : 1.5}
                className={hot ? "stroke-accent-info-blue" : "stroke-accent-electric-sky/45"}
              />
            );
          })}
          {TREE_POINTS.map(([x, y], i) => (
            <g key={i}>
              <circle
                cx={x}
                cy={y}
                r={20}
                strokeWidth={on(i) ? 2.5 : 1.5}
                className={
                  on(i)
                    ? "fill-accent-electric-sky/35 stroke-accent-info-blue"
                    : "fill-surface-ink stroke-accent-electric-sky/70"
                }
              />
              <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-text-primary font-inter text-[16px] font-semibold"
              >
                {tree.values[i]}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="text-center text-dashboard-caption text-text-secondary">
        {tree.caption}
      </figcaption>
    </figure>
  );
}

/* ---------- Content blocks ---------- */

function Block({ block, copy }: { block: ReaderBlock; copy: SummaryReaderCopy }) {
  switch (block.kind) {
    case "section":
      return (
        <section className="flex flex-col gap-[12px]">
          <h2 className="flex items-center gap-[10px] text-dashboard-title-m text-text-primary">
            <span aria-hidden className="h-[22px] w-[4px] rounded-[2px] bg-accent-electric-sky" />
            {block.title}
          </h2>
          {block.body ? (
            <p className="text-[15px] leading-[28px] text-text-primary/88">{block.body}</p>
          ) : null}
        </section>
      );
    case "highlight":
      return (
        <div className="flex flex-col gap-[8px] rounded-[14px] border border-accent-electric-sky/22 bg-accent-electric-sky/8 p-[16px]">
          <span className="self-start rounded-[6px] bg-accent-electric-sky/14 light:bg-transparent px-[8px] py-[3px] text-dashboard-caption text-accent-electric-sky">
            {block.label}
          </span>
          <p className="text-dashboard-stat-small text-text-primary">{block.term}</p>
          <p className="text-[15px] leading-[26px] text-text-primary">{block.text}</p>
        </div>
      );
    case "chips":
      return (
        <ul className="flex flex-wrap gap-[8px]">
          {block.items.map((c) => (
            <li
              key={c}
              dir="ltr"
              className="rounded-[10px] border border-accent-electric-sky/20 bg-accent-electric-sky/10 px-[12px] py-[6px] font-mono text-dashboard-meta text-accent-electric-sky"
            >
              {c}
            </li>
          ))}
        </ul>
      );
    case "concepts":
      return (
        <dl className="flex flex-col gap-[8px]">
          {block.items.map((c) => (
            <div
              key={c.term}
              className="flex flex-col gap-[4px] rounded-[12px] bg-text-primary/3 px-[12px] py-[10px] rail:flex-row rail:items-center rail:gap-[14px]"
            >
              <dt
                dir="ltr"
                className="shrink-0 text-start font-mono text-dashboard-meta text-accent-electric-sky rail:w-[120px]"
              >
                {c.term}
              </dt>
              <dd className="flex-1 text-dashboard-body text-text-primary">{c.text}</dd>
            </div>
          ))}
        </dl>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag className="flex flex-col gap-[8px]">
          {block.items.map((item, i) => (
            <li
              key={item}
              className="flex items-start gap-[12px] rounded-[12px] bg-text-primary/3 px-[12px] py-[10px]"
            >
              <span
                aria-hidden
                className="flex size-[24px] shrink-0 items-center justify-center rounded-[12px] bg-accent-electric-sky/14 text-dashboard-caption text-accent-electric-sky"
              >
                {block.ordered ? (
                  <span className="font-inter">{i + 1}</span>
                ) : (
                  <Icon name="check" size={14} />
                )}
              </span>
              <span className="flex-1 text-dashboard-body text-text-primary">{item}</span>
            </li>
          ))}
        </Tag>
      );
    }
    case "tree":
      return <TreeDiagram tree={block.tree} size={block.size} label={copy.reader.tree.label} />;
    case "path":
      return (
        <ol
          aria-label={copy.reader.tree.path}
          dir="ltr"
          className="flex items-center justify-center gap-[8px]"
        >
          {block.nodes.map((n, i) => (
            <li key={n} className="flex items-center gap-[8px]">
              {i > 0 ? (
                <span aria-hidden className="text-dashboard-body text-text-secondary">
                  →
                </span>
              ) : null}
              <span
                className={`flex size-[40px] items-center justify-center rounded-[20px] border border-accent-electric-sky/50 font-inter text-dashboard-stat-small text-text-primary ${i === block.nodes.length - 1 ? "bg-accent-electric-sky/30" : "bg-accent-electric-sky/12"}`}
              >
                {n}
              </span>
            </li>
          ))}
        </ol>
      );
  }
}

/* ---------- Reader ---------- */

function Reader({
  doc,
  copy,
  links,
}: {
  doc: SummaryDocument;
  copy: SummaryReaderCopy;
  links: SummaryReaderLinks | undefined;
}) {
  const t = copy.reader;
  const [type, setType] = useState<SummaryType>("detailed");
  // Batch 05: the star uses the shared favourites demo store (the Reader renders only in the demo).
  const [favorite, setFavorite] = useDemoFavorite(collectionKey("summary", doc.id), true);
  const [dialog, setDialog] = useState<"export" | "questions" | "lectureMissing" | null>(null);
  const [assistant, setAssistant] = useState(false);
  const toast = useToast();
  const variant = doc.variants[type];
  const ra = copy.readerAssistant;

  const copyContent = async () => {
    try {
      await navigator.clipboard.writeText(summaryToText(doc, type));
      toast.show({ kind: "success", message: t.copied });
    } catch {
      toast.show({ kind: "error", message: t.copyFailed });
    }
  };

  const lectureLink =
    links?.lecture && doc.lectureId
      ? { pathname: links.lecture, query: { id: doc.lectureId } }
      : null;

  return (
    <article className="flex flex-col gap-[20px]" aria-labelledby="summary-title">
      <header className="flex flex-col gap-[16px] rail:flex-row rail:items-start rail:justify-between">
        <div className="flex flex-col gap-[6px]">
          <h1 id="summary-title" dir="auto" className="text-dashboard-title-l text-text-primary">
            {doc.title}
          </h1>
          <p
            dir="ltr"
            className="self-start font-mono text-dashboard-meta text-accent-electric-sky"
          >
            {doc.course.code} — {doc.course.name}
          </p>
          <p className="flex flex-wrap gap-[8px] text-dashboard-caption">
            <span className="text-text-muted-readable">{t.sourceLecture}</span>
            <bdi className="text-text-secondary">{doc.lectureTitle}</bdi>
          </p>
        </div>
        <div role="group" aria-label={t.actionsLabel} className="flex gap-[8px]">
          <button
            type="button"
            aria-pressed={favorite}
            aria-label={t.actions.favorite}
            data-summary-favorite=""
            onClick={() => setFavorite(!favorite)}
            className={`${ICON_BUTTON} ${favorite ? "border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky" : ""}`}
          >
            <Icon name="star" size={18} />
          </button>
          <button
            type="button"
            aria-label={t.actions.copy}
            data-summary-copy=""
            onClick={copyContent}
            className={ICON_BUTTON}
          >
            <Icon name="file" size={18} />
          </button>
          <button
            type="button"
            aria-label={t.actions.export}
            data-summary-export=""
            onClick={() => setDialog("export")}
            className={ICON_BUTTON}
          >
            <Icon name="download" size={18} />
          </button>
          <button
            type="button"
            aria-label={t.actions.more}
            {...unavailable(copy)}
            className={`${ICON_BUTTON} ${UNAVAILABLE}`}
          >
            <Icon name="more" size={18} />
          </button>
        </div>
      </header>

      <Tabs
        label={t.typeLabel}
        value={type}
        onValueChange={(v) => setType(SUMMARY_TYPES.find((s) => s === v) ?? "detailed")}
        className="flex flex-col gap-[20px]"
      >
        <div className="flex flex-col-reverse gap-[12px] xl:flex-row-reverse xl:items-center xl:justify-between">
          <TabList className="w-full xl:w-[360px]">
            {SUMMARY_TYPES.map((s) => (
              <Tab key={s} value={s} className="flex-1">
                {t.segments[s]}
              </Tab>
            ))}
          </TabList>
          <div className="flex flex-wrap gap-[8px]">
            {lectureLink ? (
              <Link href={lectureLink} data-summary-open-lecture="" className={CHIP_BUTTON}>
                <Icon name="play" size={16} />
                {t.actions.openLecture}
              </Link>
            ) : (
              <button
                type="button"
                data-summary-open-lecture=""
                onClick={() => setDialog("lectureMissing")}
                className={CHIP_BUTTON}
              >
                <Icon name="play" size={16} />
                {t.actions.openLecture}
              </button>
            )}
            <button
              type="button"
              data-summary-questions=""
              onClick={() => setDialog("questions")}
              className={CHIP_BUTTON}
            >
              <Icon name="help" size={16} />
              {t.actions.toQuestions}
            </button>
            <button
              type="button"
              aria-expanded={assistant}
              aria-controls="summary-assistant"
              onClick={() => setAssistant((v) => !v)}
              data-summary-ask=""
              className={`${CHIP_BUTTON} ${assistant ? "border-accent-electric-sky/50 bg-accent-electric-sky/14 text-accent-electric-sky" : ""}`}
            >
              <Icon name="sparkles" size={16} />
              {t.actions.ask}
            </button>
            <button
              type="button"
              {...unavailable(copy)}
              className={`${CHIP_BUTTON} ${UNAVAILABLE}`}
            >
              <Icon name="lightbulb" size={16} />
              {t.actions.simplify}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-[20px] xl:flex-row xl:items-start">
          {assistant ? (
            <div id="summary-assistant" className="xl:order-last xl:w-[380px] xl:shrink-0">
              <AssistantShell
                title={ra.title}
                subtitle={ra.subtitle}
                placeholder={ra.placeholder}
                sendLabel={ra.send}
                unavailableNotice={ra.notice}
                closeLabel={ra.close}
                onClose={() => setAssistant(false)}
                dataAttribute="data-summary-assistant"
                className="xl:min-h-[660px]"
              >
                <AssistantWelcome
                  title={ra.welcomeTitle}
                  body={ra.welcome.replace(
                    "{title}",
                    doc.lectureTitle.replace(/^Lecture \d+:\s*/, ""),
                  )}
                  botLabel={ra.botLabel}
                />
                <p className="text-dashboard-caption text-text-muted-readable">
                  {ra.suggestionsTitle}
                </p>
                {[ra.suggestion1, ra.suggestion2, ra.suggestion3, ra.suggestion4].map((label) => (
                  <AssistantSuggestion key={label} label={label} unavailableNotice={ra.notice} />
                ))}
              </AssistantShell>
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <TabPanel value={type}>
              <div
                data-summary-document={type}
                className="flex flex-col gap-[28px] rounded-[20px] border border-accent-electric-sky/12 bg-surface-obsidian/90 p-[20px] rail:p-[28px] xl:flex-row"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-[24px]">
                  {variant.main.map((b, i) => (
                    <Block key={i} block={b} copy={copy} />
                  ))}
                </div>
                <aside className="flex flex-col gap-[20px] xl:w-[380px] xl:shrink-0">
                  {variant.side.map((b, i) => (
                    <Block key={i} block={b} copy={copy} />
                  ))}
                </aside>
              </div>
            </TabPanel>
          </div>
        </div>
      </Tabs>

      <Dialog
        open={dialog === "export"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={t.export.title}
        description={t.export.body}
        icon="download"
        width={440}
        closeLabel={t.export.close}
        actions={
          <>
            <Button
              className="flex-1"
              onClick={() => {
                setDialog(null);
                void copyContent();
              }}
            >
              {t.export.copy}
            </Button>
            <Button variant="secondary" className="flex-1" onClick={() => setDialog(null)}>
              {t.export.close}
            </Button>
          </>
        }
      />
      <Dialog
        open={dialog === "questions"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={t.questions.title}
        description={t.questions.body}
        icon="help"
        width={480}
        closeLabel={t.questions.close}
        actions={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setDialog(null)}>
              {t.questions.close}
            </Button>
            {links?.questions ? (
              <Link
                href={links.questions}
                className={`inline-flex h-[44px] flex-1 items-center justify-center rounded-md bg-accent-electric-sky px-lg text-dashboard-button text-on-accent ${FOCUS}`}
                data-summary-questions-continue=""
              >
                {t.questions.continue}
              </Link>
            ) : (
              <Button {...unavailable(copy)} className="flex-1 cursor-not-allowed opacity-45">
                {t.questions.continue}
              </Button>
            )}
          </>
        }
      >
        <div
          aria-label={t.questions.sampleLabel}
          role="group"
          className="flex flex-col gap-[8px] rounded-[16px] border border-accent-electric-sky/14 bg-text-primary/3 p-[14px]"
        >
          <p className="text-dashboard-body-medium text-text-primary">{t.questions.question}</p>
          <ul className="flex flex-col gap-[8px]">
            {t.questions.answers.map((a, i) => (
              <li
                key={a}
                className={`rounded-[12px] border px-[12px] py-[10px] text-dashboard-body text-text-primary ${i === 0 ? "border-accent-electric-sky/50 bg-accent-electric-sky/10" : "border-accent-electric-sky/14"}`}
              >
                {a}
              </li>
            ))}
          </ul>
        </div>
      </Dialog>
      <Dialog
        open={dialog === "lectureMissing"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={t.lectureMissing.title}
        description={t.lectureMissing.body}
        icon="alert"
        width={440}
        closeLabel={t.lectureMissing.close}
        actions={
          <Button variant="secondary" className="flex-1" onClick={() => setDialog(null)}>
            {t.lectureMissing.close}
          </Button>
        }
      />
    </article>
  );
}

function ReaderSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <div className="flex flex-col gap-[20px]">
        <Skeleton height={40} width="66%" />
        <Skeleton height={44} width={360} />
        <div className="rounded-[20px] border border-accent-electric-sky/12 p-[28px]">
          <SkeletonText lines={8} />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function SummaryReaderPage({
  state,
  copy,
  links,
}: {
  state: SummaryReaderState;
  copy: SummaryReaderCopy;
  links?: SummaryReaderLinks;
}) {
  const t = copy.reader;
  const back = links?.back ?? ROUTES.summaries;
  let body: ReactNode;
  switch (state.kind) {
    case "ready":
      body = <Reader doc={state.summary} copy={copy} links={links} />;
      break;
    case "loading":
      body = <ReaderSkeleton label={t.pageTitle} />;
      break;
    case "error":
      body = (
        <ErrorCard title={t.states.errorTitle} description={t.states.errorBody} headingLevel={2} />
      );
      break;
    case "notFound":
      body = (
        <Card padding="md">
          <ErrorCard
            layout="section"
            title={t.states.notFoundTitle}
            description={t.states.notFoundBody}
            headingLevel={2}
          />
        </Card>
      );
      break;
    case "unavailable":
      body = (
        <Card padding="md">
          <ErrorCard layout="section" title={t.states.unavailable} headingLevel={2} />
        </Card>
      );
      break;
  }
  return (
    <div className="flex flex-col gap-[20px]" data-summary-reader={state.kind}>
      <nav
        aria-label={t.breadcrumbRoot}
        className="flex flex-row-reverse items-center justify-between gap-[12px]"
      >
        <Link
          href={back}
          data-summary-back=""
          className={`inline-flex h-[40px] items-center gap-[8px] rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 px-[14px] text-dashboard-caption text-text-secondary ${FOCUS}`}
        >
          <Icon name="arrowLeft" size={16} className="rtl:rotate-180" />
          {t.back}
        </Link>
        {state.kind === "ready" ? (
          <p className="hidden text-dashboard-caption text-text-secondary rail:block">
            {t.breadcrumbRoot} / <bdi>{state.summary.title}</bdi>
          </p>
        ) : null}
      </nav>
      {state.kind !== "ready" ? <h1 className="sr-only">{t.pageTitle}</h1> : null}
      {body}
    </div>
  );
}
