import Image from "next/image";

import { DashboardGreeting } from "./DashboardGreeting";
import { DASHBOARD_IMAGES } from "../model/dashboard-images";

/*
 * Welcome Hero (Figma: Desktop `2217:170`, Tablet in `2224:419`, Mobile in `2238:768`; First-Time
 * `2482:1627` / `2482:2174` / `2482:2684`). Values: docs/design-values.md §18.
 *
 * - Card: radius 24, 1px Electric Sky 18%, Deep Space fill with a Cobalt Edge 0 → 30% wash toward
 *   the text side (inline start). Mirrored in LTR, like the Sidebar Upgrade card.
 * - Text block: padding inline-start 32 / inline-end 12 (Mobile 18 / 6), gap 10, centred
 *   vertically. Title `Dashboard/Title L` (Mobile `Title M`), subtitle `Body` (Mobile `Caption`).
 * - Student visual at the inline end: 340 wide (Mobile 116), cover, with a Deep Space fade into the
 *   card (0 → 30% at 60% → 100%) toward the text.
 * - Hero Glow: Info Blue 12%, 360 × 240, blur 90, at Figma x 640 / y −120 (outside the card on
 *   Mobile, so not visible there, as drawn).
 * - Heights: 224 Desktop (the Quick Actions column), 208 Tablet, 128 Mobile; content-driven above.
 */

export interface WelcomeHeroCopy {
  greeting: string;
  greetingNoName: string;
  subtitle: string;
}

export interface WelcomeHeroProps {
  copy: WelcomeHeroCopy;
  sessionEnabled: boolean;
  previewName?: string;
  className?: string;
}

/*
 * The Cobalt wash. Figma interpolates its stops (Deep Space at 0% → Cobalt Edge at 30%) without
 * premultiplied alpha, so the Cobalt share grows as 0.3 × t² (about 5% where the image ends, not
 * the 12% of a linear CSS ramp). The stops at 25 / 50 / 75% (1.9 / 7.5 / 16.9%) reproduce that
 * curve. Written in full: Tailwind reads class names from source text.
 */
const CARD = [
  "relative isolate flex min-w-0 overflow-hidden",
  "min-h-[128px] rail:min-h-[208px] xl:min-h-[224px]",
  "rounded-[24px] border border-accent-electric-sky/18 bg-accent-deep-space",
  "rtl:bg-[linear-gradient(to_right,transparent,color-mix(in_srgb,var(--color-accent-cobalt-edge)_1.9%,transparent)_25%,color-mix(in_srgb,var(--color-accent-cobalt-edge)_7.5%,transparent)_50%,color-mix(in_srgb,var(--color-accent-cobalt-edge)_16.9%,transparent)_75%,color-mix(in_srgb,var(--color-accent-cobalt-edge)_30%,transparent))]",
  "ltr:bg-[linear-gradient(to_left,transparent,color-mix(in_srgb,var(--color-accent-cobalt-edge)_1.9%,transparent)_25%,color-mix(in_srgb,var(--color-accent-cobalt-edge)_7.5%,transparent)_50%,color-mix(in_srgb,var(--color-accent-cobalt-edge)_16.9%,transparent)_75%,color-mix(in_srgb,var(--color-accent-cobalt-edge)_30%,transparent))]",
].join(" ");

const GLOW =
  "pointer-events-none absolute -top-[120px] end-[640px] -z-10 h-[240px] w-[360px] rounded-full bg-accent-info-blue/12 blur-[90px]";

const TEXT = [
  "flex min-w-0 flex-1 flex-col justify-center gap-[10px]",
  "ps-[18px] pe-[6px] rail:ps-[32px] rail:pe-[12px]",
].join(" ");

const TITLE = "text-dashboard-title-m rail:text-dashboard-title-l text-text-primary";
const SUBTITLE = "text-dashboard-caption rail:text-dashboard-body text-text-secondary";

const VISUAL = "relative w-[116px] shrink-0 rail:w-[340px]";

const FADE = [
  "absolute inset-0",
  "from-accent-deep-space/0 via-accent-deep-space/30 via-60% to-accent-deep-space",
  "rtl:bg-linear-to-r ltr:bg-linear-to-l",
].join(" ");

export function WelcomeHero({ copy, sessionEnabled, previewName, className }: WelcomeHeroProps) {
  const image = DASHBOARD_IMAGES.welcome;
  return (
    <section
      data-dashboard-hero=""
      data-theme="dark"
      className={[CARD, className].filter(Boolean).join(" ")}
    >
      <div aria-hidden="true" className={GLOW} />
      <div className={TEXT}>
        <DashboardGreeting
          withName={copy.greeting}
          withoutName={copy.greetingNoName}
          sessionEnabled={sessionEnabled}
          {...(previewName !== undefined ? { previewName } : {})}
          className={TITLE}
        />
        <p className={SUBTITLE}>{copy.subtitle}</p>
      </div>
      <div aria-hidden="true" data-dashboard-hero-visual="" className={VISUAL}>
        <Image
          src={image.src}
          width={image.width}
          height={image.height}
          alt=""
          priority
          sizes="(min-width: 720px) 340px, 116px"
          className="absolute inset-0 size-full object-cover"
        />
        <div className={FADE} />
      </div>
    </section>
  );
}
