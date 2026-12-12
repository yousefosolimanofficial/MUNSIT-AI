"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import { ROUTES } from "@/i18n/routes";
import { useGuardedRouter, useNavigationGuard } from "@/shared/hooks/useNavigationGuard";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { useToast } from "@/shared/patterns/Toast";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";

import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";

import { type Note, type NoteLinkLecture } from "../model/library";
import {
  LEGACY_NOTE_FOLDERS,
  moveNote,
  NOTES_FOLDERS_MIGRATION,
  primaryNoteFolder,
} from "../model/note-folders";
import {
  demoNotesStore,
  setDemoNoteFavorite,
  useDemoHydrated,
  useDemoNotes,
} from "../model/notes-demo-store.fixture";
import { LinkLectureDialog, MoveFolderDialog, NotesAssistant } from "./NoteDialogs";

/*
 * Note Editor and Create New Note (Phase 16, Batch 01; Figma Editor Desktop `2429:2858`, Rich Text
 * Toolbar `2428:2126`, Note Metadata `2428:2531`, Editor Header `2428:2183`, Delete `2432:4779`,
 * Unsaved Changes Guard `2602:7895` via the shared navigation guard).
 * - Figma states the toolbar is a prototype ("no real rich text editing"): the body is plain text
 *   and the toolbar inserts lightweight markers (`# `, `## `, `- `, `1. `, `> `, `**…**`, `_…_`,
 *   `==…==`). Undo/redo/underline stay unavailable.
 * - Works locally in the dev demo (session storage): title, body, tags, course, folder, link /
 *   unlink lecture (Link Lecture `2432:4322`), Note Options menu (`2432:4566`: copy, move to folder
 *   `2432:4265`, favourite, delete), save (button or Ctrl/⌘+S), delete with confirmation and the
 *   unsaved-changes guard. A confirmed delete navigates without a second (unsaved) prompt.
 * - "اسأل مُنصت" opens the Notes Assistant panel (`2431:3716`); its actions are unavailable.
 * - Production never renders a note: the route shows the unavailable state.
 */

export type NotesEditorCopy = AppMessages["notes"];

export type NoteEditorState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  /** Dev demo: the note is read from the session store on the client (`id: null` → new note). */
  | {
      readonly kind: "demo";
      readonly id: string | null;
      readonly seed: readonly Note[];
      readonly bodies: Readonly<Record<string, string>>;
      readonly courses: readonly { readonly code: string; readonly name: string }[];
      /** Lectures offered by the Link Lecture dialog. */
      readonly lectures: readonly NoteLinkLecture[];
    };

