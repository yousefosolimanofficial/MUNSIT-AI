"use client";

import { useId, useState } from "react";

import { Link } from "@/i18n/navigation";
import type { ROUTES } from "@/i18n/routes";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import {
  COLLECTION_FOCUS,
  CollectionCard,
  TypeBadge,
  countLabel,
  type CollectionsCopy,
} from "@/shared/collections/CollectionCard";
import {
  courseKey,
  courseLabel,
  COLLECTION_TYPES,
  addToFolder,
  countByType,
  fillTemplate,
  formatCollectionDate,
  moveBetweenFolders,
  removeFromFolder,
  type CollectionItem,
  type CollectionKey,
  type CollectionType,
} from "@/shared/collections/collections";
import {
  collectionsDemoStore,
  useDemoCollections,
} from "@/shared/collections/collections-demo-store.fixture";
import { FolderGlyph, FolderPickerDialog } from "@/shared/collections/FolderPickerDialog";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { FilterDropdown } from "@/shared/patterns/FilterDropdown";
import { useToast } from "@/shared/patterns/Toast";
import { Button } from "@/shared/ui/Button";
import { CheckboxMark } from "@/shared/ui/Checkbox";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";

import {
  ALL,
  DEFAULT_FOLDER_ITEM_QUERY,
  FOLDER_ITEM_SORTS,
  folderRows,
  queryFolderItems,
  type FolderItemQuery,
  type FolderItemRow,
} from "../model/folders";
import { FolderDialog, type FolderDialogMode, type FoldersCopy } from "./FolderDialogs";
import { useFolderActions } from "./FoldersLibrary";

/*
 * Folder Details (Phase 19, Batch 05; Figma Desktop `2450:6969`, Tablet `2450:7681`, Mobile
 * `2450:8382`, Content Organization `2454:9261` (selection bar, undo toast), Add Content
 * `2454:6243` (states `2454:13163`), Move Content `2454:6455`, Item Actions `2606:11618`).
 * - Type tabs with counts, search, course filter, sort; select items for bulk remove / move.
 * - Remove (undo toast) and move change folder membership only; the originals stay untouched.
 * - Add Content lists every catalog item; items already in the folder are marked and skipped.
 */

type FoldersPath = (typeof ROUTES)["dev.foldersFixture"];

const FIELD =
  "flex h-[44px] items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px]";
const SMALL = `inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary ${COLLECTION_FOCUS}`;

