// @vitest-environment jsdom
import { useState } from "react";

import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Badge, StatusBadge } from "./Badge";
import { Checkbox, CheckboxMark } from "./Checkbox";
import { Radio, RadioGroup, RadioMark } from "./Radio";
import { Select } from "./Select";
import { Switch } from "./Switch";
import { Textarea } from "./Textarea";
import { Tooltip } from "./Tooltip";

/*
 * PP-01 shared components (O-1…O-7). Contract: docs/phases/pp-01-shared-components.md.
 * jsdom applies no CSS, so visual states are checked as class names; rendered contrast and
 * theme / direction are checked in Chromium by tests/e2e/pp-01-shared-components.spec.ts.
 */

const AXE = { rules: { "color-contrast": { enabled: false } } };

afterEach(cleanup);

const classes = (el: Element) => el.getAttribute("class") ?? "";

describe("Textarea (O-1)", () => {
  it("names the field by its label and links description and error", async () => {
    const { container } = render(
      <Textarea label="الوصف" description="اختياري" error="الوصف طويل جدًا." defaultValue="x" />,
    );
    const field = screen.getByRole("textbox", { name: "الوصف" });
    expect(field.tagName).toBe("TEXTAREA");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    const ids = (field.getAttribute("aria-describedby") ?? "").split(" ");
    expect(ids).toHaveLength(2);
    expect(document.getElementById(ids[0] ?? "")?.textContent).toBe("اختياري");
    expect(document.getElementById(ids[1] ?? "")?.textContent).toBe("الوصف طويل جدًا.");
    expect(classes(field)).toContain("border-accent-coral-pulse/70");
    expect((await axe(container, AXE)).violations).toEqual([]);
  });

  it("is uncontrolled with defaultValue and controlled with value", async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [v, setV] = useState("");
      return (
        <>
          <Textarea label="Notes" value={v} onChange={(e) => setV(e.target.value.toUpperCase())} />
          <output>{v}</output>
        </>
      );
    }
    render(<Controlled />);
    await user.type(screen.getByRole("textbox", { name: "Notes" }), "ab");
    expect(screen.getByRole("status").textContent).toBe("AB");
  });

  it("ignores a whitespace-only error and dims when disabled", () => {
    render(<Textarea label="Notes" error="  " disabled />);
    const field = screen.getByRole("textbox", { name: "Notes" });
    expect(field.hasAttribute("aria-invalid")).toBe(false);
    expect(field).toHaveProperty("disabled", true);
    expect(classes(field.parentElement as Element)).toContain("has-disabled:opacity-60");
  });
});

describe("Select (O-2)", () => {
  it("is a native combobox named by its label, with keyboard selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(
      <Select label="Course" defaultValue="a" onChange={(e) => onChange(e.target.value)}>
        <option value="a">A</option>
        <option value="b">B</option>
      </Select>,
    );
    const select = screen.getByRole("combobox", { name: "Course" });
    await user.selectOptions(select, "b");
    expect(onChange).toHaveBeenCalledWith("b");
    expect(classes(select)).toContain("h-[46px]");
    expect((await axe(container, AXE)).violations).toEqual([]);
  });

  it("shows an inline error and supports disabled", () => {
    render(
      <Select label="Course" error="اختر مقررًا." disabled>
        <option value="">—</option>
      </Select>,
    );
    const select = screen.getByRole("combobox", { name: "Course" });
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select).toHaveProperty("disabled", true);
    expect(screen.getByText("اختر مقررًا.")).toBeTruthy();
  });
});

