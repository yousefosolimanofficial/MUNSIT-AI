"use client";

import { useCallback } from "react";

/** The genuine local preview: attaches the stream to a muted, inline <video>. */
export function CameraPreview({
  stream,
  label,
  mirrored = true,
  className = "",
}: {
  stream: MediaStream | null;
  label: string;
  mirrored?: boolean;
  className?: string;
}) {
  const ref = useCallback(
    (el: HTMLVideoElement | null) => {
      if (!el) return;
      if (el.srcObject !== stream) el.srcObject = stream;
      if (stream) void el.play().catch(() => undefined);
    },
    [stream],
  );
  return (
    <video
      ref={ref}
      muted
      playsInline
      autoPlay
      aria-label={label}
      data-camera-preview=""
      className={`size-full object-cover ${mirrored ? "-scale-x-100" : ""} ${className}`}
    />
  );
}
