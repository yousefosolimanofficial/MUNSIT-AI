// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import arShared from "@/i18n/messages/ar/collections.json";
import arFavorites from "@/i18n/messages/ar/favorites.json";
import { ROUTES } from "@/i18n/routes";
import { collectionsDemoStore } from "@/shared/collections/collections-demo-store.fixture";
import { TEST_CATALOG as CATALOG } from "@/shared/collections/test-catalog.fixture";
import { ToastProvider } from "@/shared/patterns/Toast";

import { FavoritesPage } from "./index";

/* Batch 05 (Phase 18): Favorites renders from the shared demo store (no backend). */

const AXE = { rules: { "color-contrast": { enabled: false } } };

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});
beforeEach(() => collectionsDemoStore.reset());
afterEach(cleanup);

function shell(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={null}>
      <ToastProvider labels={{ close: "إغلاق" }}>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  );
}

const favorites = () =>
  shell(
    <FavoritesPage
      state={{ kind: "demo", catalog: CATALOG }}
      copy={arFavorites}
      shared={arShared}
      locale="ar"
      links={{
        lectures: ROUTES["dev.lecturesFixture"],
        summaries: ROUTES["dev.summariesFixture"],
        questions: ROUTES["dev.questionsFixture"],
        notes: ROUTES["dev.notesFixture"],
        folders: ROUTES["dev.foldersFixture"],
        folder: ROUTES["dev.folderFixture"],
      }}
    />,
  );

const tabCount = (c: HTMLElement, t: string) =>
  c.querySelector(`[data-collection-tab="${t}"] span`)?.textContent;

describe("Favorites", () => {
  it("derives tab counts and removes with undo", () => {
    const { container } = favorites();
    expect(tabCount(container, "all")).toBe("18");
    expect(tabCount(container, "note")).toBe("6");
    const star = container.querySelector<HTMLElement>('[data-favorite-star="lecture:fx-03"]');
    if (!star) throw new Error("star");
    fireEvent.click(star);
    expect(tabCount(container, "all")).toBe("17");
    expect(tabCount(container, "lecture")).toBe("4");
    fireEvent.click(screen.getByRole("button", { name: arShared.undo }));
    expect(tabCount(container, "all")).toBe("18");
  });

  it("filters by tab and shows the per-type empty state", () => {
    const { container } = favorites();
    collectionsDemoStore.update((s) => ({
      ...s,
      favorites: s.favorites.filter((f) => !f.key.startsWith("questions:")),
    }));
    const tab = container.querySelector<HTMLElement>('[data-collection-tab="questions"]');
    if (!tab) throw new Error("tab");
    fireEvent.click(tab);
    expect(container.textContent).toContain(arFavorites.empty.questions.title);
  });

  it("production shows the unavailable state only", () => {
    const { container } = shell(
      <FavoritesPage
        state={{ kind: "unavailable" }}
        copy={arFavorites}
        shared={arShared}
        locale="ar"
        links={{
          lectures: ROUTES.lectures,
          summaries: ROUTES.summaries,
          questions: ROUTES.questions,
          notes: ROUTES.notes,
          folders: ROUTES.folders,
        }}
      />,
    );
    expect(container.textContent).toContain(arFavorites.states.unavailable);
    expect(container.querySelector("[data-collection-card]")).toBeNull();
  });

  it("has no axe violations", async () => {
    const { container } = favorites();
    expect((await axe(container, AXE)).violations).toEqual([]);
  });
});
