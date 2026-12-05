import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Card } from "@/shared/ui/Card";

/*
 * Data-unavailable notice (owner decision D1-4, 2026-12-05). Shown only in the `unavailable` state,
 * never for First-Time. Built only from existing shared patterns: the `surface` Card holding the
 * shared ErrorCard `section` layout, which is drawn to sit inside a card (Figma Section Error
 * `2495:2966`).
 *
 * Non-blocking: it sits below the Hero row and holds no action (no retry exists until a data
 * source does). The text is a polite `role="status"` group (ErrorCard), announced once.
 */

export function UnavailableNotice({ message }: { message: string }) {
  return (
    <Card padding="md" data-dashboard-unavailable-notice="">
      <ErrorCard layout="section" title={message} headingLevel={2} />
    </Card>
  );
}
