"use client";

// Makes the admin dashboard installable on Android and shows a one-tap install
// banner. Registers /admin/sw.js with scope /admin/ only, so the storefront's
// own worker, caching and SEO are untouched.

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "mv-admin-install-dismissed-at";
const DISMISS_DAYS = 14;

function isStandalone() {
  if (typeof window === "undefined") return false;
  const mq = window.matchMedia?.("(display-mode: standalone)")?.matches;
  const ios = (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return Boolean(mq || ios);
}

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export function AdminPwa() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // Service worker: admin scope only.
    if ("serviceWorker" in navigator) {
      const register = () => {
        navigator.serviceWorker
          .register("/admin/sw.js", { scope: "/admin/" })
          .catch((err) => console.warn("[admin-pwa] service worker registration failed:", err));
      };
      if (document.readyState === "complete") register();
      else window.addEventListener("load", register, { once: true });
    }

    setInstalled(isStandalone());

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
      if (!recentlyDismissed() && !isStandalone()) setVisible(true);
    };
    const onInstalled = () => {
      setInstalled(true);
      setVisible(false);
      setPromptEvent(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") {
      setInstalled(true);
    } else {
      try {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
      } catch {}
    }
    setVisible(false);
    setPromptEvent(null);
  };

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setVisible(false);
  };

  if (!visible || installed) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-x-3 bottom-3 z-[60] rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-xl sm:inset-x-auto sm:left-4 sm:right-auto sm:w-80"
      role="dialog"
      aria-label="تثبيت تطبيق الإدارة"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-600">
          <Download className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">ثبّت تطبيق الإدارة</p>
          <p className="mt-0.5 text-xs text-slate-300">
            يفتح لوحة التحكم على طول من شاشة الموبايل، من غير متصفح.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={install}
              className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white active:scale-[0.98]"
            >
              تثبيت
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300"
            >
              مش دلوقتي
            </button>
          </div>
        </div>
        <button type="button" onClick={dismiss} aria-label="إغلاق" className="text-slate-400">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default AdminPwa;
