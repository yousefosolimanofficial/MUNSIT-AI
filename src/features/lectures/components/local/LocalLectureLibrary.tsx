"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import type { AppMessages } from "@/i18n/messages";
import { useToast } from "@/shared/patterns/Toast";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Icon } from "@/shared/ui/Icon";

import type { Lecture, LectureLibraryState } from "../../model/library";
import {
  browserLectureStore,
  createLocalLectureSource,
  LocalStoreError,
  type LocalCourseRecord,
  type LocalLectureStore,
  type SaveLectureInput,
} from "../../model/local-store";
import type { LecturesCopy } from "../LectureCard";
import { LectureLibrary } from "../LectureLibrary";
import { LectureLibraryPage } from "../LectureLibraryPage";
import { LocalLecturePreview } from "./LocalLecturePreview";
import { UploadLectureDialog } from "./UploadLectureDialog";

/*
 * Local Lecture Library — DEVELOPMENT LOCAL ADAPTER (Phase 10, local upload increment).
 *
 * The approved Lecture Library page and body, fed by `createLocalLectureSource` over IndexedDB
 * instead of a backend. Never mixed with the sample fixtures. Adds: an enabled "+ إضافة محاضرة"
 * (Upload dialog / sheet), the "محفوظ على هذا الجهاز" notice, saved-file preview and delete.
 * Every lecture shown here is a real file the user saved in this browser.
 */

type LocalCopy = AppMessages["lecturesLocal"];

export interface LocalLectureLibraryProps {
  copy: LecturesCopy;
  localCopy: LocalCopy;
  locale: string;
  /** Injectable for tests; defaults to the browser IndexedDB store. */
  store?: LocalLectureStore;
}

const WIDE_QUERY = "(min-width: 45rem)";

function subscribeWide(onChange: () => void): () => void {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Dialog on ≥ 45rem (the `rail` breakpoint), Sheet below. */
function useWide(): boolean {
  return useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => true,
  );
}

export function LocalLectureLibrary({
  copy,
  localCopy,
  locale,
  store: injected,
}: LocalLectureLibraryProps) {
  const store = useMemo(() => injected ?? browserLectureStore(), [injected]);
  const source = useMemo(() => createLocalLectureSource(store), [store]);
  const toast = useToast();
  const wide = useWide();

  const [state, setState] = useState<LectureLibraryState>({ kind: "loading" });
  const [unsupported, setUnsupported] = useState(false);
  const [courses, setCourses] = useState<LocalCourseRecord[]>([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewing, setPreviewing] = useState<Lecture | null>(null);

  const reload = useCallback(async () => {
    try {
      const [result, list] = await Promise.all([source.listLectures(), store.listCourses()]);
      setState(result);
      setCourses(list);
    } catch (error) {
      if (error instanceof LocalStoreError && error.kind === "unsupported") setUnsupported(true);
      setState({ kind: "error" });
    }
  }, [source, store]);

  useEffect(() => {
    // Loads the saved library once the browser store is available (client only).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async load; state set after await
    void reload();
  }, [reload]);

  const save = async (input: SaveLectureInput) => {
    await store.saveLecture(input);
    setUploadOpen(false);
    toast.show({ kind: "success", message: localCopy.dialog.saved });
    await reload();
  };

  const remove = async (lecture: Lecture) => {
    await store.deleteLecture(lecture.id);
    setPreviewing(null);
    toast.show({ kind: "success", message: localCopy.remove.done });
    await reload();
  };

  const loadFile = useCallback((id: string) => store.getFile(id), [store]);

  const uploadButton = (
    <Button
      aria-haspopup="dialog"
      data-lectures-upload=""
      data-local-upload=""
      disabled={unsupported}
      onClick={() => setUploadOpen(true)}
      className="w-full shrink-0 rail:w-auto"
    >
      {copy.upload}
    </Button>
  );

  const notice = (
    <p
      role="note"
      data-local-notice=""
      className="flex items-start gap-[10px] rounded-[12px] border border-accent-electric-sky/14 bg-accent-electric-sky/6 px-[14px] py-[10px] text-dashboard-caption text-text-secondary"
    >
      <span className="mt-[1px] flex shrink-0 text-accent-electric-sky">
        <Icon name="alert" size={16} />
      </span>
      <span>
        <strong className="font-semibold text-text-primary">{localCopy.savedOnDevice}</strong>
        {" — "}
        {localCopy.notice}
      </span>
    </p>
  );

  return (
    <LectureLibraryPage
      state={state}
      copy={copy}
      locale={locale}
      uploadAction={uploadButton}
      notice={notice}
    >
      {unsupported ? (
        <Card padding="md" data-lectures-state="unsupported">
          <ErrorCard layout="section" title={localCopy.errors.unsupported} headingLevel={2} />
        </Card>
      ) : (
        <LectureLibrary
          state={state}
          copy={copy}
          locale={locale}
          showStatus={false}
          device={{ copy: localCopy, onOpen: setPreviewing }}
          emptyAction={
            <Button onClick={() => setUploadOpen(true)} data-local-empty-upload="">
              {copy.empty.cta}
            </Button>
          }
        />
      )}
      <UploadLectureDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        wide={wide}
        copy={localCopy}
        courses={courses}
        onSave={save}
      />
      <LocalLecturePreview
        lecture={previewing}
        onClose={() => setPreviewing(null)}
        wide={wide}
        copy={localCopy}
        locale={locale}
        loadFile={loadFile}
        onDelete={remove}
      />
    </LectureLibraryPage>
  );
}
