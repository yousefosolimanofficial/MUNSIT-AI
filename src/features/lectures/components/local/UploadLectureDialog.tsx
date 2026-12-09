"use client";

import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";

import type { IconName } from "@/design-system/icons/manifest";
import type { AppMessages } from "@/i18n/messages";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Input } from "@/shared/ui/Input";
import { Sheet } from "@/shared/ui/Sheet";

import { formatFileSize } from "../../model/format";
import type { LectureFileKind } from "../../model/library";
import {
  ACCEPT,
  checkLectureFile,
  titleFromFileName,
  type FileRejection,
} from "../../model/local-files";
import {
  LocalStoreError,
  type LocalCourseRecord,
  type SaveLectureInput,
} from "../../model/local-store";
import { readMediaDuration } from "./media";

/*
 * Upload Lecture dialog — DEVELOPMENT LOCAL ADAPTER (saves to this browser only).
 *
 * Figma page 04: `Lecture / Upload Modal` `2268:1673` (File=Empty `2268:1528`, Selected
 * `2268:1600`) on Desktop / Tablet through the shared Dialog (width 560, header layout B), and
 * `Lecture / Upload Sheet` `2268:1823` on Mobile (< 45rem) through the shared Sheet. Values:
 * docs/design-values.md §20.
 *
 * - Upload Options (`2268:1536`): native radios. "رفع تسجيل صوتي" (MP3 / WAV / M4A / MP4) and
 *   "رفع ملف PDF" set the picker's `accept`; "بدء تسجيل جديد" is Phase 12 and disabled.
 * - Upload Area (`2268:1575` / `2268:1647`): drag and drop or the file button. Every file is
 *   validated (extension, MIME type, size, signature) before it is accepted.
 * - Fields: lecture name (shared Input) and course (existing local course or a new one). Validated
 *   on blur, errors cleared as soon as the value is valid, all checked on submit.
 * - Saving is an honest state ("جارٍ الحفظ…"): IndexedDB reports no progress, so none is shown.
 *   The dialog cannot be dismissed while saving. Quota and write failures keep the form filled.
 * - PROPOSED deviations (honesty): the primary action is "حفظ على هذا الجهاز" (Figma
 *   "ابدأ المعالجة": nothing is processed) and the description says the file stays on this device.
 */

type LocalCopy = AppMessages["lecturesLocal"];
type Option = "recording" | "pdf";

const NEW_COURSE = "__new__";
const TITLE_MAX = 120;

export interface UploadLectureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dialog (≥ 45rem) or Sheet (Mobile). */
  wide: boolean;
  copy: LocalCopy;
  courses: readonly LocalCourseRecord[];
  /** Saves; throws `LocalStoreError` on failure. Resolves once the lecture is stored. */
  onSave: (input: SaveLectureInput) => Promise<void>;
}

interface Selected {
  readonly file: File;
  readonly kind: LectureFileKind;
  readonly mimeType: string;
}

const OPTION_BASE =
  "relative flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-[10px] rounded-[14px] border p-[14px] text-center transition-colors duration-fast ease-standard has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-electric-sky";
const OPTION_STATE = {
  selected: "border-accent-electric-sky/50 bg-accent-electric-sky/10",
  idle: "border-accent-electric-sky/14 bg-text-primary/3",
  disabled: "cursor-not-allowed border-accent-electric-sky/14 bg-text-primary/3 text-text-muted",
} as const;

const SELECT =
  "block h-[46px] w-full min-w-0 cursor-pointer appearance-none rounded-md border bg-surface-ink ps-[14px] pe-[44px] text-start text-dashboard-body text-text-primary transition-[border-color,box-shadow] duration-base ease-standard focus-visible:outline-hidden focus-visible:shadow-[0_0_6px_2px_rgba(99,161,255,0.25)]";

function rejectionMessage(copy: LocalCopy, reason: FileRejection, maxBytes?: number): string {
  if (reason === "tooLarge") {
    return copy.errors.tooLarge.replace("{max}", maxBytes ? formatFileSize(maxBytes) : "");
  }
  return copy.errors[reason];
}

