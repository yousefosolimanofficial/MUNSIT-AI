"use client";

import { useState } from "react";

import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import {
  COLLECTION_FOCUS,
  TYPE_ICON,
  countLabel,
  type CollectionsCopy,
} from "@/shared/collections/CollectionCard";
import {
  COLLECTION_TYPES,
  createFolder,
  deleteFolder,
  fillTemplate,
  formatCollectionDate,
  updateFolder,
  type CollectionFolder,
  type CollectionItem,
} from "@/shared/collections/collections";
import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";
import { FolderGlyph } from "@/shared/collections/FolderPickerDialog";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { FilterDropdown } from "@/shared/patterns/FilterDropdown";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/shared/patterns/Skeleton";
import { useToast } from "@/shared/patterns/Toast";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";

import {
  FOLDER_SORTS,
  folderStats,
  queryFolders,
  summarizeFolders,
  type FolderSort,
  type FolderSummary,
} from "../model/folders";
import { FolderDialog, type FolderDialogMode, type FoldersCopy } from "./FolderDialogs";

/*
 * My Folders library (Phase 19, Batch 05; Figma Desktop `2450:4336`, Tablet `2450:5284`, Mobile
 * `2450:6163`, Folder Management `2454:5877`, menus `2454:6729` / `2454:9042`, sort `2454:6910`,
 * Empty Library `2519:10837`, states `2454:14043`).
 * - Overview (folders, organised items, last updated folder) and per-folder type counts are derived
 *   from the shared demo collections state — nothing is hard-coded.
 * - Demo: create (validation: empty, duplicate), rename, change colour, delete (folder only).
 * - Production: honest unavailable state.
 */

type FolderPath = (typeof ROUTES)["dev.folderFixture"];

export type FoldersState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | { readonly kind: "demo"; readonly catalog: readonly CollectionItem[] };

const FIELD =
  "flex h-[44px] items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px]";
const SMALL = `inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary ${COLLECTION_FOCUS}`;
const UNAVAILABLE_PRIMARY = "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!";

function StatCard({ value, label }: { value: string | number; label: string }) {
  return (
    <li className="flex min-w-0 flex-1 flex-col gap-[4px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 px-[16px] py-[14px]">
      <span className="truncate text-dashboard-title-m text-text-primary">
        <bdi>{value}</bdi>
      </span>
      <span className="text-dashboard-caption text-text-secondary">{label}</span>
    </li>
  );
}

