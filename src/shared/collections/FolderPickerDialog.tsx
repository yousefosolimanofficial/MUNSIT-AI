"use client";

import { useState } from "react";

import { ChoiceList } from "@/shared/patterns/ChoiceList";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";

import type { CollectionsCopy } from "./CollectionCard";
import { countLabel } from "./CollectionCard";
import type { CollectionFolder, FolderColor } from "./collections";

/*
 * Folder picker used by Favorites "Move To Folder" (Figma `2437:620`) and My Folders "Move Content"
 * / "Add To Folder" (`2453:7339`, `2453:7420`): radio rows of the user's folders. Folders that
 * cannot be chosen (the current folder, or one that already holds the item) carry a badge and
 * cannot be submitted.
 */

export const FOLDER_SWATCH: Record<FolderColor, string> = {
  sky: "border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky",
  cobalt: "border-accent-cobalt-edge/70 bg-accent-cobalt-edge/40 text-accent-electric-sky",
  info: "border-accent-info-blue/40 bg-accent-info-blue/14 text-accent-info-blue",
  success: "border-accent-success-green/40 bg-accent-success-green/14 text-accent-success-green",
};

export function FolderGlyph({ color, size = 40 }: { color: FolderColor; size?: 32 | 40 | 48 }) {
  const box = size === 48 ? "size-[48px]" : size === 40 ? "size-[40px]" : "size-[32px]";
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-[12px] border ${box} ${FOLDER_SWATCH[color]}`}
    >
      <Icon name="folder" size={size === 32 ? 16 : 20} />
    </span>
  );
}

export function FolderPickerDialog({
  open,
  onOpenChange,
  title,
  body,
  note,
  submitLabel,
  folders,
  blocked,
  copy,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  note?: string;
  submitLabel: string;
  folders: readonly CollectionFolder[];
  /** Folder id → badge text (current folder / already contains the item). */
  blocked: Readonly<Record<string, string>>;
  copy: CollectionsCopy;
  onSubmit: (folderId: string) => void;
}) {
  const [value, setValue] = useState<string | null>(null);
  const close = (next: boolean) => {
    if (!next) setValue(null);
    onOpenChange(next);
  };
  const ok = value !== null && blocked[value] === undefined;
  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={title}
      description={body}
      icon="folder"
      width={480}
      closeLabel={copy.close}
      actions={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            {copy.cancel}
          </Button>
          <Button
            aria-disabled={!ok}
            className={ok ? "" : "cursor-not-allowed! opacity-45"}
            data-folder-picker-submit=""
            onClick={() => {
              if (ok && value) {
                onSubmit(value);
                close(false);
              }
            }}
          >
            {submitLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-md">
        <ChoiceList
          legend={copy.folderPicker.label}
          hideLegend
          value={value}
          onValueChange={setValue}
          itemAttribute="data-folder-choice"
          choices={folders.map((f) => ({
            value: f.id,
            label: (
              <span className="flex items-center gap-[10px]">
                <FolderGlyph color={f.color} size={32} />
                <bdi>{f.name}</bdi>
              </span>
            ),
            description: countLabel(f.items.length, copy),
            badge: blocked[f.id],
          }))}
        />
        {note ? (
          <p className="rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/6 px-[14px] py-[10px] text-dashboard-caption text-text-secondary">
            {note}
          </p>
        ) : null}
      </div>
    </Dialog>
  );
}
