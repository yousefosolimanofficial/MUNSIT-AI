import type { LectureSlide, LectureSlideDiagram } from "../model/detail";

/*
 * Slide artwork for the Slides Viewer (Figma `2294:2306`, BST sample deck "editable shapes +
 * text"). Drawn as one SVG in the 720 × 405 slide space so the main slide and the 174 × 98
 * thumbnails scale the same artwork. Node centres, sizes (46) and text positions are taken from
 * the Figma frame (`2294:815`; thumbnails `2294:855`…`2294:917` scaled by 720 / 174).
 *
 * The slide is lecture content, like a projected image: its layout does not mirror with the UI
 * direction. Colours use semantic tokens so it follows the active theme.
 */

type Point = readonly [x: number, y: number];
interface Diagram {
  readonly nodes: Readonly<Record<string, Point>>;
  readonly edges: readonly (readonly [string, string])[];
  /** Nodes and edges on the highlighted path (search example). */
  readonly path?: readonly string[];
  readonly labels?: readonly { readonly text: string; readonly at: Point }[];
}

const FULL_TREE: Diagram["nodes"] = {
  "50": [469, 149],
  "30": [379, 224],
  "70": [559, 224],
  "20": [329, 304],
  "40": [429, 304],
  "60": [509, 304],
  "80": [609, 304],
};
const FULL_EDGES: Diagram["edges"] = [
  ["50", "30"],
  ["50", "70"],
  ["30", "20"],
  ["30", "40"],
  ["70", "60"],
  ["70", "80"],
];

const DIAGRAMS: Record<LectureSlideDiagram, Diagram> = {
  overview: { nodes: FULL_TREE, edges: FULL_EDGES, path: ["50"] },
  search: { nodes: FULL_TREE, edges: FULL_EDGES, path: ["50", "30", "40"] },
  property: {
    nodes: { "50": [359, 169], "30": [229, 289], "70": [489, 289] },
    edges: [
      ["50", "30"],
      ["50", "70"],
    ],
    path: ["50"],
    labels: [
      { text: "< 50", at: [248, 222] },
      { text: "> 50", at: [450, 222] },
    ],
  },
  unbalanced: {
    nodes: { "10": [249, 159], "20": [329, 214], "30": [409, 269], "40": [489, 324] },
    edges: [
      ["10", "20"],
      ["20", "30"],
      ["30", "40"],
    ],
  },
};

const R = 23;

function onPath(path: readonly string[] | undefined, a: string, b?: string): boolean {
  if (!path) return false;
  if (b === undefined) return path.includes(a);
  const i = path.indexOf(a);
  return i >= 0 && path[i + 1] === b;
}

export function SlideArt({
  slide,
  footer,
  className = "",
}: {
  slide: LectureSlide;
  footer: string;
  className?: string;
}) {
  const d = slide.diagram ? DIAGRAMS[slide.diagram] : null;
  return (
    <svg
      viewBox="0 0 720 405"
      style={{ direction: "ltr" }}
      role="img"
      aria-label={`${slide.title} — ${slide.caption}`}
      className={`block h-auto w-full ${className}`}
      data-slide-art={slide.diagram ?? "text"}
    >
      <defs>
        <radialGradient id={`glow-${slide.id}`} cx="0.17" cy="0" r="0.45">
          <stop
            offset="0"
            className="[stop-color:var(--color-accent-electric-sky)]"
            stopOpacity="0.22"
          />
          <stop
            offset="1"
            className="[stop-color:var(--color-accent-electric-sky)]"
            stopOpacity="0"
          />
        </radialGradient>
      </defs>
      <rect width="720" height="405" className="fill-surface-ink" />
      <rect width="720" height="405" fill={`url(#glow-${slide.id})`} />
      <text
        x="679"
        y="54"
        textAnchor="end"
        className="fill-text-primary font-inter text-[26px] font-semibold"
      >
        {slide.title}
      </text>
      <text x="679" y="88" textAnchor="end" className="fill-text-secondary text-[15px]">
        {slide.caption}
      </text>
      {d ? (
        <g>
          {d.edges.map(([a, b]) => {
            const [x1, y1] = d.nodes[a] ?? [0, 0];
            const [x2, y2] = d.nodes[b] ?? [0, 0];
            const hot = onPath(d.path, a, b);
            return (
              <line
                key={`${a}-${b}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth={hot ? 2.5 : 1.5}
                className={hot ? "stroke-accent-electric-sky" : "stroke-text-primary/25"}
              />
            );
          })}
          {Object.entries(d.nodes).map(([label, [x, y]]) => {
            const hot = onPath(d.path, label);
            return (
              <g key={label}>
                <circle
                  cx={x}
                  cy={y}
                  r={R}
                  strokeWidth="1.5"
                  className={
                    hot
                      ? "fill-accent-electric-sky stroke-accent-electric-sky"
                      : "fill-accent-electric-sky/14 stroke-accent-electric-sky/60"
                  }
                />
                <text
                  x={x}
                  y={y + 5}
                  textAnchor="middle"
                  className={`font-inter text-[15px] font-semibold ${hot ? "fill-on-accent" : "fill-text-primary"}`}
                >
                  {label}
                </text>
              </g>
            );
          })}
          {d.labels?.map((l) => (
            <text
              key={l.text}
              x={l.at[0]}
              y={l.at[1]}
              textAnchor="middle"
              className="fill-accent-info-blue font-mono text-[14px]"
            >
              {l.text}
            </text>
          ))}
        </g>
      ) : null}
      <text x="27" y="386" className="fill-text-muted-readable font-mono text-[10px]">
        {footer}
      </text>
    </svg>
  );
}
