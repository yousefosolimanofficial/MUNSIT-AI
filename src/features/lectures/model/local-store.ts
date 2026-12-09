import type {
  Lecture,
  LectureCourse,
  LectureFileKind,
  LectureLibraryResult,
  LectureLibrarySource,
} from "./library";

/*
 * DEVELOPMENT LOCAL ADAPTER — lectures saved in this browser only (IndexedDB).
 *
 * - No Lectures backend contract exists for students (the local backend's lecture create and
 *   storage upload endpoints are admin-only), so this adapter keeps everything on the device.
 *   Nothing is sent over the network, nothing is synchronised, and storage is not permanent: the
 *   browser may clear it, and clearing site data removes it.
 * - Three object stores: `courses`, `lectures` (metadata only, so listing never loads files) and
 *   `files` (the actual Blob, keyed by lecture id). A lecture, its file and a new course are
 *   written in ONE transaction, so a failed save leaves nothing behind.
 * - Binary data never goes to localStorage. File contents are never logged.
 * - Quota: checked first with `navigator.storage.estimate()`; a `QuotaExceededError` during the
 *   write is reported as `quota` too.
 *
 * Only `src/features/lectures/local.ts` exports this, and only the development page imports it.
 */

export const LOCAL_DB_NAME = "munsit-local-lectures";
const DB_VERSION = 1;

export interface LocalCourseRecord {
  readonly id: string;
  readonly name: string;
  readonly code?: string;
  readonly createdAt: string;
}

export interface LocalLectureRecord {
  readonly id: string;
  readonly title: string;
  readonly courseId: string;
  readonly savedAt: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly kind: LectureFileKind;
  readonly sizeBytes: number;
  readonly durationSeconds: number | null;
}

export type LocalStoreErrorKind = "unsupported" | "quota" | "failed";

export class LocalStoreError extends Error {
  readonly kind: LocalStoreErrorKind;
  constructor(kind: LocalStoreErrorKind) {
    super(`local lecture store: ${kind}`);
    this.name = "LocalStoreError";
    this.kind = kind;
  }
}

export type CourseChoice =
  { readonly existingId: string } | { readonly newName: string; readonly newCode?: string };

export interface SaveLectureInput {
  readonly title: string;
  readonly course: CourseChoice;
  readonly file: Blob;
  readonly fileName: string;
  readonly mimeType: string;
  readonly kind: LectureFileKind;
  readonly durationSeconds: number | null;
}

export interface LocalLectureStore {
  listCourses(): Promise<LocalCourseRecord[]>;
  listLectures(): Promise<LocalLectureRecord[]>;
  saveLecture(input: SaveLectureInput): Promise<LocalLectureRecord>;
  /** The saved file, or `null` when it is missing. */
  getFile(lectureId: string): Promise<Blob | null>;
  deleteLecture(lectureId: string): Promise<void>;
}

/** Storage estimate surface (`navigator.storage`), injectable for tests. */
export interface StorageEstimator {
  estimate(): Promise<{ usage?: number; quota?: number }>;
}

/** True when `size` more bytes would exceed the reported quota. Unknown quota → `false`. */
export function exceedsQuota(size: number, estimate: { usage?: number; quota?: number }): boolean {
  const { usage, quota } = estimate;
  if (typeof quota !== "number" || typeof usage !== "number") return false;
  return usage + size > quota;
}

function isQuotaError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error.name === "QuotaExceededError" || error.name === "NS_ERROR_DOM_QUOTA_REACHED")
  );
}

function toStoreError(error: unknown): LocalStoreError {
  if (error instanceof LocalStoreError) return error;
  return new LocalStoreError(isQuotaError(error) ? "quota" : "failed");
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new LocalStoreError("failed"));
  });
}

function openDb(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      req = factory.open(LOCAL_DB_NAME, DB_VERSION);
    } catch {
      reject(new LocalStoreError("unsupported"));
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("courses"))
        db.createObjectStore("courses", { keyPath: "id" });
      if (!db.objectStoreNames.contains("lectures")) {
        db.createObjectStore("lectures", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("files")) db.createObjectStore("files", { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(new LocalStoreError("unsupported"));
    req.onblocked = () => reject(new LocalStoreError("failed"));
  });
}

export interface IndexedDbStoreDeps {
  readonly indexedDB: IDBFactory | undefined;
  readonly storage?: StorageEstimator | undefined;
  readonly newId: () => string;
  readonly now: () => Date;
}

