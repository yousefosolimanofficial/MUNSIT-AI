"use client";

import { useServerInsertedHTML } from "next/navigation";
import { useRef } from "react";

import { THEME_INIT_SCRIPT } from "./theme";

/*
 * Pre-paint theme script (ADR-007). `useServerInsertedHTML` writes it into the server HTML only;
 * on the client this component renders nothing, so re-mounting the root layout (a locale switch)
 * never renders a client `<script>` (React warns about those and never runs them). Its content is
 * a constant built from code (no user data); the app sets no Content-Security-Policy. If one is
 * added later, give this script a nonce or hash.
 */
export function ThemeScript() {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <script id="munsit-theme-init" dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
    );
  });
  return null;
}
