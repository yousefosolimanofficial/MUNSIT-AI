"use client";

import { useState } from "react";

import { AssistantShell } from "@/shared/patterns/AssistantShell";
import { ChoiceList } from "@/shared/patterns/ChoiceList";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";

import type { NoteLinkLecture } from "../model/library";
import type { AppMessages } from "@/i18n/messages";

type NotesCopy = AppMessages["notes"];

/*
 * Note overlays shared by the Notes library and the Note Editor (Figma page 10):
 * - Move To Folder (`2432:4265`, width 480): radio rows for the four folders; "كل الملاحظات"
 *   clears the explicit folder (the note falls back to its derived folder).
 * - Link Lecture (`2432:4322`, width 480): radio rows of lectures.
 * - Notes Assistant (`2431:3716`, 380 wide): context chip, prompt and five action cards. No AI
 *   service exists, so every action, the input and Send are unavailable — nothing is generated.
 */

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

/** Move-dialog value for "no folder" (collection folder ids never start with `__`). */
const NO_FOLDER = "__none";

export function MoveFolderDialog({
  open,
  onOpenChange,
  current,
  folders,
  onMove,
  copy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The note's folder (`null`: none). */
  current: string | null;
  /** Shared collection folders (FC-02, F-5). */
  folders: readonly { readonly id: string; readonly name: string }[];
  /** `null`: remove the note from its folder. */
  onMove: (folder: string | null) => void;
  copy: NotesCopy;
}) {
  const m = copy.move;
  const [value, setValue] = useState<string | null>(null);
  const selected = value ?? current ?? NO_FOLDER;
  const close = (next: boolean) => {
    if (!next) setValue(null);
    onOpenChange(next);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={m.title}
      description={m.body}
      icon="folder"
      width={480}
      closeLabel={m.close}
      actions={
        <>
          <Button variant="secondary" className="flex-1" onClick={() => close(false)}>
            {m.cancel}
          </Button>
          <Button
            className="flex-1"
            data-note-move-confirm=""
            onClick={() => {
              onMove(selected === NO_FOLDER ? null : selected);
              close(false);
            }}
          >
            {m.confirm}
          </Button>
        </>
      }
    >
      <ChoiceList
        legend={m.title}
        hideLegend
        value={selected}
        onValueChange={setValue}
        itemAttribute="data-move-folder"
        choices={[
          { value: NO_FOLDER, label: copy.folders.none },
          ...folders.map((f) => ({ value: f.id, label: f.name })),
        ]}
      />
    </Dialog>
  );
}

export function LinkLectureDialog({
  open,
  onOpenChange,
  lectures,
  onLink,
  copy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lectures: readonly NoteLinkLecture[];
  onLink: (lecture: NoteLinkLecture) => void;
  copy: NotesCopy;
}) {
  const l = copy.link;
  const [value, setValue] = useState<string | null>(null);
  const chosen = lectures.find((x) => x.title === value) ?? null;
  const close = (next: boolean) => {
    if (!next) setValue(null);
    onOpenChange(next);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={l.title}
      description={l.body}
      icon="book"
      width={480}
      closeLabel={l.close}
      actions={
        <>
          <Button variant="secondary" className="flex-1" onClick={() => close(false)}>
            {l.cancel}
          </Button>
          <Button
            className={`flex-1 ${chosen ? "" : "cursor-not-allowed! opacity-45"}`}
            aria-disabled={!chosen}
            data-note-link-confirm=""
            onClick={() => {
              if (!chosen) return;
              onLink(chosen);
              close(false);
            }}
          >
            {l.confirm}
          </Button>
        </>
      }
    >
      <ChoiceList
        legend={l.title}
        hideLegend
        value={value}
        onValueChange={setValue}
        itemAttribute="data-link-lecture"
        choices={lectures.map((x) => ({
          value: x.title,
          label: <bdi dir="ltr">{x.title}</bdi>,
          description: <bdi dir="ltr">{x.course}</bdi>,
        }))}
      />
    </Dialog>
  );
}

const ACTIONS = [
  ["simplifyTitle", "simplifyBody", "lightbulb"],
  ["organizeTitle", "organizeBody", "network"],
  ["extractTitle", "extractBody", "checkSquare"],
  ["questionsTitle", "questionsBody", "help"],
  ["exampleTitle", "exampleBody", "message"],
] as const;

export function NotesAssistant({
  title,
  copy,
  onClose,
}: {
  title: string;
  copy: NotesCopy;
  onClose: () => void;
}) {
  const a = copy.assistant;
  const disabled = { "aria-disabled": true, "aria-description": a.notice } as const;
  return (
    <AssistantShell
      title={a.title}
      subtitle={a.subtitle}
      placeholder={a.placeholder}
      sendLabel={a.send}
      unavailableNotice={a.notice}
      closeLabel={a.close}
      onClose={onClose}
      dataAttribute="data-note-assistant"
      className="xl:min-h-[660px]"
    >
      <p className="self-start rounded-[10px] border border-accent-electric-sky/22 bg-accent-electric-sky/8 px-[10px] py-[4px] text-dashboard-caption text-accent-electric-sky">
        {a.context.replace("{title}", "")}
        <bdi>{title}</bdi>
      </p>
      <p className="text-dashboard-body-medium text-text-primary">{a.prompt}</p>
      <ul className="flex flex-col gap-[10px]">
        {ACTIONS.map(([t, b, icon]) => (
          <li key={t}>
            <button
              type="button"
              {...disabled}
              className={`flex w-full cursor-not-allowed items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/16 bg-text-primary/3 px-[14px] py-[12px] text-start ${FOCUS}`}
            >
              <span className="flex size-[32px] shrink-0 items-center justify-center rounded-[10px] bg-accent-electric-sky/12 text-accent-electric-sky">
                <Icon name={icon} size={16} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-dashboard-body-medium text-text-primary">{a[t]}</span>
                <span className="text-dashboard-caption text-text-secondary">{a[b]}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </AssistantShell>
  );
}
