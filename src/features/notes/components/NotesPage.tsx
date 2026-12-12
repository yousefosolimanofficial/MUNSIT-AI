"use client";

import { useState, type ReactNode } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { FilterDropdown } from "@/shared/patterns/FilterDropdown";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { useToast } from "@/shared/patterns/Toast";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";

import {
  ALL_NOTES,
  DEFAULT_NOTE_QUERY,
  deriveNotesStats,
  deriveNoteTags,
  NO_COURSE,
  NOTE_SORTS,
  queryNotes,
  type Note,
  type NoteQuery,
  type NotesLibraryState,
} from "../model/library";
import {
  demoNotesStore,
  setDemoNoteFavorite,
  useDemoNotes,
} from "../model/notes-demo-store.fixture";
import {
  deriveNoteFolders,
  moveNote,
  noteFolderIds,
  primaryNoteFolder,
  type NoteFolderView,
} from "../model/note-folders";
import { MoveFolderDialog } from "./NoteDialogs";

/*
 * My Notes library (Phase 16, Batch 01; Figma Desktop `2426:162`, Tablet `2426:1780`, Mobile
 * `2426:3056`; empty states `2433:7903`).
 * - Header with "+ ملاحظة جديدة"; overview cards (3); toolbar; note grid (3 / 2 / 1 columns) and
 *   the Folder Navigator (240, inline-start on Desktop as drawn; above the grid below 80rem).
 * - Search, course / tag / folder filters, sort, the Folder Navigator and tag chips work locally
 *   on the loaded list. Overview numbers, folder counts and tags are derived from that list.
 * - Folders (FC-02, F-5): the Folder Navigator, move dialog and editor folder field list the
 *   shared collection folders (My Folders is the single source of truth); counts are derived.
 * - Dev demo (`editorPath` given): open / create link to the Editor fixture; favourite and the
 *   Note Options menu (`2432:4566`: edit, copy, move to folder, favourite, delete) change this
 *   tab's demo store, so the library and the editor stay consistent.
 * - Production (no `editorPath`): favourite, menu, create, editor and load more stay unavailable.
 */

export type NotesCopy = AppMessages["notes"];

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
const UNAVAILABLE_PRIMARY = "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!";
const UNAVAILABLE_SECONDARY =
  "cursor-not-allowed! bg-transparent! border-accent-electric-sky/20! text-text-muted! shadow-none!";
const FIELD =
  "flex h-[44px] items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px]";

function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m));
}

function unavailable(copy: NotesCopy) {
  return { "aria-disabled": true, "aria-description": copy.unavailableAction } as const;
}

function formatDate(iso: string, locale: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG-u-nu-latn", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(d);
}

function formatTimestamp(total: number): string {
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(Math.floor(total % 60)).padStart(2, "0");
  return `${mm}:${ss}`;
}

function TagChip({
  tag,
  pressed,
  onClick,
}: {
  tag: string;
  pressed?: boolean;
  onClick?: () => void;
}) {
  const cls = `inline-flex items-center rounded-sm border px-[10px] py-[3px] text-dashboard-caption ${pressed ? "border-accent-electric-sky/60 bg-accent-electric-sky/20 text-text-primary" : "border-accent-electric-sky/22 bg-accent-electric-sky/8 text-accent-electric-sky"}`;
  if (!onClick)
    return (
      <span dir="ltr" className={cls}>
        {tag}
      </span>
    );
  return (
    <button
      type="button"
      dir="ltr"
      aria-pressed={pressed}
      onClick={onClick}
      className={`${cls} ${FOCUS}`}
    >
      {tag}
    </button>
  );
}

function StatCard({
  value,
  label,
  icon,
}: {
  value: number;
  label: string;
  icon: "note" | "book" | "star";
}) {
  return (
    <li className="flex flex-1 items-center gap-[12px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 px-[16px] py-[14px]">
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[12px] bg-accent-electric-sky/12 text-accent-electric-sky">
        <Icon name={icon} size={20} />
      </span>
      <span className="flex flex-col">
        <span className="text-dashboard-title-m text-text-primary" data-note-stat={icon}>
          {value}
        </span>
        <span className="text-dashboard-caption text-text-secondary">{label}</span>
      </span>
    </li>
  );
}

/** Dev demo only: the Note Editor fixture route (`?id=` a note id, or `new`). */
type EditorPath = (typeof ROUTES)["dev.noteEditorFixture"];

