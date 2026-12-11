import type { CollectionKey, CollectionsState, FolderEntry } from "./collections";

/*
 * DEVELOPMENT FIXTURE ONLY (Batch 05): the seed for the favourites and folders demo, mirroring
 * Figma page 12 (18 favourites: 5 lectures, 4 summaries, 3 question sets, 6 notes) and page 13
 * (4 folders holding 7 / 5 / 4 / 2 items). Keys reference the existing module fixtures
 * (lectures `fx-*`, summaries `sx-*`, question sets `qs-*`, notes `nx-*`); nothing is duplicated.
 * Folder names are sample user data (shown as typed, in both locales).
 */

const fav = (key: CollectionKey, saved: string) => ({ key, saved });
const at = (key: CollectionKey, added: string): FolderEntry => ({ key, added });

export const COLLECTIONS_SEED: CollectionsState = {
  favorites: [
    fav("lecture:fx-03", "2026-10-26"),
    fav("summary:sx-1", "2026-10-26"),
    fav("questions:qs-bst", "2026-10-26"),
    fav("note:nx-1", "2026-10-26"),
    fav("lecture:fx-05", "2026-10-25"),
    fav("note:nx-2", "2026-10-25"),
    fav("summary:sx-2", "2026-10-24"),
    fav("note:nx-3", "2026-10-24"),
    fav("lecture:fx-02", "2026-10-23"),
    fav("summary:sx-4", "2026-10-23"),
    fav("note:nx-4", "2026-10-23"),
    fav("lecture:fx-06", "2026-10-22"),
    fav("summary:sx-3", "2026-10-22"),
    fav("note:nx-5", "2026-10-22"),
    fav("lecture:fx-01", "2026-10-21"),
    fav("note:nx-6", "2026-10-21"),
    fav("questions:qs-oop", "2026-10-20"),
    fav("questions:qs-derivatives", "2026-10-19"),
  ],
  folders: [
    {
      id: "final-review",
      name: "مراجعة الفاينل",
      description: "أهم المحاضرات والملخصات والأسئلة للمراجعة النهائية.",
      color: "sky",
      updated: "2026-10-26",
      items: [
        at("questions:qs-bst", "2026-10-26"),
        at("summary:sx-1", "2026-10-26"),
        at("lecture:fx-03", "2026-10-26"),
        at("note:nx-1", "2026-10-26"),
        at("lecture:fx-02", "2026-10-25"),
        at("note:nx-2", "2026-10-25"),
        at("summary:sx-4", "2026-10-24"),
      ],
    },
    {
      id: "data-structures",
      name: "Data Structures",
      description: "كل المحتوى المهم لمادة هياكل البيانات.",
      color: "cobalt",
      updated: "2026-10-24",
      items: [
        at("lecture:fx-03", "2026-10-24"),
        at("lecture:fx-05", "2026-10-23"),
        at("summary:sx-1", "2026-10-23"),
        at("questions:qs-bst", "2026-10-22"),
        at("note:nx-1", "2026-10-21"),
      ],
    },
    {
      id: "midterm-review",
      name: "مراجعة الميدتيرم",
      description: "ملخصات وأسئلة للمراجعة قبل امتحان الميدتيرم.",
      color: "info",
      updated: "2026-10-20",
      items: [
        at("summary:sx-2", "2026-10-20"),
        at("summary:sx-4", "2026-10-19"),
        at("questions:qs-oop", "2026-10-19"),
        at("questions:qs-derivatives", "2026-10-18"),
      ],
    },
    {
      id: "key-notes",
      name: "ملاحظات مهمة",
      description: "ملاحظات وتعريفات محتاج أرجعلها بسرعة.",
      color: "success",
      updated: "2026-10-18",
      items: [at("note:nx-1", "2026-10-18"), at("note:nx-3", "2026-10-17")],
    },
  ],
};
