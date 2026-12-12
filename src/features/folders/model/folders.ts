import {
  courseKey,
  countByType,
  resolveItems,
  type CollectionFolder,
  type CollectionItem,
  type CollectionType,
  type TypeCounts,
} from "@/shared/collections/collections";

/* My Folders (Phase 19): library and folder-details views derived from the shared state. */

export const ALL = "all";

export const FOLDER_SORTS = ["updatedNewest", "updatedOldest", "name", "most"] as const;
export type FolderSort = (typeof FOLDER_SORTS)[number];

export const FOLDER_ITEM_SORTS = ["newest", "oldest", "type"] as const;
export type FolderItemSort = (typeof FOLDER_ITEM_SORTS)[number];

export interface FolderSummary {
  readonly folder: CollectionFolder;
  /** Counts of items that still exist in the catalog. */
  readonly counts: TypeCounts;
}

export function summarizeFolders(
  folders: readonly CollectionFolder[],
  catalog: readonly CollectionItem[],
): FolderSummary[] {
  return folders.map((folder) => ({
    folder,
    counts: countByType(resolveItems(folder.items, catalog).map((i) => i.key)),
  }));
}

export interface FolderStats {
  readonly total: number;
  readonly items: number;
  readonly latest: CollectionFolder | null;
}

export function folderStats(summaries: readonly FolderSummary[]): FolderStats {
  const latest = [...summaries].sort((a, b) => b.folder.updated.localeCompare(a.folder.updated))[0];
  return {
    total: summaries.length,
    items: summaries.reduce((n, s) => n + s.counts.all, 0),
    latest: latest?.folder ?? null,
  };
}

export function queryFolders(
  summaries: readonly FolderSummary[],
  search: string,
  sort: FolderSort,
): FolderSummary[] {
  const s = search.trim().toLocaleLowerCase();
  const list = summaries.filter(
    (x) => s === "" || `${x.folder.name} ${x.folder.description}`.toLocaleLowerCase().includes(s),
  );
  return [...list].sort((a, b) => {
    if (sort === "name") return a.folder.name.localeCompare(b.folder.name);
    if (sort === "most") return b.counts.all - a.counts.all;
    if (sort === "updatedOldest") return a.folder.updated.localeCompare(b.folder.updated);
    return b.folder.updated.localeCompare(a.folder.updated);
  });
}

export interface FolderItemRow {
  readonly key: string;
  readonly added: string;
  readonly item: CollectionItem;
}

export interface FolderItemQuery {
  readonly tab: typeof ALL | CollectionType;
  readonly search: string;
  readonly course: string;
  readonly sort: FolderItemSort;
}

export const DEFAULT_FOLDER_ITEM_QUERY: FolderItemQuery = {
  tab: ALL,
  search: "",
  course: ALL,
  sort: "newest",
};

const TYPE_ORDER: Record<CollectionType, number> = {
  lecture: 0,
  summary: 1,
  questions: 2,
  note: 3,
};

export function folderRows(
  folder: CollectionFolder,
  catalog: readonly CollectionItem[],
): FolderItemRow[] {
  return resolveItems(folder.items, catalog).map((e) => ({
    key: e.key,
    added: e.added,
    item: e.item,
  }));
}

export function queryFolderItems(
  rows: readonly FolderItemRow[],
  q: FolderItemQuery,
): FolderItemRow[] {
  const s = q.search.trim().toLocaleLowerCase();
  const list = rows.filter(
    (r) =>
      (q.tab === ALL || r.item.type === q.tab) &&
      (q.course === ALL || (r.item.course ? courseKey(r.item.course) : null) === q.course) &&
      (s === "" ||
        `${r.item.title} ${r.item.description} ${r.item.course?.name ?? ""}`
          .toLocaleLowerCase()
          .includes(s)),
  );
  return [...list].sort((a, b) =>
    q.sort === "type"
      ? TYPE_ORDER[a.item.type] - TYPE_ORDER[b.item.type]
      : q.sort === "oldest"
        ? a.added.localeCompare(b.added)
        : b.added.localeCompare(a.added),
  );
}
