"use client";

import { collectionKey, isFavorite, setFavorite } from "@/shared/collections/collections";
import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";
import { useState } from "react";

import type { ROUTES } from "@/i18n/routes";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { ChoiceList } from "@/shared/patterns/ChoiceList";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { FilterDropdown } from "@/shared/patterns/FilterDropdown";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { useToast } from "@/shared/patterns/Toast";
import { ViewSwitcher, type LibraryView } from "@/shared/patterns/ViewSwitcher";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";
import { Sheet } from "@/shared/ui/Sheet";

import {
  useQuestionBankDemo,
  questionBankDemoStore,
} from "../model/question-bank-demo-store.fixture";
import {
  ALL,
  DEFAULT_SET_QUERY,
  deriveStats,
  DIFFICULTIES,
  QUESTION_KINDS,
  querySets,
  scoreAttempt,
  SET_SORTS,
  setCourses,
  setKinds,
  statusOf,
  type QuestionBankState,
  type QuestionSet,
  type QuizAttempt,
  type QuizMode,
  type SetQuery,
} from "../model/library";
import {
  CHIP,
  DIFFICULTY_CHIP,
  fill,
  FOCUS,
  formatDate,
  kindsLabel,
  STATUS_CHIP,
  unavailable,
  UNAVAILABLE_PRIMARY,
  type QuestionBankCopy,
} from "./ui";

/*
 * AI Question Bank library (Phase 15, Batch 02; Figma Desktop `2404:128`, List `2404:974`,
 * Tablet `2404:1383`, Mobile `2404:2781`, Filter Sheet `2404:3412`, Empty `2512:11102`).
 * Overlays: Mode Select `2416:7864`, Delete `2416:7968`, Card Options `2416:8042`, filter menus
 * `2416:8204` / `2416:8275` / `2416:8346`.
 * - Production (no `demo`): header and an unavailable notice; every action is unavailable.
 * - Dev demo: sample sets, local search / filters / sort / view, mode choice, quiz links,
 *   duplicate and delete. Changes persist in this tab only (session demo store).
 */

export type QuestionBankDemo = {
  readonly generatorPath: (typeof ROUTES)["dev.questionGeneratorFixture"];
  readonly quizPath: (typeof ROUTES)["dev.quizFixture"];
  readonly seedAttempts: Readonly<Record<string, QuizAttempt>>;
};

interface SetActions {
  onStart: (s: QuestionSet) => void;
  onContinue: (s: QuestionSet) => void;
  onReview: (s: QuestionSet) => void;
  onDuplicate: (s: QuestionSet) => void;
  onDelete: (s: QuestionSet) => void;
  /** FC-01 (F-6): favourites live in the shared collections demo store. */
  isFavorite: (s: QuestionSet) => boolean;
  onToggleFavorite: (s: QuestionSet) => void;
}

function FavoriteStar({
  set,
  copy,
  actions,
}: {
  set: QuestionSet;
  copy: QuestionBankCopy;
  actions: SetActions | null;
}) {
  if (!actions) return null;
  const on = actions.isFavorite(set);
  return (
    <button
      type="button"
      aria-label={copy.card.favorite}
      aria-pressed={on}
      onClick={() => actions.onToggleFavorite(set)}
      className={`inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border ${FOCUS} ${
        on
          ? "border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky"
          : "border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary"
      }`}
      data-qb-favorite={set.id}
    >
      <Icon name="star" size={16} />
    </button>
  );
}

function StatCard({
  value,
  label,
  icon,
}: {
  value: string;
  label: string;
  icon: "target" | "check" | "checkSquare" | "cards";
}) {
  return (
    <li className="flex flex-1 items-center gap-[12px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 px-[16px] py-[14px]">
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[12px] bg-accent-electric-sky/12 text-accent-electric-sky">
        <Icon name={icon} size={20} />
      </span>
      <span className="flex flex-col">
        <span
          dir="ltr"
          className="text-start text-dashboard-title-m text-text-primary"
          data-qb-stat={icon}
        >
          {value}
        </span>
        <span className="text-dashboard-caption text-text-secondary">{label}</span>
      </span>
    </li>
  );
}

