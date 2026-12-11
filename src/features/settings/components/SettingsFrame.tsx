import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { Icon } from "@/shared/ui/Icon";

import { activeNavFor, SETTINGS_NAV_ITEMS, type SettingsScreen } from "../model/settings";
import { FOCUS, type SettingsCopy, type SettingsLinks } from "./ui";

/*
 * Settings frame (Figma page 14, `Settings / Navigation` 2461:279, `Settings / Tabs` 2461:514).
 * - Desktop (≥ 80rem): content beside a vertical settings navigation at the inline start.
 * - Tablet (45–80rem): the same items as wrapping chips under the header.
 * - Mobile: no navigation on sub-pages, only "العودة للإعدادات" above the title; the Overview
 *   lists every section instead (see SettingsOverview).
 * "إدارة الحساب" has no screen of its own (nav-registry: unresolved); it links to the account
 * section of the Subscription screen, where Figma draws it.
 */

function asObject(href: SettingsLinks[SettingsScreen]) {
  return typeof href === "string" ? { pathname: href } : href;
}

export function SettingsFrame({
  copy,
  screen,
  links,
  title,
  subtitle,
  children,
}: {
  copy: SettingsCopy;
  screen: SettingsScreen;
  links: SettingsLinks;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const active = activeNavFor(screen);
  const item = (variant: "rail" | "chip") =>
    SETTINGS_NAV_ITEMS.map((n) => {
      const current = n.id === active;
      const href = links[n.screen];
      const target = n.id === "account" ? { href, hash: "account" } : { href };
      const base =
        variant === "rail"
          ? "flex h-[44px] items-center gap-[10px] rounded-[12px] px-[12px] text-dashboard-body"
          : "inline-flex h-[36px] items-center gap-[8px] rounded-full border px-[14px] text-dashboard-caption";
      const tone = current
        ? "border border-accent-electric-sky/45 bg-accent-electric-sky/10 text-accent-electric-sky"
        : variant === "rail"
          ? "border border-transparent text-text-primary hover:bg-text-primary/5"
          : "border-text-primary/12 bg-text-primary/4 text-text-primary hover:bg-text-primary/8";
      return (
        <li key={n.id}>
          <Link
            href={target.hash ? { ...asObject(target.href), hash: target.hash } : target.href}
            aria-current={current ? "page" : undefined}
            className={`${base} ${tone} ${FOCUS}`}
            data-settings-nav={n.id}
          >
            <Icon name={n.icon} size={18} />
            <span className="min-w-0 flex-1 truncate">{copy.nav[n.id].label}</span>
            {variant === "rail" ? (
              <Icon name="chevDown" size={14} className="-rotate-90 rtl:rotate-90 opacity-60" />
            ) : null}
          </Link>
        </li>
      );
    });

  return (
    <div className="flex min-w-0 flex-col gap-[20px]" data-settings-page={screen}>
      {screen !== "overview" ? (
        <Link
          href={links.overview}
          className={`flex h-[44px] items-center justify-center rounded-[12px] border border-accent-electric-sky/30 bg-accent-electric-sky/8 text-dashboard-body-medium text-accent-electric-sky rail:hidden ${FOCUS}`}
          data-settings-back=""
        >
          {copy.backToSettings}
        </Link>
      ) : null}
      <header className="flex flex-col gap-[6px]">
        <h1 className="text-dashboard-title-l text-text-primary">{title}</h1>
        <p className="text-dashboard-body text-text-secondary">{subtitle}</p>
      </header>

      <nav aria-label={copy.navLabel} className="hidden rail:block xl:hidden">
        <ul className="flex flex-wrap gap-[8px]">{item("chip")}</ul>
      </nav>

      <div className="grid min-w-0 items-start gap-[20px] xl:grid-cols-[216px_minmax(0,1fr)]">
        <nav
          aria-label={copy.navLabel}
          className="hidden rounded-[20px] border border-accent-electric-sky/12 bg-surface-obsidian/88 p-[10px] xl:block"
        >
          <ul className="flex flex-col gap-[4px]">{item("rail")}</ul>
        </nav>
        <div className="flex min-w-0 flex-col gap-[16px]">{children}</div>
      </div>
    </div>
  );
}
