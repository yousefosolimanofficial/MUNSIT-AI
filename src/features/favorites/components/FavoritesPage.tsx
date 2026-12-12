"use client";

import { useState } from "react";

import type { AppMessages } from "@/i18n/messages";
import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import {
  COLLECTION_FOCUS,
  CollectionCard,
  countLabel,
  TypeBadge,
  type CollectionsCopy,
} from "@/shared/collections/CollectionCard";
import {
  courseLabel,
  COLLECTION_SORTS,
  COLLECTION_TYPES,
  addToFolder,
  countByType,
  fillTemplate,
  formatCollectionDate,
  setFavorite,
  type CollectionHref,
  type CollectionItem,
} from "@/shared/collections/collections";
import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";
import { FolderGlyph, FolderPickerDialog } from "@/shared/collections/FolderPickerDialog";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { FilterDropdown } from "@/shared/patterns/FilterDropdown";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { useToast } from "@/shared/patterns/Toast";
import { ViewSwitcher, type LibraryView } from "@/shared/patterns/ViewSwitcher";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";

import {
  ALL,
  buildFavorites,
  DEFAULT_FAVORITES_QUERY,
  favoriteCourses,
  queryFavorites,
  type FavoriteRow,
  type FavoritesQuery,
  type FavoritesTab,
} from "../model/favorites";

/*
 * Favorites (Phase 18, Batch 05; Figma page 12: Library Desktop `2440:5608` / List `2440:6417`,
 * Tablet `2440:7140`, Mobile `2440:8469`, Management `2443:6226`, Organization `2443:8405`,
 * overlays `2444:7912`–`2444:9133`, states `2444:9556`–`2444:9782`, Empty Library `2518:13833`).
 * - Type tabs with counts, search, course / folder filters, sort, Grid / List.
 * - Demo: star removes (undo toast), card menu (details, move to folder, remove), details dialog,
 *   Move To Folder (shared folders), folder previews. Everything reads and writes the shared demo
 *   collections store, so stars toggled in Lectures / Summaries / Notes show up here and back.
 * - Production: honest unavailable state (no favourites contract).
 */

export type FavoritesCopy = AppMessages["favorites"];

type FolderPath = (typeof ROUTES)["dev.folderFixture"];

export interface FavoritesLinks {
  readonly lectures: CollectionHref;
  readonly summaries: CollectionHref;
  readonly questions: CollectionHref;
  readonly notes: CollectionHref;
  readonly folders: CollectionHref;
  /** Dev folder details route (demo only). */
  readonly folder?: FolderPath;
}

export type FavoritesState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | { readonly kind: "demo"; readonly catalog: readonly CollectionItem[] };

const FIELD =
  "flex h-[44px] items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px]";
const SMALL = `inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border ${COLLECTION_FOCUS}`;

const EMPTY_LINK: Record<FavoritesTab, keyof FavoritesLinks> = {
  all: "lectures",
  lecture: "lectures",
  summary: "summaries",
  questions: "questions",
  note: "notes",
};

function Tabs({
  value,
  counts,
  copy,
  onChange,
}: {
  value: FavoritesTab;
  counts: Record<FavoritesTab, number>;
  copy: CollectionsCopy;
  onChange: (t: FavoritesTab) => void;
}) {
  const tabs: FavoritesTab[] = [ALL, ...COLLECTION_TYPES];
  return (
    <div
      role="group"
      aria-label={copy.tabs.label}
      className="flex gap-[8px] overflow-x-auto pb-[2px]"
    >
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={value === t}
          onClick={() => onChange(t)}
          data-collection-tab={t}
          className={`inline-flex h-[40px] shrink-0 items-center gap-[8px] rounded-[12px] border px-[14px] text-dashboard-body-medium ${COLLECTION_FOCUS} ${value === t ? "border-accent-electric-sky/50 bg-accent-electric-sky/12 text-accent-electric-sky" : "border-accent-electric-sky/12 bg-text-primary/4 text-text-primary"}`}
        >
          {copy.tabs[t]}
          {/* Light: no extra chip tint under the active (accent) count — A-11, >= 4.5:1. */}
          <span
            className={`rounded-sm bg-text-primary/8 px-[6px] text-dashboard-caption ${value === t ? "light:bg-transparent" : ""}`}
          >
            {counts[t]}
          </span>
        </button>
      ))}
    </div>
  );
}

