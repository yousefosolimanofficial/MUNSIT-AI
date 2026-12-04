/*
 * Dashboard images (Dashboard D1). The Welcome Hero student illustration is Figma image
 * `ca12737f4e…` (1264 × 848 source), used by `2217:173` and every Welcome Hero instance.
 *
 * PROVISIONAL: the source file could not be exported (the Figma MCP asset export needs edit access).
 * This file is Figma's render of `2217:173` at its displayed size (340 × 222), so it is exact at
 * 1× and soft on high-density screens. Replace it with the 1264 × 848 original when the file owner
 * exports it (docs/design-values.md §18).
 */

export interface DashboardImage {
  src: string;
  width: number;
  height: number;
}

export const DASHBOARD_IMAGES = {
  welcome: { src: "/images/dashboard/welcome-student.png", width: 340, height: 222 },
} as const satisfies Record<string, DashboardImage>;