const LINK_PRIMARY =
  "inline-flex h-[44px] items-center justify-center rounded-md bg-accent-electric-sky px-lg text-dashboard-button whitespace-nowrap text-on-accent";
const LINK_SECONDARY =
  "inline-flex h-[44px] items-center justify-center rounded-md border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-lg text-dashboard-button whitespace-nowrap text-accent-electric-sky";

function EditorLink({
  path,
  id,
  secondary,
  className = "",
  children,
  ...data
}: {
  path: EditorPath;
  id: string;
  secondary?: boolean;
  className?: string;
  children: ReactNode;
} & Record<`data-${string}`, string>) {
  return (
    <Link
      href={{ pathname: path, query: { id } }}
      className={`${secondary ? LINK_SECONDARY : LINK_PRIMARY} ${FOCUS} ${className}`}
      {...data}
    >
      {children}
    </Link>
  );
}

interface NoteActions {
  onEdit: (n: Note) => void;
  onCopy: (n: Note) => void;
  onMove: (n: Note) => void;
  onToggleFavorite: (n: Note) => void;
  onDelete: (n: Note) => void;
}

function NoteCard({
  note,
  copy,
  locale,
  editorPath,
  actions,
}: {
  note: Note;
  copy: NotesCopy;
  locale: string;
  editorPath: EditorPath | undefined;
  actions: NoteActions | null;
}) {
  const small = `inline-flex size-[32px] items-center justify-center rounded-[10px] border ${FOCUS}`;
  const m = copy.menu;
  const linked = note.lecture !== null;
  return (
    <li
      className={`flex flex-col gap-[12px] rounded-lg border bg-surface-obsidian/88 p-[16px] ${note.favorite ? "border-accent-electric-sky/30" : "border-accent-electric-sky/12"}`}
      data-note-card={note.id}
    >
      <div className="flex items-center justify-between">
        <span className="flex size-[40px] items-center justify-center rounded-[12px] bg-accent-electric-sky/12 text-accent-electric-sky">
          <Icon name="note" size={20} />
        </span>
        <div className="flex gap-[8px]">
          <button
            type="button"
            aria-label={copy.card.favorite}
            aria-pressed={note.favorite}
            {...(actions ? { onClick: () => actions.onToggleFavorite(note) } : unavailable(copy))}
            data-note-card-favorite={note.id}
            className={`${small} ${actions ? "" : "cursor-not-allowed"} ${note.favorite ? "border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky" : "border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary"}`}
          >
            <Icon name="star" size={16} />
          </button>
          {actions ? (
            <Menu
              label={copy.card.more}
              align="end"
              trigger={(props) => (
                <button
                  {...props}
                  type="button"
                  aria-label={copy.card.more}
                  data-note-card-more={note.id}
                  className={`${small} border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary`}
                >
                  <Icon name="more" size={16} />
                </button>
              )}
            >
              <MenuItem icon="note" onSelect={() => actions.onEdit(note)}>
                {m.edit}
              </MenuItem>
              <MenuItem icon="file" onSelect={() => actions.onCopy(note)}>
                {m.copy}
              </MenuItem>
              <MenuItem icon="folder" onSelect={() => actions.onMove(note)}>
                {m.move}
              </MenuItem>
              <MenuItem icon="star" onSelect={() => actions.onToggleFavorite(note)}>
                {note.favorite ? m.unfavorite : m.favorite}
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon="x" tone="danger" onSelect={() => actions.onDelete(note)}>
                {m.delete}
              </MenuItem>
            </Menu>
          ) : (
            <button
              type="button"
              aria-label={copy.card.more}
              {...unavailable(copy)}
              className={`${small} cursor-not-allowed border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary`}
            >
              <Icon name="more" size={16} />
            </button>
          )}
        </div>
      </div>
      <h2 dir="ltr" className="text-start text-dashboard-stat-small text-text-primary">
        {note.title}
      </h2>
      <p className="text-dashboard-body text-text-secondary">{note.body}</p>
      <div
        className={`flex flex-col gap-[6px] rounded-[12px] border px-[12px] py-[10px] ${linked ? "border-accent-electric-sky/18 bg-accent-electric-sky/6" : "border-text-primary/10 bg-text-primary/3"}`}
      >
        <p
          dir={note.course ? "ltr" : undefined}
          className="text-start text-dashboard-meta text-accent-electric-sky"
        >
          {note.course ? `${note.course.code} — ${note.course.name}` : copy.card.noCourse}
        </p>
        {note.lecture ? (
          <div className="flex items-center justify-between gap-[8px] text-dashboard-caption text-text-secondary">
            <span className="flex items-center gap-[6px]">
              <Icon name="book" size={14} />
              <span dir="ltr">{note.lecture.title}</span>
            </span>
            {note.lecture.startSeconds !== undefined ? (
              <span
                dir="ltr"
                className="rounded-sm border border-accent-info-blue/30 bg-accent-info-blue/10 light:bg-transparent px-[8px] py-[2px] text-dashboard-meta text-accent-info-blue"
              >
                {formatTimestamp(note.lecture.startSeconds)}
              </span>
            ) : null}
          </div>
        ) : (
          <p className="text-dashboard-caption text-text-secondary">{copy.card.unlinked}</p>
        )}
      </div>
      <ul aria-label={copy.card.tags} className="flex flex-wrap gap-[6px]">
        {note.tags.map((t) => (
          <li key={t}>
            <TagChip tag={t} />
          </li>
        ))}
      </ul>
      <p className="text-dashboard-caption text-text-muted-readable">
        {fill(copy.card.updated, { date: formatDate(note.updated, locale) })}
      </p>
      {editorPath ? (
        <EditorLink path={editorPath} id={note.id} secondary className="w-full" data-note-open="">
          {copy.card.open}
        </EditorLink>
      ) : (
        <Button
          variant="secondary"
          {...unavailable(copy)}
          className={`w-full ${UNAVAILABLE_SECONDARY}`}
        >
          {copy.card.open}
        </Button>
      )}
    </li>
  );
}

