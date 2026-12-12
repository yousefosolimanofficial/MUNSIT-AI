"use client";

import { collectionKey } from "@/shared/collections/collections";
import { useDemoFavorite } from "@/shared/collections/collections-demo-store.fixture";
import { Icon } from "@/shared/ui/Icon";

import { unavailableProps } from "./unavailable-action";

/*
 * Lecture Details favourite action (Batch 05). Dev demo: toggles the shared session favourites
 * store, so the lecture appears in / disappears from the Favorites demo. Production: unavailable
 * (there is no favourites contract).
 */

export function LectureFavoriteButton({
  lectureId,
  demo,
  label,
  unavailableLabel,
  className,
}: {
  lectureId: string;
  demo: boolean;
  label: string;
  unavailableLabel: string;
  className: string;
}) {
  const [on, set] = useDemoFavorite(collectionKey("lecture", lectureId), demo);
  const text = <span className="sr-only rail:not-sr-only">{label}</span>;
  if (!demo) {
    return (
      <button
        type="button"
        {...unavailableProps({ unavailableAction: unavailableLabel })}
        className={className}
      >
        <Icon name="star" size={18} />
        {text}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => set(!on)}
      className={`${className} ${on ? "border-accent-electric-sky/40! bg-accent-electric-sky/14! light:bg-transparent! text-accent-electric-sky!" : ""}`}
      data-lecture-favorite=""
    >
      <Icon name="star" size={18} />
      {text}
    </button>
  );
}
