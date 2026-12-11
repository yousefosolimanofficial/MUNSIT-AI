// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import arCopy from "@/i18n/messages/ar/flashcards.json";
import enCopy from "@/i18n/messages/en/flashcards.json";

import { CreateDeckForm, DeckDetailsContent } from "./components/FlashcardScreens";
import { FlashcardsPage } from "./components/FlashcardsPage";
import { StudySession } from "./components/StudySession";
import {
  CREATE_SOURCES_FIXTURE,
  DECKS_FIXTURE,
  deckProgressFixture,
} from "./model/flashcards.fixture";
import {
  DEFAULT_DECK_QUERY,
  deckStatus,
  deriveLibraryStats,
  queryDecks,
  resolveFlashcards,
  summarizeDeck,
  UNAVAILABLE_FLASHCARDS_SOURCE,
  type Deck,
} from "./model/library";

/* Phase 17 (Batch 02): AI Flashcards. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const TODAY = "2026-12-11";
const PROGRESS = deckProgressFixture(TODAY);
afterEach(cleanup);
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

function deck(id: string): Deck {
  const d = DECKS_FIXTURE.find((x) => x.id === id);
  if (!d) throw new Error("fixture missing");
  return d;
}

describe("flashcards model", () => {
  it("copy is verbatim and locales match", () => {
    expect(arCopy.title).toBe("البطاقات التعليمية");
    expect(arCopy.empty.title).toBe("لسه معندكش بطاقات تعليمية");
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
  });

  it("production source is unavailable", async () => {
    expect(await resolveFlashcards(UNAVAILABLE_FLASHCARDS_SOURCE)).toEqual({ kind: "unavailable" });
  });

  it("derives deck statuses from ratings", () => {
    const status = (id: string) => deckStatus(summarizeDeck(deck(id), PROGRESS[id]));
    expect(status("dk-bst")).toBe("inReview");
    expect(status("dk-bigo")).toBe("needsReview");
    expect(status("dk-sorting")).toBe("new");
    expect(status("dk-inheritance")).toBe("mastered");
    expect(summarizeDeck(deck("dk-bst"), PROGRESS["dk-bst"])).toMatchObject({
      total: 8,
      reviewed: 5,
      due: 5,
      lastReviewed: TODAY,
    });
  });

  it("computes library stats from ratings only", () => {
    const stats = deriveLibraryStats(DECKS_FIXTURE, PROGRESS, TODAY);
    expect(stats).toEqual({ cards: 25, decks: 4, recall: 69, reviewedToday: 5, target: 25 });
    expect(deriveLibraryStats(DECKS_FIXTURE, {}, TODAY).recall).toBeNull();
  });

  it("searches and filters by subject", () => {
    const ids = (patch: Partial<typeof DEFAULT_DECK_QUERY>) =>
      queryDecks(DECKS_FIXTURE, { ...DEFAULT_DECK_QUERY, ...patch }, PROGRESS).map((d) => d.id);
    expect(ids({ subject: "الخوارزميات" }).sort()).toEqual(["dk-bigo", "dk-sorting"]);
    expect(ids({ search: "dijkstra" })).toEqual([]);
    expect(ids({ search: "merge sort" })).toEqual(["dk-sorting"]);
    expect(ids({ sort: "progress" })[0]).toBe("dk-inheritance");
  });
});

describe("flashcards screens", () => {
  it("production page shows the unavailable notice", async () => {
    const { container } = render(
      <FlashcardsPage state={{ kind: "unavailable" }} copy={arCopy} today={TODAY} />,
    );
    expect(screen.getByText(arCopy.states.unavailable)).toBeTruthy();
    expect(container.querySelector("[data-fc-deck]")).toBeNull();
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });

  it("study session flips, rates and completes", () => {
    const onRate = vi.fn();
    const d = deck("dk-inheritance");
    const { container } = render(
      <StudySession
        deck={d}
        queue={["ip-1", "ip-2"]}
        copy={arCopy}
        onRate={onRate}
        onExit={vi.fn()}
        onRestart={vi.fn()}
      />,
    );
    expect(container.querySelector("[data-fc-rating]")).toBeNull();
    fireEvent.click(container.querySelector('[data-fc-face="front"]') as HTMLElement);
    fireEvent.click(container.querySelector('[data-fc-rate="know"]') as HTMLElement);
    expect(onRate).toHaveBeenCalledWith("ip-1", "know");
    expect(container.querySelector("[data-fc-position]")?.textContent).toContain("2 / 2");
    fireEvent.keyDown(window, { key: " " });
    fireEvent.keyDown(window, { key: "1" });
    expect(onRate).toHaveBeenLastCalledWith("ip-2", "forgot");
    expect(container.querySelector("[data-fc-complete]")).toBeTruthy();
    expect(container.querySelector("[data-fc-recall]")?.textContent).toBe("50%");
  });

  it("deck details expands the preview list", () => {
    const { container } = render(
      <DeckDetailsContent
        deck={deck("dk-bst")}
        progress={PROGRESS["dk-bst"]}
        copy={arCopy}
        onBack={vi.fn()}
        onStudy={vi.fn()}
        onLecture={null}
      />,
    );
    expect(container.querySelectorAll("[data-fc-preview]")).toHaveLength(3);
    fireEvent.click(container.querySelector("[data-fc-show-all]") as HTMLElement);
    expect(container.querySelectorAll("[data-fc-preview]")).toHaveLength(8);
  });

  it("create form validates the title and never creates cards", () => {
    const { container } = render(
      <CreateDeckForm
        sources={CREATE_SOURCES_FIXTURE}
        copy={arCopy}
        previewState="default"
        enabled
        onBack={vi.fn()}
        onOpenSample={vi.fn()}
      />,
    );
    const title = container.querySelector("[data-fc-title]") as HTMLInputElement;
    expect(title.value).toBe("Binary Search Trees");
    fireEvent.change(title, { target: { value: " " } });
    fireEvent.blur(title);
    expect(screen.getByText(arCopy.createPage.titleRequired)).toBeTruthy();
    fireEvent.change(title, { target: { value: "My deck" } });
    fireEvent.click(container.querySelector("[data-fc-generate]") as HTMLElement);
    expect(container.querySelector("[data-fc-create-unavailable]")).toBeTruthy();
  });
});