function FolderCard({
  summary,
  copy,
  shared,
  locale,
  folderPath,
  onAction,
}: {
  summary: FolderSummary;
  copy: FoldersCopy;
  shared: CollectionsCopy;
  locale: string;
  folderPath: FolderPath;
  onAction: (mode: FolderDialogMode) => void;
}) {
  const { folder, counts } = summary;
  return (
    <li
      className="flex flex-col gap-[12px] rounded-lg border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[16px]"
      data-folder-card={folder.id}
    >
      <div className="flex items-start justify-between gap-[8px]">
        <FolderGlyph color={folder.color} size={48} />
        <Menu
          label={copy.card.more}
          align="end"
          trigger={(props) => (
            <button
              {...props}
              type="button"
              aria-label={`${copy.card.more}: ${folder.name}`}
              className={SMALL}
              data-folder-more={folder.id}
            >
              <Icon name="more" size={18} />
            </button>
          )}
        >
          <MenuItem icon="file" onSelect={() => onAction({ kind: "rename", folder })}>
            {copy.menu.rename}
          </MenuItem>
          <MenuItem icon="sparkles" onSelect={() => onAction({ kind: "color", folder })}>
            {copy.menu.color}
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon="x" tone="danger" onSelect={() => onAction({ kind: "delete", folder })}>
            {copy.menu.delete}
          </MenuItem>
        </Menu>
      </div>
      <div className="flex flex-col gap-[4px]">
        <h2 className="text-dashboard-stat-small text-text-primary">
          <bdi>{folder.name}</bdi>
        </h2>
        {folder.description ? (
          <p className="line-clamp-2 text-dashboard-body text-text-secondary">
            {folder.description}
          </p>
        ) : null}
      </div>
      <ul className="flex flex-wrap gap-[8px]" aria-label={shared.tabs.label}>
        {COLLECTION_TYPES.map((t) => (
          <li
            key={t}
            className="inline-flex items-center gap-[4px] rounded-sm border border-accent-electric-sky/14 bg-text-primary/4 px-[8px] py-[2px] text-dashboard-caption text-text-secondary"
            data-folder-count={`${folder.id}:${t}`}
          >
            <Icon name={TYPE_ICON[t]} size={12} />
            <span className="sr-only">{shared.tabs[t]}</span>
            {counts[t]}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-[8px]">
        <span className="text-dashboard-caption text-text-muted-readable">
          {fillTemplate(copy.card.updated, { date: formatCollectionDate(folder.updated, locale) })}
        </span>
        <span
          className="rounded-sm border border-accent-electric-sky/26 bg-accent-electric-sky/10 px-[8px] py-[2px] text-dashboard-caption text-accent-electric-sky"
          data-folder-total={folder.id}
        >
          {countLabel(counts.all, shared)}
        </span>
      </div>
      <Link
        href={{ pathname: folderPath, query: { id: folder.id } }}
        className={`mt-auto inline-flex h-[40px] items-center justify-center rounded-md border border-accent-electric-sky/30 bg-accent-electric-sky/6 text-dashboard-button text-accent-electric-sky ${COLLECTION_FOCUS}`}
        data-folder-open={folder.id}
      >
        {copy.card.open}
      </Link>
    </li>
  );
}

export function useFolderActions(copy: FoldersCopy) {
  const toast = useToast();
  return {
    create: (input: { name: string; description: string; color: CollectionFolder["color"] }) => {
      const id = `local-${Date.now().toString(36)}`;
      collectionsDemoStore.update((s) => createFolder(s, { id, ...input }));
      toast.show({ kind: "success", message: copy.toast.created });
      return id;
    },
    rename: (folder: CollectionFolder, name: string) => {
      collectionsDemoStore.update((s) => updateFolder(s, folder.id, { name }));
      toast.show({ kind: "success", message: copy.toast.renamed });
    },
    color: (folder: CollectionFolder, color: CollectionFolder["color"]) => {
      collectionsDemoStore.update((s) => updateFolder(s, folder.id, { color }));
      toast.show({ kind: "success", message: copy.toast.recolored });
    },
    remove: (folder: CollectionFolder) => {
      collectionsDemoStore.update((s) => deleteFolder(s, folder.id));
      toast.show({ kind: "success", message: copy.toast.deleted });
    },
  };
}

function Demo({
  catalog,
  copy,
  shared,
  locale,
  folderPath,
}: {
  catalog: readonly CollectionItem[];
  copy: FoldersCopy;
  shared: CollectionsCopy;
  locale: string;
  folderPath: FolderPath;
}) {
  const state = useDemoCollections(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<FolderSort>("updatedNewest");
  const [dialog, setDialog] = useState<FolderDialogMode | null>(null);
  const actions = useFolderActions(copy);
  const summaries = summarizeFolders(state.folders, catalog);
  const stats = folderStats(summaries);
  const visible = queryFolders(summaries, search, sort);
  const t = copy.toolbar;

  return (
    <>
      <div className="flex justify-end">
        <Button
          onClick={() => setDialog({ kind: "create" })}
          aria-haspopup="dialog"
          className="w-full rail:w-auto"
          data-folder-create=""
        >
          {copy.create}
        </Button>
      </div>
      {summaries.length === 0 ? (
        <EmptyState
          icon="folder"
          title={copy.empty.noFolders.title}
          description={copy.empty.noFolders.body}
          actions={
            <Button onClick={() => setDialog({ kind: "create" })}>
              {copy.empty.noFolders.action}
            </Button>
          }
        />
      ) : (
        <>
          <ul
            aria-label={copy.stats.label}
            className="grid gap-[12px] rail:grid-cols-3 rail:gap-[20px]"
          >
            <StatCard value={stats.total} label={copy.stats.total} />
            <StatCard value={stats.items} label={copy.stats.items} />
            <StatCard value={stats.latest?.name ?? "—"} label={copy.stats.latest} />
          </ul>
          <div
            role="search"
            aria-label={t.label}
            className="flex flex-col gap-[12px] rail:flex-row rail:items-center"
          >
            <label
              className={`min-w-0 flex-1 focus-within:outline-2 focus-within:outline-accent-electric-sky ${FIELD}`}
            >
              <Icon name="search" size={18} />
              <span className="sr-only">{t.search}</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.search}
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
                data-folders-search=""
              />
            </label>
            <FilterDropdown
              fieldLabel={shared.sortLabel}
              value={sort}
              options={FOLDER_SORTS.map((s) => ({ value: s, label: t.sort[s] }))}
              onValueChange={(v) => setSort(FOLDER_SORTS.find((s) => s === v) ?? "updatedNewest")}
              className="w-full rail:w-[200px]"
            />
          </div>
          {visible.length === 0 ? (
            <EmptyState
              icon="search"
              title={shared.noResultsTitle}
              description={shared.noResultsBody}
              actions={
                <Button variant="secondary" onClick={() => setSearch("")}>
                  {shared.clearFilters}
                </Button>
              }
            />
          ) : (
            <ul
              aria-label={copy.card.list}
              className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3"
              data-folders-list=""
            >
              {visible.map((s) => (
                <FolderCard
                  key={s.folder.id}
                  summary={s}
                  copy={copy}
                  shared={shared}
                  locale={locale}
                  folderPath={folderPath}
                  onAction={setDialog}
                />
              ))}
            </ul>
          )}
          <p
            className="text-center text-dashboard-caption text-text-secondary"
            data-folders-shown=""
          >
            {fillTemplate(copy.shown, { shown: visible.length, total: summaries.length })}
          </p>
        </>
      )}
      <FolderDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        folders={state.folders}
        copy={copy}
        shared={shared}
        onCreate={(input) => void actions.create(input)}
        onRename={actions.rename}
        onColor={actions.color}
        onDelete={actions.remove}
      />
    </>
  );
}

export function FoldersLibrary({
  state,
  copy,
  shared,
  locale,
  folderPath,
}: {
  state: FoldersState;
  copy: FoldersCopy;
  shared: CollectionsCopy;
  locale: string;
  /** Dev folder details route (demo only). */
  folderPath?: FolderPath;
}) {
  return (
    <div className="flex flex-col gap-[24px]" data-folders-page={state.kind}>
      <header className="flex flex-col gap-[6px]">
        <h1 className="text-dashboard-title-l text-text-primary">{copy.title}</h1>
        <p className="text-dashboard-body text-text-secondary">{copy.subtitle}</p>
      </header>
      {state.kind === "demo" && folderPath ? (
        <Demo
          catalog={state.catalog}
          copy={copy}
          shared={shared}
          locale={locale}
          folderPath={folderPath}
        />
      ) : state.kind === "error" ? (
        <ErrorCard title={copy.states.errorTitle} description={copy.states.errorBody} />
      ) : state.kind === "loading" ? (
        <SkeletonRegion label={copy.states.loading}>
          <div className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-[12px]">
                <Skeleton height={48} />
                <SkeletonText lines={3} />
                <Skeleton height={40} />
              </div>
            ))}
          </div>
        </SkeletonRegion>
      ) : (
        <>
          <Button
            aria-disabled
            aria-description={shared.unavailableAction}
            className={`w-full rail:w-auto rail:self-end ${UNAVAILABLE_PRIMARY}`}
          >
            {copy.create}
          </Button>
          <Card padding="md">
            <ErrorCard layout="section" title={copy.states.unavailable} headingLevel={2} />
          </Card>
        </>
      )}
    </div>
  );
}
