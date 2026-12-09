// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import arLecturesLocal from "@/i18n/messages/ar/lectures-local.json";
import arLectures from "@/i18n/messages/ar/lectures.json";
import arPatterns from "@/i18n/messages/ar/patterns.json";
import { ToastProvider } from "@/shared/patterns/Toast";

import { LectureCard } from "./components/LectureCard";
import { LocalLectureLibrary } from "./components/local/LocalLectureLibrary";
import type { Lecture } from "./model/library";
import { LECTURES_FIXTURE } from "./model/lectures.fixture";
import {
  checkLectureFile,
  formatOf,
  MB,
  PDF_MAX_BYTES,
  MEDIA_MAX_BYTES,
  signatureMatches,
  titleFromFileName,
  type FileLike,
} from "./model/local-files";
import {
  createLocalLectureSource,
  exceedsQuota,
  LocalStoreError,
  toLectures,
  type LocalCourseRecord,
  type LocalLectureRecord,
  type LocalLectureStore,
  type SaveLectureInput,
} from "./model/local-store";
import { applyLectureQuery, DEFAULT_QUERY } from "./model/query";

/* Phase 10 local upload increment: validation, local store mapping and the local library UI. */

vi.mock("./components/local/media", () => ({
  readMediaDuration: vi.fn(() => Promise.resolve(42)),
}));

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  URL.createObjectURL = vi.fn(() => "blob:test-url");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/* ---------- sample bytes with real signatures ---------- */

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const BYTES = {
  pdf: ascii("%PDF-1.4\n%test"),
  wav: [...ascii("RIFF"), 36, 0, 0, 0, ...ascii("WAVEfmt ")],
  mp4: [0, 0, 0, 24, ...ascii("ftypisom"), 0, 0],
  m4a: [0, 0, 0, 24, ...ascii("ftypM4A "), 0, 0],
  mp3: [...ascii("ID3"), 4, 0, 0, 0, 0, 0, 0, 0, 0],
} as const;

const file = (name: string, bytes: readonly number[], type = "") =>
  new File([new Uint8Array(bytes)], name, { type });

describe("checkLectureFile", () => {
  it.each([
    ["lecture.pdf", BYTES.pdf, "application/pdf", "pdf"],
    ["lecture.wav", BYTES.wav, "audio/wav", "audio"],
    ["lecture.mp4", BYTES.mp4, "video/mp4", "video"],
    ["lecture.m4a", BYTES.m4a, "audio/x-m4a", "audio"],
    ["lecture.MP3", BYTES.mp3, "audio/mpeg", "audio"],
  ] as const)("accepts %s", async (name, bytes, type, kind) => {
    const result = await checkLectureFile(file(name, bytes, type));
    expect(result).toMatchObject({ ok: true, kind, mimeType: type });
  });

  it("accepts an MP3 that starts with an MPEG frame sync and no ID3 tag", () => {
    expect(signatureMatches("mp3", new Uint8Array([0xff, 0xfb, 0x90, 0x00]))).toBe(true);
  });

  it("uses the canonical MIME type when the browser reports none", async () => {
    expect(await checkLectureFile(file("a.pdf", BYTES.pdf))).toMatchObject({
      ok: true,
      mimeType: "application/pdf",
    });
  });

  it.each([
    ["notes.docx", BYTES.pdf, ""],
    ["slides.pptx", BYTES.pdf, ""],
    ["no-extension", BYTES.pdf, ""],
    ["image.png", BYTES.pdf, "image/png"],
  ])("rejects the unsupported type %s", async (name, bytes, type) => {
    expect(await checkLectureFile(file(name, bytes, type))).toEqual({ ok: false, reason: "type" });
  });

  it("rejects a renamed file whose content does not match its extension", async () => {
    const renamed = file("lecture.pdf", ascii("hello, not a pdf"), "application/pdf");
    expect(await checkLectureFile(renamed)).toEqual({ ok: false, reason: "type" });
  });

  it("rejects a MIME type that contradicts the extension", async () => {
    expect(await checkLectureFile(file("a.mp3", BYTES.mp3, "video/mp4"))).toEqual({
      ok: false,
      reason: "type",
    });
  });

  it("rejects an empty file", async () => {
    expect(await checkLectureFile(file("a.pdf", [], "application/pdf"))).toEqual({
      ok: false,
      reason: "empty",
    });
  });

  it("rejects files over the per-format limit and reports the limit", async () => {
    const big = (name: string, size: number): FileLike => ({
      name,
      type: "",
      size,
      slice: () => new Blob([new Uint8Array(BYTES.pdf)]),
    });
    expect(await checkLectureFile(big("a.pdf", PDF_MAX_BYTES + 1))).toEqual({
      ok: false,
      reason: "tooLarge",
      maxBytes: PDF_MAX_BYTES,
    });
    expect(await checkLectureFile(big("a.mp4", MEDIA_MAX_BYTES + 1))).toMatchObject({
      reason: "tooLarge",
      maxBytes: MEDIA_MAX_BYTES,
    });
    expect(PDF_MAX_BYTES).toBe(50 * MB);
  });

  it("reports an unreadable file", async () => {
    const broken: FileLike = {
      name: "a.pdf",
      type: "",
      size: 10,
      slice: () => ({ arrayBuffer: () => Promise.reject(new Error("io")) }) as unknown as Blob,
    };
    expect(await checkLectureFile(broken)).toEqual({ ok: false, reason: "unreadable" });
  });

  it("derives formats and title suggestions from file names", () => {
    expect(formatOf("Week 3.M4A")).toBe("m4a");
    expect(formatOf("archive.zip")).toBeNull();
    expect(titleFromFileName("Lecture_6_Graph_Traversal.mp3")).toBe("Lecture 6 Graph Traversal");
  });
});

