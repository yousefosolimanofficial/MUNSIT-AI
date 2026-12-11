"use client";

import { useId, useState } from "react";

import type { AppMessages } from "@/i18n/messages";
import type { CollectionsCopy } from "@/shared/collections/CollectionCard";
import {
  FOLDER_COLORS,
  fillTemplate,
  validateFolderName,
  type CollectionFolder,
  type FolderColor,
  type FolderNameError,
} from "@/shared/collections/collections";
import { FOLDER_SWATCH } from "@/shared/collections/FolderPickerDialog";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Input } from "@/shared/ui/Input";

/*
 * My Folders dialogs (Figma page 13): Create Folder (`2453:5287`; states `2454:13820`: empty
 * error, duplicate), Rename (`2453:5448`), Change Color (`2453:5464`), Delete Confirmation
 * (`2453:5502`: deletes the folder only — its content stays in its own sections).
 * Validation on blur and submit; an error clears as soon as the value is valid.
 */

export type FoldersCopy = AppMessages["folders"];

export type FolderDialogMode =
  | { readonly kind: "create" }
  | { readonly kind: "rename"; readonly folder: CollectionFolder }
  | { readonly kind: "color"; readonly folder: CollectionFolder }
  | { readonly kind: "delete"; readonly folder: CollectionFolder };

function ColorSelector({
  value,
  onChange,
  legend,
  copy,
}: {
  value: FolderColor;
  onChange: (c: FolderColor) => void;
  legend: string;
  copy: CollectionsCopy;
}) {
  const name = useId();
  return (
    <fieldset className="flex min-w-0 flex-col gap-[10px]">
      <legend className="mb-[8px] text-dashboard-caption text-text-secondary">{legend}</legend>
      <div className="grid grid-cols-2 gap-[10px] rail:grid-cols-4">
        {FOLDER_COLORS.map((c) => (
          <label
            key={c}
            data-folder-color={c}
            className={`flex cursor-pointer flex-col items-center gap-[8px] rounded-[12px] border px-[8px] py-[10px] text-dashboard-caption text-text-secondary has-checked:border-accent-electric-sky has-checked:text-text-primary has-focus-visible:outline-2 has-focus-visible:outline-accent-electric-sky ${value === c ? "border-accent-electric-sky" : "border-accent-electric-sky/14"}`}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === c}
              onChange={() => onChange(c)}
            />
            <span
              aria-hidden
              className={`flex size-[32px] items-center justify-center rounded-full border ${FOLDER_SWATCH[c]}`}
            >
              {value === c ? <Icon name="check" size={16} /> : null}
            </span>
            <span dir="ltr">{copy.colors[c]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FolderDialog({
  mode,
  onClose,
  folders,
  copy,
  shared,
  onCreate,
  onRename,
  onColor,
  onDelete,
}: {
  mode: FolderDialogMode | null;
  onClose: () => void;
  folders: readonly CollectionFolder[];
  copy: FoldersCopy;
  shared: CollectionsCopy;
  onCreate: (input: { name: string; description: string; color: FolderColor }) => void;
  onRename: (folder: CollectionFolder, name: string) => void;
  onColor: (folder: CollectionFolder, color: FolderColor) => void;
  onDelete: (folder: CollectionFolder) => void;
}) {
  // Remount per opening so the form starts fresh.
  const key = mode ? `${mode.kind}:${"folder" in mode ? mode.folder.id : ""}` : "closed";
  return (
    <FolderDialogBody
      key={key}
      mode={mode}
      onClose={onClose}
      folders={folders}
      copy={copy}
      shared={shared}
      onCreate={onCreate}
      onRename={onRename}
      onColor={onColor}
      onDelete={onDelete}
    />
  );
}

function FolderDialogBody({
  mode,
  onClose,
  folders,
  copy,
  shared,
  onCreate,
  onRename,
  onColor,
  onDelete,
}: Parameters<typeof FolderDialog>[0]) {
  const initial = mode && "folder" in mode ? mode.folder : null;
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<FolderColor>(initial?.color ?? "sky");
  const [error, setError] = useState<FolderNameError | null>(null);
  const descId = useId();
  const c = copy.createDialog;
  const check = () => validateFolderName(name, folders, initial?.id);
  const message = error ? c[error] : undefined;

  if (mode === null) return null;

  if (mode.kind === "delete") {
    return (
      <Dialog
        open
        onOpenChange={(o) => !o && onClose()}
        title={fillTemplate(copy.deleteDialog.title, { name: mode.folder.name })}
        description={copy.deleteDialog.body}
        icon="alert"
        tone="danger"
        role="alertdialog"
        width={480}
        closeLabel={shared.cancel}
        actions={
          <>
            <Button variant="secondary" onClick={onClose}>
              {shared.cancel}
            </Button>
            <Button
              variant="danger"
              data-folder-delete-confirm=""
              onClick={() => {
                onDelete(mode.folder);
                onClose();
              }}
            >
              {copy.deleteDialog.confirm}
            </Button>
          </>
        }
      />
    );
  }

  const nameField = (
    <Input
      label={c.name}
      value={name}
      placeholder={c.namePlaceholder}
      error={message}
      maxLength={60}
      onChange={(e) => {
        setName(e.target.value);
        if (error && validateFolderName(e.target.value, folders, initial?.id) === null)
          setError(null);
      }}
      onBlur={() => setError(check())}
      data-folder-name-input=""
    />
  );

  const submit = () => {
    if (mode.kind === "color") {
      onColor(mode.folder, color);
      onClose();
      return;
    }
    const err = check();
    setError(err);
    if (err) return;
    if (mode.kind === "create") onCreate({ name, description, color });
    else onRename(mode.folder, name);
    onClose();
  };

  const head =
    mode.kind === "create"
      ? { title: c.title, body: c.body, submit: c.submit, width: 520 as const }
      : mode.kind === "rename"
        ? {
            title: copy.renameDialog.title,
            body: copy.renameDialog.body,
            submit: copy.renameDialog.submit,
            width: 480 as const,
          }
        : {
            title: copy.colorDialog.title,
            body: copy.colorDialog.body,
            submit: copy.colorDialog.submit,
            width: 480 as const,
          };

  return (
    <Dialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={head.title}
      description={head.body}
      icon="folder"
      width={head.width}
      closeLabel={shared.close}
      actions={
        <>
          <Button variant="secondary" onClick={onClose}>
            {shared.cancel}
          </Button>
          <Button onClick={submit} data-folder-dialog-submit="">
            {head.submit}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-lg"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        data-folder-dialog={mode.kind}
      >
        {mode.kind !== "color" ? nameField : null}
        {mode.kind === "create" ? (
          <div className="flex flex-col gap-[6px]">
            <label htmlFor={descId} className="text-dashboard-caption text-text-secondary">
              {c.description}
            </label>
            <textarea
              id={descId}
              value={description}
              maxLength={160}
              rows={3}
              placeholder={c.descriptionPlaceholder}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-[12px] border border-accent-electric-sky/14 bg-text-primary/4 px-[14px] py-[10px] text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary focus-visible:border-accent-electric-sky"
            />
          </div>
        ) : null}
        {mode.kind !== "rename" ? (
          <ColorSelector value={color} onChange={setColor} legend={c.color} copy={shared} />
        ) : null}
      </form>
    </Dialog>
  );
}