function Controls({
  row,
  copy,
  onRemove,
  onDetails,
  onMove,
}: {
  row: FavoriteRow;
  copy: FavoritesCopy;
  onRemove: () => void;
  onDetails: () => void;
  onMove: () => void;
}) {
  return (
    <div className="flex gap-[8px]">
      <button
        type="button"
        aria-label={copy.card.favorite}
        aria-pressed
        onClick={onRemove}
        className={`${SMALL} border-accent-electric-sky/40 bg-accent-electric-sky/14 text-accent-electric-sky`}
        data-favorite-star={row.key}
      >
        <Icon name="star" size={16} />
      </button>
      <Menu
        label={copy.card.more}
        align="end"
        trigger={(props) => (
          <button
            {...props}
            type="button"
            aria-label={copy.card.more}
            className={`${SMALL} border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary`}
            data-favorite-more={row.key}
          >
            <Icon name="more" size={18} />
          </button>
        )}
      >
        <MenuItem icon="file" onSelect={onDetails}>
          {copy.menu.details}
        </MenuItem>
        <MenuItem icon="folder" onSelect={onMove}>
          {copy.menu.move}
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon="star" tone="danger" onSelect={onRemove}>
          {copy.menu.remove}
        </MenuItem>
      </Menu>
    </div>
  );
}

