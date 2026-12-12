import { describe, expect, it } from "vitest";

import { COLLECTIONS_SEED } from "@/shared/collections/collections.fixture";

import { buildCollectionsCatalog, SEED_SOURCES } from "./catalog";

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

  it("links every item to its module's dev route, except lectures without a details page", () => {
    const unlinked = catalog.filter((i) => i.href === null).map((i) => i.key);
    expect(unlinked.every((k) => k.startsWith("lecture:") && k !== "lecture:fx-03")).toBe(true);
    expect(catalog.find((i) => i.key === "lecture:fx-03")?.href).toBe(
      "/dev/fixtures/lecture-details",
    );
  });

  it("never invents a course code", () => {
    const codes = catalog.flatMap((i) => (i.course?.code ? [i.course.code] : []));
    expect(codes.every((c) => /^[A-Z]+\d+$/.test(c))).toBe(true);
    expect(codes.some((c) => c.startsWith("FX"))).toBe(false);
  });

  it("follows the given sources: new, renamed and deleted items (FC-01)", () => {
    const [first, ...rest] = SEED_SOURCES.notes;
    if (!first) throw new Error("seed");
    const live = buildCollectionsCatalog({
      ...SEED_SOURCES,
      notes: [
        { ...first, title: "Renamed" },
        { ...first, id: "local-1", title: "New" },
      ],
      summaries: SEED_SOURCES.summaries.filter((s) => s.id !== "sx-3"),
    });
    expect(rest.length).toBeGreaterThan(0);
    expect(live.find((i) => i.key === `note:${first.id}`)?.title).toBe("Renamed");
    expect(live.find((i) => i.key === "note:local-1")?.title).toBe("New");
    expect(live.some((i) => i.key === `note:${rest[0]?.id}`)).toBe(false);
    expect(live.some((i) => i.key === "summary:sx-3")).toBe(false);
  });
});
