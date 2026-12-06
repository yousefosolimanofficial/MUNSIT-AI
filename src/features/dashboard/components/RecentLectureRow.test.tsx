// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { StatusBadgeStatus } from "@/shared/ui/Badge";

import {
  RecentLectureRow,
  type RecentLectureRowProps,
  type RecentLectureRowSize,
} from "./RecentLectureRow";

/*
 * Recent Lecture Row tests (Dashboard D2, package M-02; TEST-PLAN groups 1–10). jsdom applies no
 * Tailwind CSS: geometry, overflow and computed styles are checked in Chromium
 * (tests/e2e/dashboard-recent-lecture-row.spec.ts). axe's colour-contrast rule is off here.
 *
 * Copy is the contract's table (Arabic verbatim from Figma, English as in `Badge.test.tsx` /
 * PROPOSED); the rows are Figma's samples. They are test fixtures, not product data.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

afterEach(cleanup);

const OPEN = { ar: "فتح", en: "Open" } as const;
const STATUS_LABEL: Record<"ar" | "en", Record<StatusBadgeStatus, string>> = {
  ar: {
    ready: "جاهزة",
    processing: "قيد المعالجة",
    pending: "في الانتظار",
    failed: "فشلت المعالجة",
  },
  en: { ready: "Ready", processing: "Processing", pending: "Pending", failed: "Failed" },
};

/** The shared badge's colour classes per status (docs/phases/phase-03-badge-contract.md §2). */
const STATUS_CLASSES: Record<StatusBadgeStatus, string[]> = {
  ready: [
    "bg-accent-success-green/12",
    "border-accent-success-green/26",
    "text-accent-success-green",
  ],
  processing: [
    "bg-accent-electric-sky/12",
    "border-accent-electric-sky/26",
    "text-accent-electric-sky",
  ],
  pending: ["bg-text-primary/6", "border-text-primary/12", "text-text-secondary"],
  failed: ["bg-accent-coral-pulse/12", "border-accent-coral-pulse/26", "text-accent-coral-pulse"],
};

const SAMPLE = {
  title: "Lecture 2: Derivatives",
  courseLabel: "MATH101 — Calculus",
  dateLabel: "28 أكتوبر 2026",
  dateTime: "2026-10-28",
  status: "processing",
} as const;

function props(
  overrides: Partial<RecentLectureRowProps> = {},
  lang: "ar" | "en" = "ar",
): RecentLectureRowProps {
  const status = overrides.status ?? SAMPLE.status;
  return {
    ...SAMPLE,
    copy: { openLabel: OPEN[lang], statusLabel: STATUS_LABEL[lang][status] },
    ...overrides,
  };
}

function renderRows(rows: RecentLectureRowProps[], lang: "ar" | "en" = "ar") {
  return render(
    <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <ul>
        {rows.map((row, index) => (
          <RecentLectureRow key={index} {...row} />
        ))}
      </ul>
    </div>,
  );
}

function q(root: ParentNode, selector: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(selector);
}

