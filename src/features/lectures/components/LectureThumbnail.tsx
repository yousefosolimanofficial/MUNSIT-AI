import Image from "next/image";

import type { LectureArt } from "../model/library";

/*
 * Lecture thumbnail (Figma `Thumbnail` in Lecture / Card `2260:1853`). Decorative: the card title
 * names the lecture, so the whole thumbnail is hidden from assistive technology.
 *
 * - Grid: 168 high, full width, radius 12, gradient 151°. List: 136 × 92, gradient 142°. 1px
 *   Sky 14% border; blurred Glow at the top inline-end corner (Figma SVG export).
 * - Art: the six verified Figma artworks (`2258:1038`, D-P10-5), 220 × 121 (Grid) or
 *   124 × 68.2 (List), centred. A lecture without art shows the gradient and glow only: a neutral
 *   fallback, no invented artwork.
 * - SVGs are served as files (`unoptimized`: no raster pipeline for vector art).
 * - Never mirrored: artwork and glow are drawn the same in RTL and LTR. The glow sits physically
 *   where Figma draws it (left in the RTL frame), so it uses `left` on purpose.
 */

export type ThumbnailLayout = "grid" | "list";

const ART_SRC: Record<LectureArt, string> = {
  bst: "/images/lectures/bst.svg",
  avl: "/images/lectures/avl.svg",
  inheritance: "/images/lectures/inheritance.svg",
  derivatives: "/images/lectures/derivatives.svg",
  integration: "/images/lectures/integration.svg",
  ai: "/images/lectures/ai.svg",
};

/* Gradient stops from Figma (`rgb(2,25,59)` 1.42%, `rgb(11,39,102)` 41.1%, `rgb(10,16,32)` 69.5%):
 * local component constants, not tokens. */
const FRAME: Record<ThumbnailLayout, string> = {
  grid: "h-[168px] w-full bg-[linear-gradient(151deg,rgb(2_25_59)_1.42%,rgb(11_39_102)_41.1%,rgb(10_16_32)_69.5%)]",
  list: "h-[92px] w-[136px] shrink-0 bg-[linear-gradient(142deg,rgb(2_25_59)_1.42%,rgb(11_39_102)_41.1%,rgb(10_16_32)_69.5%)]",
};

/* Glow box including its blur bleed (Figma: 191.95 × 134.4 at 156.05 / −51.4 with 29.76% / 20.84%
 * bleed; List 92.4 × 78.4 at 74.6 / −30.4 with 51.02% / 43.29% bleed). */
const GLOW: Record<
  ThumbnailLayout,
  { src: string; width: number; height: number; className: string }
> = {
  grid: {
    src: "/images/lectures/glow-grid.svg",
    width: 272,
    height: 214,
    className: "left-[116.05px] top-[-91.4px] h-[214.4px] w-[271.95px]",
  },
  list: {
    src: "/images/lectures/glow-list.svg",
    width: 172,
    height: 158,
    className: "left-[34.6px] top-[-70.4px] h-[158.4px] w-[172.4px]",
  },
};

const ART_SIZE: Record<ThumbnailLayout, string> = {
  grid: "h-[121px] w-[220px]",
  list: "h-[68.2px] w-[124px]",
};

export function LectureThumbnail({
  art,
  layout,
}: {
  art: LectureArt | null;
  layout: ThumbnailLayout;
}) {
  return (
    <div
      aria-hidden="true"
      data-lecture-thumbnail={art ?? "fallback"}
      className={`relative overflow-hidden rounded-[12px] border border-accent-electric-sky/14 ${FRAME[layout]}`}
    >
      <Image
        src={GLOW[layout].src}
        alt=""
        width={GLOW[layout].width}
        height={GLOW[layout].height}
        unoptimized
        className={`pointer-events-none absolute max-w-none ${GLOW[layout].className}`}
      />
      {art ? (
        <Image
          src={ART_SRC[art]}
          alt=""
          width={220}
          height={121}
          unoptimized
          className={`pointer-events-none absolute top-1/2 left-1/2 max-w-none -translate-1/2 ${ART_SIZE[layout]}`}
        />
      ) : null}
    </div>
  );
}
