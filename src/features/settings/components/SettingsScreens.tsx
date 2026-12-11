"use client";

import Image from "next/image";
import { useId, useState, type FormEvent, type ReactNode } from "react";

import type { IconName } from "@/design-system/icons/manifest";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { useNavigationGuard } from "@/shared/hooks/useNavigationGuard";
import { useToast } from "@/shared/patterns/Toast";
import {
  PREFERENCE_OPTIONS,
  useLearningPreferences,
  type LearningPreferences,
} from "@/shared/preferences/learning-preferences";
import { THEME_PREFERENCES } from "@/shared/theme/theme";
import { useThemePreference } from "@/shared/theme/useTheme";
import { Avatar } from "@/shared/ui/Avatar";
import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";
import { Icon } from "@/shared/ui/Icon";
import { Input } from "@/shared/ui/Input";

import {
  deleteConfirmed,
  SETTINGS_NAV_ITEMS,
  validatePassword,
  validateProfile,
  validateProfileField,
  type PasswordErrors,
  type PasswordForm,
  type ProfileErrors,
  type SettingsProfile,
} from "../model/settings";
import { SETTINGS_SESSIONS_FIXTURE } from "../model/settings.fixture";
import {
  fill,
  FOCUS,
  NOTE,
  OPTION,
  OPTION_LINK,
  PANEL,
  UNAVAILABLE,
  type SettingsCopy,
  type SettingsLinks,
} from "./ui";

/*
 * Settings screens (Figma page 14). `profile` is present only in the dev demo; production passes
 * none, and every account-dependent section renders its unavailable state. Local preferences
 * (theme, app language, learning defaults) work in both.
 */

type Common = { copy: SettingsCopy; links: SettingsLinks };