describe("Checkbox (O-3)", () => {
  it("toggles with Space and click, uncontrolled", async () => {
    const user = userEvent.setup();
    const { container } = render(<Checkbox label="تذكرني" description="على هذا الجهاز" />);
    const box = screen.getByRole("checkbox", { name: "تذكرني" });
    expect(box).toHaveProperty("checked", false);
    await user.tab();
    expect(document.activeElement).toBe(box);
    await user.keyboard(" ");
    expect(box).toHaveProperty("checked", true);
    await user.click(screen.getByText("تذكرني"));
    expect(box).toHaveProperty("checked", false);
    expect((await axe(container, AXE)).violations).toEqual([]);
  });

  it("is controlled through checked / onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox label="A" checked onChange={(e) => onChange(e.target.checked)} />);
    await user.click(screen.getByRole("checkbox", { name: "A" }));
    expect(onChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("checkbox", { name: "A" })).toHaveProperty("checked", true);
  });

  it("does not toggle when disabled, and reports errors", async () => {
    const user = userEvent.setup();
    render(<Checkbox label="A" disabled error="مطلوب." />);
    const box = screen.getByRole("checkbox", { name: "A" });
    await user.click(box);
    expect(box).toHaveProperty("checked", false);
    expect(box.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("مطلوب.")).toBeTruthy();
  });

  it("draws from the native state and keeps a focus ring unless the row draws one", () => {
    const { container } = render(
      <>
        <CheckboxMark />
        <CheckboxMark focusRing={false} />
      </>,
    );
    const [a, b] = [...container.querySelectorAll("span[aria-hidden]")];
    expect(classes(a as Element)).toContain("peer-checked:bg-accent-electric-sky/14");
    expect(classes(a as Element)).toContain("peer-focus-visible:outline-2");
    expect(classes(b as Element)).not.toContain("peer-focus-visible:outline-2");
  });

  it("can hide its label visually and keep the accessible name", () => {
    render(<Checkbox label="Select row" hideLabel />);
    expect(screen.getByRole("checkbox", { name: "Select row" })).toBeTruthy();
    expect(classes(screen.getByText("Select row").parentElement as Element)).toContain("sr-only");
  });
});

describe("Radio / RadioGroup (O-4)", () => {
  function Group(props: { value?: string; onValueChange?: (v: string) => void; error?: string }) {
    return (
      <RadioGroup legend="المستوى" defaultValue="easy" {...props}>
        <Radio value="easy" label="سهل" />
        <Radio value="medium" label="متوسط" description="الافتراضي" />
        <Radio value="hard" label="صعب" disabled />
      </RadioGroup>
    );
  }

  it("is a named group; arrow keys move the selection (uncontrolled)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Group />);
    expect(screen.getByRole("group", { name: "المستوى" })).toBeTruthy();
    const easy = screen.getByRole("radio", { name: "سهل" });
    expect(easy).toHaveProperty("checked", true);
    await user.tab();
    expect(document.activeElement).toBe(easy);
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("radio", { name: "متوسط" })).toHaveProperty("checked", true);
    expect((await axe(container, AXE)).violations).toEqual([]);
  });

  it("is controlled through value / onValueChange", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Group value="easy" onValueChange={onValueChange} />);
    await user.click(screen.getByText("متوسط"));
    expect(onValueChange).toHaveBeenCalledWith("medium");
    expect(screen.getByRole("radio", { name: "سهل" })).toHaveProperty("checked", true);
  });

  it("skips disabled options and reports a group error", async () => {
    const user = userEvent.setup();
    render(<Group error="اختر مستوى." />);
    const hard = screen.getByRole("radio", { name: "صعب" });
    await user.click(hard);
    expect(hard).toHaveProperty("checked", false);
    expect(screen.getByRole("group", { name: "المستوى" }).getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(screen.getByText("اختر مستوى.")).toBeTruthy();
  });

  it("throws outside a RadioGroup", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Radio value="a" label="A" />)).toThrow(/RadioGroup/);
  });

  it("RadioMark can leave the focus ring to its row", () => {
    const { container } = render(<RadioMark focusRing={false} />);
    expect(classes(container.firstElementChild as Element)).not.toContain("peer-focus-visible");
  });
});

