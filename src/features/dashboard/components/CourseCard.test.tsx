// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CourseCard, type CourseCardIcon, type CourseCardProps } from "./CourseCard";

/*
 * My Course Card tests (Dashboard D4, package M-03; TEST-PLAN unit groups 1–10). jsdom applies no
 * Tailwind CSS: geometry, hover, intro and computed styles are checked in Chromium
 * (tests/e2e/dashboard-course-card.spec.ts). axe's colour-contrast rule is off here.
 *
 * Copy is the contract's table (Arabic verbatim from Figma, English PROPOSED); the cards are
 * Figma's samples. They are test fixtures, not product data.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

afterEach(cleanup);

const ACTION = { ar: "فتح المقرر", en: "Open course" } as const;
const LECTURES = { ar: "24 محاضرة", en: "24 lectures" } as const;

const SAMPLE = {
  code: "CS201",
  name: "Data Structures",
  icon: "network",
  progress: 65,
} as const;

function props(
  overrides: Partial<CourseCardProps> = {},
  lang: "ar" | "en" = "ar",
): CourseCardProps {
  return {
    ...SAMPLE,
    copy: { actionLabel: ACTION[lang] },
    lecturesLabel: LECTURES[lang],
    ...overrides,
  };
}

function renderCards(cards: CourseCardProps[], lang: "ar" | "en" = "ar") {
  return render(
    <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      <h2>مقرراتي</h2>
      {cards.map((card, index) => (
        <CourseCard key={index} {...card} />
      ))}
    </div>,
  );
}

const q = (root: ParentNode, selector: string) => root.querySelector<HTMLElement>(selector);
const classesOf = (element: Element | null) => (element?.getAttribute("class") ?? "").split(/\s+/);

describe("1. article named by an h3", () => {
  it("renders an article whose accessible name is the course name (h3)", () => {
    const { container } = renderCards([props()]);
    const article = screen.getByRole("article", { name: SAMPLE.name });
    const heading = screen.getByRole("heading", { level: 3, name: SAMPLE.name });
    expect(article.getAttribute("aria-labelledby")).toBe(heading.id);
    expect(heading.hasAttribute("data-cc-name")).toBe(true);
    expect(article.hasAttribute("data-dashboard-course-card")).toBe(true);
    expect(container.querySelectorAll("article")).toHaveLength(1);
  });

  it("the name text is a dir=auto isolate, text-align start and is clamped to 2 lines", () => {
    const { container } = renderCards([props()]);
    const name = q(container, "[data-cc-name]");
    // Integration fix: the heading inherits the page direction; the text is the isolate.
    expect(name?.hasAttribute("dir")).toBe(false);
    expect(name?.querySelector("bdi")?.getAttribute("dir")).toBe("auto");
    expect(classesOf(name)).toEqual(
      expect.arrayContaining(["line-clamp-2", "text-start", "text-dashboard-stat-small"]),
    );
  });
});

describe("2. code, lectures and percent from props", () => {
  it("the code is in bdi dir=ltr inside the chip; lectures and percent are shown", () => {
    const { container } = renderCards([props()]);
    const bdi = q(container, "[data-cc-code] > bdi");
    expect(bdi?.getAttribute("dir")).toBe("ltr");
    expect(bdi?.textContent).toBe("CS201");
    expect(classesOf(bdi)).toContain("truncate");
    expect(classesOf(q(container, "[data-cc-code]"))).toEqual(
      expect.arrayContaining(["max-w-[50%]", "bg-accent-electric-sky/12", "font-mono"]),
    );
    expect(q(container, "[data-cc-lectures]")?.textContent).toBe(LECTURES.ar);
    const percent = q(container, "[data-cc-percent] > bdi");
    expect(percent?.getAttribute("dir")).toBe("ltr");
    expect(percent?.textContent).toBe("65%");
  });

  it("the percent is rounded and comes from the same value as the bar", () => {
    const { container } = renderCards([props({ progress: 64.6 })]);
    expect(q(container, "[data-cc-percent]")?.textContent).toBe("65%");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("65");
  });

  it("renders the parts in contract order: top row, name, meta, progress, action", () => {
    const { container } = renderCards([props()]);
    const article = q(container, "article");
    const order = Array.from(article?.children ?? []).map((child) =>
      child.getAttribute("role") === "progressbar"
        ? "progress"
        : (Array.from(child.attributes).find((a) => a.name.startsWith("data-cc-"))?.name ?? "?"),
    );
    expect(order).toEqual([
      "data-cc-top",
      "data-cc-name",
      "data-cc-meta",
      "progress",
      "data-cc-open",
    ]);
    const top = q(container, "[data-cc-top]");
    expect(
      Array.from(top?.children ?? []).map((c) =>
        c.getAttributeNames().find((n) => n.startsWith("data-cc-")),
      ),
    ).toEqual(["data-cc-icon", "data-cc-code"]);
  });

  it("has no strings of its own: every text comes from props", () => {
    const { container } = renderCards([
      props({ code: "X1", name: "N", lecturesLabel: "L", progress: 1, copy: { actionLabel: "A" } }),
    ]);
    expect(q(container, "article")?.textContent).toBe("X1NL1%A");
  });
});

describe("3. icons", () => {
  const ICONS: CourseCardIcon[] = ["network", "box", "sigma", "cpu"];
  for (const icon of ICONS) {
    it(`icon="${icon}" renders the matching Icon in an aria-hidden tile`, () => {
      const { container } = renderCards([props({ icon })]);
      const tile = q(container, "[data-cc-icon]");
      expect(tile?.getAttribute("aria-hidden")).toBe("true");
      const svg = tile?.querySelector("svg");
      expect(svg?.getAttribute("data-icon")).toBe(icon);
      expect(svg?.getAttribute("width")).toBe("22");
      // Not mirrored in LTR (only `arrowLeft` is): no scale class.
      expect(svg?.getAttribute("class") ?? "").not.toMatch(/scale/);
      expect(classesOf(tile)).toEqual(
        expect.arrayContaining([
          "size-[44px]",
          "rounded-[14px]",
          "bg-accent-electric-sky/14",
          "text-accent-electric-sky",
        ]),
      );
    });
  }
});

describe("4. progress", () => {
  it("role=progressbar with values 0–100, labelled by the name; the percent is aria-hidden", () => {
    const { container } = renderCards([props()]);
    const bar = screen.getByRole("progressbar", { name: SAMPLE.name });
    expect(bar.getAttribute("aria-valuenow")).toBe("65");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.getAttribute("aria-labelledby")).toBe(q(container, "[data-cc-name]")?.id);
    expect(q(container, "[data-cc-percent]")?.getAttribute("aria-hidden")).toBe("true");
    // The shared bar fills from the left (U-01): no direction class is added here.
    expect(bar.getAttribute("dir")).toBe("ltr");
  });
});

describe("5. missing or invalid progress", () => {
  for (const progress of [undefined, -1, 101, Number.NaN]) {
    it(`progress=${String(progress)}: no track and no percent (never 0)`, () => {
      const { container } = renderCards([props({ progress })]);
      expect(screen.queryByRole("progressbar")).toBeNull();
      expect(q(container, "[data-cc-percent]")).toBeNull();
      // Lectures stay.
      expect(q(container, "[data-cc-lectures]")?.textContent).toBe(LECTURES.ar);
    });
  }

  it('progress=0 shows "0%" and an empty bar', () => {
    const { container } = renderCards([props({ progress: 0 })]);
    expect(q(container, "[data-cc-percent]")?.textContent).toBe("0%");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
  });
});

describe("6. missing lectures", () => {
  it("no lecturesLabel: no lectures element; the percent keeps the inline end (ms-auto)", () => {
    const { container } = renderCards([props({ lecturesLabel: undefined })]);
    expect(q(container, "[data-cc-lectures]")).toBeNull();
    const meta = q(container, "[data-cc-meta]");
    expect(meta?.children).toHaveLength(1);
    expect(classesOf(q(container, "[data-cc-percent]"))).toContain("ms-auto");
  });

  it("a blank lecturesLabel counts as absent", () => {
    const { container } = renderCards([props({ lecturesLabel: "  " })]);
    expect(q(container, "[data-cc-lectures]")).toBeNull();
  });

  it("neither lectures nor progress: no Meta Row and no track", () => {
    const { container } = renderCards([props({ lecturesLabel: undefined, progress: undefined })]);
    expect(q(container, "[data-cc-meta]")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(q(container, "article")?.children).toHaveLength(3);
  });
});

describe("7. interactive", () => {
  it('data-interactive is "false" by default, with no hover or focus-within classes (U-07)', () => {
    const { container } = renderCards([props()]);
    const article = q(container, "article");
    expect(article?.getAttribute("data-interactive")).toBe("false");
    const classes = article?.getAttribute("class") ?? "";
    expect(classes).not.toMatch(/hover:/);
    expect(classes).not.toMatch(/focus-within:/);
    expect(classes).not.toMatch(/cursor-pointer/);
  });

  it('data-interactive is "true" with interactive, with the Figma Hover look behind fine-pointer hover and focus-within', () => {
    const { container } = renderCards([props({ interactive: true })]);
    const article = q(container, "article");
    expect(article?.getAttribute("data-interactive")).toBe("true");
    const classes = classesOf(article);
    const hover = "[@media(hover:hover)_and_(pointer:fine)]:hover:";
    expect(classes).toEqual(
      expect.arrayContaining([
        `${hover}[transform:translateY(calc(-4px*var(--motion-distance)))]`,
        `${hover}bg-color-surface-graphite/95`,
        `${hover}border-accent-electric-sky/42`,
        "focus-within:[transform:translateY(calc(-4px*var(--motion-distance)))]",
        "focus-within:bg-color-surface-graphite/95",
        "focus-within:border-accent-electric-sky/42",
      ]),
    );
    expect(classes).not.toContain("cursor-pointer");
  });

  it("the Default surface uses tokens only: Obsidian 88%, Sky 12% border, radius 20, padding 18, gap 14", () => {
    const { container } = renderCards([props()]);
    expect(classesOf(q(container, "article"))).toEqual(
      expect.arrayContaining([
        "bg-surface-obsidian/88",
        "border",
        "border-accent-electric-sky/12",
        "rounded-xl",
        "p-[18px]",
        "gap-[14px]",
        "starting:opacity-0",
      ]),
    );
    expect(q(container, "article")?.getAttribute("class") ?? "").not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});

describe("8. intro stagger", () => {
  const step = (index: number | undefined) => {
    cleanup();
    const { container } = renderCards([props(index === undefined ? {} : { index })]);
    return q(container, "article")?.style.getPropertyValue("--cc-intro-step") ?? "";
  };

  it("index sets the stagger step (index × duration-fast), capped at 4", () => {
    expect(step(1)).toBe("1");
    expect(step(3)).toBe("3");
    expect(step(4)).toBe("4");
    expect(step(9)).toBe("4");
  });

  it("no index, index 0, a negative index or NaN: no delay style", () => {
    for (const index of [undefined, 0, -2, Number.NaN]) {
      expect(step(index)).toBe("");
    }
  });

  it("the delay is multiplied by --motion-distance (0 under reduced motion) and applies to opacity only", () => {
    const { container } = renderCards([props({ index: 2 })]);
    const transition = classesOf(q(container, "article")).find((c) => c.startsWith("[transition:"));
    expect(transition).toContain(
      "opacity_var(--transition-duration-slow)_var(--ease-standard)_calc(var(--transition-duration-fast)*var(--cc-intro-step,0)*var(--motion-distance))",
    );
    expect(transition).toContain("transform_var(--transition-duration-base)_var(--ease-standard),");
  });
});

describe("9. action", () => {
  it("exactly one Secondary button, aria-disabled, described by the name; no link; inert", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
    const onClick = vi.fn();
    const { container } = render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        {/* A parent listener only observes: the card adds no handler of its own. */}
        <div onClick={onClick}>
          <CourseCard {...props()} />
        </div>
      </form>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    const button = screen.getByRole("button", { name: ACTION.ar });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.hasAttribute("data-cc-open")).toBe(true);
    expect(classesOf(button)).toEqual(
      expect.arrayContaining([
        "w-full",
        "bg-accent-electric-sky/8",
        "cursor-not-allowed!",
        "text-text-muted!",
      ]),
    );
    expect(button.getAttribute("aria-describedby")).toBe(q(container, "[data-cc-name]")?.id);
    expect(container.querySelector("a")).toBeNull();
    const before = window.location.href;
    await user.click(button);
    button.focus();
    await user.keyboard("{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(window.location.href).toBe(before);
    // The click and Enter's native activation click only bubble to the observer; nothing else
    // happens (no submit, no navigation, focus stays on the button).
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(button);
  });

  it("four cards: four distinguishable buttons, Tab visits them in order and nothing else", async () => {
    const user = userEvent.setup();
    const names = [
      "Data Structures",
      "Object-Oriented Programming",
      "Calculus",
      "Artificial Intelligence",
    ];
    renderCards(names.map((name, index) => props({ name, index })));
    expect(screen.getAllByRole("article")).toHaveLength(4);
    const buttons = screen.getAllByRole("button", { name: ACTION.ar });
    expect(buttons).toHaveLength(4);
    buttons.forEach((button, index) => {
      expect(
        document.getElementById(button.getAttribute("aria-describedby") ?? "")?.textContent,
      ).toBe(names[index]);
    });
    for (const button of buttons) {
      await user.tab();
      expect(document.activeElement).toBe(button);
    }
    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });

  it("className is merged last on the article", () => {
    const { container } = renderCards([props({ className: "col-span-2" })]);
    expect(classesOf(q(container, "article")).at(-1)).toBe("col-span-2");
  });
});

describe("10. axe", () => {
  for (const lang of ["ar", "en"] as const) {
    it(`no violations, ${lang} (${lang === "ar" ? "RTL" : "LTR"}): samples, interactive and edge cases`, async () => {
      const { container } = renderCards(
        [
          props({ index: 0 }, lang),
          props(
            {
              code: "CS202",
              name: "Object-Oriented Programming",
              icon: "box",
              interactive: true,
              index: 1,
            },
            lang,
          ),
          props({ code: "CS201-ADV-2026", progress: undefined, index: 2 }, lang),
          props(
            {
              code: "AI301",
              name: "Artificial Intelligence",
              icon: "cpu",
              lecturesLabel: undefined,
              progress: undefined,
              index: 3,
            },
            lang,
          ),
        ],
        lang,
      );
      expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
    });
  }
});
