"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

import { getSessionView, signOut, type SessionView } from "@/api/adapters/bff";
import { getPathname } from "@/i18n/navigation";
import { ROUTES } from "@/i18n/routes";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { useToast } from "@/shared/patterns/Toast";
import { Avatar } from "@/shared/ui/Avatar";
import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItem, MenuSeparator } from "@/shared/ui/Menu";

import { SETTINGS_HREF } from "./shell-model";

/*
 * MUNSIT AI — user menu (Phase 05, D-S6, D-S9). Figma: `User Menu Trigger` (compact, 88 × 54:
 * Tablet `2224:401`, Mobile `2238:750`) and `User Menu` `2236:813`.
 *
 * - No user data exists (D-02): the trigger shows only the decorative Avatar placeholder and
 *   the chevron (the compact Figma trigger, on every breakpoint); no name or role, and the menu
 *   has no header.
 * - Trigger: radius 14, padding 6 / 10, gap 10, White 4% fill, 1px Sky 12%; Avatar 40;
 *   `chevDown` 16. No hover or pressed state is designed, so none is added (focus ring only).
 * - Menu (Phase 03 `account` variant): "الملف الشخصي" and "الإعدادات" both open the Settings root
 *   (D-S9) through the locale-aware router.
 * - Account header (Figma `Account` in `2236:813`: Avatar 40 + name + role, padding 10, gap 12,
 *   then a divider): shown only while the development-only BFF is enabled and the session view
 *   (`GET /api/auth/session`, display only) has a signed-in user with a name. The backend has no
 *   department, so the second line is the role alone. No data (signed out, outage): no header.
 * - Sign out (Figma: divider, then "تسجيل الخروج" in Coral Pulse): shown only when `signOut` is
 *   given, i.e. while the development-only BFF is enabled (ADR-005, D-02 amendment). It posts to
 *   the BFF logout route; only when the BFF confirms the cookie was cleared does it fully reload
 *   the localized Login page. If the BFF is unreachable, rejects or does not confirm, the user
 *   stays on the page and an Error toast says so; the item stays available to retry.
 */

export interface UserMenuProps {
  labels: {
    accountMenu: string;
    profile: string;
    settings: string;
    signOut?: { label: string; failed: string };
    roles?: { student: string; admin: string };
  };
}

/** Focus ring, D-B2 (same as Button). */
const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

const TRIGGER = [
  "flex h-[54px] shrink-0 cursor-pointer items-center gap-[10px] rounded-[14px] border px-[10px] py-[6px]",
  "border-accent-electric-sky/12 bg-text-primary/4 text-text-secondary",
  FOCUS_RING,
].join(" ");

export function UserMenu({ labels }: UserMenuProps) {
  // Guarded (Phase 06): an active navigation guard asks before leaving.
  const router = useGuardedRouter();
  const openSettings = () => router.push(SETTINGS_HREF);
  const view = useSessionView(labels.roles !== undefined);
  const header =
    labels.roles && view?.authenticated && view.name ? (
      // An unknown role is hidden rather than shown as an inaccurate label.
      <AccountHeader name={view.name} role={view.role ? labels.roles[view.role] : null} />
    ) : undefined;

  return (
    <Menu
      label={labels.accountMenu}
      variant="account"
      header={header}
      trigger={(props) => (
        <button {...props} type="button" aria-label={labels.accountMenu} className={TRIGGER}>
          <Avatar decorative size={40} />
          <Icon name="chevDown" size={16} className="shrink-0" />
        </button>
      )}
    >
      <MenuItem icon="user" onSelect={openSettings}>
        {labels.profile}
      </MenuItem>
      <MenuItem icon="settings" onSelect={openSettings}>
        {labels.settings}
      </MenuItem>
      {labels.signOut ? <SignOutItem labels={labels.signOut} /> : null}
    </Menu>
  );
}

/**
 * Divider + "تسجيل الخروج" (Coral Pulse). Only a confirmed sign-out leaves the page; otherwise the
 * session may still be valid, so the user stays where they are, signed in, sees the Error toast
 * (the shared notification system) and can try again from the same item.
 */
function SignOutItem({ labels }: { labels: { label: string; failed: string } }) {
  const locale = useLocale();
  const toast = useToast();
  const handleSignOut = async () => {
    if (await signOut()) {
      window.location.replace(getPathname({ href: ROUTES["auth.login"], locale }));
    } else {
      toast.show({ kind: "error", message: labels.failed });
    }
  };
  return (
    <>
      <MenuSeparator />
      <MenuItem icon="logout" tone="danger" onSelect={() => void handleSignOut()}>
        {labels.label}
      </MenuItem>
    </>
  );
}

/** Session view for display, read once on mount when `enabled` (the shell persists across pages). */
function useSessionView(enabled: boolean): SessionView | null {
  const [view, setView] = useState<SessionView | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void getSessionView().then((next) => {
      if (active) setView(next);
    });
    return () => {
      active = false;
    };
  }, [enabled]);
  return view;
}

/** Figma `Account` (outside `role="menu"`, non-interactive) followed by the account divider. */
function AccountHeader({ name, role }: { name: string; role: string | null }) {
  return (
    <>
      <div data-account-header="" className="flex items-center gap-[12px] p-[10px]">
        <Avatar decorative name={name} size={40} />
        <div className="flex min-w-0 flex-1 flex-col">
          {/* <bdi>: a Latin name stays LTR inside the Arabic layout; the line keeps its alignment. */}
          <span className="truncate text-dashboard-card-title text-text-primary">
            <bdi>{name}</bdi>
          </span>
          {role ? (
            <span className="truncate text-dashboard-caption text-text-secondary">{role}</span>
          ) : null}
        </div>
      </div>
      <div aria-hidden="true" className="h-px shrink-0 bg-accent-electric-sky/10" />
    </>
  );
}