function StatusBlock({
  set,
  attempt,
  copy,
}: {
  set: QuestionSet;
  attempt: QuizAttempt | undefined;
  copy: QuestionBankCopy;
}) {
  const status = statusOf(attempt);
  if (!attempt || status === "ready") {
    return <p className="text-dashboard-caption text-text-secondary">{copy.card.notStarted}</p>;
  }
  if (status === "completed") {
    const sc = scoreAttempt(set, attempt);
    return (
      <div className="flex flex-col gap-[6px]">
        <p className="flex items-center justify-between text-dashboard-caption text-text-secondary">
          <span>{copy.card.previous}</span>
          <span
            dir="ltr"
            className="text-dashboard-meta text-accent-success-green"
            data-qb-score={set.id}
          >
            {sc.correct} / {sc.total}
          </span>
        </p>
        <span className="h-[6px] overflow-hidden rounded-full bg-text-primary/8">
          <span
            className="block h-full rounded-full bg-accent-success-green"
            style={{ width: `${sc.percent}%` }}
          />
        </span>
      </div>
    );
  }
  const total = attempt.questionIds.length;
  const current = Math.min(attempt.current + 1, total);
  return (
    <div className="flex flex-col gap-[6px]">
      <p className="text-dashboard-caption text-text-secondary">
        {fill(copy.card.resumeAt, { current, total })}
      </p>
      <span className="h-[6px] overflow-hidden rounded-full bg-text-primary/8">
        <span
          className="block h-full rounded-full bg-accent-info-blue"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </span>
    </div>
  );
}

function PrimaryAction({
  set,
  attempt,
  copy,
  actions,
  className,
}: {
  set: QuestionSet;
  attempt: QuizAttempt | undefined;
  copy: QuestionBankCopy;
  actions: SetActions | null;
  className: string;
}) {
  const status = statusOf(attempt);
  const label =
    status === "completed"
      ? copy.card.retake
      : status === "inProgress"
        ? copy.card.continue
        : copy.card.start;
  if (!actions) {
    return (
      <Button
        {...unavailable(copy.unavailableAction)}
        className={`${className} ${UNAVAILABLE_PRIMARY}`}
      >
        {label}
      </Button>
    );
  }
  return (
    <Button
      variant={status === "completed" ? "secondary" : "primary"}
      className={className}
      aria-haspopup={status === "inProgress" ? undefined : "dialog"}
      onClick={() => (status === "inProgress" ? actions.onContinue(set) : actions.onStart(set))}
      data-qb-start={set.id}
    >
      {label}
    </Button>
  );
}

function MoreMenu({
  set,
  attempt,
  copy,
  actions,
}: {
  set: QuestionSet;
  attempt: QuizAttempt | undefined;
  copy: QuestionBankCopy;
  actions: SetActions | null;
}) {
  const cls = `inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary ${FOCUS}`;
  if (!actions) {
    return (
      <button
        type="button"
        aria-label={copy.card.more}
        {...unavailable(copy.unavailableAction)}
        className={`${cls} cursor-not-allowed`}
      >
        <Icon name="more" size={18} />
      </button>
    );
  }
  return (
    <Menu
      label={copy.card.more}
      align="end"
      trigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={copy.card.more}
          className={cls}
          data-qb-more={set.id}
        >
          <Icon name="more" size={18} />
        </button>
      )}
    >
      <MenuItem icon="play" onSelect={() => actions.onStart(set)}>
        {copy.menu.start}
      </MenuItem>
      {attempt?.submitted ? (
        <MenuItem icon="checkSquare" onSelect={() => actions.onReview(set)}>
          {copy.menu.review}
        </MenuItem>
      ) : null}
      <MenuItem icon="file" onSelect={() => actions.onDuplicate(set)}>
        {copy.menu.duplicate}
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon="x" tone="danger" onSelect={() => actions.onDelete(set)}>
        {copy.menu.delete}
      </MenuItem>
    </Menu>
  );
}

