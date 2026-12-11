// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import arShared from "@/i18n/messages/ar/collections.json";
import arFolders from "@/i18n/messages/ar/folders.json";
import { ROUTES } from "@/i18n/routes";
import { collectionsDemoStore } from "@/shared/collections/collections-demo-store.fixture";
import { TEST_CATALOG as CATALOG } from "@/shared/collections/test-catalog.fixture";
import { ToastProvider } from "@/shared/patterns/Toast";

import { FolderDetails, FoldersLibrary } from "./index";

/* Batch 05 (Phase 19): My Folders renders from the shared demo store (no backend). */

const AXE = { rules: { "color-contrast": { enabled: false } } };

vi.mock("@/i18n/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/i18n/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn() }),
}));

beforeAll(() => {
  if (!("showPopover" in HTMLElement.prototype)) {
    Object.assign(HTMLElement.prototype, {
      showPopover(this: HTMLElement) {
        this.style.display = "flex";
      },
      hidePopover(this: HTMLElement) {
        this.style.display = "";
      },
    });
  }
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

describe("My Folders", () => {
  const library = () =>
    shell(
      <FoldersLibrary
        state={{ kind: "demo", catalog: CATALOG }}
        copy={arFolders}
        shared={arShared}
        locale="ar"
        folderPath={ROUTES["dev.folderFixture"]}
      />,
    );

  it("derives the overview and per-folder counts", () => {
    const { container } = library();
    expect(container.querySelector('[data-folder-total="final-review"]')?.textContent).toBe(
      "7 عناصر",
    );
    expect(container.querySelector('[data-folder-total="key-notes"]')?.textContent).toBe("عنصران");
    expect(container.textContent).toContain("18");
  });

  it("create validates empty and duplicate names, then adds a folder", () => {
    const { container } = library();
    fireEvent.click(container.querySelector("[data-folder-create]") as HTMLElement);
    const input = document.querySelector<HTMLInputElement>("[data-folder-name-input]");
    if (!input) throw new Error("input");
    fireEvent.blur(input);
    expect(document.body.textContent).toContain(arFolders.createDialog.required);
    fireEvent.change(input, { target: { value: "Data Structures" } });
    fireEvent.blur(input);
    expect(document.body.textContent).toContain(arFolders.createDialog.duplicate);
    fireEvent.change(input, { target: { value: "مراجعة سريعة" } });
    expect(document.body.textContent).not.toContain(arFolders.createDialog.duplicate);
    fireEvent.click(document.querySelector("[data-folder-dialog-submit]") as HTMLElement);
    expect(collectionsDemoStore.get().folders[0]?.name).toBe("مراجعة سريعة");
  });

  it("delete removes the folder only", () => {
    const { container } = library();
    const before = collectionsDemoStore.get().favorites;
    fireEvent.click(container.querySelector('[data-folder-more="final-review"]') as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: arFolders.menu.delete }));
    fireEvent.click(document.querySelector("[data-folder-delete-confirm]") as HTMLElement);
    const after = collectionsDemoStore.get();
    expect(after.folders.map((f) => f.id)).not.toContain("final-review");
    expect(after.favorites).toEqual(before);
  });

  it("details: remove with undo, and unknown folder shows the not-found state", () => {
    const { container } = shell(
      <FolderDetails
        folderId="key-notes"
        catalog={CATALOG}
        copy={arFolders}
        shared={arShared}
        locale="ar"
        foldersPath={ROUTES["dev.foldersFixture"]}
      />,
    );
    expect(container.querySelector("[data-folder-count-total]")?.textContent).toBe("عنصران");
    fireEvent.click(container.querySelector('[data-folder-item-more="note:nx-3"]') as HTMLElement);
    fireEvent.click(screen.getByRole("menuitem", { name: arFolders.details.itemMenu.remove }));
    expect(container.querySelector("[data-folder-count-total]")?.textContent).toBe("عنصر واحد");
    fireEvent.click(screen.getByRole("button", { name: arShared.undo }));
    expect(container.querySelector("[data-folder-count-total]")?.textContent).toBe("عنصران");
    cleanup();
    const missing = shell(
      <FolderDetails
        folderId="nope"
        catalog={CATALOG}
        copy={arFolders}
        shared={arShared}
        locale="ar"
        foldersPath={ROUTES["dev.foldersFixture"]}
      />,
    );
    expect(missing.container.textContent).toContain(arFolders.states.notFoundTitle);
  });

  it("has no axe violations (library and details)", async () => {
    const { container } = library();
    expect((await axe(container, AXE)).violations).toEqual([]);
    cleanup();
    const d = shell(
      <FolderDetails
        folderId="final-review"
        catalog={CATALOG}
        copy={arFolders}
        shared={arShared}
        locale="ar"
        foldersPath={ROUTES["dev.foldersFixture"]}
      />,
    );
    expect((await axe(d.container, AXE)).violations).toEqual([]);
  });
});
