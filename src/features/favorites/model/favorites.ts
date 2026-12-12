import {
  courseKey,
  foldersContaining,
  resolveItems,
  type CollectionItem,
  type CollectionsState,
  type CollectionSort,
  type CollectionType,
} from "@/shared/collections/collections";

/* Favorites library (Phase 18): rows derived from the shared collections state + item catalog. */

export const ALL = "all";

export type FavoritesTab = typeof ALL | CollectionType;

export interface FavoriteRow {
  readonly key: string;
  readonly saved: string;
  readonly item: CollectionItem;
  readonly folderIds: readonly string[];
}

export interface FavoritesQuery {
  readonly tab: FavoritesTab;
  readonly search: string;
  readonly course: string;
  readonly folder: string;
  readonly sort: CollectionSort;
}

export const DEFAULT_FAVORITES_QUERY: FavoritesQuery = {
  tab: ALL,
  search: "",
  course: ALL,
  folder: ALL,
  sort: "newest",
};

export function buildFavorites(
  state: CollectionsState,
  catalog: readonly CollectionItem[],
): FavoriteRow[] {
  return resolveItems(state.favorites, catalog).map((f) => ({
    key: f.key,
    saved: f.saved,
    item: f.item,
    folderIds: foldersContaining(state, f.key).map((x) => x.id),
  }));
}

export function queryFavorites(rows: readonly FavoriteRow[], q: FavoritesQuery): FavoriteRow[] {
  const s = q.search.trim().toLocaleLowerCase();
  const list = rows.filter(
    (r) =>
      (q.tab === ALL || r.item.type === q.tab) &&
      (q.course === ALL || (r.item.course ? courseKey(r.item.course) : null) === q.course) &&
      (q.folder === ALL || r.folderIds.includes(q.folder)) &&
      (s === "" ||
        [r.item.title, r.item.description, r.item.course?.name ?? "", r.item.lectureTitle ?? ""]
          .join(" ")
          .toLocaleLowerCase()
          .includes(s)),
  );
  return [...list].sort((a, b) =>
    q.sort === "name"
      ? a.item.title.localeCompare(b.item.title)
      : q.sort === "oldest"
        ? a.saved.localeCompare(b.saved)
        : b.saved.localeCompare(a.saved),
  );
}

export function favoriteCourses(rows: readonly FavoriteRow[]): { code: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const r of rows) if (r.item.course) seen.set(courseKey(r.item.course), r.item.course.name);
  return [...seen].map(([code, name]) => ({ code, name }));
}