/** IndexedDB implementation. Opens lazily; `unsupported` when IndexedDB is unavailable. */
export function createIndexedDbLectureStore(deps: IndexedDbStoreDeps): LocalLectureStore {
  let dbPromise: Promise<IDBDatabase> | null = null;
  const db = (): Promise<IDBDatabase> => {
    if (!deps.indexedDB) return Promise.reject(new LocalStoreError("unsupported"));
    dbPromise ??= openDb(deps.indexedDB).catch((error: unknown) => {
      dbPromise = null;
      throw toStoreError(error);
    });
    return dbPromise;
  };

  const readAll = async <T>(store: "courses" | "lectures"): Promise<T[]> => {
    try {
      const tx = (await db()).transaction(store, "readonly");
      return await request(tx.objectStore(store).getAll() as IDBRequest<T[]>);
    } catch (error) {
      throw toStoreError(error);
    }
  };

  return {
    listCourses: () => readAll<LocalCourseRecord>("courses"),
    listLectures: () => readAll<LocalLectureRecord>("lectures"),

    async saveLecture(input) {
      try {
        if (deps.storage && exceedsQuota(input.file.size, await deps.storage.estimate())) {
          throw new LocalStoreError("quota");
        }
        const database = await db();
        const savedAt = deps.now().toISOString();
        let courseId: string;
        let newCourse: LocalCourseRecord | null = null;
        if ("existingId" in input.course) {
          courseId = input.course.existingId;
          const check = database.transaction("courses", "readonly");
          if ((await request(check.objectStore("courses").get(courseId))) === undefined) {
            throw new LocalStoreError("failed");
          }
        } else {
          courseId = deps.newId();
          const code = input.course.newCode?.trim();
          newCourse = {
            id: courseId,
            name: input.course.newName.trim(),
            ...(code ? { code } : {}),
            createdAt: savedAt,
          };
        }
        const record: LocalLectureRecord = {
          id: deps.newId(),
          title: input.title.trim(),
          courseId,
          savedAt,
          fileName: input.fileName,
          mimeType: input.mimeType,
          kind: input.kind,
          sizeBytes: input.file.size,
          durationSeconds: input.durationSeconds,
        };
        const tx = database.transaction(["courses", "lectures", "files"], "readwrite");
        const finished = done(tx);
        if (newCourse) tx.objectStore("courses").add(newCourse);
        tx.objectStore("lectures").add(record);
        // Stored with the validated, allow-listed MIME type (never an empty or browser-guessed
        // one), so the preview frame and players never content-sniff the file. `slice` copies
        // no data.
        const typed = input.file.slice(0, input.file.size, input.mimeType);
        tx.objectStore("files").add({ id: record.id, blob: typed });
        await finished;
        return record;
      } catch (error) {
        throw toStoreError(error);
      }
    },

    async getFile(lectureId) {
      try {
        const tx = (await db()).transaction("files", "readonly");
        const row = (await request(tx.objectStore("files").get(lectureId))) as
          { id: string; blob: Blob } | undefined;
        return row?.blob ?? null;
      } catch (error) {
        throw toStoreError(error);
      }
    },

    async deleteLecture(lectureId) {
      try {
        const tx = (await db()).transaction(["lectures", "files"], "readwrite");
        const finished = done(tx);
        tx.objectStore("lectures").delete(lectureId);
        tx.objectStore("files").delete(lectureId);
        await finished;
      } catch (error) {
        throw toStoreError(error);
      }
    },
  };
}

/** Local calendar date `YYYY-MM-DD` of an ISO timestamp (the user's day, not UTC). */
export function localDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Maps stored records to library lectures. A lecture whose course is missing is dropped. */
export function toLectures(
  lectures: readonly LocalLectureRecord[],
  courses: readonly LocalCourseRecord[],
): { lectures: Lecture[]; dropped: number } {
  const byId = new Map<string, LectureCourse>(
    courses.map((c) => [c.id, { id: c.id, name: c.name, ...(c.code ? { code: c.code } : {}) }]),
  );
  const out: Lecture[] = [];
  let dropped = 0;
  for (const record of lectures) {
    const course = byId.get(record.courseId);
    if (!course) {
      dropped += 1;
      continue;
    }
    out.push({
      id: record.id,
      title: record.title,
      course,
      date: localDate(record.savedAt),
      savedAt: record.savedAt,
      durationSeconds: record.durationSeconds,
      // Not displayed for device lectures (they are never processed); see `Lecture.device`.
      status: "ready",
      art: null,
      device: {
        kind: record.kind,
        fileName: record.fileName,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
      },
    });
  }
  return { lectures: out, dropped };
}

/** `LectureLibrarySource` over a local store. An empty store is a confirmed empty library. */
export function createLocalLectureSource(store: LocalLectureStore): LectureLibrarySource {
  return {
    async listLectures(): Promise<LectureLibraryResult> {
      const [lectures, courses] = await Promise.all([store.listLectures(), store.listCourses()]);
      const mapped = toLectures(lectures, courses);
      return { kind: "ready", lectures: mapped.lectures, partial: mapped.dropped > 0 };
    },
  };
}

/** The browser store (call only in the browser). */
export function browserLectureStore(): LocalLectureStore {
  return createIndexedDbLectureStore({
    indexedDB: typeof indexedDB === "undefined" ? undefined : indexedDB,
    storage: typeof navigator !== "undefined" ? navigator.storage : undefined,
    newId: () => crypto.randomUUID(),
    now: () => new Date(),
  });
}
