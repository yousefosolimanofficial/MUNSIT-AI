import type { LectureFileKind } from "../../model/library";

/*
 * Reads an audio or video file's duration from its metadata in the browser (no upload, no
 * decoding of the whole file). Resolves `null` for PDFs, unreadable files or after 5 s. The
 * temporary object URL is always revoked.
 */
export function readMediaDuration(file: Blob, kind: LectureFileKind): Promise<number | null> {
  if (kind === "pdf") return Promise.resolve(null);
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const element = document.createElement(kind === "video" ? "video" : "audio");
    let settled = false;
    const finish = (value: number | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      element.removeAttribute("src");
      element.load();
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), 5000);
    element.preload = "metadata";
    element.onloadedmetadata = () =>
      finish(Number.isFinite(element.duration) ? Math.round(element.duration) : null);
    element.onerror = () => finish(null);
    element.src = url;
  });
}
