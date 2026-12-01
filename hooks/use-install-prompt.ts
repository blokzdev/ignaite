"use client";
import { useCallback, useEffect, useState } from "react";
import { INSTALLABLE_EVENT, INSTALLED_KEY, INSTALL_EVENT_KEY } from "@/lib/pwa-install";

// The platform `beforeinstallprompt` event isn't in the DOM lib types yet.
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallMode = "install" | "ios" | null;

const DISMISS_KEY = "ignaite:pwa-dismissed";
const DISMISS_TTL_MS = 30 * 24 * 60 * 60 * 1000; // re-eligible after ~30 days
const REVEAL_DELAY_MS = 3000;

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari exposes standalone on navigator, not via display-mode.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    // iPadOS 13+ reports as Mac; disambiguate via touch points.
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function recentlyDismissed(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    return Date.now() - Number(raw) < DISMISS_TTL_MS;
  } catch {
    return false;
  }
}

/**
 * Owns all install-prompt state: captures `beforeinstallprompt` (suppressing the
 * native top infobar), detects iOS / already-installed, and persists dismissal.
 * The UI reads `mode` to decide whether — and how — to render the bottom banner.
 */
export function useInstallPrompt() {
  const [mode, setMode] = useState<InstallMode>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    if (isStandalone() || recentlyDismissed() || w[INSTALLED_KEY]) return;

    // Reveal after the page settles rather than flashing in with first paint.
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    const capture = (event: BeforeInstallPromptEvent | null) => {
      if (!event) return;
      setDeferred(event);
      if (revealTimer) return;
      revealTimer = setTimeout(() => setMode((current) => current ?? "install"), REVEAL_DELAY_MS);
    };

    // The early-capture script in the root layout usually wins the race and
    // stashes the event before hydration (see lib/pwa-install.ts).
    capture((w[INSTALL_EVENT_KEY] as BeforeInstallPromptEvent | null | undefined) ?? null);

    const onInstallable = () =>
      capture((w[INSTALL_EVENT_KEY] as BeforeInstallPromptEvent | null | undefined) ?? null);

    // Fallback if the inline script didn't run: suppress Chrome's native
    // mini-infobar so our bottom banner is the only install affordance.
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      capture(event as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      // Installed (via our prompt or the browser menu) — never nag again.
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {
        /* storage may be unavailable (private mode) — non-fatal */
      }
      if (revealTimer) clearTimeout(revealTimer);
      setMode(null);
      setDeferred(null);
    };

    window.addEventListener(INSTALLABLE_EVENT, onInstallable);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    // iOS has no beforeinstallprompt — offer manual A2HS guidance instead, but
    // only on Safari-like webkit (Chrome/Firefox on iOS can't install either).
    let iosTimer: ReturnType<typeof setTimeout> | undefined;
    if (isIos()) {
      iosTimer = setTimeout(() => setMode((current) => current ?? "ios"), 2500);
    }

    return () => {
      window.removeEventListener(INSTALLABLE_EVENT, onInstallable);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      if (iosTimer) clearTimeout(iosTimer);
      if (revealTimer) clearTimeout(revealTimer);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    // Whatever the outcome, the event is single-use — clear the banner.
    (window as unknown as Record<string, unknown>)[INSTALL_EVENT_KEY] = null;
    setDeferred(null);
    setMode(null);
  }, [deferred]);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* non-fatal */
    }
    setMode(null);
  }, []);

  return { mode, promptInstall, dismiss } as const;
}