function AddContentDialog({
  open,
  onOpenChange,
  catalog,
  existing,
  copy,
  shared,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  catalog: readonly CollectionItem[];
  existing: readonly string[];
  copy: FoldersCopy;
  shared: CollectionsCopy;
  onAdd: (keys: CollectionKey[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<CollectionKey[]>([]);
  const searchId = useId();
  const a = copy.addDialog;
  const close = (o: boolean) => {
    if (!o) {
      setSearch("");
      setPicked([]);
    }
    onOpenChange(o);
  };
  const s = search.trim().toLocaleLowerCase();
  const list = catalog.filter(
    (i) => s === "" || `${i.title} ${i.course?.name ?? ""}`.toLocaleLowerCase().includes(s),
  );
  const allAdded = catalog.every((i) => existing.includes(i.key));
  return (
    <Dialog
      open={open}
      onOpenChange={close}
      title={a.title}
      description={a.body}
      icon="folder"
      width={640}
      closeLabel={shared.close}
      actions={
        <>
          <span className="me-auto text-dashboard-caption text-text-secondary" aria-live="polite">
            {picked.length === 0 ? a.none : fillTemplate(a.selected, { count: picked.length })}
          </span>
          <Button variant="secondary" onClick={() => close(false)}>
            {shared.cancel}
          </Button>
          <Button
            aria-disabled={picked.length === 0}
            className={picked.length === 0 ? "cursor-not-allowed! opacity-45" : ""}
            data-folder-add-submit=""
            onClick={() => {
              if (picked.length === 0) return;
              onAdd(picked);
              close(false);
            }}
          >
            {a.submit}
          </Button>
        </>
      }
    >
      {allAdded ? (
        <EmptyState
          variant="compact"
          icon="check"
          title={a.allAddedTitle}
          description={a.allAddedBody}
          headingLevel={3}
        />
      ) : (
        <div className="flex flex-col gap-md" data-folder-add-dialog="">
          <label htmlFor={searchId} className={FIELD}>
            <Icon name="search" size={18} />
            <span className="sr-only">{a.search}</span>
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={a.search}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
            />
          </label>
          <ul className="flex max-h-[420px] flex-col gap-[8px] overflow-y-auto">
            {list.map((i) => {
              const added = existing.includes(i.key);
              const on = picked.includes(i.key);
              return (
                <li key={i.key}>
                  <label
                    className={`relative flex items-center gap-[12px] rounded-[12px] border px-[12px] py-[10px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-electric-sky ${added ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${on ? "border-accent-electric-sky/60 bg-accent-electric-sky/8" : "border-accent-electric-sky/12"}`}
                  >
                    <input
                      type="checkbox"
                      className="peer absolute inset-0 m-0 size-full cursor-[inherit] appearance-none rounded-[12px] opacity-0"
                      checked={added || on}
                      disabled={added}
                      onChange={() =>
                        setPicked((p) => (on ? p.filter((k) => k !== i.key) : [...p, i.key]))
                      }
                      data-folder-add-item={i.key}
                    />
                    <CheckboxMark focusRing={false} />
                    <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                      <bdi
                        dir="ltr"
                        className="truncate text-start text-dashboard-body-medium text-text-primary"
                      >
                        {i.title}
                      </bdi>
                      <span
                        dir="ltr"
                        className="truncate text-start text-dashboard-caption text-text-secondary"
                      >
                        {i.course ? courseLabel(i.course) : shared.meta.noCourse}
                      </span>
                    </span>
                    {added ? (
                      <span className="shrink-0 text-dashboard-caption text-accent-success-green">
                        {a.already}
                      </span>
                    ) : (
                      <TypeBadge type={i.type} copy={shared} />
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Dialog>
  );
}

export function FolderDetails({
  folderId,
  catalog,
  copy,
  shared,
  locale,
  foldersPath,
}: {
  folderId: string;
  catalog: readonly CollectionItem[];
  copy: FoldersCopy;
  shared: CollectionsCopy;
  locale: string;
  foldersPath: FoldersPath;
}) {
  const state = useDemoCollections(true);
  const folder = state.folders.find((f) => f.id === folderId);
  const [query, setQuery] = useState<FolderItemQuery>(DEFAULT_FOLDER_ITEM_QUERY);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<FolderDialogMode | null>(null);
  const [adding, setAdding] = useState(false);
  const [moving, setMoving] = useState<readonly CollectionKey[] | null>(null);
  const toast = useToast();
  const router = useGuardedRouter();
  const actions = useFolderActions(copy);
  const d = copy.details;

  if (!folder) {
    return (
      <div className="flex flex-col gap-[24px]" data-folder-page="not-found">
        <ErrorCard title={copy.states.notFoundTitle} description={copy.states.notFoundBody} />
        <Link
          href={foldersPath}
          className={`inline-flex h-[44px] items-center self-center rounded-md border border-accent-electric-sky/30 px-lg text-dashboard-button text-accent-electric-sky ${COLLECTION_FOCUS}`}
          data-folder-back=""
        >
          {copy.states.back}
        </Link>
      </div>
    );
  }

  const rows = folderRows(folder, catalog);
  const counts = countByType(rows.map((r) => r.key));
  const visible = queryFolderItems(rows, query);
  const courses = [
    ...new Map(
      rows.flatMap((r) =>
        r.item.course ? [[courseKey(r.item.course), r.item.course.name] as const] : [],
      ),
    ).entries(),
  ];
  const sel = selected.filter((k) => rows.some((r) => r.key === k)) as CollectionKey[];

  const remove = (keys: readonly CollectionKey[]) => {
    const prev = collectionsDemoStore.update((s) => removeFromFolder(s, folder.id, keys));
    setSelected([]);
    const before = prev.folders.find((f) => f.id === folder.id);
    toast.show({
      kind: "success",
      message: copy.toast.removed,
      action: {
        label: shared.undo,
        onAction: () => {
          if (!before) return;
          collectionsDemoStore.update((s) => ({
            ...s,
            folders: s.folders.map((f) =>
              f.id === folder.id
                ? { ...f, items: [...before.items.filter((i) => keys.includes(i.key)), ...f.items] }
                : f,
            ),
          }));
          toast.show({ kind: "success", message: copy.toast.restored });
        },
      },
    });
  };

  const tabs: (typeof ALL | CollectionType)[] = [ALL, ...COLLECTION_TYPES];
  const toggle = (key: string) =>
    setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const controls = (row: FolderItemRow) => (
    <div className="flex items-center gap-[8px]">
      <label
        className={`${SMALL} cursor-pointer has-checked:border-accent-electric-sky has-checked:bg-accent-electric-sky/14`}
      >
        <input
          type="checkbox"
          className="sr-only"
          checked={sel.includes(row.item.key)}
          onChange={() => toggle(row.key)}
          aria-label={`${d.select}: ${row.item.title}`}
          data-folder-select={row.key}
        />
        {sel.includes(row.item.key) ? (
          <Icon name="check" size={16} className="text-accent-electric-sky" />
        ) : null}
      </label>
      <Menu
        label={d.itemMenu.label}
        align="end"
        trigger={(props) => (
          <button
            {...props}
            type="button"
            aria-label={`${d.itemMenu.label}: ${row.item.title}`}
            className={SMALL}
            data-folder-item-more={row.key}
          >
            <Icon name="more" size={18} />
          </button>
        )}
      >
        {row.item.href ? (
          <MenuItem icon="arrowLeft" onSelect={() => row.item.href && router.push(row.item.href)}>
            {d.itemMenu.open}
          </MenuItem>
        ) : null}
        <MenuItem icon="folder" onSelect={() => setMoving([row.item.key])}>
          {d.itemMenu.move}
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon="x" tone="danger" onSelect={() => remove([row.item.key])}>
          {d.itemMenu.remove}
        </MenuItem>
      </Menu>
    </div>
  );

  return (
    <div className="flex flex-col gap-[24px]" data-folder-page="demo">
      <nav aria-label={d.breadcrumb} className="text-dashboard-caption">
        <ol className="flex items-center gap-[8px]">
          <li>
            <Link
              href={foldersPath}
              className={`text-accent-electric-sky ${COLLECTION_FOCUS}`}
              data-folder-breadcrumb=""
            >
              {d.breadcrumb}
            </Link>
          </li>
          <li aria-hidden className="text-text-secondary">
            /
          </li>
          <li aria-current="page" className="text-text-primary">
            <bdi>{folder.name}</bdi>
          </li>
        </ol>
      </nav>
      <header className="flex flex-col gap-[16px] xl:flex-row xl:items-start xl:justify-between">
        <div className="flex min-w-0 items-start gap-[14px]">
          <FolderGlyph color={folder.color} size={48} />
          <div className="flex min-w-0 flex-col gap-[6px]">
            <h1 className="text-dashboard-title-l text-text-primary">
              <bdi>{folder.name}</bdi>
            </h1>
            {folder.description ? (
              <p className="text-dashboard-body text-text-secondary">{folder.description}</p>
            ) : null}
            <span
              className="w-fit rounded-sm border border-accent-electric-sky/26 bg-accent-electric-sky/10 px-[8px] py-[2px] text-dashboard-caption text-accent-electric-sky"
              data-folder-count-total=""
            >
              {countLabel(counts.all, shared)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-[8px]">
          <Button onClick={() => setAdding(true)} aria-haspopup="dialog" data-folder-add="">
            {d.addContent}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setDialog({ kind: "rename", folder })}
            aria-haspopup="dialog"
            data-folder-edit=""
          >
            {d.edit}
          </Button>
          <Menu
            label={copy.card.more}
            align="end"
            trigger={(props) => (
              <button
                {...props}
                type="button"
                aria-label={copy.card.more}
                className={`${SMALL} size-[44px]!`}
              >
                <Icon name="more" size={18} />
              </button>
            )}
          >
            <MenuItem icon="sparkles" onSelect={() => setDialog({ kind: "color", folder })}>
              {copy.menu.color}
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon="x" tone="danger" onSelect={() => setDialog({ kind: "delete", folder })}>
              {copy.menu.delete}
            </MenuItem>
          </Menu>
        </div>
      </header>

      {rows.length === 0 ? (
        <EmptyState
          icon="folder"
          title={copy.empty.emptyFolder.title}
          description={copy.empty.emptyFolder.body}
          actions={<Button onClick={() => setAdding(true)}>{copy.empty.emptyFolder.action}</Button>}
        />
      ) : (
        <>
          <div
            role="group"
            aria-label={shared.tabs.label}
            className="flex gap-[8px] overflow-x-auto pb-[2px]"
          >
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={query.tab === t}
                onClick={() => setQuery({ ...query, tab: t })}
                data-collection-tab={t}
                className={`inline-flex h-[40px] shrink-0 items-center gap-[8px] rounded-[12px] border px-[14px] text-dashboard-body-medium ${COLLECTION_FOCUS} ${query.tab === t ? "border-accent-electric-sky/50 bg-accent-electric-sky/12 text-accent-electric-sky" : "border-accent-electric-sky/12 bg-text-primary/4 text-text-primary"}`}
              >
                {shared.tabs[t]}
                <span className="rounded-sm bg-text-primary/8 px-[6px] text-dashboard-caption">
                  {counts[t]}
                </span>
              </button>
            ))}
          </div>
          <div
            role="search"
            aria-label={d.search}
            className="flex flex-col gap-[12px] rail:flex-row rail:items-center"
          >
            <label
              className={`min-w-0 flex-1 focus-within:outline-2 focus-within:outline-accent-electric-sky ${FIELD}`}
            >
              <Icon name="search" size={18} />
              <span className="sr-only">{d.search}</span>
              <input
                type="search"
                value={query.search}
                onChange={(e) => setQuery({ ...query, search: e.target.value })}
                placeholder={d.search}
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-dashboard-body text-text-primary outline-none placeholder:text-text-secondary"
                data-folder-search=""
              />
            </label>
            <div className="grid grid-cols-1 gap-[12px] min-[30rem]:grid-cols-2 rail:flex">
              <FilterDropdown
                fieldLabel={shared.courseLabel}
                value={query.course}
                options={[
                  { value: ALL, label: shared.allCourses },
                  ...courses.map(([code, name]) => ({ value: code, label: name, latin: true })),
                ]}
                onValueChange={(course) => setQuery({ ...query, course })}
                className="w-full rail:w-[190px]"
              />
              <FilterDropdown
                fieldLabel={shared.sortLabel}
                value={query.sort}
                options={FOLDER_ITEM_SORTS.map((s) => ({ value: s, label: d.sort[s] }))}
                onValueChange={(v) =>
                  setQuery({ ...query, sort: FOLDER_ITEM_SORTS.find((s) => s === v) ?? "newest" })
                }
                className="w-full rail:w-[180px]"
              />
            </div>
          </div>
          {sel.length > 0 ? (
            <div
              role="region"
              aria-label={fillTemplate(d.selection.count, { count: sel.length })}
              className="flex flex-col gap-[10px] rounded-lg border border-accent-electric-sky/40 bg-accent-electric-sky/8 p-[12px] rail:flex-row rail:items-center rail:justify-between"
              data-folder-selection=""
            >
              <span className="text-dashboard-body-medium text-text-primary" aria-live="polite">
                {fillTemplate(d.selection.count, { count: sel.length })}
              </span>
              <div className="flex flex-wrap gap-[8px]">
                <Button
                  variant="secondary"
                  onClick={() => setMoving(sel)}
                  data-folder-move-selected=""
                >
                  {d.selection.move}
                </Button>
                <Button variant="danger" onClick={() => remove(sel)} data-folder-remove-selected="">
                  {d.selection.remove}
                </Button>
                <Button variant="secondary" onClick={() => setSelected([])}>
                  {d.selection.clear}
                </Button>
              </div>
            </div>
          ) : null}
          {visible.length === 0 ? (
            <EmptyState
              icon="search"
              title={shared.noResultsTitle}
              description={shared.noResultsBody}
              actions={
                <Button
                  variant="secondary"
                  onClick={() => setQuery({ ...DEFAULT_FOLDER_ITEM_QUERY, tab: query.tab })}
                >
                  {shared.clearFilters}
                </Button>
              }
            />
          ) : (
            <ul
              aria-label={folder.name}
              className="grid gap-[20px] rail:grid-cols-2 xl:grid-cols-3"
              data-folder-items=""
            >
              {visible.map((row) => (
                <CollectionCard
                  key={row.key}
                  item={row.item}
                  copy={shared}
                  layout="grid"
                  selected={sel.includes(row.item.key)}
                  dateLabel={fillTemplate(d.addedOn, {
                    date: formatCollectionDate(row.added, locale),
                  })}
                  openLabel={d.open[row.item.type]}
                  controls={controls(row)}
                />
              ))}
            </ul>
          )}
          <p className="text-center text-dashboard-caption text-text-secondary">
            {fillTemplate(d.shown, { shown: visible.length, total: rows.length })}
          </p>
        </>
      )}

      <AddContentDialog
        open={adding}
        onOpenChange={setAdding}
        catalog={catalog}
        existing={folder.items.map((i) => i.key)}
        copy={copy}
        shared={shared}
        onAdd={(keys) => {
          collectionsDemoStore.update((s) => addToFolder(s, folder.id, keys));
          toast.show({ kind: "success", message: copy.toast.added });
        }}
      />
      <FolderPickerDialog
        open={moving !== null}
        onOpenChange={(o) => !o && setMoving(null)}
        title={copy.moveDialog.title}
        body={copy.moveDialog.body}
        note={copy.moveDialog.note}
        submitLabel={copy.moveDialog.submit}
        folders={state.folders}
        blocked={{ [folder.id]: shared.folderPicker.current }}
        copy={shared}
        onSubmit={(to) => {
          if (!moving) return;
          collectionsDemoStore.update((s) => moveBetweenFolders(s, folder.id, to, moving));
          setSelected([]);
          toast.show({ kind: "success", message: copy.toast.moved });
        }}
      />
      <FolderDialog
        mode={dialog}
        onClose={() => setDialog(null)}
        folders={state.folders}
        copy={copy}
        shared={shared}
        onCreate={() => undefined}
        onRename={actions.rename}
        onColor={actions.color}
        onDelete={(f) => {
          actions.remove(f);
          router.push(foldersPath);
        }}
      />
    </div>
  );
}
