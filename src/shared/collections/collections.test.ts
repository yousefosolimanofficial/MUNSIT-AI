import { describe, expect, it } from "vitest";

import {
  addToFolder,
  collectionKey,
  countByType,
  createFolder,
  deleteFolder,
  foldersContaining,
  isFavorite,
  moveBetweenFolders,
  parseCollectionKey,
  removeFromFolder,
  setFavorite,
  updateFolder,
  validateFolderName,
} from "./collections";
import { COLLECTIONS_SEED } from "./collections.fixture";

/* Batch 05: favourites and folders hold references — never copies, never deletions of originals. */

const D = "2026-12-11";

describe("collections model", () => {
  it("seed matches the Figma counts (18 favourites; folders 7 / 5 / 4 / 2)", () => {
    expect(countByType(COLLECTIONS_SEED.favorites.map((f) => f.key))).toEqual({
      all: 18,
      lecture: 5,
      summary: 4,
      questions: 3,
      note: 6,
    });
    expect(COLLECTIONS_SEED.folders.map((f) => f.items.length)).toEqual([7, 5, 4, 2]);
  });

  it("keys round-trip", () => {
    expect(parseCollectionKey(collectionKey("questions", "qs-bst"))).toEqual({
      type: "questions",
      id: "qs-bst",
    });
    expect(parseCollectionKey("bogus")).toBeNull();
  });

  it("favourites toggle without duplicates", () => {
    const off = setFavorite(COLLECTIONS_SEED, "lecture:fx-03", false, D);
    expect(isFavorite(off, "lecture:fx-03")).toBe(false);
    // Removing from favourites never touches folder membership.
    expect(foldersContaining(off, "lecture:fx-03").map((f) => f.id)).toEqual([
      "final-review",
      "data-structures",
    ]);
    const on = setFavorite(setFavorite(off, "lecture:fx-03", true, D), "lecture:fx-03", true, D);
    expect(on.favorites.filter((f) => f.key === "lecture:fx-03")).toHaveLength(1);
  });

  it("validates folder names (empty, duplicate, own name allowed on rename)", () => {
    expect(validateFolderName("  ", COLLECTIONS_SEED.folders)).toBe("required");
    expect(validateFolderName("data structures", COLLECTIONS_SEED.folders)).toBe("duplicate");
    expect(
      validateFolderName("Data Structures", COLLECTIONS_SEED.folders, "data-structures"),
    ).toBeNull();
  });

  it("add skips duplicates; remove and move change membership only", () => {
    let s = addToFolder(COLLECTIONS_SEED, "key-notes", ["note:nx-1", "note:nx-6"], D);
    expect(s.folders.find((f) => f.id === "key-notes")?.items.map((i) => i.key)).toEqual([
      "note:nx-6",
      "note:nx-1",
      "note:nx-3",
    ]);
    s = moveBetweenFolders(s, "key-notes", "midterm-review", ["note:nx-6"], D);
    expect(foldersContaining(s, "note:nx-6").map((f) => f.id)).toEqual(["midterm-review"]);
    s = removeFromFolder(s, "midterm-review", ["note:nx-6"], D);
    expect(foldersContaining(s, "note:nx-6")).toEqual([]);
    expect(isFavorite(s, "note:nx-6")).toBe(true);
  });

  it("deleting a folder keeps its items in favourites and other folders", () => {
    const s = deleteFolder(COLLECTIONS_SEED, "final-review");
    expect(s.folders.map((f) => f.id)).not.toContain("final-review");
    expect(s.favorites).toEqual(COLLECTIONS_SEED.favorites);
    expect(foldersContaining(s, "lecture:fx-03").map((f) => f.id)).toEqual(["data-structures"]);
  });

  it("creates and updates folders", () => {
    let s = createFolder(
      COLLECTIONS_SEED,
      { id: "x", name: " New ", description: "", color: "info" },
      D,
    );
    expect(s.folders[0]).toMatchObject({ id: "x", name: "New", items: [], updated: D });
    s = updateFolder(s, "x", { name: "Renamed", color: "success" }, D);
    expect(s.folders[0]).toMatchObject({ name: "Renamed", color: "success" });
  });
});
