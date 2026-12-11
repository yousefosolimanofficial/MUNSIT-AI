/*
 * Summary Reader model (Roadmap Phase 14, Batch 01; Figma Reader Desktop `2388:3947`, component
 * `Reader Content / Desktop` `2388:2608`). No Summaries backend contract exists: production resolves
 * `UNAVAILABLE_SUMMARY_READER_SOURCE`. These shapes are UI view-models, not an API contract.
 */
import type { SummaryType } from "./library";

/** BST diagram: values in level order; `path` is a highlighted search path (Figma `Path=Search`). */
export interface TreeDiagramData {
  readonly values: readonly [number, number, number, number, number, number, number];
  readonly path: readonly number[];
  readonly caption: string;
}

export type ReaderBlock =
  | { readonly kind: "section"; readonly title: string; readonly body?: string }
  | {
      readonly kind: "highlight";
      readonly label: string;
      readonly term: string;
      readonly text: string;
    }
  | { readonly kind: "chips"; readonly items: readonly string[] }
  | {
      readonly kind: "concepts";
      readonly items: readonly { readonly term: string; readonly text: string }[];
    }
  | { readonly kind: "list"; readonly ordered: boolean; readonly items: readonly string[] }
  | { readonly kind: "tree"; readonly size: "large" | "small"; readonly tree: TreeDiagramData }
  | { readonly kind: "path"; readonly nodes: readonly number[] };

/** One reading of the summary: a main column and a side column (Figma `Document Panel`). */
export interface ReaderVariant {
  readonly main: readonly ReaderBlock[];
  readonly side: readonly ReaderBlock[];
}

export interface SummaryDocument {
  readonly id: string;
  readonly title: string;
  readonly course: { readonly code: string; readonly name: string };
  readonly lectureTitle: string;
  /** `null`: the source lecture is not available (Figma dialog "المحاضرة الأصلية غير متاحة"). */
  readonly lectureId: string | null;
  readonly variants: Readonly<Record<SummaryType, ReaderVariant>>;
}

export type SummaryReaderState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | { readonly kind: "notFound" }
  | { readonly kind: "ready"; readonly summary: SummaryDocument };

export interface SummaryReaderSource {
  load(id: string): Promise<SummaryReaderState>;
}

export const UNAVAILABLE_SUMMARY_READER_SOURCE: SummaryReaderSource = {
  load: () => Promise.resolve({ kind: "unavailable" }),
};

export function resolveSummaryReader(
  source: SummaryReaderSource,
  id: string,
): Promise<SummaryReaderState> {
  return source.load(id);
}

/** Plain-text rendering of one variant, used by "copy content". */
export function summaryToText(doc: SummaryDocument, type: SummaryType): string {
  const lines: string[] = [doc.title, `${doc.course.code} — ${doc.course.name}`, ""];
  const v = doc.variants[type];
  for (const block of [...v.main, ...v.side]) {
    switch (block.kind) {
      case "section":
        lines.push(block.title);
        if (block.body) lines.push(block.body);
        break;
      case "highlight":
        lines.push(`${block.term}: ${block.text}`);
        break;
      case "chips":
        lines.push(block.items.join(" · "));
        break;
      case "concepts":
        for (const c of block.items) lines.push(`- ${c.term}: ${c.text}`);
        break;
      case "list":
        block.items.forEach((item, i) =>
          lines.push(block.ordered ? `${i + 1}. ${item}` : `- ${item}`),
        );
        break;
      case "tree":
        lines.push(block.tree.caption);
        break;
      case "path":
        lines.push(block.nodes.join(" → "));
        break;
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}
