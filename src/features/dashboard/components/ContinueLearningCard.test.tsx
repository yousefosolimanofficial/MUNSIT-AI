// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ContinueLearningCard, type ContinueLearningCardProps } from "./ContinueLearningCard";

/*
 * Continue Learning card tests (Dashboard D2, package M-01; TEST-PLAN groups 1–11). jsdom applies
 * no Tailwind CSS: geometry, overflow and the computed styles are checked in Chromium
 * (tests/e2e/dashboard-continue-learning.spec.ts). axe's colour-contrast rule is off here.
 *
 * The copy is the contract's table (Arabic verbatim from Figma, English PROPOSED); the lecture
 * values are Figma's sample. They are test fixtures, not product data.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

afterEach(cleanup);

const COPY = {
  ar: { heading: "تابع من حيث توقفت", actionLabel: "متابعة المحاضرة" },
  en: { heading: "Continue where you left off", actionLabel: "Continue lecture" },
} as const;

const SAMPLE = {
  courseLabel: "CS201 — Data Structures",
  lectureTitle: "Lecture 4: Binary Search Trees",
  progress: 65,
  durationLabel: "42:18",
} as const;

const THUMBNAIL = { src: "/images/dashboard/welcome-student.png", width: 340, height: 222 };

function renderCard(props: Partial<ContinueLearningCardProps> = {}, lang: "ar" | "en" = "ar") {
  return render(
    <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <ContinueLearningCard copy={COPY[lang]} {...SAMPLE} {...props} />
    </div>,
  );
}

function q(container: HTMLElement, selector: string): HTMLElement | null {
  return container.querySelector<HTMLElement>(selector);
}

function title(container: HTMLElement): HTMLElement {
  const element = q(container, "[data-cl-title]");
  if (!element) throw new Error("no lecture title");
  return element;
}

describe("1. heading and section", () => {
  it.each(["ar", "en"] as const)(
    "%s: one h2 with the given copy, labelling the section",
    (lang) => {
      const { container } = renderCard({}, lang);
      const headings = screen.getAllByRole("heading");
      expect(headings).toHaveLength(1);
      const heading = screen.getByRole("heading", { level: 2 });
      expect(heading.textContent).toBe(COPY[lang].heading);
      const section = q(container, "section[data-dashboard-continue-learning]");
      expect(section).not.toBeNull();
      expect(heading.id).not.toBe("");
      expect(section?.getAttribute("aria-labelledby")).toBe(heading.id);
      expect(screen.getByRole("region", { name: COPY[lang].heading })).toBe(section);
    },
  );
});

describe("2. content from props", () => {
  it.each(["ar", "en"] as const)("%s: course, title, percent and time", (lang) => {
    const { container } = renderCard({}, lang);
    expect(q(container, "[data-cl-course]")?.textContent).toBe(SAMPLE.courseLabel);
    expect(title(container).textContent).toBe(SAMPLE.lectureTitle);
    expect(q(container, "[data-cl-progress]")?.textContent).toBe("65%");
    expect(q(container, "[data-cl-duration]")?.textContent).toBe(SAMPLE.durationLabel);
    expect(screen.getByRole("button").textContent).toBe(COPY[lang].actionLabel);
  });

  it("an Arabic title is rendered as given", () => {
    const arabicTitle = "المحاضرة ٤: أشجار البحث الثنائية";
    const { container } = renderCard({ lectureTitle: arabicTitle });
    expect(title(container).textContent).toBe(arabicTitle);
  });

  it("the percent is normalizeProgress (rounded) and the bar gets the same value", () => {
    const { container } = renderCard({ progress: 64.6 });
    expect(q(container, "[data-cl-progress] > span[aria-hidden='true']")?.textContent).toBe("65%");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("65");
  });
});

describe("3. progress bar semantics", () => {
  it("role, values, labelled by the title; the visible percent is aria-hidden", () => {
    const { container } = renderCard();
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("65");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.getAttribute("aria-labelledby")).toBe(title(container).id);
    expect(screen.getByRole("progressbar", { name: SAMPLE.lectureTitle })).toBe(bar);
    const percent = q(container, "[data-cl-progress] > span");
    expect(percent?.getAttribute("aria-hidden")).toBe("true");
    expect(percent?.textContent).toBe("65%");
  });
});

describe("4. progress range", () => {
  it("0 shows 0%", () => {
    const { container } = renderCard({ progress: 0 });
    expect(q(container, "[data-cl-progress]")?.textContent).toBe("0%");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
  });

  it.each([-5, 140, Number.NaN])("%s hides the whole progress row (never shown as 0)", (value) => {
    const { container } = renderCard({ progress: value });
    expect(q(container, "[data-cl-progress]")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(container.textContent).not.toMatch(/%/);
  });
});

describe("5. each optional prop removes only its element", () => {
  const ALL = ["[data-cl-course]", "[data-cl-progress]", "[data-cl-duration]"];

  function expectOnlyMissing(container: HTMLElement, missing: string[]) {
    for (const selector of ALL) {
      if (missing.includes(selector)) expect(q(container, selector), selector).toBeNull();
      else expect(q(container, selector), selector).not.toBeNull();
    }
    expect(q(container, "[data-cl-thumbnail]")).not.toBeNull();
    expect(q(container, "[data-cl-title]")).not.toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  }

  it("without thumbnail: no image, everything else stays", () => {
    const { container } = renderCard({ thumbnail: undefined });
    expect(container.querySelector("img")).toBeNull();
    expectOnlyMissing(container, []);
  });

  it("with thumbnail: the image is added, nothing else changes", () => {
    const { container } = renderCard({ thumbnail: THUMBNAIL });
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expectOnlyMissing(container, []);
  });

  it("without courseLabel (or an empty one): only the course line goes", () => {
    for (const courseLabel of [undefined, "", "   "]) {
      const { container, unmount } = renderCard({ courseLabel });
      expectOnlyMissing(container, ["[data-cl-course]"]);
      unmount();
    }
  });

  it("without progress: only the progress row goes", () => {
    const { container } = renderCard({ progress: undefined });
    expectOnlyMissing(container, ["[data-cl-progress]"]);
  });

  it("without durationLabel (or an empty one): the duration row and the chip go", () => {
    for (const durationLabel of [undefined, ""]) {
      const { container, unmount } = renderCard({ durationLabel });
      expectOnlyMissing(container, ["[data-cl-duration]"]);
      // The chip is the only text inside the thumbnail.
      expect(q(container, "[data-cl-thumbnail]")?.textContent).toBe("");
      expect(container.textContent).not.toContain(SAMPLE.durationLabel);
      unmount();
    }
  });

  it("with durationLabel: the chip shows it inside the thumbnail, aria-hidden", () => {
    const { container } = renderCard();
    const thumb = q(container, "[data-cl-thumbnail]");
    expect(thumb?.textContent).toBe(SAMPLE.durationLabel);
    const chip = thumb?.querySelector("bdi")?.parentElement;
    expect(chip?.getAttribute("aria-hidden")).toBe("true");
  });

  it("title only: no course, progress, duration, chip or image", () => {
    const { container } = render(
      <ContinueLearningCard copy={COPY.ar} lectureTitle={SAMPLE.lectureTitle} />,
    );
    for (const selector of ALL) expect(q(container, selector)).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(q(container, "[data-cl-thumbnail]")?.textContent).toBe("");
  });
});

describe("6. no thumbnail", () => {
  it("no <img>; the play disc is rendered and hidden from assistive technology", () => {
    const { container } = renderCard();
    const thumb = q(container, "[data-cl-thumbnail]");
    expect(thumb?.querySelector("img")).toBeNull();
    expect(thumb?.getAttribute("aria-hidden")).toBe("true");
    const play = thumb?.querySelector("svg[data-icon='play']");
    expect(play).not.toBeNull();
    const disc = play?.parentElement;
    expect(disc?.getAttribute("aria-hidden")).toBe("true");
    expect(disc?.tagName).toBe("SPAN");
    expect(disc?.closest("button, a, [tabindex]")).toBeNull();
  });
});

describe("7. thumbnail alt", () => {
  it('no alt: decorative (alt="") and the tile is hidden', () => {
    const { container } = renderCard({ thumbnail: THUMBNAIL });
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
    expect(q(container, "[data-cl-thumbnail]")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("with alt: the image is exposed with that name; the disc and chip stay hidden", () => {
    const alt = "Binary search tree diagram";
    const { container } = renderCard({ thumbnail: { ...THUMBNAIL, alt } });
    const thumb = q(container, "[data-cl-thumbnail]");
    expect(thumb?.hasAttribute("aria-hidden")).toBe(false);
    expect(screen.getByRole("img", { name: alt }).tagName).toBe("IMG");
    expect(
      thumb?.querySelector("svg[data-icon='play']")?.parentElement?.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(thumb?.querySelector("bdi")?.parentElement?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("8. the action is unavailable", () => {
  it("exactly one button, aria-disabled, type=button, no link; click and Enter do nothing", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const { container } = render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <ContinueLearningCard copy={COPY.ar} {...SAMPLE} />
      </form>,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    const button = screen.getByRole("button", { name: COPY.ar.actionLabel });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(container.querySelector("a")).toBeNull();
    expect(
      container.querySelectorAll("button, a, [tabindex], input, select, textarea"),
    ).toHaveLength(1);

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

  it("carries the Dashboard unavailable look (D1-6)", () => {
    renderCard();
    const classes = (screen.getByRole("button").getAttribute("class") ?? "").split(/\s+/);
    for (const name of ["cursor-not-allowed!", "bg-neutral-slate!", "text-text-muted!"]) {
      expect(classes).toContain(name);
    }
  });
});

describe("9. the action is described by the lecture title", () => {
  it("aria-describedby points at the title", () => {
    const { container } = renderCard();
    const button = screen.getByRole("button");
    expect(button.getAttribute("aria-describedby")).toBe(title(container).id);
    const describedBy = button.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(describedBy)?.textContent).toBe(SAMPLE.lectureTitle);
  });

  it("IDs are unique per card", () => {
    const { container } = render(
      <>
        <ContinueLearningCard copy={COPY.ar} {...SAMPLE} />
        <ContinueLearningCard copy={COPY.ar} {...SAMPLE} />
      </>,
    );
    const ids = [...container.querySelectorAll("[id]")].map((element) => element.id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
  });
});

describe("10. direction", () => {
  it("course, percent, time and chip are LTR isolates; the title text is a dir=auto isolate", () => {
    const { container } = renderCard();
    const ltr = (selector: string) => q(container, `${selector} bdi[dir='ltr']`)?.textContent;
    expect(ltr("[data-cl-course]")).toBe(SAMPLE.courseLabel);
    expect(ltr("[data-cl-progress]")).toBe("65%");
    expect(ltr("[data-cl-duration]")).toBe(SAMPLE.durationLabel);
    expect(ltr("[data-cl-thumbnail]")).toBe(SAMPLE.durationLabel);
    // Integration fix: the paragraph inherits the page direction; the text is the isolate.
    expect(title(container).hasAttribute("dir")).toBe(false);
    expect(title(container).querySelector("bdi")?.getAttribute("dir")).toBe("auto");
  });

  it("the course truncates on its LTR bdi, not on the line (so RTL keeps the start visible)", () => {
    const { container } = renderCard();
    const line = q(container, "[data-cl-course]");
    const bdi = line?.querySelector("bdi");
    expect(bdi?.getAttribute("dir")).toBe("ltr");
    expect(line?.hasAttribute("dir")).toBe(false);
    const classes = (element: Element | null | undefined) =>
      (element?.getAttribute("class") ?? "").split(/\s+/);
    expect(classes(bdi)).toEqual(
      expect.arrayContaining(["truncate", "inline-block", "max-w-full"]),
    );
    expect(classes(line)).not.toContain("truncate");
    expect(classes(line)).toContain("text-start");
  });

  it("icons are decorative and not on the mirror whitelist", () => {
    const { container } = renderCard();
    for (const name of ["play", "clock"]) {
      const icon = q(container, `svg[data-icon='${name}']`);
      expect(icon?.getAttribute("aria-hidden")).toBe("true");
      expect(icon?.getAttribute("class") ?? "").not.toMatch(/scale/);
    }
  });
});

describe("11. axe", () => {
  it.each(["ar", "en"] as const)(
    "%s: no violations (all fields, with an exposed image)",
    async (lang) => {
      const { container } = renderCard({ thumbnail: { ...THUMBNAIL, alt: "Sample" } }, lang);
      expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
    },
  );

  it.each(["ar", "en"] as const)("%s: no violations (title only)", async (lang) => {
    const { container } = render(
      <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
        <ContinueLearningCard copy={COPY[lang]} lectureTitle={SAMPLE.lectureTitle} />
      </div>,
    );
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});
