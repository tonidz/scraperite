"use client";

import { useSyncExternalStore } from "react";

type Preferences = { statistics: boolean; video: boolean; expiresAt: number };
const preferenceKey = "cookie-consent";
const changeEvent = "scraperite-cookie-preferences";
export const openCookieSettingsEvent = "scraperite-open-cookie-settings";
export const cookiePreferenceSeconds = 180 * 24 * 60 * 60;

function readStoredPreferences() {
  try {
    return localStorage.getItem(preferenceKey);
  } catch {
    return null;
  }
}

function subscribe(change: () => void) {
  window.addEventListener(changeEvent, change);
  window.addEventListener("storage", change);
  return () => {
    window.removeEventListener(changeEvent, change);
    window.removeEventListener("storage", change);
  };
}

export function useCookiePreferences(): Preferences | null {
  const stored = useSyncExternalStore(subscribe, readStoredPreferences, () => null);
  if (!stored) return null;
  try {
    const value = JSON.parse(stored);
    return value && typeof value.statistics === "boolean" && typeof value.video === "boolean" && value.expiresAt > Date.now()
      ? value : null;
  } catch {
    return null;
  }
}

export function saveCookiePreferences(statistics: boolean, video: boolean) {
  if (!statistics) {
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.trim().split("=")[0];
      if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(name)) continue;
      document.cookie = `${name}=;path=/;max-age=0`;
      document.cookie = `${name}=;path=/;domain=${location.hostname.replace(/^www\./, "")};max-age=0`;
    }
  }
  try {
    localStorage.setItem(preferenceKey, JSON.stringify({
      statistics, video, expiresAt: Date.now() + cookiePreferenceSeconds * 1000,
    }));
  } catch {
    // When storage is unavailable, the next page starts with optional services disabled.
  }
  window.dispatchEvent(new Event(changeEvent));
}
