"use client";

import { useEffect, useState, type ReactNode } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Sheet } from "@/shared/ui/Sheet";

import { courseLabel, formatFileSize } from "../../model/format";
import type { Lecture } from "../../model/library";

/*
 * Saved-file preview — DEVELOPMENT LOCAL ADAPTER. Not drawn in Figma (the Lecture Details screen
 * is a later phase): PROPOSED, built only from the shared Dialog / Sheet, Button and tokens.
 *
 * - Audio and video play in the browser's native controls; a PDF is shown in a frame, with a
 *   "فتح في تبويب جديد" fallback. Everything reads the Blob from IndexedDB through a temporary
 *   object URL that is revoked when the preview closes or switches lecture.
 * - "حذف من هذا الجهاز" asks for confirmation (shared Dialog, `alertdialog`, danger tone) and names
 *   the lecture; only then is it deleted.
 */

type LocalCopy = AppMessages["lecturesLocal"];

export interface LocalLecturePreviewProps {
  /** The lecture to preview; `null` = closed. Must have `device`. */
  lecture: Lecture | null;
  onClose: () => void;
  wide: boolean;
  copy: LocalCopy;
  locale: string;
  loadFile: (lectureId: string) => Promise<Blob | null>;
  /** Deletes; throws on failure. */
  onDelete: (lecture: Lecture) => Promise<void>;
}

type FileState =
  | { readonly kind: "loading" }
  | { readonly kind: "missing" }
  | { readonly kind: "ready"; readonly url: string };

function useObjectUrl(
  lectureId: string | null,
  loadFile: (id: string) => Promise<Blob | null>,
): FileState {
  const [state, setState] = useState<{ id: string | null; file: FileState }>({
    id: null,
    file: { kind: "loading" },
  });
  useEffect(() => {
    if (lectureId === null) return;
    let cancelled = false;
    let url: string | null = null;
    loadFile(lectureId)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setState({ id: lectureId, file: { kind: "missing" } });
          return;
        }
        url = URL.createObjectURL(blob);
        setState({ id: lectureId, file: { kind: "ready", url } });
      })
      .catch(() => {
        if (!cancelled) setState({ id: lectureId, file: { kind: "missing" } });
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [lectureId, loadFile]);
  return state.id === lectureId ? state.file : { kind: "loading" };
}

export function LocalLecturePreview({
  lecture,
  onClose,
  wide,
  copy,
  locale,
  loadFile,
  onDelete,
}: LocalLecturePreviewProps) {
  /* Keep the last lecture while the shell runs its exit transition. */
  const [shown, setShown] = useState<Lecture | null>(lecture);
  if (lecture !== null && lecture !== shown) setShown(lecture);
  const open = lecture !== null;
  const file = useObjectUrl(lecture?.id ?? null, loadFile);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setConfirming(false);
      setDeleting(false);
      setDeleteError(null);
    }
  }

  const p = copy.preview;
  const device = shown?.device;

  let media: ReactNode = null;
  if (shown && device) {
    if (file.kind === "loading") {
      media = (
        <p role="status" className="text-dashboard-body text-text-secondary">
          {p.loading}
        </p>
      );
    } else if (file.kind === "missing") {
      media = (
        <p
          role="alert"
          className="flex items-center gap-[8px] text-dashboard-body text-accent-coral-pulse"
        >
          <Icon name="alert" size={16} />
          <span>{p.missing}</span>
        </p>
      );
    } else if (device.kind === "audio") {
      media = (
        <audio
          controls
          preload="metadata"
          src={file.url}
          data-local-player="audio"
          aria-label={shown.title}
          className="w-full"
        />
      );
    } else if (device.kind === "video") {
      media = (
        <video
          controls
          preload="metadata"
          src={file.url}
          data-local-player="video"
          aria-label={shown.title}
          className="max-h-[60vh] w-full rounded-[12px] bg-surface-void-black"
        />
      );
    } else {
      media = (
        <div className="flex flex-col gap-[10px]">
          <iframe
            src={file.url}
            title={shown.title}
            data-local-player="pdf"
            className="h-[60vh] w-full rounded-[12px] border border-accent-electric-sky/14 bg-surface-ink"
          />
          <a
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            data-local-open-tab=""
            className="self-start rounded-[8px] text-dashboard-button text-accent-electric-sky underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky"
          >
            {p.openTab}
          </a>
        </div>
      );
    }
  }

  const meta =
    shown && device ? (
      <span className="flex flex-wrap items-center gap-x-[8px]">
        <bdi dir="auto" className="font-mono">
          {courseLabel(shown.course)}
        </bdi>
        <span aria-hidden="true">·</span>
        <span>{copy.kind[device.kind]}</span>
        <span aria-hidden="true">·</span>
        <span dir="ltr" className="font-mono">
          {formatFileSize(device.sizeBytes)}
        </span>
      </span>
    ) : undefined;

  const actions = (
    <div className="flex flex-wrap gap-[12px]">
      <Button
        variant="secondary"
        className="w-[120px] shrink-0"
        onClick={onClose}
        data-local-preview-close=""
      >
        {p.close}
      </Button>
      <Button
        variant="danger"
        className="min-w-0 flex-1"
        onClick={() => setConfirming(true)}
        data-local-delete=""
      >
        {p.delete}
      </Button>
    </div>
  );

  const title = shown ? <bdi dir="auto">{shown.title}</bdi> : "";
  const r = copy.remove;

  return (
    <>
      {wide ? (
        <Dialog
          open={open}
          onOpenChange={(next) => (next ? undefined : onClose())}
          title={title}
          description={meta}
          closeLabel={p.close}
          width={640}
          actions={actions}
        >
          <div data-local-preview={device?.kind ?? ""} lang={locale}>
            {media}
          </div>
        </Dialog>
      ) : (
        <Sheet
          open={open}
          onOpenChange={(next) => (next ? undefined : onClose())}
          title={title}
          description={meta}
          closeLabel={p.close}
          actions={actions}
        >
          <div data-local-preview={device?.kind ?? ""}>{media}</div>
        </Sheet>
      )}
      <Dialog
        open={open && confirming}
        onOpenChange={(next) => {
          if (!next && !deleting) setConfirming(false);
        }}
        role="alertdialog"
        tone="danger"
        icon="alert"
        width={420}
        title={r.title}
        description={r.body.replace("{title}", "\u2068" + (shown?.title ?? "") + "\u2069")}
        actions={
          <div className="flex flex-col gap-[10px]">
            {deleteError ? (
              <p role="alert" className="text-dashboard-caption text-accent-coral-pulse">
                {deleteError}
              </p>
            ) : null}
            <div className="flex gap-[12px]">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={deleting}
                onClick={() => setConfirming(false)}
                data-local-delete-cancel=""
              >
                {r.cancel}
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                disabled={deleting}
                data-local-delete-confirm=""
                onClick={async () => {
                  if (!shown) return;
                  setDeleting(true);
                  setDeleteError(null);
                  try {
                    await onDelete(shown);
                  } catch {
                    setDeleteError(r.failed);
                    setDeleting(false);
                  }
                }}
              >
                {r.confirm}
              </Button>
            </div>
          </div>
        }
      />
    </>
  );
}
