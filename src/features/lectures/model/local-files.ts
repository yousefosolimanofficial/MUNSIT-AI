import type { LectureFileKind } from "./library";

/*
 * Lecture file validation for the development local adapter (Phase 10, local upload increment).
 *
 * A file is accepted only when all three checks agree:
 * 1. Extension: one of the supported formats below.
 * 2. MIME type: one the browser may report for that format. An empty type is allowed (some
 *    systems do not report one); the signature check still applies.
 * 3. Signature: the first bytes match the format (PDF `%PDF-`, WAV `RIFF....WAVE`, MP4/M4A
 *    `....ftyp`, MP3 `ID3` or an MPEG frame sync). A renamed file is rejected.
 *
 * Size limits are local demo limits (browser storage), not backend limits. Empty files are rejected.
 * Nothing here logs, uploads or keeps file contents.
 */

export const MB = 1024 * 1024;

export type LectureFormat = "mp3" | "wav" | "m4a" | "mp4" | "pdf";

interface FormatRule {
  readonly kind: LectureFileKind;
  readonly mimeTypes: readonly string[];
  readonly maxBytes: number;
}

export const MEDIA_MAX_BYTES = 500 * MB;
export const PDF_MAX_BYTES = 50 * MB;

export const LECTURE_FORMATS: Readonly<Record<LectureFormat, FormatRule>> = {
  mp3: { kind: "audio", mimeTypes: ["audio/mpeg", "audio/mp3"], maxBytes: MEDIA_MAX_BYTES },
  wav: {
    kind: "audio",
    mimeTypes: ["audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"],
    maxBytes: MEDIA_MAX_BYTES,
  },
  m4a: {
    kind: "audio",
    mimeTypes: ["audio/mp4", "audio/x-m4a", "audio/m4a", "audio/aac"],
    maxBytes: MEDIA_MAX_BYTES,
  },
  mp4: { kind: "video", mimeTypes: ["video/mp4"], maxBytes: MEDIA_MAX_BYTES },
  pdf: { kind: "pdf", mimeTypes: ["application/pdf"], maxBytes: PDF_MAX_BYTES },
};

/** `accept` attribute values per upload option (Figma Upload Options `2268:1536`). */
export const ACCEPT = {
  recording: ".mp3,.wav,.m4a,.mp4,audio/mpeg,audio/wav,audio/mp4,video/mp4",
  pdf: ".pdf,application/pdf",
} as const;

export type FileRejection = "type" | "empty" | "tooLarge" | "unreadable";

export type FileCheck =
  | {
      readonly ok: true;
      readonly format: LectureFormat;
      readonly kind: LectureFileKind;
      /** The MIME type to store: the reported one, or the format's canonical type. */
      readonly mimeType: string;
    }
  | { readonly ok: false; readonly reason: FileRejection; readonly maxBytes?: number };

/** The minimal File surface the checks need (lets tests pass plain objects). */
export interface FileLike {
  readonly name: string;
  readonly type: string;
  readonly size: number;
  slice(start?: number, end?: number): Blob;
}

export function formatOf(name: string): LectureFormat | null {
  const match = /\.([a-z0-9]+)$/i.exec(name.trim());
  const ext = match?.[1]?.toLowerCase();
  return ext !== undefined && ext in LECTURE_FORMATS ? (ext as LectureFormat) : null;
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.subarray(start, end));
}

/** True when the leading bytes match the format. Pure; exported for tests. */
export function signatureMatches(format: LectureFormat, bytes: Uint8Array): boolean {
  switch (format) {
    case "pdf":
      return ascii(bytes, 0, 5) === "%PDF-";
    case "wav":
      return ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WAVE";
    case "mp4":
    case "m4a":
      return ascii(bytes, 4, 8) === "ftyp";
    case "mp3": {
      if (ascii(bytes, 0, 3) === "ID3") return true;
      const b0 = bytes[0];
      const b1 = bytes[1];
      return b0 === 0xff && b1 !== undefined && (b1 & 0xe0) === 0xe0;
    }
  }
}

async function readHead(file: FileLike, length: number): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, length).arrayBuffer());
}

/** Validates extension, MIME type, size and signature. Never throws. */
export async function checkLectureFile(file: FileLike): Promise<FileCheck> {
  const format = formatOf(file.name);
  if (format === null) return { ok: false, reason: "type" };
  const rule = LECTURE_FORMATS[format];
  const type = file.type.toLowerCase();
  if (type !== "" && !rule.mimeTypes.includes(type)) return { ok: false, reason: "type" };
  if (file.size === 0) return { ok: false, reason: "empty" };
  if (file.size > rule.maxBytes) {
    return { ok: false, reason: "tooLarge", maxBytes: rule.maxBytes };
  }
  let head: Uint8Array;
  try {
    head = await readHead(file, 12);
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  if (!signatureMatches(format, head)) return { ok: false, reason: "type" };
  const canonical = rule.mimeTypes[0] ?? "application/octet-stream";
  return { ok: true, format, kind: rule.kind, mimeType: type === "" ? canonical : type };
}

/** File name without its extension, trimmed to `max` characters (title suggestion). */
export function titleFromFileName(name: string, max = 120): string {
  return name
    .replace(/\.[^.]+$/, "")
    .replace(/[_]+/g, " ")
    .trim()
    .slice(0, max);
}
