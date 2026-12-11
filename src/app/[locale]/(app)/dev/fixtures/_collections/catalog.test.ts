import { describe, expect, it } from "vitest";

import { COLLECTIONS_SEED } from "@/shared/collections/collections.fixture";

import { buildCollectionsCatalog } from "./catalog";

/* Batch 05: the shared seed only references items that exist in the module fixtures. */

describe("collections catalog", () => {
  const catalog = buildCollectionsCatalog();
  const keys = new Set(catalog.map((i) => i.key));

  it("has unique keys", () => {
    expect(keys.size).toBe(catalog.length);
  });

  it("covers every seeded favourite and folder item", () => {
    const seeded = [
      ...COLLECTIONS_SEED.favorites.map((f) => f.key),
      ...COLLECTIONS_SEED.folders.flatMap((f) => f.items.map((i) => i.key)),
    ];
    expect(seeded.filter((k) => !keys.has(k))).toEqual([]);
  });

  it("links every item to its module's dev route", () => {
    expect(catalog.every((i) => i.href !== null)).toBe(true);
  });
});