function classesOf(element: Element | null | undefined): string[] {
  return (element?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
}

/** The visible meta text of a row (course, separator, date), as one string. */
function metaText(row: HTMLElement): string {
  const meta = (q(row, "[data-rl-course]") ?? q(row, "[data-rl-date]"))?.parentElement;
  return meta?.textContent ?? "";
}

describe("1. content", () => {
  it.each(["ar", "en"] as const)("%s: an li with title, course, badge label and date", (lang) => {
    const { container } = renderRows([props({}, lang)], lang);
    const item = screen.getByRole("listitem");
    expect(item.tagName).toBe("LI");
    expect(item.hasAttribute("data-dashboard-recent-lecture")).toBe(true);
    expect(item.parentElement?.tagName).toBe("UL");
    expect(q(container, "[data-rl-title]")?.textContent).toBe(SAMPLE.title);
    expect(q(container, "[data-rl-course]")?.textContent).toBe(SAMPLE.courseLabel);
    expect(q(container, "[data-rl-status]")?.textContent).toBe(STATUS_LABEL[lang].processing);
    expect(q(container, "[data-rl-date]")?.textContent).toBe(SAMPLE.dateLabel);
    expect(within(item).getByRole("button").textContent).toBe(OPEN[lang]);
  });

  it("uses the shared inset Card surface", () => {
    renderRows([props()]);
    const classes = classesOf(screen.getByRole("listitem"));
    for (const name of ["bg-text-primary/3", "border-accent-electric-sky/12", "rounded-[14px]"]) {
      expect(classes).toContain(name);
    }
  });
});

describe("2. status maps to the shared badge", () => {
  it.each(["ready", "processing", "pending", "failed"] as const)("%s", (status) => {
    const { container } = renderRows([props({ status })]);
    const badge = q(container, "[data-rl-status]");
    expect(badge?.textContent).toBe(STATUS_LABEL.ar[status]);
    expect(classesOf(badge)).toEqual(expect.arrayContaining(STATUS_CLASSES[status]));
    // The dot is decorative (inside the shared badge).
    expect(badge?.querySelector("[aria-hidden='true']")).not.toBeNull();
  });
});

describe("3. date", () => {
  it("dateTime sets <time dateTime>; the visible text is dateLabel", () => {
    const { container } = renderRows([props()]);
    const time = q(container, "time[data-rl-date]");
    expect(time?.getAttribute("datetime")).toBe(SAMPLE.dateTime);
    expect(time?.textContent).toBe(SAMPLE.dateLabel);
  });

  it("without dateTime: <time> has no datetime attribute; the label is still shown", () => {
    const { container } = renderRows([props({ dateTime: undefined })]);
    const time = q(container, "time[data-rl-date]");
    expect(time?.hasAttribute("datetime")).toBe(false);
    expect(time?.textContent).toBe(SAMPLE.dateLabel);
  });
});

describe("4. no courseLabel", () => {
  it.each(["compact", "wide", "auto"] as const)("%s: no course element, no separator", (size) => {
    for (const courseLabel of [undefined, "", "  "]) {
      const { container, unmount } = renderRows([props({ courseLabel, size })]);
      const row = screen.getByRole("listitem");
      expect(q(container, "[data-rl-course]")).toBeNull();
      expect(metaText(row)).toBe(SAMPLE.dateLabel);
      expect(row.textContent).not.toContain("·");
      unmount();
    }
  });
});

describe("5. no dateLabel", () => {
  it.each(["compact", "wide", "auto"] as const)("%s: no <time>, no separator", (size) => {
    for (const dateLabel of [undefined, ""]) {
      const { container, unmount } = renderRows([props({ dateLabel, size })]);
      const row = screen.getByRole("listitem");
      expect(q(container, "time")).toBeNull();
      expect(metaText(row)).toBe(SAMPLE.courseLabel);
      expect(row.textContent).not.toContain("·");
      unmount();
    }
  });

  it("neither course nor date: no meta element at all", () => {
    const { container } = renderRows([props({ courseLabel: undefined, dateLabel: undefined })]);
    expect(q(container, "[data-rl-course]")).toBeNull();
    expect(q(container, "time")).toBeNull();
    expect(screen.getByRole("listitem").textContent).toBe(
      `${SAMPLE.title}${STATUS_LABEL.ar.processing}${OPEN.ar}`,
    );
  });

  it("both: the meta text is `{course} · {date}`, the separator hidden from assistive tech", () => {
    const { container } = renderRows([props()]);
    expect(metaText(screen.getByRole("listitem"))).toBe(
      `${SAMPLE.courseLabel} · ${SAMPLE.dateLabel}`,
    );
    const separator = q(container, "[data-rl-course] + span");
    expect(separator?.textContent).toBe(" · ");
    expect(separator?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("6. size", () => {
  it("data-size defaults to auto", () => {
    renderRows([props()]);
    expect(screen.getByRole("listitem").getAttribute("data-size")).toBe("auto");
  });

  it.each(["auto", "wide", "compact"] as const)("data-size=%s reflects the prop", (size) => {
    renderRows([props({ size })]);
    expect(screen.getByRole("listitem").getAttribute("data-size")).toBe(size);
  });

  it("auto switches only through rail: classes; forced sizes have none", () => {
    const classesFor = (size: RecentLectureRowSize) => {
      const { unmount } = renderRows([props({ size })]);
      const all = [...screen.getByRole("listitem").querySelectorAll("*")]
        .concat(screen.getByRole("listitem"))
        .flatMap((element) => classesOf(element));
      unmount();
      return all;
    };
    expect(classesFor("auto").some((name) => name.startsWith("rail:"))).toBe(true);
    expect(classesFor("wide").some((name) => name.startsWith("rail:"))).toBe(false);
    expect(classesFor("compact").some((name) => name.startsWith("rail:"))).toBe(false);
  });
});

describe("7. the open action is unavailable", () => {
  it("one Secondary button, aria-disabled, type=button, described by the title; no link; inert", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const { container } = render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <ul>
          <RecentLectureRow {...props()} />
        </ul>
      </form>,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    const button = screen.getByRole("button", { name: OPEN.ar });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.hasAttribute("data-rl-open")).toBe(true);
    // Secondary surface (shared Button) plus the Dashboard unavailable look (D1-6).
    expect(classesOf(button)).toEqual(
      expect.arrayContaining([
        "bg-accent-electric-sky/8",
        "cursor-not-allowed!",
        "text-text-muted!",
      ]),
    );
    const title = q(container, "[data-rl-title]");
    expect(button.getAttribute("aria-describedby")).toBe(title?.id);
    expect(document.getElementById(title?.id ?? "")?.textContent).toBe(SAMPLE.title);
    expect(container.querySelector("a")).toBeNull();
    expect(
      container.querySelectorAll("button, a, [tabindex], input, select, textarea"),
    ).toHaveLength(1);
    // The row itself is not focusable.
    expect(screen.getByRole("listitem").hasAttribute("tabindex")).toBe(false);

    const before = window.location.href;
    await user.tab();
    expect(document.activeElement).toBe(button);
    await user.click(button);
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(window.location.href).toBe(before);
    expect(document.querySelector("dialog, [role=dialog]")).toBeNull();
  });
});

describe("8. three rows in one list", () => {
  it("three distinct aria-describedby targets, each its own row title", async () => {
    const user = userEvent.setup();
    const titles = ["Lecture 2: Derivatives", "Lecture 3: Inheritance", "Lecture 5: AVL Trees"];
    renderRows(titles.map((title) => props({ title })));
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    const buttons = screen.getAllByRole("button", { name: OPEN.ar });
    expect(buttons).toHaveLength(3);
    const targets = buttons.map((button) => button.getAttribute("aria-describedby") ?? "");
    expect(new Set(targets).size).toBe(3);
    targets.forEach((id, index) => {
      expect(document.getElementById(id)?.textContent).toBe(titles[index]);
    });
    // Tab visits the three buttons in DOM order, and nothing else.
    for (const button of buttons) {
      await user.tab();
      expect(document.activeElement).toBe(button);
    }
  });
});

describe("9. direction", () => {
  it("the title text is a dir=auto isolate; the course is inside bdi", () => {
    const { container } = renderRows([props()]);
    // Integration fix: the paragraph inherits the page direction; the text is the isolate.
    expect(q(container, "[data-rl-title]")?.hasAttribute("dir")).toBe(false);
    expect(q(container, "[data-rl-title] bdi")?.getAttribute("dir")).toBe("auto");
    expect(q(container, "[data-rl-course] > bdi")?.textContent).toBe(SAMPLE.courseLabel);
  });

  it("Wide truncates the course on its bdi (so an LTR course keeps its start visible in RTL)", () => {
    const { container } = renderRows([props({ size: "wide" })]);
    const bdi = q(container, "[data-rl-course] > bdi");
    expect(classesOf(bdi)).toEqual(
      expect.arrayContaining(["truncate", "inline-block", "max-w-full"]),
    );
    expect(classesOf(q(container, "[data-rl-course]"))).not.toContain("truncate");
  });
});

describe("10. axe", () => {
  for (const lang of ["ar", "en"] as const) {
    for (const size of ["wide", "compact", "auto"] as const) {
      it(`${lang} ${size}: no violations (three rows, all statuses covered)`, async () => {
        const { container } = renderRows(
          [
            props({ size, status: "ready" }, lang),
            props({ size, status: "failed", courseLabel: undefined }, lang),
            props({ size, status: "pending", dateLabel: undefined }, lang),
            props(
              { size, status: "processing", courseLabel: undefined, dateLabel: undefined },
              lang,
            ),
          ],
          lang,
        );
        expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
      });
    }
  }
});
