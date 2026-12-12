"use client";

import { Button } from "@/shared/ui/Button";
import { Dialog } from "@/shared/ui/Dialog";

import type { CoachCopy } from "./ui";

/**
 * End-session confirmation (Figma PC-07). Every way of ending a session opens this dialog first:
 * the End button, the paused state and the disconnected state all call the same request.
 */
export function EndSessionDialog({
  open,
  onOpenChange,
  onConfirm,
  copy,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  copy: CoachCopy;
}) {
  const d = copy.endDialog;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      role="alertdialog"
      tone="danger"
      icon="alert"
      width={420}
      title={d.title}
      description={d.body}
      actions={
        <>
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => onOpenChange(false)}
            data-pc-end-continue=""
          >
            {d.continue}
          </Button>
          <Button variant="danger" className="flex-1" onClick={onConfirm} data-pc-end-confirm="">
            {d.confirm}
          </Button>
        </>
      }
    />
  );
}