function LibraryContent({
  notes,
  copy,
  locale,
  editorPath,
  actions,
  folders = [],
  folderOf,
}: {
  notes: readonly Note[];
  copy: NotesCopy;
  locale: string;
  editorPath: EditorPath | undefined;
  actions: NoteActions | null;
  /** Shared collection folders with derived note counts (dev demo); none in production. */
  folders?: readonly NoteFolderView[];
  folderOf?: (noteId: string) => readonly string[];
}) {
  const [rawQuery, setQuery] = useState<NoteQuery>(DEFAULT_NOTE_QUERY);
  // A folder deleted (in My Folders or another tab) falls back to "all notes".
  const query =
    rawQuery.folder === ALL_NOTES || folders.some((f) => f.id === rawQuery.folder)
      ? rawQuery
      : { ...rawQuery, folder: ALL_NOTES };
  const visible = queryNotes(notes, query, folderOf);
  const stats = deriveNotesStats(notes);
  const navFolders = [{ id: ALL_NOTES, name: copy.folders.all, count: notes.length }, ...folders];
  const tags = deriveNoteTags(notes);
  const t = copy.toolbar;
  const set = (patch: Partial<NoteQuery>) => setQuery((q) => ({ ...q, ...patch }));
  const courses = [
    ...new Map(notes.flatMap((n) => (n.course ? [[n.course.code, n.course]] : []))).values(),
  ];
  const courseOptions = [
    { value: ALL_NOTES, label: t.course },
    ...courses.map((c) => ({ value: c.code, label: c.name, latin: true })),
    ...(notes.some((n) => n.course === null)
      ? [{ value: NO_COURSE, label: copy.card.noCourse }]
      : []),
  ];
  const tagOptions = [
    { value: ALL_NOTES, label: t.tags },
    ...tags.map((tg) => ({ value: tg, label: tg, latin: true })),
  ];
  const folderOptions = [
    { value: ALL_NOTES, label: t.folders },
    ...folders.map((f) => ({ value: f.id, label: f.name })),
  ];
  const sortLabel = { newest: t.sortNewest, oldest: t.sortOldest, title: t.sortTitle } as const;
  const sortOptions = NOTE_SORTS.map((v) => ({ value: v, label: sortLabel[v] }));

  if (notes.length === 0) {
    return (
      <EmptyState
        icon="note"
        title={copy.empty.title}
        description={copy.empty.body}
        actions={
          editorPath ? (
            <EditorLink path={editorPath} id="new" data-note-create="">
              {copy.empty.action}
            </EditorLink>
          ) : (
            <Button {...unavailable(copy)} className={UNAVAILABLE_PRIMARY}>
              {copy.empty.action}
            </Button>
          )
        }
      />
    );
  }

  return (
    <>
      <ul
        aria-label={copy.stats.label}
        className="flex flex-col gap-[12px] rail:flex-row rail:gap-[20px]"
      >
        <StatCard value={stats.total} label={copy.stats.total} icon="note" />
        <StatCard value={stats.linked} label={copy.stats.linked} icon="book" />
        <StatCard value={stats.favorites} label={copy.stats.favorites} icon="star" />
      </ul>
      <div role="search" aria-label={t.label} className="flex flex-col gap-[12px] xl:flex-row">
        <label
          className={`min-w-0 flex-1 focus-within:outline-2 focus-within:outline-accent-electric-sky ${FIELD}`}
        >
          <Icon name="search" size={18} />
          <span className="sr-only">{t.search}</span>
          <input
            type="search"
            value={query.search}
            onChange={(e) => set({ search: e.target.value })}
            placeholder={t.search}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
            data-note-search=""
          />
        </label>
        <div className="grid grid-cols-2 gap-[12px] rail:grid-cols-4 xl:flex">
          <FilterDropdown
            fieldLabel={t.courseLabel}
            value={query.course}
            options={courseOptions}
            onValueChange={(course) => set({ course })}
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={t.tagLabel}
            value={query.tag}
            options={tagOptions}
            onValueChange={(tag) => set({ tag })}
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={t.folderLabel}
            value={query.folder}
            options={folderOptions}
            onValueChange={(folder) =>
              set({ folder: folderOptions.some((f) => f.value === folder) ? folder : ALL_NOTES })
            }
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={t.sortLabel}
            value={query.sort}
            options={sortOptions}
            onValueChange={(sort) => set({ sort: NOTE_SORTS.find((v) => v === sort) ?? "newest" })}
            className="w-full xl:w-[170px]"
          />
        </div>
      </div>
      <div className="flex flex-col gap-[24px] xl:flex-row xl:items-start">
        <nav
          aria-label={copy.folders.label}
          className="flex flex-col gap-[6px] rounded-[18px] border border-accent-electric-sky/14 bg-surface-obsidian/90 px-[14px] py-[16px] xl:w-[240px] xl:shrink-0"
        >
          <p className="text-dashboard-caption text-text-muted-readable">{copy.folders.label}</p>
          <ul className="flex flex-col gap-[4px]">
            {navFolders.map((f) => {
              const active = query.folder === f.id;
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => set({ folder: f.id })}
                    data-note-folder-nav={f.id}
                    className={`flex w-full items-center gap-[10px] rounded-[12px] border px-[12px] py-[10px] text-dashboard-body-medium ${FOCUS} ${active ? "border-accent-electric-sky/40 bg-accent-electric-sky/12 text-accent-electric-sky" : "border-transparent text-text-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-text-primary/5"}`}
                  >
                    <Icon name={f.id === ALL_NOTES ? "note" : "folder"} size={16} />
                    <span className="flex-1 text-start">{f.name}</span>
                    <span
                      className={`rounded-sm px-[8px] text-dashboard-meta ${active ? "bg-accent-electric-sky/20 text-text-primary" : "bg-text-primary/8 text-text-secondary"}`}
                    >
                      {f.count}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <hr className="my-[6px] border-text-primary/8" />
          <p className="text-dashboard-caption text-text-muted-readable">{copy.folders.tags}</p>
          <ul aria-label={copy.folders.tags} className="flex flex-wrap gap-[6px]">
            {tags.map((tg) => (
              <li key={tg}>
                <TagChip
                  tag={tg}
                  pressed={query.tag === tg}
                  onClick={() => set({ tag: query.tag === tg ? ALL_NOTES : tg })}
                />
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 flex-1">
          {visible.length === 0 ? (
            <EmptyState
              icon="search"
              title={copy.noResults.title}
              description={copy.noResults.body}
              actions={
                <Button variant="secondary" onClick={() => setQuery(DEFAULT_NOTE_QUERY)}>
                  {copy.noResults.action}
                </Button>
              }
            />
          ) : (
            <ul
              aria-label={copy.card.list}
              className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3"
            >
              {visible.map((n) => (
                <NoteCard
                  key={n.id}
                  note={n}
                  copy={copy}
                  locale={locale}
                  editorPath={editorPath}
                  actions={actions}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="flex flex-col items-center gap-[12px]">
        <p className="text-dashboard-caption text-text-secondary">
          {fill(copy.loadMore.shown, { shown: visible.length, total: stats.total })}
        </p>
        <Button variant="secondary" {...unavailable(copy)} className={UNAVAILABLE_SECONDARY}>
          {copy.loadMore.button}
        </Button>
      </div>
    </>
  );
}

function DemoNotesLibrary({
  seed,
  copy,
  locale,
  editorPath,
}: {
  seed: readonly Note[];
  copy: NotesCopy;
  locale: string;
  editorPath: EditorPath;
}) {
  // Dev demo: overlay this tab's saved edits (session storage).
  const notes = useDemoNotes(seed, true);
  const collections = useDemoCollections(true);
  const folders = deriveNoteFolders(collections.folders, notes);
  const router = useGuardedRouter();
  const toast = useToast();
  const [moving, setMoving] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState<Note | null>(null);

  const actions: NoteActions = {
    onEdit: (n) => router.push({ pathname: editorPath, query: { id: n.id } }),
    onCopy: (n) => {
      navigator.clipboard.writeText(`${n.title}\n\n${n.body}`).then(
        () => toast.show({ kind: "success", message: copy.toast.copied }),
        () => toast.show({ kind: "error", message: copy.toast.copyFailed }),
      );
    },
    onMove: setMoving,
    onToggleFavorite: (n) => {
      setDemoNoteFavorite(n.id, !n.favorite);
      toast.show({
        kind: "success",
        message: n.favorite ? copy.toast.unfavorited : copy.toast.favorited,
      });
    },
    onDelete: setDeleting,
  };

  return (
    <>
      <LibraryContent
        notes={notes}
        copy={copy}
        locale={locale}
        editorPath={editorPath}
        actions={actions}
        folders={folders}
        folderOf={(id) => noteFolderIds(collections, id)}
      />
      <MoveFolderDialog
        open={moving !== null}
        onOpenChange={(o) => !o && setMoving(null)}
        current={moving ? primaryNoteFolder(collections, moving.id) : null}
        folders={folders}
        copy={copy}
        onMove={(folder) => {
          if (!moving) return;
          const from = primaryNoteFolder(collectionsDemoStore.get(), moving.id);
          collectionsDemoStore.update((s) => moveNote(s, moving.id, from, folder));
          toast.show({
            kind: "success",
            message: fill(copy.toast.moved, {
              folder: folders.find((f) => f.id === folder)?.name ?? copy.folders.none,
            }),
          });
        }}
      />
      <Dialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        role="alertdialog"
        tone="danger"
        icon="alert"
        width={440}
        title={copy.editor.delete.title}
        description={copy.editor.delete.body}
        closeLabel={copy.editor.delete.cancel}
        actions={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setDeleting(null)}>
              {copy.editor.delete.cancel}
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              data-note-card-delete-confirm=""
              onClick={() => {
                if (deleting) demoNotesStore.remove(deleting.id);
                setDeleting(null);
                toast.show({ kind: "success", message: copy.editor.toast.deleted });
              }}
            >
              {copy.editor.delete.confirm}
            </Button>
          </>
        }
      />
    </>
  );
}

export function NotesPage({
  state,
  copy,
  locale,
  editorPath,
}: {
  state: NotesLibraryState;
  copy: NotesCopy;
  locale: string;
  /** Dev demo only: Note Editor fixture route; enables open/create links and session edits. */
  editorPath?: EditorPath;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-notes-page={state.kind}>
      <header className="flex flex-col gap-[14px] rail:flex-row rail:items-center rail:justify-between">
        <div className="flex flex-col gap-[6px]">
          <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
          <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
        </div>
        {editorPath ? (
          <EditorLink path={editorPath} id="new" className="w-full rail:w-auto" data-note-create="">
            {copy.create}
          </EditorLink>
        ) : (
          <Button {...unavailable(copy)} className={`w-full rail:w-auto ${UNAVAILABLE_PRIMARY}`}>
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
                <Skeleton height={40} />
                <SkeletonText lines={3} />
                <Skeleton height={44} />
              </div>
            ))}
          </div>
        </SkeletonRegion>
      ) : editorPath ? (
        <DemoNotesLibrary seed={state.notes} copy={copy} locale={locale} editorPath={editorPath} />
      ) : (
        <LibraryContent
          notes={state.notes}
          copy={copy}
          locale={locale}
          editorPath={undefined}
          actions={null}
        />
      )}
    </div>
  );
}
