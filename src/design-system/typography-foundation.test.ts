import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "tailwindcss";
import { beforeAll, describe, expect, it } from "vitest";

/*
 * Foundation typography tokens (Phase 09) against the Figma values recorded in
 * docs/design-values.md §0.4.2. The docs are the expected values; the CSS must define exactly the
 * tokenized styles, no extras.
 */

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const read = (path: string): string => readFileSync(path, "utf8");

const designValues = read(join(root, "docs/design-values.md"));
const foundationCss = read(join(here, "typography-foundation.css"));

/** Foundation styles tokenized in typography-foundation.css. */
const TOKENIZED = ["Heading / Small"];

const expected = TOKENIZED.map((style) => {
  const row = designValues.split("\n").find((line) => line.startsWith(`| ${style} `));
  if (!row) throw new Error(`design-values row missing: ${style}`);
  const cells = row.split("|").map((c) => c.trim());
  return {
    style,
    token: `--text-${style.toLowerCase().replace(/\s*\/\s*/g, "-")}`,
    family: cells[2] ?? "",
    weight: cells[3]?.match(/\b(\d{3})\b/)?.[1] ?? "",
    size: `${cells[4]}px`,
    lineHeight: String(Number((cells[5] ?? "").replace("%", "")) / 100),
    tracking: `${cells[6]}px`,
  };
});

function value(css: string, name: string): string | undefined {
  const escaped = name.replace(/[-]/g, "\\-");
  return css.match(new RegExp(`${escaped}:\\s*([^;]+);`))?.[1]?.trim();
}

describe("Foundation typography tokens match design-values (Figma)", () => {
  it("Heading / Small is recorded as Inter Medium 500, 24 / 115%, tracking 0", () => {
    expect(expected[0]).toMatchObject({
      token: "--text-heading-small",
      family: "Inter",
      weight: "500",
      size: "24px",
      lineHeight: "1.15",
      tracking: "0px",
    });
  });

  it("typography-foundation.css defines exactly the tokenized styles, no extras", () => {
    const defined = [...foundationCss.matchAll(/(--text-[a-z0-9-]+?):\s*\d+px;/g)]
      .map((m) => m[1])
      .filter((name): name is string => name !== undefined && !name.slice(2).includes("--"));
    expect(defined.sort()).toEqual(expected.map((e) => e.token).sort());
  });

  it.each(expected)("$style — $size / $lineHeight, weight $weight, tracking $tracking", (e) => {
    expect(value(foundationCss, e.token)).toBe(e.size);
    expect(value(foundationCss, `${e.token}--line-height`)).toBe(e.lineHeight);
    expect(value(foundationCss, `${e.token}--letter-spacing`)).toBe(e.tracking);
    expect(value(foundationCss, `${e.token}--font-weight`)).toBe(e.weight);
  });
});

describe("Foundation utilities compile (real Tailwind compiler, globals.css entry)", () => {
  let css = "";
  beforeAll(async () => {
    const entry = join(root, "src/app/globals.css");
    const compiler = await compile(read(entry), {
      base: dirname(entry),
      loadStylesheet: async (id, base) => {
        const path =
          id === "tailwindcss"
            ? join(root, "node_modules/tailwindcss/index.css")
            : resolve(base, id);
        return { path, base: dirname(path), content: read(path) };
      },
    });
    css = compiler.build(["text-heading-small", "text-heading-medium", "text-dashboard-body"]);
  });

  it("text-heading-small sets size, line height and weight; existing utilities are unchanged", () => {
    const rule = css.match(/\.text-heading-small\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("font-size: var(--text-heading-small)");
    expect(rule).toContain("var(--text-heading-small--line-height)");
    expect(rule).toContain("var(--text-heading-small--font-weight)");
    expect(css).toMatch(/\.text-heading-medium\s*\{/);
    expect(css).toMatch(/\.text-dashboard-body\s*\{/);
  });
});