function Note({ children }: { children: ReactNode }) {
  return (
    <p className={NOTE}>
      <Icon name="alert" size={16} className="mt-[1px] shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function Section({
  title,
  hint,
  id,
  children,
}: {
  title: string;
  hint?: string;
  id?: string;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section id={id} aria-labelledby={headingId} className={`${PANEL} scroll-mt-[96px]`}>
      <div className="flex flex-col gap-[4px]">
        <h2 id={headingId} className="text-dashboard-title-m text-text-primary">
          {title}
        </h2>
        {hint ? <p className="text-dashboard-caption text-text-secondary">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function SettingsUnavailable({ message }: { message: string }) {
  return (
    <section className={PANEL} role="status" data-settings-unavailable="">
      <p className="flex items-start gap-[10px] text-dashboard-body text-text-secondary">
        <Icon name="alert" size={20} className="mt-[2px] shrink-0 text-semantic-warning" />
        {message}
      </p>
    </section>
  );
}

/** Honest outcome of an operation that needs the server: nothing changed. */
function UnavailableDialog({
  open,
  onOpenChange,
  title,
  body,
  closeLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body: string;
  closeLabel: string;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={body}
      icon="alert"
      tone="danger"
      width={420}
      closeLabel={closeLabel}
      actions={
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => onOpenChange(false)}
          data-settings-dialog-close=""
        >
          {closeLabel}
        </Button>
      }
    >
      {null}
    </Dialog>
  );
}

/* ------------------------------------------------------------------ Overview */

export function SettingsOverview({ copy, links, profile }: Common & { profile?: SettingsProfile }) {
  const shortcuts = SETTINGS_NAV_ITEMS.filter((n) => n.id !== "profile" && n.id !== "account");
  return (
    <>
      {profile ? (
        <section
          className={`${PANEL} rail:flex-row rail:items-center rail:justify-between`}
          aria-label={copy.nav.profile.label}
          data-settings-profile-card=""
        >
          <div className="flex min-w-0 items-center gap-[16px]">
            <Avatar size={96} name={profile.name} />
            <div className="flex min-w-0 flex-col gap-[6px]">
              <p className="text-dashboard-title-l text-text-primary">{profile.name}</p>
              <p dir="ltr" className="text-start text-dashboard-meta text-text-secondary">
                {profile.email}
              </p>
              <span className="self-start rounded-full border border-accent-success-green/35 bg-accent-success-green/10 px-[10px] py-[2px] text-dashboard-meta text-accent-success-green">
                <bdi>{profile.plan}</bdi>
              </span>
            </div>
          </div>
          <Link
            href={links.profile}
            className={`inline-flex h-[44px] items-center justify-center rounded-[12px] bg-accent-electric-sky px-[18px] text-dashboard-button text-on-accent ${FOCUS}`}
            data-settings-edit=""
          >
            {copy.overview.edit}
          </Link>
        </section>
      ) : (
        <SettingsUnavailable message={copy.overview.profileUnavailable} />
      )}

      <section
        aria-labelledby="settings-shortcuts"
        className="hidden flex-col gap-[12px] rail:flex"
      >
        <h2 id="settings-shortcuts" className="text-dashboard-body-medium text-text-primary">
          {copy.overview.shortcuts}
        </h2>
        <ul className="grid gap-[12px] rail:grid-cols-2">
          {shortcuts.map((n) => (
            <li key={n.id}>
              <ShortcutRow copy={copy} id={n.id} icon={n.icon} href={links[n.screen]} />
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="settings-mobile-list"
        className="flex flex-col gap-[12px] rail:hidden"
      >
        <h2 id="settings-mobile-list" className="text-dashboard-body-medium text-text-primary">
          {copy.overview.mobileList}
        </h2>
        <ul className="flex flex-col gap-[10px]" data-settings-mobile-list="">
          {SETTINGS_NAV_ITEMS.map((n) => (
            <li key={n.id}>
              <ShortcutRow
                copy={copy}
                id={n.id}
                icon={n.icon}
                href={n.id === "profile" ? links.profile : links[n.screen]}
              />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ShortcutRow({
  copy,
  id,
  icon,
  href,
}: {
  copy: SettingsCopy;
  id: keyof SettingsCopy["nav"];
  icon: IconName;
  href: SettingsLinks[keyof SettingsLinks];
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-[62px] items-center gap-[12px] rounded-[16px] border border-text-primary/10 bg-surface-obsidian/88 px-[14px] py-[10px] hover:border-accent-electric-sky/30 ${FOCUS}`}
      data-settings-shortcut={id}
    >
      <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[10px] bg-accent-electric-sky/12 text-accent-electric-sky">
        <Icon name={icon} size={18} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="text-dashboard-body-medium text-text-primary">{copy.nav[id].label}</span>
        <span className="text-dashboard-caption text-text-secondary">{copy.nav[id].hint}</span>
      </span>
      <Icon name="chevDown" size={14} className="-rotate-90 text-text-secondary rtl:rotate-90" />
    </Link>
  );
}

/* ------------------------------------------------------------------ Edit profile */

export function SettingsEditProfile({
  copy,
  profile,
}: {
  copy: SettingsCopy;
  profile?: SettingsProfile;
}) {
  if (!profile) return <SettingsUnavailable message={copy.overview.profileUnavailable} />;
  return <EditProfileForm copy={copy} profile={profile} />;
}

function EditProfileForm({ copy, profile }: { copy: SettingsCopy; profile: SettingsProfile }) {
  const t = copy.profile;
  const [draft, setDraft] = useState(profile);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [failed, setFailed] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const dirty = (Object.keys(profile) as (keyof SettingsProfile)[]).some(
    (k) => draft[k] !== profile[k],
  );
  useNavigationGuard({ when: dirty, kind: "unsaved" });

  const set = (key: keyof SettingsProfile, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if ((key === "name" || key === "email") && errors[key] && !validateProfileField(key, value)) {
      setErrors((e) => ({ ...e, [key]: undefined }));
    }
  };
  const blur = (key: "name" | "email") =>
    setErrors((e) => ({ ...e, [key]: validateProfileField(key, draft[key]) }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validateProfile(draft);
    setErrors(next);
    if (next.name || next.email) return;
    setFailed(true); // No backend: the profile is never updated.
  };

  return (
    <>
      <Section title={t.photo}>
        <div className="flex flex-col gap-[16px] rail:flex-row rail:items-center rail:justify-between">
          <Avatar size={96} name={draft.name || profile.name} />
          <div className="flex flex-wrap gap-[10px]">
            <Button onClick={() => setAvatarOpen(true)} data-settings-photo="">
              {t.changePhoto}
            </Button>
            <Button
              variant="secondary"
              aria-disabled="true"
              aria-description={copy.unavailableAction}
              className={UNAVAILABLE}
            >
              {t.deletePhoto}
            </Button>
            <Button
              variant="secondary"
              aria-disabled="true"
              aria-description={copy.unavailableAction}
              className={UNAVAILABLE}
            >
              {t.previewPhoto}
            </Button>
          </div>
        </div>
      </Section>

      <Section title={t.details} hint={t.detailsHint}>
        <form
          noValidate
          onSubmit={submit}
          className="flex flex-col gap-[16px]"
          data-settings-profile-form=""
        >
          <div className="grid gap-[16px] rail:grid-cols-2">
            <Input
              label={t.fullName}
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              onBlur={() => blur("name")}
              error={errors.name ? t[errors.name] : undefined}
              autoComplete="name"
              required
              data-settings-name=""
            />
            <Input
              label={t.email}
              type="email"
              dir="ltr"
              value={draft.email}
              onChange={(e) => set("email", e.target.value)}
              onBlur={() => blur("email")}
              error={errors.email ? t[errors.email] : undefined}
              autoComplete="email"
              required
              data-settings-email=""
            />
            <Input
              label={t.university}
              value={draft.university}
              onChange={(e) => set("university", e.target.value)}
            />
            <Input
              label={t.major}
              value={draft.major}
              onChange={(e) => set("major", e.target.value)}
            />
            <Input
              label={t.year}
              value={draft.year}
              onChange={(e) => set("year", e.target.value)}
            />
          </div>
          {dirty ? (
            <p
              role="status"
              className="text-dashboard-caption text-semantic-warning"
              data-settings-unsaved=""
            >
              {t.unsaved}
            </p>
          ) : null}
          <div className="flex flex-col gap-[10px] rail:flex-row">
            <Button type="submit" data-settings-save="">
              {t.save}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setDraft(profile);
                setErrors({});
              }}
              data-settings-cancel=""
            >
              {t.cancel}
            </Button>
          </div>
        </form>
      </Section>

      <UnavailableDialog
        open={failed}
        onOpenChange={setFailed}
        title={t.saveFailedTitle}
        body={t.saveFailedBody}
        closeLabel={copy.dialog.close}
      />
      <Dialog
        open={avatarOpen}
        onOpenChange={setAvatarOpen}
        title={t.avatarTitle}
        description={t.avatarBody}
        icon="user"
        width={440}
        closeLabel={copy.dialog.close}
        actions={
          <Button variant="secondary" className="w-full" onClick={() => setAvatarOpen(false)}>
            {copy.dialog.cancel}
          </Button>
        }
      >
        <div className="flex flex-col items-center gap-[12px]" data-settings-avatar-dialog="">
          <Avatar size={96} name={profile.name} />
          {[t.avatarUpload, t.avatarPreview, t.avatarDelete].map((label) => (
            <Button
              key={label}
              variant="secondary"
              className={`w-full ${UNAVAILABLE}`}
              aria-disabled="true"
              aria-description={copy.unavailableAction}
            >
              {label}
            </Button>
          ))}
          <p className="text-center text-dashboard-caption text-text-secondary">
            {t.avatarUnavailable}
          </p>
        </div>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ Preferences */

function OptionGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
  columns,
  render,
  attr,
}: {
  legend: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
  columns: string;
  render: (option: T) => ReactNode;
  attr: string;
}) {
  const name = useId();
  return (
    <fieldset className="flex min-w-0 flex-col">
      <legend className="mb-[10px] text-dashboard-caption text-text-secondary">{legend}</legend>
      <div className={`grid gap-[10px] ${columns}`}>
        {options.map((o) => (
          <label key={o} className={OPTION} data-settings-option={`${attr}:${o}`}>
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === o}
              onChange={() => onChange(o)}
            />
            {value === o ? <Icon name="check" size={16} /> : null}
            {render(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const AVATAR_IMAGES = {
  adam: "/images/tutor/adam.png",
  nour: "/images/tutor/nour.png",
  munsit: "/images/tutor/munsit.png",
} as const;
const AVATAR_NAMES = { adam: "Adam", nour: "Nour", munsit: "Munsit" } as const;

export function SettingsPreferences({
  copy,
  locale,
  selfHref,
}: {
  copy: SettingsCopy;
  locale: AppLocale;
  selfHref: SettingsLinks[keyof SettingsLinks];
}) {
  const t = copy.preferences;
  const [stored, save] = useLearningPreferences();
  const [draft, setDraft] = useState<LearningPreferences | null>(null);
  const [theme, setTheme] = useThemePreference();
  const { show } = useToast();
  const value = draft ?? stored;
  const set = <K extends keyof LearningPreferences>(key: K, next: LearningPreferences[K]) =>
    setDraft({ ...value, [key]: next });
  useNavigationGuard({ when: draft !== null, kind: "unsaved" });

  const cols3 = "grid-cols-1 min-[22rem]:grid-cols-3";
  return (
    <>
      <Section title={t.language} hint={t.languageHint}>
        <div className="flex flex-col gap-[16px]">
          <div className="flex min-w-0 flex-col">
            <p
              id="settings-app-language"
              className="mb-[10px] text-dashboard-caption text-text-secondary"
            >
              {t.appLanguage}
            </p>
            <div
              role="group"
              aria-labelledby="settings-app-language"
              className="grid grid-cols-2 gap-[10px]"
            >
              {(["ar", "en"] as const).map((l) => {
                const current = l === locale;
                return (
                  <Link
                    key={l}
                    href={selfHref}
                    locale={current ? undefined : l}
                    aria-current={current ? "true" : undefined}
                    lang={l}
                    className={`${OPTION_LINK} ${FOCUS}`}
                    data-settings-app-language={l}
                  >
                    {current ? <Icon name="check" size={16} /> : null}
                    {t.explanationLanguages[l]}
                  </Link>
                );
              })}
            </div>
          </div>
          <OptionGroup
            legend={t.explanationLanguage}
            options={PREFERENCE_OPTIONS.explanationLanguage}
            value={value.explanationLanguage}
            onChange={(v) => set("explanationLanguage", v)}
            columns={cols3}
            attr="explanationLanguage"
            render={(o) => (
              <span lang={o === "content" ? undefined : o}>{t.explanationLanguages[o]}</span>
            )}
          />
        </div>
      </Section>

      <Section title={t.tutor} hint={t.tutorHint}>
        <OptionGroup
          legend={t.avatar}
          options={PREFERENCE_OPTIONS.avatar}
          value={value.avatar}
          onChange={(v) => set("avatar", v)}
          columns="grid-cols-3"
          attr="avatar"
          render={(o) => (
            <span className="flex flex-col items-center gap-[8px] py-[10px]">
              <Image
                src={AVATAR_IMAGES[o]}
                alt=""
                width={56}
                height={56}
                className="size-[56px] rounded-full object-cover"
              />
              <span lang="en">{AVATAR_NAMES[o]}</span>
            </span>
          )}
        />
        <OptionGroup
          legend={t.level}
          options={PREFERENCE_OPTIONS.level}
          value={value.level}
          onChange={(v) => set("level", v)}
          columns={cols3}
          attr="level"
          render={(o) => t.levels[o]}
        />
        <OptionGroup
          legend={t.style}
          options={PREFERENCE_OPTIONS.style}
          value={value.style}
          onChange={(v) => set("style", v)}
          columns={cols3}
          attr="style"
          render={(o) => t.styles[o]}
        />
      </Section>

      <Section title={t.study} hint={t.studyHint}>
        <OptionGroup
          legend={t.quizMode}
          options={PREFERENCE_OPTIONS.quizMode}
          value={value.quizMode}
          onChange={(v) => set("quizMode", v)}
          columns="grid-cols-2"
          attr="quizMode"
          render={(o) => t.quizModes[o]}
        />
        <OptionGroup
          legend={t.difficulty}
          options={PREFERENCE_OPTIONS.difficulty}
          value={value.difficulty}
          onChange={(v) => set("difficulty", v)}
          columns="grid-cols-2 rail:grid-cols-4"
          attr="difficulty"
          render={(o) => t.difficulties[o]}
        />
        <OptionGroup
          legend={t.summaryType}
          options={PREFERENCE_OPTIONS.summaryType}
          value={value.summaryType}
          onChange={(v) => set("summaryType", v)}
          columns={cols3}
          attr="summaryType"
          render={(o) => t.summaryTypes[o]}
        />
      </Section>

      <Section title={t.appearance}>
        <OptionGroup
          legend={t.theme}
          options={
            [
              "dark",
              "light",
              "system",
            ] as const satisfies readonly (typeof THEME_PREFERENCES)[number][]
          }
          value={theme}
          onChange={setTheme}
          columns={cols3}
          attr="theme"
          render={(o) => t.themes[o]}
        />
        <Note>{t.appliesNow}</Note>
      </Section>

      <Note>{t.localNote}</Note>
      <div className="flex flex-col gap-[10px] rail:flex-row">
        <Button
          disabled={draft === null}
          onClick={() => {
            if (draft) save(draft);
            setDraft(null);
            show({ kind: "success", message: t.saved });
          }}
          data-settings-prefs-save=""
        >
          {t.save}
        </Button>
        <Button
          variant="secondary"
          disabled={draft === null}
          onClick={() => setDraft(null)}
          data-settings-prefs-cancel=""
        >
          {t.cancel}
        </Button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Notifications */

const LEARNING_ITEMS = ["lectures", "summaries", "questions", "reminders"] as const;
const CHANNEL_ITEMS = ["inApp", "email"] as const;
type NotificationKey = (typeof LEARNING_ITEMS)[number] | (typeof CHANNEL_ITEMS)[number];

export function SettingsNotifications({ copy, demo }: { copy: SettingsCopy; demo: boolean }) {
  const t = copy.notifications;
  // Figma defaults; preview only — never saved, never sends anything.
  const [on, setOn] = useState<Record<NotificationKey, boolean>>({
    lectures: true,
    summaries: true,
    questions: true,
    reminders: false,
    inApp: true,
    email: false,
  });
  if (!demo) return <SettingsUnavailable message={t.unavailable} />;
  const row = (key: NotificationKey) => (
    <li
      key={key}
      className="flex items-center justify-between gap-[16px] border-b border-text-primary/8 py-[14px] last:border-b-0"
    >
      <span className="flex min-w-0 flex-col gap-[2px]">
        <span id={`notif-${key}`} className="text-dashboard-body-medium text-text-primary">
          {t.items[key].label}
        </span>
        {(() => {
          const item: { label: string; hint?: string } = t.items[key];
          return item.hint ? (
            <span className="text-dashboard-caption text-text-secondary">{item.hint}</span>
          ) : null;
        })()}
      </span>
      <Toggle
        checked={on[key]}
        labelledBy={`notif-${key}`}
        onChange={(v) => setOn((s) => ({ ...s, [key]: v }))}
        attr={key}
      />
    </li>
  );
  return (
    <>
      <Note>{t.demoNote}</Note>
      <Section title={t.learning} hint={t.learningHint}>
        <ul>{LEARNING_ITEMS.map(row)}</ul>
        <Note>{t.remindersNote}</Note>
      </Section>
      <Section title={t.channels} hint={t.channelsHint}>
        <ul>{CHANNEL_ITEMS.map(row)}</ul>
        <Note>{t.channelsNote}</Note>
      </Section>
    </>
  );
}

/** Figma `Settings / Toggle` 2461:564 (44 × 24). */
function Toggle({
  checked,
  onChange,
  labelledBy,
  attr,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  labelledBy: string;
  attr: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[24px] w-[44px] shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-accent-electric-sky" : "bg-text-primary/20"
      } ${FOCUS}`}
      data-settings-toggle={attr}
    >
      <span
        aria-hidden="true"
        className={`absolute top-[3px] size-[18px] rounded-full bg-text-primary shadow transition-[inset-inline-start] ${
          checked ? "start-[23px]" : "start-[3px]"
        }`}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ Security */

export function SettingsSecurity({ copy, demo }: { copy: SettingsCopy; demo: boolean }) {
  const t = copy.security;
  return (
    <>
      {demo ? <PasswordSection copy={copy} /> : <SettingsUnavailable message={t.unavailable} />}
      {demo ? <SessionsSection copy={copy} /> : null}
      <Section title={t.privacy}>
        <p className="text-dashboard-body text-text-secondary">{t.privacyBody}</p>
        <Note>{t.privacyNote}</Note>
      </Section>
      <Section title={t.data} hint={t.dataHint}>
        <Button
          variant="secondary"
          aria-disabled="true"
          aria-description={copy.unavailableAction}
          className={UNAVAILABLE}
        >
          {t.requestData}
        </Button>
      </Section>
    </>
  );
}

function PasswordSection({ copy }: { copy: SettingsCopy }) {
  const t = copy.security;
  const empty: PasswordForm = { current: "", next: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);

  const set = (key: keyof PasswordForm, value: string) => {
    const next = { ...form, [key]: value };
    setForm(next);
    if (errors[key] && !validatePassword(next)[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const blur = (key: keyof PasswordForm) =>
    setErrors((e) => ({ ...e, [key]: validatePassword(form)[key] }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validatePassword(form);
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setFailed(true); // No backend: the password never changes.
  };

  const field = (key: keyof PasswordForm, label: string, autoComplete: string) => (
    <Input
      label={label}
      type={visible ? "text" : "password"}
      dir="ltr"
      value={form[key]}
      autoComplete={autoComplete}
      onChange={(e) => set(key, e.target.value)}
      onBlur={() => blur(key)}
      error={errors[key] ? t[errors[key]] : undefined}
      data-settings-password={key}
    />
  );

  return (
    <Section title={t.password} hint={t.passwordHint}>
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-[14px]"
        data-settings-password-form=""
      >
        {field("current", t.current, "current-password")}
        {field("next", t.new, "new-password")}
        {field("confirm", t.confirm, "new-password")}
        <button
          type="button"
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          className={`self-start text-dashboard-caption text-accent-electric-sky ${FOCUS}`}
          data-settings-password-visibility=""
        >
          {visible ? t.hide : t.show}
        </button>
        <p className="text-dashboard-caption text-text-muted-readable">{t.rules}</p>
        <div className="flex flex-col gap-[10px] rail:flex-row">
          <Button type="submit" data-settings-password-submit="">
            {t.change}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setForm(empty);
              setErrors({});
            }}
          >
            {t.cancel}
          </Button>
        </div>
      </form>
      <UnavailableDialog
        open={failed}
        onOpenChange={setFailed}
        title={t.changeFailedTitle}
        body={t.changeFailedBody}
        closeLabel={copy.dialog.close}
      />
    </Section>
  );
}

function SessionsSection({ copy }: { copy: SettingsCopy }) {
  const t = copy.security;
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState(false);
  return (
    <Section title={t.devices}>
      <ul className="flex flex-col gap-[10px]" data-settings-sessions="">
        {SETTINGS_SESSIONS_FIXTURE.map((s) => (
          <li
            key={s.id}
            className={`flex flex-wrap items-center justify-between gap-[12px] rounded-[16px] border p-[14px] ${
              s.current ? "border-accent-success-green/40" : "border-text-primary/10"
            }`}
          >
            <span className="flex min-w-0 items-center gap-[12px]">
              <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[12px] bg-text-primary/6 text-accent-electric-sky">
                <Icon name={s.kind === "desktop" ? "cpu" : "box"} size={20} />
              </span>
              <span className="flex min-w-0 flex-col gap-[4px]">
                <span lang="en" className="text-dashboard-body-medium text-text-primary">
                  {s.device}
                </span>
                <span
                  className={`self-start rounded-full border px-[8px] text-dashboard-meta ${
                    s.current
                      ? "border-accent-success-green/35 text-accent-success-green"
                      : "border-accent-electric-sky/35 text-accent-electric-sky"
                  }`}
                >
                  {s.current ? t.currentDevice : t.otherSession}
                </span>
                <span className="text-dashboard-meta text-text-muted-readable">{t.sampleData}</span>
              </span>
            </span>
            {s.current ? null : (
              <Button
                variant="secondary"
                aria-disabled="true"
                aria-description={copy.unavailableAction}
                className={UNAVAILABLE}
              >
                {t.signOutDevice}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Button
        variant="secondary"
        className="w-full"
        onClick={() => setConfirm(true)}
        data-settings-end-sessions=""
      >
        {t.signOutOthers}
      </Button>
      <Note>{t.sessionsNote}</Note>
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        role="alertdialog"
        title={t.endTitle}
        description={t.endBody}
        icon="alert"
        width={480}
        closeLabel={copy.dialog.close}
        actions={
          <div className="flex w-full gap-[10px]">
            <Button variant="secondary" className="flex-1" onClick={() => setConfirm(false)}>
              {copy.dialog.cancel}
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                setConfirm(false);
                setResult(true);
              }}
              data-settings-end-confirm=""
            >
              {t.endConfirm}
            </Button>
          </div>
        }
      >
        {null}
      </Dialog>
      <UnavailableDialog
        open={result}
        onOpenChange={setResult}
        title={t.endTitle}
        body={t.endFailed}
        closeLabel={copy.dialog.close}
      />
    </Section>
  );
}

/* ------------------------------------------------------------------ Subscription & account */

export function SettingsSubscription({
  copy,
  profile,
}: {
  copy: SettingsCopy;
  profile?: SettingsProfile;
}) {
  const t = copy.subscription;
  if (!profile) {
    return (
      <>
        <SettingsUnavailable message={t.unavailable} />
        <div id="account" className="scroll-mt-[96px]" />
      </>
    );
  }
  return (
    <>
      <section
        className={`${PANEL} border-accent-electric-sky/30`}
        aria-label={t.currentPlan}
        data-settings-plan=""
      >
        <div className="flex flex-wrap items-center justify-between gap-[10px]">
          <p className="flex items-center gap-[10px] text-dashboard-title-l text-text-primary">
            <Icon name="crown" size={22} className="text-accent-electric-sky" />
            <bdi>{profile.plan}</bdi>
          </p>
          <span className="rounded-full border border-accent-success-green/35 bg-accent-success-green/10 px-[10px] py-[2px] text-dashboard-meta text-accent-success-green">
            {t.currentPlan}
          </span>
        </div>
        <p className="text-dashboard-body text-text-secondary">{t.planFeature}</p>
        <p className="text-dashboard-caption text-text-muted-readable">{t.planNote}</p>
        <div className="grid gap-[10px] rail:grid-cols-2">
          <Button
            aria-disabled="true"
            aria-description={copy.unavailableAction}
            className={UNAVAILABLE}
          >
            {t.explore}
          </Button>
          <Button
            variant="secondary"
            aria-disabled="true"
            aria-description={copy.unavailableAction}
            className={UNAVAILABLE}
          >
            {t.details}
          </Button>
        </div>
      </section>

      <Section title={t.billing} hint={t.billingHint}>
        <dl className="flex flex-col">
          {(["details", "invoices", "manage"] as const).map((k) => (
            <div
              key={k}
              className="flex flex-wrap items-center justify-between gap-[8px] border-b border-text-primary/8 py-[12px] last:border-b-0"
            >
              <dt className="text-dashboard-body-medium text-text-primary">
                {t.billingRows[k].label}
              </dt>
              <dd className="text-dashboard-caption text-text-secondary">
                {fill(t.billingRows[k].value, { plan: profile.plan })}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <AccountSection copy={copy} />
    </>
  );
}

function AccountSection({ copy }: { copy: SettingsCopy }) {
  const t = copy.subscription;
  const [logout, setLogout] = useState(false);
  const [logoutResult, setLogoutResult] = useState(false);
  const [step, setStep] = useState<"closed" | "warning" | "confirm" | "failed">("closed");
  const [typed, setTyped] = useState("");
  const inputId = useId();
  const closeDelete = () => {
    setStep("closed");
    setTyped("");
  };
  const row = (hint: string, action: ReactNode) => (
    <div className="flex flex-col gap-[10px] border-b border-text-primary/8 py-[12px] last:border-b-0 rail:flex-row rail:items-center rail:justify-between">
      <p className="text-dashboard-caption text-text-secondary">{hint}</p>
      {action}
    </div>
  );
  return (
    <Section title={t.account} id="account">
      {row(
        t.logoutHint,
        <Button variant="secondary" onClick={() => setLogout(true)} data-settings-logout="">
          {t.logout}
        </Button>,
      )}
      {row(
        t.dataHint,
        <Button
          variant="secondary"
          aria-disabled="true"
          aria-description={copy.unavailableAction}
          className={UNAVAILABLE}
        >
          {t.requestData}
        </Button>,
      )}
      {row(
        t.deleteHint,
        <Button variant="danger" onClick={() => setStep("warning")} data-settings-delete="">
          {t.delete}
        </Button>,
      )}

      <Dialog
        open={logout}
        onOpenChange={setLogout}
        role="alertdialog"
        title={t.logoutTitle}
        description={t.logoutBody}
        icon="logout"
        width={480}
        closeLabel={copy.dialog.close}
        actions={
          <div className="flex w-full gap-[10px]">
            <Button variant="secondary" className="flex-1" onClick={() => setLogout(false)}>
              {copy.dialog.cancel}
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                setLogout(false);
                setLogoutResult(true);
              }}
              data-settings-logout-confirm=""
            >
              {t.logout}
            </Button>
          </div>
        }
      >
        {null}
      </Dialog>
      <UnavailableDialog
        open={logoutResult}
        onOpenChange={setLogoutResult}
        title={t.logoutTitle}
        body={t.logoutFailed}
        closeLabel={copy.dialog.close}
      />

      <Dialog
        open={step !== "closed"}
        onOpenChange={(open) => (open ? null : closeDelete())}
        role="alertdialog"
        tone="danger"
        icon="alert"
        width={520}
        title={t.deleteTitle}
        description={step === "failed" ? t.deleteFailed : t.deleteBody}
        closeLabel={copy.dialog.close}
        actions={
          step === "failed" ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={closeDelete}
              data-settings-dialog-close=""
            >
              {copy.dialog.close}
            </Button>
          ) : (
            <div className="flex w-full gap-[10px]">
              <Button variant="secondary" className="flex-1" onClick={closeDelete}>
                {copy.dialog.cancel}
              </Button>
              {step === "warning" ? (
                <Button
                  variant="danger"
                  className="flex-1"
                  onClick={() => setStep("confirm")}
                  data-settings-delete-continue=""
                >
                  {t.continue}
                </Button>
              ) : (
                <Button
                  variant="danger"
                  className="flex-1"
                  disabled={!deleteConfirmed(typed, t.deleteWord)}
                  onClick={() => setStep("failed")}
                  data-settings-delete-confirm=""
                >
                  {t.deleteConfirm}
                </Button>
              )}
            </div>
          )
        }
      >
        {step === "warning" ? (
          <p className="text-dashboard-caption text-text-secondary">{t.deleteNote}</p>
        ) : step === "confirm" ? (
          <div className="flex flex-col gap-[8px]">
            <label htmlFor={inputId} className="text-dashboard-caption text-text-secondary">
              {t.deleteConfirmLabel}
            </label>
            <input
              id={inputId}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              className={`h-[46px] rounded-[12px] border border-text-primary/12 bg-surface-ink px-[14px] text-dashboard-body text-text-primary ${FOCUS}`}
              data-settings-delete-input=""
            />
          </div>
        ) : null}
      </Dialog>
    </Section>
  );
}
