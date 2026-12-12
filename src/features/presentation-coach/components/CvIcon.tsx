import { CV_ICON_GEOMETRY, type CvIconName } from "./cv-icons";

/** Presentation Coach icon: same drawing rules as the shared Icon (24×24, 1.75 non-scaling stroke). */
export function CvIcon({
  name,
  size = 20,
  label,
  className,
}: {
  name: CvIconName;
  size?: number;
  label?: string;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {CV_ICON_GEOMETRY[name].map((d) => (
        <path
          key={d}
          d={d}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
