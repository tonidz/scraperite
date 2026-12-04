"use client";

import { openCookieSettingsEvent } from "@/lib/cookie-preferences";

export function FooterCookieButton({ label }: { label: string }) {
  return (
    <button type="button" className="text-left hover:underline" onClick={() => window.dispatchEvent(new Event(openCookieSettingsEvent))}>
      {label}
    </button>
  );
}