function SetCard({
  set,
  attempt,
  copy,
  locale,
  actions,
  list,
}: {
  set: QuestionSet;
  attempt: QuizAttempt | undefined;
  copy: QuestionBankCopy;
  locale: string;
  actions: SetActions | null;
  list: boolean;
}) {
  const status = statusOf(attempt);
  const chips = (
    <div className="flex flex-wrap gap-[6px]">
      <span className={`${CHIP} ${DIFFICULTY_CHIP[set.difficulty]}`}>
        {copy.difficulty[set.difficulty]}
      </span>
      <span className={`${CHIP} border-text-primary/12 bg-text-primary/4 text-text-secondary`}>
        {kindsLabel(setKinds(set), copy)}
      </span>
      <span className={`${CHIP} border-text-primary/12 bg-text-primary/4 text-text-secondary`}>
        {fill(copy.card.questions, { count: set.questions.length })}
      </span>
    </div>
  );
  return (
    <li
      className={`flex flex-col gap-[14px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px] ${list ? "rail:flex-row rail:items-center" : ""}`}
      data-qb-card={set.id}
      data-qb-status={status}
    >
      <div
        className={`flex items-start gap-[12px] ${list ? "min-w-0 rail:flex-1" : "justify-between"}`}
      >
        <span className="flex size-[44px] shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/10 text-accent-electric-sky">
          <Icon name="help" size={22} />
        </span>
        {list ? (
          <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
            <h2 className="truncate text-start text-dashboard-stat-small text-text-primary">
              <bdi dir="ltr">{set.title}</bdi>
            </h2>
            <p dir="ltr" className="text-start text-dashboard-meta text-accent-electric-sky">
              {set.course.code} — {set.course.name}
            </p>
            {chips}
          </div>
        ) : (
          <div className="flex gap-[8px]">
            <FavoriteStar set={set} copy={copy} actions={actions} />
            <MoreMenu set={set} attempt={attempt} copy={copy} actions={actions} />
          </div>
        )}
      </div>
      {list ? null : (
        <div className="flex flex-col gap-[6px]">
          <h2 dir="ltr" className="text-start text-dashboard-stat-small text-text-primary">
            {set.title}
          </h2>
          <p dir="ltr" className="text-start text-dashboard-meta text-accent-electric-sky">
            {set.course.code} — {set.course.name}
          </p>
          <p className="flex items-center gap-[6px] text-dashboard-caption text-text-secondary">
            <Icon name="book" size={14} />
            {fill(copy.card.lecture, { number: set.lecture.number })} ·{" "}
            <bdi dir="ltr">{set.lecture.title}</bdi>
          </p>
          {chips}
        </div>
      )}
      <div className={list ? "w-full rail:w-[220px]" : ""}>
        <StatusBlock set={set} attempt={attempt} copy={copy} />
      </div>
      <div className="flex items-center justify-between gap-[8px]">
        <span className="text-dashboard-caption text-text-muted-readable">
          {formatDate(set.createdAt, locale)}
        </span>
        <span className={`${CHIP} ${STATUS_CHIP[status]}`}>{copy.status[status]}</span>
      </div>
      <div className={`flex gap-[8px] ${list ? "rail:w-[220px]" : ""}`}>
        <PrimaryAction
          set={set}
          attempt={attempt}
          copy={copy}
          actions={actions}
          className="flex-1"
        />
        {list ? (
          <>
            <FavoriteStar set={set} copy={copy} actions={actions} />
            <MoreMenu set={set} attempt={attempt} copy={copy} actions={actions} />
          </>
        ) : null}
      </div>
    </li>
  );
}