export interface NoteEditorLinks {
  readonly library: (typeof ROUTES)["notes"] | (typeof ROUTES)["dev.notesFixture"];
  readonly editor: (typeof ROUTES)["dev.noteEditorFixture"] | null;
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
const ICON_BUTTON = `inline-flex size-[40px] shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-primary ${FOCUS}`;
const TOOL = `inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] text-text-secondary ${FOCUS} [@media(hover:hover)]:hover:bg-text-primary/6 [@media(hover:hover)]:hover:text-text-primary`;
const FIELD = `h-[40px] w-full rounded-[12px] border border-accent-electric-sky/12 bg-surface-void-black px-[12px] text-dashboard-body text-text-primary ${FOCUS}`;
const PANEL = "rounded-[20px] border border-accent-electric-sky/14 bg-surface-obsidian/90";

function unavailable(copy: NotesEditorCopy) {
  return { "aria-disabled": true, "aria-description": copy.unavailableAction } as const;
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatDate(iso: string, locale: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG-u-nu-latn", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(d);
}

interface Draft {
  readonly title: string;
  readonly body: string;
  readonly tags: readonly string[];
  readonly courseCode: string;
  /** Shared collection folder id; `""`: no folder (FC-02, F-5). */
  readonly folder: string;
  readonly lecture: Note["lecture"];
  readonly favorite: boolean;
}

function draftOf(note: Note | null, folder: string): Draft {
  return {
    title: note?.title ?? "",
    body: note?.body ?? "",
    tags: note?.tags ?? [],
    courseCode: note?.course?.code ?? "",
    folder,
    lecture: note?.lecture ?? null,
    favorite: note?.favorite ?? false,
  };
}

function sameDraft(a: Draft, b: Draft): boolean {
  return (
    a.title === b.title &&
    a.body === b.body &&
    a.courseCode === b.courseCode &&
    a.folder === b.folder &&
    a.favorite === b.favorite &&
    a.lecture === b.lecture &&
    a.tags.length === b.tags.length &&
    a.tags.every((t, i) => t === b.tags[i])
  );
}

/* ---------- Toolbar ---------- */

type Insert = { prefix: string } | { wrap: string };

function Toolbar({
  copy,
  onInsert,
}: {
  copy: NotesEditorCopy;
  onInsert: (insert: Insert) => void;
}) {
  const t = copy.editor.toolbar;
  const tool = (label: string, content: ReactNode, insert: Insert | null) => (
    <button
      type="button"
      title={label}
      onClick={insert ? () => onInsert(insert) : undefined}
      {...(insert ? {} : unavailable(copy))}
      className={`${TOOL} ${insert ? "" : "cursor-not-allowed opacity-50"}`}
    >
      {/* Name from sr-only text (not aria-label) so the visible glyph never mismatches it. */}
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="inline-flex items-center justify-center">
        {content}
      </span>
    </button>
  );
  const sep = <span aria-hidden className="mx-[2px] h-[20px] w-px bg-text-primary/12" />;
  const glyph = (g: string) => (
    <span aria-hidden className="font-inter text-dashboard-stat-small">
      {g}
    </span>
  );
  return (
    <div
      role="toolbar"
      aria-label={t.label}
      dir="ltr"
      className="flex h-[48px] max-w-full items-center gap-[6px] self-start overflow-x-auto overflow-y-hidden rounded-[14px] border border-accent-electric-sky/14 bg-text-primary/4 px-[8px] py-[6px]"
    >
      {tool(t.undo, <Icon name="arrowLeft" size={18} />, null)}
      {tool(t.redo, <Icon name="arrowLeft" size={18} className="rotate-180" />, null)}
      {sep}
      {tool(t.quote, glyph("❝"), { prefix: "> " })}
      {tool(t.highlight, <Icon name="sparkles" size={18} />, { wrap: "==" })}
      {sep}
      {tool(t.numbered, glyph("1."), { prefix: "1. " })}
      {tool(t.bullet, glyph("•"), { prefix: "- " })}
      {sep}
      {tool(
        t.underline,
        <span aria-hidden className="font-inter text-dashboard-stat-small underline">
          U
        </span>,
        null,
      )}
      {tool(
        t.italic,
        <span aria-hidden className="font-inter text-dashboard-stat-small italic">
          I
        </span>,
        {
          wrap: "_",
        },
      )}
      {tool(t.bold, glyph("B"), { wrap: "**" })}
      {sep}
      {tool(t.h2, glyph("H2"), { prefix: "## " })}
      {tool(t.h1, glyph("H1"), { prefix: "# " })}
    </div>
  );
}

/* ---------- Editor ---------- */

function Editor({
  note,
  folders,
  initialFolder,
  courses,
  lectures,
  copy,
  locale,
  links,
}: {
  note: Note | null;
  /** Shared collection folders (My Folders is the single source of truth). */
  folders: readonly { readonly id: string; readonly name: string }[];
  /** The note's folder when the editor opened (`""`: none). */
  initialFolder: string;
  courses: readonly { readonly code: string; readonly name: string }[];
  lectures: readonly NoteLinkLecture[];
  copy: NotesEditorCopy;
  locale: string;
  links: NoteEditorLinks;
}) {
  const t = copy.editor;
  const router = useGuardedRouter();
  const toast = useToast();
  const ids = {
    title: useId(),
    body: useId(),
    course: useId(),
    folder: useId(),
    tag: useId(),
    details: useId(),
    assistant: useId(),
  };
  const initial = useMemo(() => draftOf(note, initialFolder), [note, initialFolder]);
  const [saved, setSaved] = useState<Draft>(initial);
  const [draft, setDraft] = useState<Draft>(initial);
  const [tagInput, setTagInput] = useState("");
  const [tagOpen, setTagOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [overlay, setOverlay] = useState<"move" | "link" | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [leaving, setLeaving] = useState<"deleted" | null>(null);
  /** Set after a new note is first saved: open its own editor URL once the guard is clear. */
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(note?.updated ?? null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const dirty = !sameDraft(draft, saved);
  const isNew = note === null;

  useNavigationGuard({ when: dirty && leaving === null, kind: "unsaved" });

  // Navigation runs after the re-render that clears `dirty`, so the guard never prompts here.
  useEffect(() => {
    if (createdId && links.editor)
      router.replace({ pathname: links.editor, query: { id: createdId } });
  }, [createdId, router, links.editor]);

  // A confirmed delete navigates after the re-render that disables the guard (`leaving` set), so
  // unsaved edits do not trigger a second prompt. The note is removed after navigating: removing
  // it first would unmount this editor and flash "not found".
  const noteId = note?.id ?? null;
  useEffect(() => {
    if (leaving !== "deleted") return;
    router.push(links.library);
    if (noteId) window.setTimeout(() => demoNotesStore.remove(noteId), 0);
  }, [leaving, router, links.library, noteId]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const save = () => {
    if (!draft.title.trim()) {
      toast.show({ kind: "error", message: t.toast.titleRequired });
      document.getElementById(ids.title)?.focus();
      return;
    }
    const course = courses.find((c) => c.code === draft.courseCode) ?? null;
    const now = new Date().toISOString();
    const stored = demoNotesStore.save({
      id: note?.id ?? "",
      title: draft.title.trim(),
      body: draft.body,
      course: course ? { code: course.code, name: course.name } : null,
      lecture: draft.lecture,
      tags: draft.tags,
      updated: now,
      favorite: draft.favorite,
    });
    setDemoNoteFavorite(stored.id, draft.favorite);
    // Folder membership lives in the shared collections model (FC-02, F-5).
    collectionsDemoStore.update((s) =>
      moveNote(s, stored.id, isNew ? null : saved.folder || null, draft.folder || null),
    );
    const next = { ...draft, title: draft.title.trim() };
    setDraft(next);
    setSaved(next);
    setSavedAt(now);
    toast.show({ kind: "success", message: t.toast.saved });
    if (isNew) setCreatedId(stored.id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save();
    }
  };

  const insert = (ins: Insert) => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    let next: string;
    let caret: number;
    if ("prefix" in ins) {
      const lineStart = value.lastIndexOf("\n", a - 1) + 1;
      next = value.slice(0, lineStart) + ins.prefix + value.slice(lineStart);
      caret = b + ins.prefix.length;
    } else {
      next = value.slice(0, a) + ins.wrap + value.slice(a, b) + ins.wrap + value.slice(b);
      caret = b + ins.wrap.length * 2;
    }
    set("body", next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !draft.tags.includes(tag)) set("tags", [...draft.tags, tag]);
    setTagInput("");
  };

  const copyNote = () => {
    navigator.clipboard.writeText(`${draft.title}\n\n${draft.body}`).then(
      () => toast.show({ kind: "success", message: copy.toast.copied }),
      () => toast.show({ kind: "error", message: copy.toast.copyFailed }),
    );
  };

  const status = dirty ? t.status.unsaved : isNew ? t.status.new : t.status.saved;
  const courseName = courses.find((c) => c.code === draft.courseCode);

  return (
    <div
      className="flex flex-col gap-[24px]"
      onKeyDown={onKeyDown}
      data-note-editor={isNew ? "new" : "edit"}
    >
      <header className="flex flex-col gap-[12px] xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-center gap-[12px]">
          <Link
            href={links.library}
            data-note-back=""
            className={`inline-flex h-[44px] shrink-0 items-center rounded-md border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-lg text-dashboard-button text-accent-electric-sky ${FOCUS}`}
          >
            {t.back}
          </Link>
          <h1 className="truncate text-dashboard-card-title text-text-primary" dir="auto">
            {draft.title.trim() || (isNew ? t.newTitle : t.pageTitle)}
          </h1>
        </div>
        <div
          role="group"
          aria-label={t.actionsLabel}
          className="flex flex-wrap items-center gap-[10px]"
        >
          <p
            role="status"
            data-note-status={dirty ? "unsaved" : isNew ? "new" : "saved"}
            className={`inline-flex items-center gap-[8px] rounded-[10px] border px-[12px] py-[6px] text-dashboard-caption ${dirty ? "border-accent-info-blue/35 bg-accent-info-blue/10 light:bg-transparent text-accent-info-blue" : "border-accent-success-green/35 bg-accent-success-green/10 light:bg-transparent text-accent-success-green"}`}
          >
            <span aria-hidden className="size-[8px] rounded-full bg-current" />
            {status}
          </p>
          <Button onClick={save} data-note-save="">
            {t.save}
          </Button>
          <button
            type="button"
            aria-expanded={assistantOpen}
            aria-controls={ids.assistant}
            onClick={() => setAssistantOpen((o) => !o)}
            data-note-ask=""
            className={`inline-flex h-[40px] items-center gap-[8px] rounded-[12px] border border-accent-electric-sky/35 px-[14px] text-dashboard-caption text-accent-electric-sky ${FOCUS} ${assistantOpen ? "bg-accent-electric-sky/20" : "bg-accent-electric-sky/10"}`}
          >
            <Icon name="sparkles" size={16} />
            {t.ask}
          </button>
          <button
            type="button"
            aria-pressed={draft.favorite}
            aria-label={t.favorite}
            data-note-favorite=""
            onClick={() => set("favorite", !draft.favorite)}
            className={`${ICON_BUTTON} ${draft.favorite ? "border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky" : ""}`}
          >
            <Icon name="star" size={18} />
          </button>
          {isNew ? null : (
            <Menu
              label={t.more}
              trigger={(props) => (
                <button
                  type="button"
                  aria-label={t.more}
                  data-note-more=""
                  className={ICON_BUTTON}
                  {...props}
                >
                  <Icon name="more" size={18} />
                </button>
              )}
            >
              <MenuItem icon="file" onSelect={copyNote}>
                {copy.menu.copy}
              </MenuItem>
              <MenuItem icon="folder" onSelect={() => setOverlay("move")}>
                {copy.menu.move}
              </MenuItem>
              <MenuItem icon="star" onSelect={() => set("favorite", !draft.favorite)}>
                {draft.favorite ? copy.menu.unfavorite : copy.menu.favorite}
              </MenuItem>
              <MenuSeparator />
              <MenuItem tone="danger" icon="x" onSelect={() => setConfirmDelete(true)}>
                {t.menu.delete}
              </MenuItem>
            </Menu>
          )}
        </div>
      </header>

      <div className="flex flex-col gap-[24px] xl:flex-row xl:items-start">
        <section
          aria-label={t.bodyLabel}
          className={`${PANEL} flex min-w-0 flex-1 flex-col gap-[16px] p-[16px] rail:p-[24px]`}
        >
          <Toolbar copy={copy} onInsert={insert} />
          <label htmlFor={ids.title} className="sr-only">
            {t.titleLabel}
          </label>
          <input
            id={ids.title}
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder={t.titlePlaceholder}
            dir="auto"
            data-note-title=""
            className={`w-full rounded-[8px] bg-transparent text-dashboard-title-l text-text-primary placeholder:text-text-muted-readable ${FOCUS}`}
          />
          <ul aria-label={t.details.tags} className="flex flex-wrap items-center gap-[8px]">
            {draft.tags.map((tag) => (
              <li key={tag}>
                <button
                  type="button"
                  aria-label={fill(t.details.removeTag, { tag })}
                  onClick={() =>
                    set(
                      "tags",
                      draft.tags.filter((x) => x !== tag),
                    )
                  }
                  className={`inline-flex items-center gap-[6px] rounded-[8px] border border-accent-electric-sky/22 bg-accent-electric-sky/8 px-[10px] py-[4px] text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
                >
                  <bdi>{tag}</bdi>
                  <Icon name="x" size={12} />
                </button>
              </li>
            ))}
            <li>
              {tagOpen ? (
                <>
                  <label htmlFor={ids.tag} className="sr-only">
                    {t.details.addTag}
                  </label>
                  <input
                    id={ids.tag}
                    autoFocus
                    value={tagInput}
                    placeholder={t.details.tagInput}
                    data-note-tag-input=""
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      } else if (e.key === "Escape") {
                        setTagOpen(false);
                        setTagInput("");
                      }
                    }}
                    onBlur={() => {
                      addTag();
                      setTagOpen(false);
                    }}
                    className={`h-[28px] w-[200px] rounded-[8px] border border-accent-electric-sky/30 bg-transparent px-[10px] text-dashboard-caption text-text-primary ${FOCUS}`}
                  />
                </>
              ) : (
                <button
                  type="button"
                  data-note-add-tag=""
                  onClick={() => setTagOpen(true)}
                  className={`inline-flex items-center gap-[6px] rounded-[8px] border border-dashed border-accent-electric-sky/30 px-[10px] py-[4px] text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
                >
                  <Icon name="check" size={12} />
                  {t.details.addTag}
                </button>
              )}
            </li>
          </ul>
          <label htmlFor={ids.body} className="sr-only">
            {t.bodyLabel}
          </label>
          <textarea
            id={ids.body}
            ref={bodyRef}
            value={draft.body}
            onChange={(e) => set("body", e.target.value)}
            placeholder={t.bodyPlaceholder}
            dir="auto"
            rows={14}
            data-note-body=""
            className={`min-h-[320px] w-full resize-y rounded-[12px] bg-transparent text-[16px] leading-[28px] text-text-primary placeholder:text-text-muted-readable ${FOCUS}`}
          />
        </section>

        {assistantOpen ? (
          <div id={ids.assistant} className="xl:w-[380px] xl:shrink-0">
            <NotesAssistant
              title={draft.title.trim() || t.newTitle}
              copy={copy}
              onClose={() => setAssistantOpen(false)}
            />
          </div>
        ) : null}
        <aside
          hidden={assistantOpen}
          className={`${PANEL} flex flex-col gap-[14px] p-[18px] xl:w-[300px] xl:shrink-0`}
        >
          <h2>
            <button
              type="button"
              aria-expanded={detailsOpen}
              aria-controls={ids.details}
              onClick={() => setDetailsOpen((o) => !o)}
              className={`flex w-full items-center justify-between rounded-[8px] text-dashboard-card-title text-text-primary ${FOCUS}`}
            >
              {t.details.title}
              <Icon name="chevDown" size={18} className={detailsOpen ? "rotate-180" : ""} />
            </button>
          </h2>
          <div id={ids.details} hidden={!detailsOpen} className="flex flex-col gap-[14px]">
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor={ids.course}
                className="text-dashboard-caption text-text-muted-readable"
              >
                {t.details.course}
              </label>
              <select
                id={ids.course}
                value={draft.courseCode}
                onChange={(e) => set("courseCode", e.target.value)}
                className={FIELD}
                data-note-course=""
              >
                <option value="">{copy.card.noCourse}</option>
                {courses.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-[6px]">
              <p className="text-dashboard-caption text-text-muted-readable">{t.details.lecture}</p>
              {draft.lecture ? (
                <>
                  <p
                    dir="ltr"
                    className="flex h-[40px] items-center rounded-[12px] border border-accent-electric-sky/12 bg-surface-void-black px-[12px] text-start text-dashboard-body text-text-primary"
                  >
                    {draft.lecture.title}
                  </p>
                  <button
                    type="button"
                    data-note-unlink=""
                    onClick={() => set("lecture", null)}
                    className={`inline-flex items-center justify-center gap-[6px] rounded-[10px] border border-accent-electric-sky/16 bg-text-primary/4 px-[10px] py-[6px] text-dashboard-caption text-text-secondary ${FOCUS}`}
                  >
                    <Icon name="x" size={14} />
                    {t.details.unlink}
                  </button>
                </>
              ) : (
                <>
                  <p data-note-no-lecture="" className="text-dashboard-caption text-text-secondary">
                    {t.details.noLecture}
                  </p>
                  <button
                    type="button"
                    data-note-link=""
                    aria-haspopup="dialog"
                    onClick={() => setOverlay("link")}
                    className={`inline-flex items-center justify-center gap-[6px] rounded-[10px] border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-[10px] py-[6px] text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
                  >
                    <Icon name="book" size={14} />
                    {copy.link.open}
                  </button>
                </>
              )}
            </div>
            {draft.lecture?.startSeconds !== undefined ? (
              <div className="flex flex-col gap-[6px]">
                <p className="text-dashboard-caption text-text-muted-readable">{t.details.time}</p>
                <p
                  dir="ltr"
                  className="flex h-[40px] items-center rounded-[12px] border border-accent-electric-sky/12 bg-surface-void-black px-[12px] font-mono text-dashboard-meta text-accent-info-blue"
                >
                  {formatTime(draft.lecture.startSeconds)}
                </p>
              </div>
            ) : null}
            <div className="flex flex-col gap-[6px]">
              <label
                htmlFor={ids.folder}
                className="text-dashboard-caption text-text-muted-readable"
              >
                {t.details.folder}
              </label>
              <select
                id={ids.folder}
                value={draft.folder}
                onChange={(e) => set("folder", e.target.value)}
                className={FIELD}
                data-note-folder=""
              >
                <option value="">{copy.folders.none}</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            {savedAt ? (
              <p className="flex items-center justify-between text-dashboard-caption">
                <span className="text-text-muted-readable">{t.details.modified}</span>
                <span className="text-text-secondary">{formatDate(savedAt, locale)}</span>
              </p>
            ) : null}
            {courseName ? <span className="sr-only">{courseName.name}</span> : null}
          </div>
        </aside>
      </div>

      <MoveFolderDialog
        open={overlay === "move"}
        onOpenChange={(o) => !o && setOverlay(null)}
        current={draft.folder || null}
        folders={folders}
        copy={copy}
        onMove={(folder) => {
          set("folder", folder ?? "");
          toast.show({
            kind: "success",
            message: fill(copy.toast.moved, {
              folder: folders.find((f) => f.id === folder)?.name ?? copy.folders.none,
            }),
          });
        }}
      />
      <LinkLectureDialog
        open={overlay === "link"}
        onOpenChange={(o) => !o && setOverlay(null)}
        lectures={lectures}
        copy={copy}
        onLink={(lecture) => {
          set("lecture", { title: lecture.title });
          toast.show({ kind: "success", message: copy.toast.linked });
        }}
      />
      <Dialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        role="alertdialog"
        tone="danger"
        icon="alert"
        width={440}
        title={t.delete.title}
        description={t.delete.body}
        closeLabel={t.delete.cancel}
        actions={
          <>
            <Button variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>
              {t.delete.cancel}
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              data-note-delete-confirm=""
              onClick={() => {
                setConfirmDelete(false);
                setLeaving("deleted");
                toast.show({ kind: "success", message: t.toast.deleted });
              }}
            >
              {t.delete.confirm}
            </Button>
          </>
        }
      />
    </div>
  );
}

function DemoEditor({
  state,
  copy,
  locale,
  links,
}: {
  state: Extract<NoteEditorState, { kind: "demo" }>;
  copy: NotesEditorCopy;
  locale: string;
  links: NoteEditorLinks;
}) {
  const seed = useMemo(
    () =>
      state.seed.map((n) =>
        state.bodies[n.id] ? { ...n, body: state.bodies[n.id] ?? n.body } : n,
      ),
    [state.seed, state.bodies],
  );
  const notes = useDemoNotes(seed, true);
  const collections = useDemoCollections(true);
  const hydrated = useDemoHydrated();
  // Wait for the one-time folder migration so the folder field opens with the note's folder.
  if (!hydrated || !collections.migrations?.includes(NOTES_FOLDERS_MIGRATION))
    return <EditorSkeleton label={copy.editor.pageTitle} />;
  const note = state.id === null ? null : (notes.find((n) => n.id === state.id) ?? undefined);
  if (note === undefined) {
    return (
      <Card padding="md">
        <ErrorCard
          layout="section"
          title={copy.editor.states.notFoundTitle}
          description={copy.editor.states.notFoundBody}
          headingLevel={2}
        />
        <h1 className="sr-only">{copy.editor.pageTitle}</h1>
      </Card>
    );
  }
  return (
    <Editor
      key={note?.id ?? "new"}
      note={note}
      folders={collections.folders}
      initialFolder={
        note
          ? (primaryNoteFolder(collections, note.id) ?? "")
          : collections.folders.some((f) => f.id === LEGACY_NOTE_FOLDERS.personal.id)
            ? LEGACY_NOTE_FOLDERS.personal.id
            : ""
      }
      courses={state.courses}
      lectures={state.lectures}
      copy={copy}
      locale={locale}
      links={links}
    />
  );
}

function EditorSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <div className="flex flex-col gap-[24px]">
        <Skeleton height={44} width="50%" />
        <div className={`${PANEL} p-[24px]`}>
          <SkeletonText lines={8} />
        </div>
      </div>
    </SkeletonRegion>
  );
}

export function NoteEditorPage({
  state,
  copy,
  locale,
  links = { library: ROUTES.notes, editor: null },
}: {
  state: NoteEditorState;
  copy: NotesEditorCopy;
  locale: string;
  links?: NoteEditorLinks;
}) {
  const t = copy.editor;
  if (state.kind === "demo") {
    return (
      <div data-note-editor-page="demo">
        <DemoEditor state={state} copy={copy} locale={locale} links={links} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-[20px]" data-note-editor-page={state.kind}>
      <Link
        href={links.library}
        data-note-back=""
        className={`inline-flex h-[44px] items-center self-start rounded-md border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-lg text-dashboard-button text-accent-electric-sky ${FOCUS}`}
      >
        {t.back}
      </Link>
      <h1 className="sr-only">{t.pageTitle}</h1>
      {state.kind === "loading" ? (
        <EditorSkeleton label={t.pageTitle} />
      ) : state.kind === "error" ? (
        <ErrorCard title={t.states.errorTitle} description={t.states.errorBody} headingLevel={2} />
      ) : (
        <Card padding="md">
          <ErrorCard layout="section" title={t.states.unavailable} headingLevel={2} />
        </Card>
      )}
    </div>
  );
}
