import { ROUTES } from "@/i18n/routes";

import type { CollectionItem } from "./collections";

/* TEST FIXTURE: a small catalog covering every key in COLLECTIONS_SEED (Batch 05 unit tests). */
const item = (key: CollectionItem["key"], title: string): CollectionItem => {
  const [type, id] = key.split(":") as [CollectionItem["type"], string];
  return {
    key,
    type,
    title,
    course: { code: "CS201", name: "Data Structures" },
    lectureTitle: null,
    description: "",
    meta:
      type === "lecture"
        ? { kind: "lecture", durationSeconds: 2538, ready: true }
        : type === "summary"
          ? { kind: "summary", summaryType: "detailed" }
          : type === "questions"
            ? { kind: "questions", count: 15, difficulty: "medium" }
            : { kind: "note", startSeconds: null, linked: false },
    href: { pathname: ROUTES["dev.noteEditorFixture"], query: { id } },
  };
};

export const TEST_CATALOG: CollectionItem[] = [
  item("lecture:fx-03", "Lecture 4: Binary Search Trees"),
  item("lecture:fx-05", "Lecture 5: AVL Trees"),
  item("lecture:fx-02", "Lecture 3: Inheritance"),
  item("lecture:fx-06", "Lecture 1: Intro to AI"),
  item("lecture:fx-01", "Lecture 2: Derivatives"),
  item("summary:sx-1", "Binary Search Trees — Summary"),
  item("summary:sx-2", "Inheritance — Key Concepts"),
  item("summary:sx-3", "Introduction to Artificial Intelligence"),
  item("summary:sx-4", "Derivatives — Core Rules"),
  item("questions:qs-bst", "Binary Search Trees — Practice Quiz"),
  item("questions:qs-oop", "OOP Fundamentals"),
  item("questions:qs-derivatives", "Derivatives — Final Review"),
  ...["nx-1", "nx-2", "nx-3", "nx-4", "nx-5", "nx-6"].map((id) => item(`note:${id}`, `Note ${id}`)),
];