function LibraryContent({
  sets,
  attempts,
  copy,
  locale,
  actions,
  onCreate,
}: {
  sets: readonly QuestionSet[];
  attempts: Readonly<Record<string, QuizAttempt>>;
  copy: QuestionBankCopy;
  locale: string;
  actions: SetActions | null;
  onCreate: (() => void) | null;
}) {
  const [query, setQuery] = useState<SetQuery>(DEFAULT_SET_QUERY);
  const [draft, setDraft] = useState<SetQuery>(DEFAULT_SET_QUERY);
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState<LibraryView>("grid");
  const t = copy.toolbar;

  if (sets.length === 0) {
    return (
      <EmptyState
        icon="help"
        title={copy.empty.title}
        description={copy.empty.body}
        actions={
          onCreate ? (
            <Button onClick={onCreate} data-qb-empty-create="">
              {copy.empty.action}
            </Button>
          ) : (
            <Button {...unavailable(copy.unavailableAction)} className={UNAVAILABLE_PRIMARY}>
              {copy.empty.action}
            </Button>
          )
        }
      />
    );
  }

  const stats = deriveStats(sets, attempts);
  const visible = querySets(sets, query, attempts);
  const courseOptions = [
    { value: ALL, label: t.allCourses },
    ...setCourses(sets).map((c) => ({ value: c.code, label: c.code, latin: true })),
  ];
  const kindOptions = [
    { value: ALL, label: t.allTypes },
    ...QUESTION_KINDS.map((k) => ({ value: k, label: copy.questionType[k] })),
  ];
  const diffOptions = [
    { value: ALL, label: t.allDifficulties },
    ...DIFFICULTIES.map((d) => ({ value: d, label: copy.difficulty[d] })),
  ];
  const sortLabel = {
    newest: t.sortNewest,
    oldest: t.sortOldest,
    name: t.sortName,
    score: t.sortScore,
  } as const;
  const sortOptions = SET_SORTS.map((s) => ({ value: s, label: sortLabel[s] }));
  const asChoices = (opts: readonly { value: string; label: string }[]) =>
    opts.map((o) => ({ value: o.value, label: o.label }));

  return (
    <>
      <div className="flex flex-col gap-[6px]">
        <ul
          aria-label={copy.stats.label}
          className="grid grid-cols-2 gap-[12px] xl:grid-cols-4 xl:gap-[20px]"
        >
          <StatCard
            value={stats.average === null ? "—" : `${stats.average}%`}
            label={copy.stats.average}
            icon="target"
          />
          <StatCard value={String(stats.reviewed)} label={copy.stats.reviewed} icon="check" />
          <StatCard
            value={String(stats.completed)}
            label={copy.stats.completed}
            icon="checkSquare"
          />
          <StatCard value={String(stats.sets)} label={copy.stats.sets} icon="cards" />
        </ul>
        <p className="text-dashboard-caption text-text-muted-readable">{copy.stats.sample}</p>
      </div>
      <div
        role="search"
        aria-label={t.label}
        className="flex flex-col gap-[12px] xl:flex-row xl:items-center"
      >
        <div className="flex gap-[12px] xl:min-w-0 xl:flex-1">
          <label
            className={`flex h-[44px] min-w-0 flex-1 items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px] focus-within:outline-2 focus-within:outline-accent-electric-sky`}
          >
            <Icon name="search" size={18} />
            <span className="sr-only">{t.search}</span>
            <input
              type="search"
              value={query.search}
              onChange={(e) => setQuery({ ...query, search: e.target.value })}
              placeholder={t.search}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
              data-qb-search=""
            />
          </label>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              setDraft(query);
              setSheet(true);
            }}
            className={`inline-flex h-[44px] items-center gap-[8px] rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 px-[14px] text-dashboard-body text-text-primary rail:hidden ${FOCUS}`}
            data-qb-filter-sheet-open=""
          >
            <Icon name="menu" size={18} />
            {t.filters}
          </button>
        </div>
        <div className="hidden grid-cols-4 gap-[12px] rail:grid xl:flex">
          <FilterDropdown
            fieldLabel={t.courseLabel}
            value={query.course}
            options={courseOptions}
            onValueChange={(course) => setQuery({ ...query, course })}
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={t.typeLabel}
            value={query.kind}
            options={kindOptions}
            onValueChange={(kind) => setQuery({ ...query, kind: kind as SetQuery["kind"] })}
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={t.difficultyLabel}
            value={query.difficulty}
            options={diffOptions}
            onValueChange={(difficulty) =>
              setQuery({ ...query, difficulty: difficulty as SetQuery["difficulty"] })
            }
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={t.sortLabel}
            value={query.sort}
            options={sortOptions}
            onValueChange={(sort) => setQuery({ ...query, sort: sort as SetQuery["sort"] })}
            className="w-full xl:w-[170px]"
          />
        </div>
        <ViewSwitcher
          view={view}
          onViewChange={setView}
          label={t.viewLabel}
          gridLabel={t.viewGrid}
          listLabel={t.viewList}
          itemAttribute="data-qb-view"
          className="self-end xl:self-auto"
        />
      </div>
      <p role="status" className="text-dashboard-caption text-text-secondary">
        {fill(t.results, { count: visible.length })}
      </p>
      {visible.length === 0 ? (
        <EmptyState
          icon="search"
          title={copy.noResults.title}
          description={copy.noResults.body}
          actions={
            <Button
              variant="secondary"
              onClick={() => setQuery(DEFAULT_SET_QUERY)}
              data-qb-clear=""
            >
              {copy.noResults.action}
            </Button>
          }
        />
      ) : (
        <ul
          aria-label={copy.card.list}
          className={
            view === "list"
              ? "flex flex-col gap-[12px]"
              : "grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3"
          }
          data-qb-list={view}
        >
          {visible.map((s) => (
            <SetCard
              key={s.id}
              set={s}
              attempt={attempts[s.id]}
              copy={copy}
              locale={locale}
              actions={actions}
              list={view === "list"}
            />
          ))}
        </ul>
      )}
      <Sheet
        open={sheet}
        onOpenChange={setSheet}
        title={t.filters}
        closeLabel={copy.mode.close}
        actions={
          <>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setDraft(DEFAULT_SET_QUERY)}
            >
              {t.resetFilters}
            </Button>
            <Button
              className="flex-1"
              data-qb-filter-apply=""
              onClick={() => {
                setQuery({ ...draft, search: query.search });
                setSheet(false);
              }}
            >
              {t.applyFilters}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg" data-qb-filter-sheet="">
          <ChoiceList
            legend={t.courseLabel}
            value={draft.course}
            onValueChange={(course) => setDraft({ ...draft, course })}
            layout="inline"
            choices={asChoices(courseOptions)}
            itemAttribute="data-qb-sheet-course"
          />
          <ChoiceList
            legend={t.typeLabel}
            value={draft.kind}
            onValueChange={(kind) => setDraft({ ...draft, kind: kind as SetQuery["kind"] })}
            layout="inline"
            choices={asChoices(kindOptions)}
            itemAttribute="data-qb-sheet-kind"
          />
          <ChoiceList
            legend={t.difficultyLabel}
            value={draft.difficulty}
            onValueChange={(d) => setDraft({ ...draft, difficulty: d as SetQuery["difficulty"] })}
            layout="inline"
            choices={asChoices(diffOptions)}
            itemAttribute="data-qb-sheet-difficulty"
          />
          <ChoiceList
            legend={t.sortLabel}
            value={draft.sort}
            onValueChange={(sort) => setDraft({ ...draft, sort: sort as SetQuery["sort"] })}
            layout="inline"
            choices={asChoices(sortOptions)}
            itemAttribute="data-qb-sheet-sort"
          />
        </div>
      </Sheet>
    </>
  );
}