function Demo({
  catalog,
  copy,
  shared,
  locale,
  links,
}: {
  catalog: readonly CollectionItem[];
  copy: FavoritesCopy;
  shared: CollectionsCopy;
  locale: string;
  links: FavoritesLinks;
}) {
  const state = useDemoCollections(true);
  const rows = buildFavorites(state, catalog);
  const [query, setQuery] = useState<FavoritesQuery>(DEFAULT_FAVORITES_QUERY);
  const [view, setView] = useState<LibraryView>("grid");
  const [details, setDetails] = useState<FavoriteRow | null>(null);
  const [moving, setMoving] = useState<FavoriteRow | null>(null);
  const toast = useToast();
  const t = copy.toolbar;
  const date = (iso: string) => formatCollectionDate(iso, locale);

  const remove = (row: FavoriteRow) => {
    const prev = collectionsDemoStore.update((s) => setFavorite(s, row.item.key, false));
    setDetails(null);
    toast.show({
      kind: "success",
      message: copy.toast.removed,
      action: {
        label: shared.undo,
        onAction: () => {
          collectionsDemoStore.replace({
            ...collectionsDemoStore.get(),
            favorites: prev.favorites,
          });
          toast.show({ kind: "success", message: copy.toast.restored });
        },
      },
    });
  };

  if (rows.length === 0) {
    return (
      <EmptyState
        icon="star"
        title={copy.empty.library.title}
        description={copy.empty.library.body}
        actions={
          <Link
            href={links.lectures}
            className={`inline-flex h-[44px] items-center rounded-md bg-accent-electric-sky px-lg text-dashboard-button text-on-accent ${COLLECTION_FOCUS}`}
          >
            {copy.empty.library.action}
          </Link>
        }
      />
    );
  }

  const counts = countByType(rows.map((r) => r.key));
  const visible = queryFavorites(rows, query);
  const tabCount = query.tab === ALL ? counts.all : counts[query.tab];
  const courseOptions = [
    { value: ALL, label: shared.allCourses },
    ...favoriteCourses(rows).map((c) => ({ value: c.code, label: c.name, latin: true })),
  ];
  const folderOptions = [
    { value: ALL, label: t.allFolders },
    ...state.folders.map((f) => ({ value: f.id, label: f.name })),
  ];
  const sortOptions = COLLECTION_SORTS.map((s) => ({ value: s, label: t.sort[s] }));
  const favoriteFolders = state.folders.filter((f) =>
    f.items.some((i) => rows.some((r) => r.key === i.key)),
  );
  const emptyTab = query.tab === ALL ? null : copy.empty[query.tab];

  return (
    <>
      <Tabs
        value={query.tab}
        counts={counts}
        copy={shared}
        onChange={(tab) => setQuery({ ...query, tab })}
      />
      <div
        role="search"
        aria-label={t.label}
        className="flex flex-col gap-[12px] xl:flex-row xl:items-center"
      >
        <label
          className={`min-w-0 flex-1 focus-within:outline-2 focus-within:outline-accent-electric-sky ${FIELD}`}
        >
          <Icon name="search" size={18} />
          <span className="sr-only">{t.search}</span>
          <input
            type="search"
            value={query.search}
            onChange={(e) => setQuery({ ...query, search: e.target.value })}
            placeholder={t.search}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
            data-favorites-search=""
          />
        </label>
        <div className="grid grid-cols-1 gap-[12px] min-[30rem]:grid-cols-3 xl:flex">
          <FilterDropdown
            fieldLabel={shared.courseLabel}
            value={query.course}
            options={courseOptions}
            onValueChange={(course) => setQuery({ ...query, course })}
            className="w-full xl:w-[190px]"
          />
          <FilterDropdown
            fieldLabel={t.folderLabel}
            value={query.folder}
            options={folderOptions}
            onValueChange={(folder) => setQuery({ ...query, folder })}
            className="w-full xl:w-[170px]"
          />
          <FilterDropdown
            fieldLabel={shared.sortLabel}
            value={query.sort}
            options={sortOptions}
            onValueChange={(sort) =>
              setQuery({ ...query, sort: COLLECTION_SORTS.find((s) => s === sort) ?? "newest" })
            }
            className="w-full xl:w-[170px]"
          />
        </div>
        <ViewSwitcher
          view={view}
          onViewChange={setView}
          label={shared.viewLabel}
          gridLabel={shared.viewGrid}
          listLabel={shared.viewList}
          itemAttribute="data-favorites-view"
          className="self-end xl:self-auto"
        />
      </div>

      {tabCount === 0 && emptyTab ? (
        <EmptyState
          icon="star"
          title={emptyTab.title}
          description={emptyTab.body}
          actions={
            <Link
              href={links[EMPTY_LINK[query.tab]] ?? links.lectures}
              className={`inline-flex h-[44px] items-center rounded-md border border-accent-electric-sky/30 px-lg text-dashboard-button text-accent-electric-sky ${COLLECTION_FOCUS}`}
            >
              {emptyTab.action}
            </Link>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="search"
          title={shared.noResultsTitle}
          description={shared.noResultsBody}
          actions={
            <Button
              variant="secondary"
              onClick={() => setQuery({ ...DEFAULT_FAVORITES_QUERY, tab: query.tab })}
            >
              {shared.clearFilters}
            </Button>
          }
        />
      ) : (
        <ul
          aria-label={copy.card.list}
          className={
            view === "list"
              ? "flex flex-col gap-[12px]"
              : "grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3"
          }
          data-favorites-list={view}
        >
          {visible.map((row) => (
            <CollectionCard
              key={row.key}
              item={row.item}
              copy={shared}
              layout={view}
              dateLabel={fillTemplate(copy.card.savedOn, { date: date(row.saved) })}
              openLabel={copy.card.open[row.item.type]}
              controls={
                <Controls
                  row={row}
                  copy={copy}
                  onRemove={() => remove(row)}
                  onDetails={() => setDetails(row)}
                  onMove={() => setMoving(row)}
                />
              }
            />
          ))}
        </ul>
      )}
      <p className="text-center text-dashboard-caption text-text-secondary" data-favorites-shown="">
        {fillTemplate(copy.shown, { shown: visible.length, total: rows.length })}
      </p>

      {favoriteFolders.length > 0 ? (
        <section aria-labelledby="favorite-folders" className="flex flex-col gap-[14px]">
          <div className="flex flex-col gap-[4px]">
            <h2 id="favorite-folders" className="text-dashboard-title-m text-text-primary">
              {copy.organization.title}
            </h2>
            <p className="text-dashboard-body text-text-secondary">{copy.organization.body}</p>
          </div>
          <p
            role="note"
            className="rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/6 px-[14px] py-[10px] text-dashboard-caption text-text-secondary"
          >
            {shared.demoNote}
          </p>
          <ul className="grid gap-[16px] rail:grid-cols-2 xl:grid-cols-4" data-favorite-folders="">
            {favoriteFolders.map((f) => (
              <li
                key={f.id}
                className="flex flex-col gap-[10px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[14px]"
              >
                <div className="flex items-center gap-[10px]">
                  <FolderGlyph color={f.color} />
                  <div className="flex min-w-0 flex-col">
                    <h3 className="truncate text-dashboard-body-medium text-text-primary">
                      <bdi>{f.name}</bdi>
                    </h3>
                    <span className="text-dashboard-caption text-text-secondary">
                      {countLabel(f.items.length, shared)}
                    </span>
                  </div>
                </div>
                <p className="text-dashboard-caption text-text-muted-readable">
                  {fillTemplate(copy.organization.updated, { date: date(f.updated) })}
                </p>
                {links.folder ? (
                  <Link
                    href={{ pathname: links.folder, query: { id: f.id } }}
                    className={`inline-flex h-[36px] items-center justify-center rounded-md border border-accent-electric-sky/30 text-dashboard-caption text-accent-electric-sky ${COLLECTION_FOCUS}`}
                    data-favorite-folder-open={f.id}
                  >
                    {copy.organization.open}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Dialog
        open={details !== null}
        onOpenChange={(o) => !o && setDetails(null)}
        title={copy.details.title}
        icon="file"
        width={440}
        closeLabel={shared.close}
        actions={
          details?.item.href ? (
            <Link
              href={details.item.href}
              className={`inline-flex h-[44px] items-center rounded-md bg-accent-electric-sky px-lg text-dashboard-button text-on-accent ${COLLECTION_FOCUS}`}
            >
              {copy.details.open}
            </Link>
          ) : (
            <Button variant="secondary" onClick={() => setDetails(null)}>
              {shared.close}
            </Button>
          )
        }
      >
        {details && !details.item.href && (
          <p className="text-dashboard-caption text-text-secondary" data-collection-open-hint="">
            {shared.openUnavailableHint}
          </p>
        )}
        {details ? (
          <dl className="flex flex-col gap-[12px] text-dashboard-body" data-favorite-details="">
            <div className="flex items-center gap-[8px]">
              <TypeBadge type={details.item.type} copy={shared} />
              <bdi dir="ltr" className="text-text-primary">
                {details.item.title}
              </bdi>
            </div>
            <div>
              <dt className="text-dashboard-caption text-text-secondary">{copy.details.course}</dt>
              <dd dir="ltr" className="text-start text-text-primary">
                {details.item.course ? courseLabel(details.item.course) : shared.meta.noCourse}
              </dd>
            </div>
            {details.item.lectureTitle ? (
              <div>
                <dt className="text-dashboard-caption text-text-secondary">
                  {copy.details.source}
                </dt>
                <dd dir="ltr" className="text-start text-text-primary">
                  {details.item.lectureTitle}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-dashboard-caption text-text-secondary">{copy.details.saved}</dt>
              <dd className="text-text-primary">{date(details.saved)}</dd>
            </div>
            <div>
              <dt className="text-dashboard-caption text-text-secondary">{copy.details.folders}</dt>
              <dd className="text-text-primary">
                {details.folderIds.length === 0
                  ? copy.details.noFolders
                  : state.folders
                      .filter((f) => details.folderIds.includes(f.id))
                      .map((f) => f.name)
                      .join("، ")}
              </dd>
            </div>
          </dl>
        ) : null}
      </Dialog>

      <FolderPickerDialog
        open={moving !== null}
        onOpenChange={(o) => !o && setMoving(null)}
        title={copy.move.title}
        body={copy.move.body}
        submitLabel={copy.move.submit}
        folders={state.folders}
        blocked={Object.fromEntries(
          (moving?.folderIds ?? []).map((id) => [id, copy.move.already] as const),
        )}
        copy={shared}
        onSubmit={(folderId) => {
          if (!moving) return;
          const key = moving.item.key;
          collectionsDemoStore.update((s) => addToFolder(s, folderId, [key]));
          const name = state.folders.find((f) => f.id === folderId)?.name ?? "";
          toast.show({
            kind: "success",
            message: fillTemplate(copy.toast.moved, { folder: name }),
          });
        }}
      />
    </>
  );
}

export function FavoritesPage({
  state,
  copy,
  shared,
  locale,
  links,
}: {
  state: FavoritesState;
  copy: FavoritesCopy;
  shared: CollectionsCopy;
  locale: string;
  links: FavoritesLinks;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-favorites-page={state.kind}>
      <header className="flex flex-col gap-[6px]">
        <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
        <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
      </header>
      {state.kind === "unavailable" ? (
        <Card padding="md">
          <ErrorCard layout="section" title={copy.states.unavailable} headingLevel={2} />
        </Card>
      ) : state.kind === "error" ? (
        <ErrorCard title={copy.states.errorTitle} description={copy.states.errorBody} />
      ) : state.kind === "loading" ? (
        <SkeletonRegion label={copy.states.loading}>
          <div className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-[12px]">
                <Skeleton height={44} />
                <SkeletonText lines={3} />
                <Skeleton height={40} />
              </div>
            ))}
          </div>
        </SkeletonRegion>
      ) : (
        <Demo catalog={state.catalog} copy={copy} shared={shared} locale={locale} links={links} />
      )}
    </div>
  );
}
