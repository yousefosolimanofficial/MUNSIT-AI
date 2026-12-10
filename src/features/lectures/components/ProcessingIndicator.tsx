/*
 * Processing Indicator (Figma `2258:1035`): "Subtle illustrative processing indicator. Not a real
 * percentage." So it has no `progressbar` role and no value; the label is the status text.
 *
 * - Label: `Dashboard/Caption`, Text Secondary. Track: 6 high, radius 3, white 8%. Segment: 110
 *   wide at the inline start, gradient #56C2FF → Electric Sky as drawn (left to right; the start
 *   colour is a Figma literal, kept as a local constant).
 * - Motion: Figma loops Frame 1 / Frame 2 with Smart Animate. The motion foundation allows no
 *   continuous animation without approval (design-system/motion.css), so this renders Frame 1,
 *   still. Open owner decision, recorded in docs/design-values.md §19.
 */
export function ProcessingIndicator({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-[8px]" data-lecture-processing="">
      <p className="text-dashboard-caption text-text-secondary">{label}</p>
      <div
        aria-hidden="true"
        className="relative h-[6px] overflow-hidden rounded-[3px] bg-text-primary/8"
      >
        <div className="absolute inset-y-0 start-0 w-[110px] max-w-[60%] rounded-[3px] bg-linear-to-r from-[#56c2ff] to-accent-electric-sky" />
      </div>
    </div>
  );
}