describe("local store helpers", () => {
  it("detects quota overflow only when the estimate is known", () => {
    expect(exceedsQuota(10, { usage: 95, quota: 100 })).toBe(true);
    expect(exceedsQuota(5, { usage: 95, quota: 100 })).toBe(false);
    expect(exceedsQuota(10, {})).toBe(false);
  });

  const course: LocalCourseRecord = {
    id: "c1",
    name: "Data Structures",
    code: "CS201",
    createdAt: "2026-12-09T08:00:00.000Z",
  };
  const record = (
    id: string,
    savedAt: string,
    title = id,
    courseId = "c1",
  ): LocalLectureRecord => ({
    id,
    title,
    courseId,
    savedAt,
    fileName: `${id}.pdf`,
    mimeType: "application/pdf",
    kind: "pdf",
    sizeBytes: 2048,
    durationSeconds: null,
  });

  it("maps records to device lectures and drops lectures whose course is missing", () => {
    const { lectures, dropped } = toLectures(
      [
        record("a", "2026-12-09T09:00:00.000Z"),
        record("b", "2026-12-09T09:00:00.000Z", "b", "gone"),
      ],
      [course],
    );
    expect(dropped).toBe(1);
    expect(lectures).toHaveLength(1);
    expect(lectures[0]).toMatchObject({
      id: "a",
      course: { id: "c1", name: "Data Structures", code: "CS201" },
      art: null,
      device: { kind: "pdf", fileName: "a.pdf", sizeBytes: 2048 },
    });
    expect(lectures[0]?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("reports an empty store as a confirmed empty library and a dropped lecture as partial", async () => {
    const empty = memoryStore();
    expect(await createLocalLectureSource(empty).listLectures()).toEqual({
      kind: "ready",
      lectures: [],
      partial: false,
    });
    const orphan = memoryStore([], [record("x", "2026-12-09T09:00:00.000Z", "x", "gone")]);
    expect(await createLocalLectureSource(orphan).listLectures()).toMatchObject({ partial: true });
  });

  it("orders lectures saved on the same day by their full timestamp", () => {
    const { lectures } = toLectures(
      [
        record("z-first", "2026-12-09T08:00:00.000Z", "First"),
        record("a-second", "2026-12-09T10:00:00.000Z", "Second"),
      ],
      [course],
    );
    const newest = applyLectureQuery(lectures, DEFAULT_QUERY, "ar").map((l) => l.title);
    expect(newest).toEqual(["Second", "First"]);
    const oldest = applyLectureQuery(lectures, { ...DEFAULT_QUERY, sort: "oldest" }, "ar");
    expect(oldest.map((l) => l.title)).toEqual(["First", "Second"]);
  });
});

/* ---------- in-memory store with the same contract ---------- */

function memoryStore(
  courses: LocalCourseRecord[] = [],
  lectures: LocalLectureRecord[] = [],
  options: { failWith?: LocalStoreError } = {},
) {
  const files = new Map<string, Blob>();
  let n = 0;
  const store: LocalLectureStore & { saved: SaveLectureInput[]; deleted: string[] } = {
    saved: [],
    deleted: [],
    listCourses: () => Promise.resolve([...courses]),
    listLectures: () => Promise.resolve([...lectures]),
    async saveLecture(input) {
      if (options.failWith) throw options.failWith;
      store.saved.push(input);
      let courseId: string;
      if ("existingId" in input.course) courseId = input.course.existingId;
      else {
        courseId = `course-${++n}`;
        courses.push({
          id: courseId,
          name: input.course.newName,
          ...(input.course.newCode ? { code: input.course.newCode } : {}),
          createdAt: "2026-12-09T08:00:00.000Z",
        });
      }
      const rec: LocalLectureRecord = {
        id: `lecture-${++n}`,
        title: input.title,
        courseId,
        savedAt: `2026-12-09T09:00:0${n}.000Z`,
        fileName: input.fileName,
        mimeType: input.mimeType,
        kind: input.kind,
        sizeBytes: input.file.size,
        durationSeconds: input.durationSeconds,
      };
      lectures.push(rec);
      files.set(rec.id, input.file);
      return rec;
    },
    getFile: (id) => Promise.resolve(files.get(id) ?? null),
    async deleteLecture(id) {
      store.deleted.push(id);
      lectures = lectures.filter((l) => l.id !== id);
      files.delete(id);
    },
  };
  return store;
}

const L = arLecturesLocal;

function renderLibrary(store: LocalLectureStore) {
  return render(
    <ToastProvider labels={{ close: arPatterns.toast.close }}>
      <LocalLectureLibrary copy={arLectures} localCopy={L} locale="ar" store={store} />
    </ToastProvider>,
  );
}

const fileInput = () =>
  document.querySelector<HTMLInputElement>("[data-local-file-input]") as HTMLInputElement;

async function chooseFile(f: File) {
  await act(async () => {
    fireEvent.change(fileInput(), { target: { files: [f] } });
  });
}

describe("LocalLectureLibrary", () => {
  it("shows the device notice, an enabled upload and the empty state with an enabled CTA", async () => {
    renderLibrary(memoryStore());
    expect(await screen.findByText(arLectures.empty.title)).toBeTruthy();
    expect(screen.getByText(L.notice, { exact: false })).toBeTruthy();
    const upload = screen.getByRole("button", { name: arLectures.upload });
    expect(upload.getAttribute("aria-disabled")).toBeNull();
    expect((upload as HTMLButtonElement).disabled).toBe(false);
    expect(
      screen.getByRole("button", { name: arLectures.empty.cta }).hasAttribute("aria-disabled"),
    ).toBe(false);
  });

  it("validates on submit, rejects an unsupported file and saves a valid one under a new course", async () => {
    const store = memoryStore();
    renderLibrary(store);
    fireEvent.click(await screen.findByRole("button", { name: arLectures.upload }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(L.dialog.title)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: L.dialog.save }));
    expect(await within(dialog).findByText(L.errors.fileRequired)).toBeTruthy();
    expect(within(dialog).getByText(L.errors.titleRequired)).toBeTruthy();
    expect(within(dialog).getByText(L.errors.courseNameRequired)).toBeTruthy();
    expect(store.saved).toHaveLength(0);

    await chooseFile(file("virus.exe", BYTES.pdf));
    expect(within(dialog).getByText(L.errors.type)).toBeTruthy();

    await chooseFile(file("Lecture_6_Graphs.pdf", BYTES.pdf, "application/pdf"));
    expect(within(dialog).getByText("Lecture_6_Graphs.pdf")).toBeTruthy();
    expect(within(dialog).queryByText(L.errors.type)).toBeNull();
    const title = within(dialog).getByLabelText(L.dialog.titleLabel) as HTMLInputElement;
    expect(title.value).toBe("Lecture 6 Graphs");

    fireEvent.change(within(dialog).getByLabelText(L.dialog.newCourseName), {
      target: { value: "Data Structures" },
    });
    fireEvent.change(within(dialog).getByLabelText(L.dialog.newCourseCode), {
      target: { value: "CS201" },
    });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: L.dialog.save }));
    });

    await waitFor(() => expect(store.saved).toHaveLength(1));
    expect(store.saved[0]).toMatchObject({
      title: "Lecture 6 Graphs",
      course: { newName: "Data Structures", newCode: "CS201" },
      kind: "pdf",
      mimeType: "application/pdf",
      durationSeconds: 42,
    });
    expect(store.saved[0]?.file.size).toBe(BYTES.pdf.length);
    expect((await screen.findAllByText(L.dialog.saved)).length).toBeGreaterThan(0);

    const card = (await screen.findByText("Lecture 6 Graphs")).closest("article") as HTMLElement;
    expect(within(card).getByText(L.savedOnDevice)).toBeTruthy();
    expect(within(card).getByText("CS201 — Data Structures")).toBeTruthy();
    expect(within(card).queryByText(arLectures.status.ready)).toBeNull();
    expect(within(card).queryByText(arLectures.features.summary)).toBeNull();
    // Saved files have no processing status, so there is no Status filter.
    expect(
      document.querySelector(`[data-lecture-filter="${arLectures.toolbar.statusLabel}"]`),
    ).toBeNull();
  });

  it("keeps the form and shows the quota message when storage is full", async () => {
    const store = memoryStore(
      [{ id: "c1", name: "Algorithms", createdAt: "2026-12-09T08:00:00.000Z" }],
      [],
      { failWith: new LocalStoreError("quota") },
    );
    renderLibrary(store);
    fireEvent.click(await screen.findByRole("button", { name: arLectures.upload }));
    const dialog = await screen.findByRole("dialog");
    await chooseFile(file("week1.wav", BYTES.wav, "audio/wav"));
    fireEvent.change(within(dialog).getByLabelText(L.dialog.courseLabel), {
      target: { value: "c1" },
    });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole("button", { name: L.dialog.save }));
    });
    expect(await within(dialog).findByText(L.errors.quota)).toBeTruthy();
    expect(within(dialog).getByText("week1.wav")).toBeTruthy();
    expect(dialog.hasAttribute("open")).toBe(true);
  });

  it("opens a saved file, then deletes it only after confirmation", async () => {
    const store = memoryStore();
    await store.saveLecture({
      title: "Recording 1",
      course: { newName: "Physics" },
      file: new Blob([new Uint8Array(BYTES.wav)], { type: "audio/wav" }),
      fileName: "r1.wav",
      mimeType: "audio/wav",
      kind: "audio",
      durationSeconds: 125,
    });
    renderLibrary(store);
    const card = (await screen.findByText("Recording 1")).closest("article") as HTMLElement;
    expect(within(card).getByText("2:05")).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: L.open }));

    await waitFor(() =>
      expect(document.querySelector('[data-local-player="audio"]')?.getAttribute("src")).toBe(
        "blob:test-url",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: L.preview.delete }));
    const confirm = await screen.findByRole("alertdialog");
    expect(within(confirm).getByText(L.remove.title)).toBeTruthy();
    expect(store.deleted).toHaveLength(0);

    fireEvent.click(within(confirm).getByRole("button", { name: L.remove.cancel }));
    expect(store.deleted).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: L.preview.delete }));
    await act(async () => {
      fireEvent.click(
        within(await screen.findByRole("alertdialog")).getByRole("button", {
          name: L.remove.confirm,
        }),
      );
    });
    await waitFor(() => expect(store.deleted).toHaveLength(1));
    expect((await screen.findAllByText(L.remove.done)).length).toBeGreaterThan(0);
    expect(await screen.findByText(arLectures.empty.title)).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test-url");
  });

  it("has no automated accessibility violations in the open upload dialog", async () => {
    renderLibrary(memoryStore());
    fireEvent.click(await screen.findByRole("button", { name: arLectures.upload }));
    const dialog = await screen.findByRole("dialog");
    expect((await axe(dialog, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("production card is unchanged", () => {
  it("shows the processing status and no device label when no device props are passed", () => {
    const lecture = LECTURES_FIXTURE[0] as Lecture;
    const withDevice: Lecture = {
      ...lecture,
      device: { kind: "pdf", fileName: "x.pdf", mimeType: "application/pdf", sizeBytes: 1 },
    };
    render(<LectureCard lecture={withDevice} layout="grid" copy={arLectures} locale="ar" />);
    expect(screen.getByText(arLectures.status[lecture.status])).toBeTruthy();
    expect(screen.queryByText(L.savedOnDevice)).toBeNull();
  });
});
