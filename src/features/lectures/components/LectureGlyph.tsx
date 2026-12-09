/*
 * Three control glyphs drawn inline on Figma page 04 that are not in the shared icon library
 * (`src/design-system/icons`): View Switcher List / Grid (`2261:1433`, `2261:1437`, 18 × 18) and
 * the Mobile Filter Button (`2269:2074`, 20 × 20). Geometry is copied unchanged from the Figma SVG
 * exports (docs/design-values.md §19); only the stroke colour is `currentColor`. They stay
 * feature-local until the library adopts them. Decorative: the button carries the name.
 */

type GlyphName = "list" | "grid" | "filter";

const STROKE = {
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const GLYPHS: Record<GlyphName, { size: number; strokeWidth: string; paths: readonly string[] }> = {
  list: {
    size: 18,
    strokeWidth: "1.3125",
    paths: [
      "M6.75 4.875H15.375M6.75 9H15.375M6.75 13.125H15.375",
      "M2.85 4.875H2.8575M2.85 9H2.8575M2.85 13.125H2.8575",
    ],
  },
  grid: {
    size: 18,
    strokeWidth: "1.3125",
    paths: [
      "M3.975 2.625H6.525C7.27058 2.625 7.875 3.22942 7.875 3.975V6.525C7.875 7.27058 7.27058 7.875 6.525 7.875H3.975C3.22942 7.875 2.625 7.27058 2.625 6.525V3.975C2.625 3.22942 3.22942 2.625 3.975 2.625Z",
      "M11.475 2.625H14.025C14.7706 2.625 15.375 3.22942 15.375 3.975V6.525C15.375 7.27058 14.7706 7.875 14.025 7.875H11.475C10.7294 7.875 10.125 7.27058 10.125 6.525V3.975C10.125 3.22942 10.7294 2.625 11.475 2.625Z",
      "M3.975 10.125H6.525C7.27058 10.125 7.875 10.7294 7.875 11.475V14.025C7.875 14.7706 7.27058 15.375 6.525 15.375H3.975C3.22942 15.375 2.625 14.7706 2.625 14.025V11.475C2.625 10.7294 3.22942 10.125 3.975 10.125Z",
      "M11.475 10.125H14.025C14.7706 10.125 15.375 10.7294 15.375 11.475V14.025C15.375 14.7706 14.7706 15.375 14.025 15.375H11.475C10.7294 15.375 10.125 14.7706 10.125 14.025V11.475C10.125 10.7294 10.7294 10.125 11.475 10.125Z",
    ],
  },
  filter: {
    size: 20,
    strokeWidth: "1.45833",
    paths: [
      "M3.33333 5H10M15 5H16.6667M3.33333 10H5M10 10H16.6667M3.33333 15H11.6667",
      "M14.1667 5C14.1667 5.92047 13.4205 6.66667 12.5 6.66667C11.5795 6.66667 10.8333 5.92047 10.8333 5C10.8333 4.07953 11.5795 3.33333 12.5 3.33333C13.4205 3.33333 14.1667 4.07953 14.1667 5Z",
      "M9.16667 10C9.16667 10.9205 8.42047 11.6667 7.5 11.6667C6.57953 11.6667 5.83333 10.9205 5.83333 10C5.83333 9.07953 6.57953 8.33333 7.5 8.33333C8.42047 8.33333 9.16667 9.07953 9.16667 10Z",
      "M15.8333 15C15.8333 15.9205 15.0871 16.6667 14.1667 16.6667C13.2462 16.6667 12.5 15.9205 12.5 15C12.5 14.0795 13.2462 13.3333 14.1667 13.3333C15.0871 13.3333 15.8333 14.0795 15.8333 15Z",
    ],
  },
};

export function LectureGlyph({ name }: { name: GlyphName }) {
  const glyph = GLYPHS[name];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={glyph.size}
      height={glyph.size}
      viewBox={`0 0 ${glyph.size} ${glyph.size}`}
      fill="none"
      className="shrink-0"
    >
      {glyph.paths.map((d) => (
        <path key={d} d={d} strokeWidth={glyph.strokeWidth} {...STROKE} />
      ))}
    </svg>
  );
}