function FieldError({ id, message }: { id: string; message: string | null }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="flex items-center gap-[6px] text-dashboard-caption text-accent-coral-pulse"
    >
      <Icon name="alert" size={14} className="shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function UploadLectureDialog({
  open,
  onOpenChange,
  wide,
  copy,
  courses,
  onSave,
}: UploadLectureDialogProps) {
  const d = copy.dialog;
  const ids = {
    file: useId(),
    fileError: useId(),
    course: useId(),
    courseError: useId(),
    formError: useId(),
  };
  const inputRef = useRef<HTMLInputElement>(null);
  const chooseRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const courseRef = useRef<HTMLSelectElement>(null);
  const newNameRef = useRef<HTMLInputElement>(null);

  const [option, setOption] = useState<Option>("recording");
  const [selected, setSelected] = useState<Selected | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [course, setCourse] = useState("");
  const [courseError, setCourseError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newNameError, setNewNameError] = useState<string | null>(null);
  const [newCode, setNewCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  /* Fresh form every time it opens. */
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOption("recording");
      setSelected(null);
      setFileError(null);
      setDragging(false);
      setTitle("");
      setTitleError(null);
      setCourse(courses.length === 0 ? NEW_COURSE : "");
      setCourseError(null);
      setNewName("");
      setNewNameError(null);
      setNewCode("");
      setSaving(false);
      setFormError(null);
    }
  }

  const validateTitle = (value: string) =>
    value.trim() === ""
      ? copy.errors.titleRequired
      : value.trim().length > TITLE_MAX
        ? copy.errors.titleTooLong
        : null;
  const validateCourse = (value: string) => (value === "" ? copy.errors.courseRequired : null);
  const validateNewName = (value: string) =>
    value.trim() === "" ? copy.errors.courseNameRequired : null;

  async function acceptFile(file: File | undefined) {
    if (!file) return;
    setFormError(null);
    const check = await checkLectureFile(file);
    if (!check.ok) {
      setSelected(null);
      setFileError(rejectionMessage(copy, check.reason, check.maxBytes));
      return;
    }
    setFileError(null);
    setSelected({ file, kind: check.kind, mimeType: check.mimeType });
    setOption(check.kind === "pdf" ? "pdf" : "recording");
    if (title.trim() === "") {
      const suggested = titleFromFileName(file.name, TITLE_MAX);
      setTitle(suggested);
      if (titleError) setTitleError(validateTitle(suggested));
    }
  }

  function chooseOption(next: Option) {
    setOption(next);
    if (selected && (selected.kind === "pdf") !== (next === "pdf")) setSelected(null);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (saving) return;
    void acceptFile(event.dataTransfer.files[0]);
  }

  async function submit() {
    if (saving) return;
    const errors = {
      file: selected ? null : copy.errors.fileRequired,
      title: validateTitle(title),
      course: validateCourse(course),
      newName: course === NEW_COURSE ? validateNewName(newName) : null,
    };
    setFileError(errors.file ?? fileError);
    setTitleError(errors.title);
    setCourseError(errors.course);
    setNewNameError(errors.newName);
    if (errors.file || !selected) return chooseRef.current?.focus();
    if (errors.title) return titleRef.current?.focus();
    if (errors.course) return courseRef.current?.focus();
    if (errors.newName) return newNameRef.current?.focus();

    setSaving(true);
    setFormError(null);
    try {
      const durationSeconds = await readMediaDuration(selected.file, selected.kind);
      await onSave({
        title: title.trim(),
        course:
          course === NEW_COURSE
            ? { newName: newName.trim(), ...(newCode.trim() ? { newCode: newCode.trim() } : {}) }
            : { existingId: course },
        file: selected.file,
        fileName: selected.file.name,
        mimeType: selected.mimeType,
        kind: selected.kind,
        durationSeconds,
      });
    } catch (error) {
      const kind = error instanceof LocalStoreError ? error.kind : "failed";
      setFormError(copy.errors[kind]);
      setSaving(false);
    }
  }

  const requestOpenChange = (next: boolean) => {
    if (!next && saving) return;
    onOpenChange(next);
  };

  const options: { value: Option | "record"; label: string; icon: IconName }[] = [
    { value: "recording", label: d.optionRecording, icon: "mic" },
    { value: "pdf", label: d.optionPdf, icon: "fileText" },
    { value: "record", label: d.optionRecord, icon: "target" },
  ];

  const body: ReactNode = (
    <form
      noValidate
      aria-busy={saving}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      data-local-upload-form=""
      className="flex flex-col gap-[20px]"
    >
      <fieldset disabled={saving} className="flex min-w-0 flex-col gap-[20px]">
        <div role="radiogroup" aria-label={d.optionsLabel} className="flex gap-[10px]">
          {options.map((item) => {
            const disabled = item.value === "record";
            const checked = item.value === option;
            return (
              <label
                key={item.value}
                className={`${OPTION_BASE} ${disabled ? OPTION_STATE.disabled : checked ? OPTION_STATE.selected : OPTION_STATE.idle}`}
              >
                <input
                  type="radio"
                  name="local-upload-option"
                  value={item.value}
                  checked={checked}
                  disabled={disabled}
                  onChange={() => {
                    if (item.value !== "record") chooseOption(item.value);
                  }}
                  data-local-option={item.value}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex size-[40px] items-center justify-center rounded-[12px] ${disabled ? "bg-text-primary/6" : "bg-accent-electric-sky/12 text-accent-electric-sky"}`}
                >
                  <Icon name={item.icon} size={20} />
                </span>
                <span
                  className={`text-dashboard-body-medium ${disabled ? "text-text-muted" : "text-text-primary"}`}
                >
                  {item.label}
                </span>
              </label>
            );
          })}
        </div>

        <div className="flex flex-col gap-[6px]">
          <input
            ref={inputRef}
            id={ids.file}
            type="file"
            accept={ACCEPT[option]}
            tabIndex={-1}
            aria-hidden="true"
            data-local-file-input=""
            className="sr-only"
            onChange={(event) => {
              void acceptFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {selected ? (
            <div
              data-local-selected=""
              className="flex items-center gap-[12px] rounded-[16px] border border-accent-success-green/35 bg-accent-success-green/5 px-[20px] py-[22px]"
            >
              <span
                aria-hidden="true"
                className="flex size-[44px] shrink-0 items-center justify-center rounded-[12px] bg-accent-success-green/12 text-accent-success-green"
              >
                <Icon name="file" size={22} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <p className="truncate font-sans text-dashboard-body text-text-primary">
                  <bdi dir="auto">{selected.file.name}</bdi>
                </p>
                <p className="text-dashboard-caption text-accent-success-green">
                  {d.selected}
                  {" · "}
                  <span dir="ltr" className="font-mono">
                    {formatFileSize(selected.file.size)}
                  </span>
                </p>
              </div>
              <button
                ref={chooseRef}
                type="button"
                onClick={() => inputRef.current?.click()}
                data-local-change=""
                className="shrink-0 cursor-pointer rounded-[8px] text-dashboard-button text-accent-electric-sky focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
              >
                {d.change}
              </button>
            </div>
          ) : (
            <div
              data-local-dropzone=""
              data-dragging={dragging ? "" : undefined}
              aria-describedby={fileError ? ids.fileError : undefined}
              onDragEnter={(event) => {
                event.preventDefault();
                if (!saving) setDragging(true);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "copy";
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setDragging(false);
                }
              }}
              onDrop={onDrop}
              className={`flex flex-col items-center gap-[10px] rounded-[16px] border-[1.2px] border-dashed px-[20px] py-[22px] text-center transition-colors duration-fast ease-standard ${
                dragging
                  ? "border-accent-electric-sky bg-accent-electric-sky/10"
                  : fileError
                    ? "border-accent-coral-pulse/70 bg-accent-electric-sky/4"
                    : "border-accent-electric-sky/40 bg-accent-electric-sky/4"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex size-[48px] items-center justify-center rounded-[14px] bg-accent-electric-sky/12 text-accent-electric-sky"
              >
                <Icon name="cloudUpload" size={24} />
              </span>
              <p className="text-dashboard-body-medium text-text-primary">{d.dropTitle}</p>
              <button
                ref={chooseRef}
                type="button"
                onClick={() => inputRef.current?.click()}
                aria-describedby={fileError ? ids.fileError : undefined}
                data-local-choose=""
                className="flex h-[36px] cursor-pointer items-center justify-center rounded-[10px] border border-accent-electric-sky/30 bg-accent-electric-sky/8 px-[16px] text-dashboard-button text-accent-electric-sky focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
              >
                {d.choose}
              </button>
              <p dir="auto" className="text-dashboard-caption text-text-muted-readable">
                {d.formats}
              </p>
            </div>
          )}
          <div role="alert" data-local-file-error="">
            <FieldError id={ids.fileError} message={fileError} />
          </div>
        </div>

        <Input
          ref={titleRef}
          label={d.titleLabel}
          placeholder={d.titlePlaceholder}
          value={title}
          autoComplete="off"
          data-local-title=""
          error={titleError ?? undefined}
          onChange={(event) => {
            setTitle(event.target.value);
            if (titleError) setTitleError(validateTitle(event.target.value));
          }}
          onBlur={(event) => setTitleError(validateTitle(event.target.value))}
        />

        <div className="flex flex-col gap-[6px]">
          <label htmlFor={ids.course} className="text-dashboard-caption text-text-secondary">
            {d.courseLabel}
          </label>
          <div className="relative">
            <select
              ref={courseRef}
              id={ids.course}
              value={course}
              data-local-course=""
              aria-invalid={courseError ? true : undefined}
              aria-describedby={courseError ? ids.courseError : undefined}
              onChange={(event) => {
                setCourse(event.target.value);
                if (courseError) setCourseError(validateCourse(event.target.value));
              }}
              onBlur={(event) => setCourseError(validateCourse(event.target.value))}
              className={`${SELECT} ${course === "" ? "text-text-muted-readable" : ""} ${courseError ? "border-accent-coral-pulse/70" : "border-text-muted focus-visible:border-accent-electric-sky/70"}`}
            >
              <option value="" disabled>
                {d.coursePlaceholder}
              </option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `${c.code} — ${c.name}` : c.name}
                </option>
              ))}
              <option value={NEW_COURSE}>{d.courseNew}</option>
            </select>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 end-[14px] flex items-center text-text-secondary"
            >
              <Icon name="chevDown" size={18} />
            </span>
          </div>
          <FieldError id={ids.courseError} message={courseError} />
        </div>

        {course === NEW_COURSE ? (
          <div data-local-new-course="" className="flex flex-col gap-[14px] rail:flex-row">
            <Input
              ref={newNameRef}
              className="rail:flex-[2]"
              label={d.newCourseName}
              placeholder={d.newCourseNamePlaceholder}
              value={newName}
              autoComplete="off"
              data-local-new-course-name=""
              error={newNameError ?? undefined}
              onChange={(event) => {
                setNewName(event.target.value);
                if (newNameError) setNewNameError(validateNewName(event.target.value));
              }}
              onBlur={(event) => setNewNameError(validateNewName(event.target.value))}
            />
            <Input
              className="rail:flex-1"
              label={d.newCourseCode}
              placeholder={d.newCourseCodePlaceholder}
              value={newCode}
              dir="ltr"
              autoComplete="off"
              data-local-new-course-code=""
              onChange={(event) => setNewCode(event.target.value)}
            />
          </div>
        ) : null}
      </fieldset>

      <div role="alert" data-local-form-error="">
        {formError ? (
          <p
            id={ids.formError}
            className="flex items-start gap-[8px] rounded-[10px] border border-accent-coral-pulse/22 bg-accent-coral-pulse/8 px-[12px] py-[10px] text-dashboard-caption text-accent-coral-pulse"
          >
            <Icon name="alert" size={16} className="shrink-0" />
            <span>{formError}</span>
          </p>
        ) : null}
      </div>

      {/* Hidden submit so Enter in a field submits; the visible actions live in the shell. */}
      <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
    </form>
  );

  const actions = (
    <div className="flex gap-[12px]">
      <Button
        variant="secondary"
        className="w-[120px] shrink-0"
        disabled={saving}
        onClick={() => requestOpenChange(false)}
        data-local-cancel=""
      >
        {d.cancel}
      </Button>
      <Button
        className="min-w-0 flex-1"
        disabled={saving}
        aria-describedby={formError ? ids.formError : undefined}
        onClick={() => void submit()}
        data-local-save=""
      >
        {saving ? d.saving : d.save}
      </Button>
    </div>
  );

  return wide ? (
    <Dialog
      open={open}
      onOpenChange={requestOpenChange}
      title={d.title}
      description={d.description}
      closeLabel={d.close}
      width={560}
      actions={actions}
    >
      {body}
    </Dialog>
  ) : (
    <Sheet
      open={open}
      onOpenChange={requestOpenChange}
      title={d.title}
      description={d.description}
      closeLabel={d.close}
      actions={actions}
    >
      {body}
    </Sheet>
  );
}