describe("Switch (O-5)", () => {
  it("is a named switch toggled by click, Space and Enter (uncontrolled)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Switch aria-label="الإشعارات" />);
    const sw = screen.getByRole("switch", { name: "الإشعارات" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    await user.click(sw);
    expect(sw.getAttribute("aria-checked")).toBe("true");
    sw.focus();
    await user.keyboard(" ");
    expect(sw.getAttribute("aria-checked")).toBe("false");
    await user.keyboard("{Enter}");
    expect(sw.getAttribute("aria-checked")).toBe("true");
    expect(classes(sw)).toContain("focus-visible:outline-2");
    expect((await axe(container, AXE)).violations).toEqual([]);
  });

  it("is controlled through checked / onCheckedChange", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="A" checked onCheckedChange={onCheckedChange} />);
    await user.click(screen.getByRole("switch", { name: "A" }));
    expect(onCheckedChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("switch", { name: "A" }).getAttribute("aria-checked")).toBe("true");
  });

  it("does nothing when disabled", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch aria-label="A" disabled onCheckedChange={onCheckedChange} />);
    await user.click(screen.getByRole("switch", { name: "A" }));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("places the thumb with logical properties (mirrors in RTL)", () => {
    render(<Switch aria-label="A" defaultChecked />);
    const thumb = screen.getByRole("switch").firstElementChild as Element;
    expect(classes(thumb)).toContain("start-[23px]");
    expect(classes(thumb)).not.toMatch(/\b(left|right)-/);
  });
});

describe("Tooltip (O-6)", () => {
  function Demo() {
    return (
      <Tooltip content="نسخ الرابط">
        {(props) => (
          <button type="button" aria-label="نسخ" {...props}>
            ⧉
          </button>
        )}
      </Tooltip>
    );
  }

  it("describes its trigger, opens on keyboard focus and closes on Escape and blur", async () => {
    const user = userEvent.setup();
    render(<Demo />);
    const tip = screen.getByRole("tooltip", { hidden: true });
    const button = screen.getByRole("button", { name: "نسخ" });
    expect(button.getAttribute("aria-describedby")).toBe(tip.id);
    expect(tip.hidden).toBe(true);
    await user.tab();
    expect(tip.hidden).toBe(false);
    await user.keyboard("{Escape}");
    expect(tip.hidden).toBe(true);
    await user.tab();
    await user.tab({ shift: true });
    expect(tip.hidden).toBe(false);
    await user.tab();
    expect(tip.hidden).toBe(true);
  });

  it("keeps the trigger's own accessible name", () => {
    render(<Demo />);
    expect(screen.getByRole("button", { name: "نسخ" })).toBeTruthy();
  });
});

describe("Badge (O-7)", () => {
  it("renders every tone as a static label; tinted accent tones drop their tint in Light", async () => {
    const { container } = render(
      <>
        {(["sky", "info", "success", "danger", "warning", "neutral"] as const).map((t) => (
          <Badge key={t} tone={t} icon="star">
            {t}
          </Badge>
        ))}
      </>,
    );
    expect(classes(screen.getByText("info"))).toContain("light:bg-transparent");
    expect(classes(screen.getByText("success"))).toContain("light:bg-transparent");
    expect(classes(screen.getByText("danger"))).toContain("light:bg-transparent");
    expect(classes(screen.getByText("warning"))).toContain("light:bg-transparent");
    expect(classes(screen.getByText("sky"))).not.toContain("light:");
    expect(classes(screen.getByText("neutral"))).toContain("text-text-secondary");
    expect(container.querySelectorAll("svg")).toHaveLength(6);
    expect((await axe(container, AXE)).violations).toEqual([]);
  });

  it("defaults to neutral and stays separate from StatusBadge", () => {
    render(
      <>
        <Badge>n</Badge>
        <StatusBadge status="ready">r</StatusBadge>
      </>,
    );
    expect(classes(screen.getByText("n"))).toContain("bg-text-primary/4");
    expect(screen.getByText("r").parentElement?.querySelector("span[aria-hidden]")).toBeTruthy();
  });
});