function ModeDialog({
  set,
  copy,
  onClose,
  onChoose,
}: {
  set: QuestionSet | null;
  copy: QuestionBankCopy;
  onClose: () => void;
  onChoose: (mode: QuizMode) => void;
}) {
  const m = copy.mode;
  const option = (
    mode: QuizMode,
    title: string,
    body: string,
    points: readonly string[],
    cta: string,
  ) => (
    <section className="flex flex-col gap-[10px] rounded-[16px] border border-accent-electric-sky/14 bg-text-primary/3 p-[16px]">
      <h3 className="text-dashboard-card-title text-text-primary">{title}</h3>
      <p className="text-dashboard-body text-text-secondary">{body}</p>
      <ul className="flex flex-col gap-[6px]">
        {points.map((p) => (
          <li
            key={p}
            className="flex items-center gap-[8px] text-dashboard-caption text-text-primary"
          >
            <Icon name="check" size={14} className="text-accent-electric-sky" />
            {p}
          </li>
        ))}
      </ul>
      <Button
        variant={mode === "practice" ? "primary" : "secondary"}
        onClick={() => onChoose(mode)}
        data-qb-mode={mode}
      >
        {cta}
      </Button>
    </section>
  );
  return (
    <Dialog
      open={set !== null}
      onOpenChange={(o) => !o && onClose()}
      title={m.title}
      description={
        set ? (
          <bdi dir="auto">{fill(m.meta, { count: set.questions.length, title: set.title })}</bdi>
        ) : undefined
      }
      width={560}
      closeLabel={m.close}
    >
      <div className="flex flex-col gap-[12px]" data-qb-mode-dialog="">
        {option("practice", m.practice, m.practiceBody, m.practicePoints, m.practiceStart)}
        {option("exam", m.exam, m.examBody, m.examPoints, m.examStart)}
      </div>
    </Dialog>
  );
}

