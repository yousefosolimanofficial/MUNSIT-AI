"use client";

import type { ReactNode } from "react";

import { Icon } from "@/shared/ui/Icon";

/*
 * Assistant Shell: the 380-wide AI side panel frame shared by the Summary Assistant (Figma
 * `2389:3734`) and the Notes Assistant (`2431:3716`). Header (40 Sky tile + title + subtitle,
 * optional close), divider, scrollable body and an input bar.
 *
 * No assistant backend exists: the input and Send are always unavailable (`aria-disabled`) and
 * a visible notice says so. Callers must not render generated answers.
 */

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

export interface AssistantShellProps {
  title: string;
  subtitle: string;
  placeholder: string;
  sendLabel: string;
  /** Short reason shown under the body and announced on the disabled controls. */
  unavailableNotice: string;
  closeLabel?: string;
  onClose?: () => void;
  children: ReactNode;
  /** Layout only. */
  className?: string;
  /** Data attribute on the root, used by tests. */
  dataAttribute?: `data-${string}`;
}

export function AssistantShell({
  title,
  subtitle,
  placeholder,
  sendLabel,
  unavailableNotice,
  closeLabel,
  onClose,
  children,
  className = "",
  dataAttribute = "data-assistant-shell",
}: AssistantShellProps) {
  const disabled = { "aria-disabled": true, "aria-description": unavailableNotice } as const;
  return (
    <aside
      aria-label={title}
      className={`flex flex-col gap-md rounded-xl border border-accent-electric-sky/28 bg-surface-obsidian/92 p-lg shadow-[0_0_40px_rgba(99,161,255,0.12)] ${className}`}
      {...{ [dataAttribute]: "" }}
    >
      <div className="flex items-center gap-[12px]">
        <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[12px] border border-accent-electric-sky/35 bg-accent-electric-sky/14 text-accent-electric-sky">
          <Icon name="sparkles" size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-dashboard-card-title text-text-primary">{title}</h2>
          <p className="text-dashboard-caption text-text-secondary">{subtitle}</p>
        </div>
        {onClose && closeLabel ? (
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className={`inline-flex size-[36px] shrink-0 items-center justify-center rounded-[10px] border border-accent-electric-sky/14 bg-text-primary/4 text-text-secondary ${FOCUS}`}
          >
            <Icon name="x" size={18} />
          </button>
        ) : null}
      </div>
      <hr className="border-text-primary/8" />
      <div className="flex flex-1 flex-col gap-[14px]">{children}</div>
      <p role="note" className="text-dashboard-caption text-text-muted-readable">
        {unavailableNotice}
      </p>
      <div className="flex items-center gap-[10px]">
        <label className="flex h-[44px] min-w-0 flex-1 items-center rounded-[12px] border border-accent-electric-sky/16 bg-surface-ink px-[14px]">
          <span className="sr-only">{placeholder}</span>
          <input
            readOnly
            {...disabled}
            placeholder={placeholder}
            className="min-w-0 flex-1 cursor-not-allowed bg-transparent text-dashboard-body outline-none placeholder:text-text-muted"
          />
        </label>
        <button
          type="button"
          aria-label={sendLabel}
          {...disabled}
          className={`inline-flex size-[44px] shrink-0 cursor-not-allowed items-center justify-center rounded-[12px] bg-neutral-slate text-text-muted ${FOCUS}`}
        >
          <Icon name="arrowLeft" size={18} className="ltr:rotate-180" />
        </button>
      </div>
    </aside>
  );
}

/** Suggestion chip (Figma AI Suggestion Chip `2278:347`), always unavailable. */
export function AssistantSuggestion({
  label,
  unavailableNotice,
}: {
  label: string;
  unavailableNotice: string;
}) {
  return (
    <button
      type="button"
      {...{ "aria-disabled": true, "aria-description": unavailableNotice }}
      className={`flex w-full cursor-not-allowed items-center gap-[10px] rounded-[12px] border border-accent-electric-sky/20 bg-accent-electric-sky/7 px-[14px] py-[10px] text-start text-dashboard-body text-text-secondary ${FOCUS}`}
    >
      <span dir="auto" className="min-w-0 flex-1">
        {label}
      </span>
      <Icon name="sparkles" size={16} className="shrink-0 text-accent-electric-sky" />
    </button>
  );
}

/** Welcome bubble with the assistant avatar. */
export function AssistantWelcome({
  title,
  body,
  botLabel,
}: {
  title: string;
  body: string;
  botLabel: string;
}) {
  return (
    <div className="flex items-start gap-[10px]">
      <span
        role="img"
        aria-label={botLabel}
        className="flex size-[28px] shrink-0 items-center justify-center rounded-[10px] border border-accent-electric-sky/30 bg-accent-electric-sky/14 text-accent-electric-sky"
      >
        <Icon name="sparkles" size={16} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[6px] rounded-[14px] border border-text-primary/8 bg-text-primary/4 px-[14px] py-[12px]">
        <p className="text-dashboard-card-title text-text-primary">{title}</p>
        <p dir="auto" className="text-dashboard-body text-text-primary">
          {body}
        </p>
      </div>
    </div>
  );
}