function DemoLibrary({
  seedSets,
  copy,
  locale,
  demo,
}: {
  seedSets: readonly QuestionSet[];
  copy: QuestionBankCopy;
  locale: string;
  demo: QuestionBankDemo;
}) {
  const { sets, attempts } = useQuestionBankDemo(seedSets, demo.seedAttempts, true);
  const collections = useDemoCollections(true);
  const [choosing, setChoosing] = useState<QuestionSet | null>(null);
  const [deleting, setDeleting] = useState<QuestionSet | null>(null);
  const router = useGuardedRouter();
  const toast = useToast();
  const go = (s: QuestionSet, query: Record<string, string>) =>
    router.push({ pathname: demo.quizPath, query: { id: s.id, ...query } });
  const actions: SetActions = {
    onStart: setChoosing,
    onContinue: (s) => go(s, {}),
    onReview: (s) => go(s, { view: "review" }),
    onDuplicate: (s) => {
      questionBankDemoStore.duplicate(s, `${s.title} (2)`);
      toast.show({ kind: "success", message: copy.toast.duplicated });
    },
    onDelete: setDeleting,
    isFavorite: (s) => isFavorite(collections, collectionKey("questions", s.id)),
    onToggleFavorite: (s) => {
      const key = collectionKey("questions", s.id);
      const on = !isFavorite(collections, key);
      collectionsDemoStore.update((st) => setFavorite(st, key, on));
      toast.show({ kind: "success", message: on ? copy.toast.favorited : copy.toast.unfavorited });
    },
  };
  const latest = sets.find((s) => statusOf(attempts[s.id]) === "inProgress");
  return (
    <>
      {latest ? (
        <div className="-mt-[8px] flex justify-end">
          <Button variant="secondary" onClick={() => go(latest, {})} data-qb-resume="">
            {copy.resume}
          </Button>
        </div>
      ) : null}
      <LibraryContent
        sets={sets}
        attempts={attempts}
        copy={copy}
        locale={locale}
        actions={actions}
        onCreate={() => router.push(demo.generatorPath)}
      />
      <ModeDialog
        set={choosing}
        copy={copy}
        onClose={() => setChoosing(null)}
        onChoose={(mode) => {
          const s = choosing;
          setChoosing(null);
          if (s) {
            questionBankDemoStore.clearAttempt(s.id);
            go(s, { mode });
          }
        }}
      />
      <Dialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={copy.deleteDialog.title}
        description={fill(copy.deleteDialog.body, { title: deleting?.title ?? "" })}
        icon="alert"
        tone="danger"
        role="alertdialog"
        width={440}
        closeLabel={copy.deleteDialog.cancel}
        actions={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>
              {copy.deleteDialog.cancel}
            </Button>
            <Button
              variant="danger"
              data-qb-delete-confirm=""
              onClick={() => {
                if (deleting) questionBankDemoStore.remove(deleting.id);
                setDeleting(null);
                toast.show({ kind: "success", message: copy.toast.deleted });
              }}
            >
              {copy.deleteDialog.confirm}
            </Button>
          </>
        }
      />
    </>
  );
}

function CreateButton({
  copy,
  demo,
  ready,
}: {
  copy: QuestionBankCopy;
  demo: QuestionBankDemo | undefined;
  ready: boolean;
}) {
  const router = useGuardedRouter();
  return demo && ready ? (
    <Button
      onClick={() => router.push(demo.generatorPath)}
      className="w-full rail:w-auto"
      data-qb-create=""
    >
      {copy.create}
    </Button>
  ) : null;
}

export function QuestionBankPage({
  state,
  copy,
  locale,
  demo,
}: {
  state: QuestionBankState;
  copy: QuestionBankCopy;
  locale: string;
  demo?: QuestionBankDemo;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-qb-page={state.kind}>
      <header className="flex flex-col gap-[14px] rail:flex-row rail:items-center rail:justify-between">
        <div className="flex flex-col gap-[6px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
        </div>
        {demo && state.kind === "ready" ? (
          <CreateButton copy={copy} demo={demo} ready />
        ) : (
          <Button
            {...unavailable(copy.unavailableAction)}
            className={`w-full rail:w-auto ${UNAVAILABLE_PRIMARY}`}
          >
            {copy.create}
          </Button>
        )}
      </header>
      {state.kind === "unavailable" ? (
        <Card padding="md">
          <ErrorCard layout="section" title={copy.states.unavailable} headingLevel={2} />
        </Card>
      ) : state.kind === "error" ? (
        <ErrorCard title={copy.states.errorTitle} description={copy.states.errorBody} />
      ) : state.kind === "loading" ? (
        <SkeletonRegion label={copy.states.loading}>
          <div className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-[12px]">
                <Skeleton height={44} />
                <SkeletonText lines={3} />
                <Skeleton height={44} />
              </div>
            ))}
          </div>
        </SkeletonRegion>
      ) : demo ? (
        <DemoLibrary seedSets={state.sets} copy={copy} locale={locale} demo={demo} />
      ) : (
        <LibraryContent
          sets={state.sets}
          attempts={{}}
          copy={copy}
          locale={locale}
          actions={null}
          onCreate={null}
        />
      )}
    </div>
  );
}
