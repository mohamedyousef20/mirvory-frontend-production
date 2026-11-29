"use client"

/**
 * PushNotificationToggle
 * Web Push for new orders. Works with the site closed (the phone shows the system
 * notification and plays its own notification sound). Registers /sw.js, subscribes
 * this device, saves it on the server (/api/push/subscribe), shows a clear status
 * and can send a test notification to this admin's own devices (/api/push/test).
 */

import { useCallback, useEffect, useState } from "react"
import { Bell, BellOff, BellRing } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

// Same-origin: /api/push/* is proxied to the backend by next.config.mjs, so the
// admin cookies (scoped to this site) are sent. Calling the backend host directly
// would send no cookie and always return 401.
const API_URL = ""

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/")
  const raw = window.atob(normalized)
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

type ServerStatus = { configured: boolean; devices: number } | "error" | null

export function PushNotificationToggle() {
  const [ready, setReady] = useState(false)
  const [supported, setSupported] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [standalone, setStandalone] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default")
  const [subscribed, setSubscribed] = useState(false)
  const [server, setServer] = useState<ServerStatus>(null)
  const [busy, setBusy] = useState(false)

  const loadServerStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/push/status`, { credentials: "include" })
      if (!res.ok) throw new Error(String(res.status))
      setServer(await res.json())
    } catch {
      setServer("error")
    }
  }, [])

  useEffect(() => {
    const ua = navigator.userAgent || ""
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    setIsIOS(ios)
    setStandalone(
      window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone === true
    )
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
    setSupported(ok)
    setPermission("Notification" in window ? Notification.permission : "unsupported")
    setReady(true)
    void loadServerStatus()
    if (!ok) return
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.pushManager.getSubscription())
      .then(async (sub) => {
        setSubscribed(!!sub)
        // Keep the server record fresh: re-save this device's subscription silently.
        if (sub && Notification.permission === "granted") {
          await fetch(`${API_URL}/api/push/subscribe`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub.toJSON()),
          }).catch(() => {})
          void loadServerStatus()
        }
      })
      .catch(() => {})
  }, [loadServerStatus])

  const enable = async () => {
    setBusy(true)
    let step = "permission"
    try {
      const permissionResult = await Notification.requestPermission()
      setPermission(permissionResult)
      if (permissionResult !== "granted") {
        toast.error("لم يتم السماح بالإشعارات", {
          description: "افتح إعدادات الإشعارات للموقع من المتصفح واسمح بها ثم حاول مرة أخرى.",
        })
        return
      }

      step = "service-worker"
      const reg = await navigator.serviceWorker.ready

      step = "vapid-key"
      const keyRes = await fetch(`${API_URL}/api/push/vapid-public-key`, { credentials: "include" })
      if (keyRes.status === 503) {
        throw new Error("السيرفر لم يُضبط بمفاتيح VAPID بعد (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY)")
      }
      if (!keyRes.ok) {
        throw new Error(`تعذر الوصول إلى /api/push/vapid-public-key (الحالة ${keyRes.status}). غالبًا الباك إند لم يُنشر بالتحديث بعد`)
      }
      const { publicKey } = await keyRes.json()

      step = "push-subscribe"
      const existing = await reg.pushManager.getSubscription()
      const sub =
        existing ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }))

      step = "save-subscription"
      const res = await fetch(`${API_URL}/api/push/subscribe`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      })
      if (!res.ok) {
        throw new Error(`تعذر حفظ الاشتراك في السيرفر (الحالة ${res.status}). تأكد أنك مسجل دخول كأدمن`)
      }
      setSubscribed(true)
      void loadServerStatus()
      toast.success("تم تفعيل إشعارات الطلبات على هذا الجهاز", {
        description: "اضغط «إرسال إشعار تجريبي» للتأكد إنه وصل على الموبايل.",
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(`[push] failed at step "${step}":`, err)
      toast.error("تعذر تفعيل الإشعارات", { description: `${message}` })
    } finally {
      setBusy(false)
    }
  }

  const disable = async () => {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await fetch(`${API_URL}/api/push/unsubscribe`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        })
        await sub.unsubscribe()
      }
      setSubscribed(false)
      void loadServerStatus()
      toast.success("تم إيقاف الإشعارات على هذا الجهاز")
    } catch {
      toast.error("تعذر إيقاف الإشعارات")
    } finally {
      setBusy(false)
    }
  }

  const sendTest = async () => {
    setBusy(true)
    try {
      const res = await fetch(`${API_URL}/api/push/test`, { method: "POST", credentials: "include" })
      const body = await res.json().catch(() => ({}))
      if (res.status === 503) {
        toast.error("السيرفر مش مضبوط للإشعارات", { description: "مفاتيح VAPID ناقصة على السيرفر." })
      } else if (!res.ok) {
        toast.error("فشل إرسال الإشعار التجريبي", { description: body?.message || `الحالة ${res.status}` })
      } else if (!body.subscriptions) {
        toast.error("مفيش جهاز مسجل", { description: "فعّل الإشعارات على هذا الجهاز الأول." })
      } else if (body.sent > 0) {
        toast.success(`اتبعت إشعار تجريبي لـ ${body.sent} جهاز`, {
          description: "لو مظهرش على الموبايل، راجع إعدادات الإشعارات والوضع الصامت في الموبايل.",
        })
      } else {
        toast.error("خدمة الإشعارات رفضت الإرسال", {
          description: "جرّب إيقاف الإشعارات وتفعيلها تاني على الجهاز.",
        })
      }
      void loadServerStatus()
    } catch {
      toast.error("تعذر الاتصال بالسيرفر")
    } finally {
      setBusy(false)
    }
  }

  if (!ready) return null

  let note: { tone: "ok" | "warn"; text: string } | null = null
  if (!supported) {
    note =
      isIOS && !standalone
        ? { tone: "warn", text: "على الآيفون: افتح الموقع من Safari، اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح الموقع من الأيقونة وبعدها فعّل الإشعارات (iOS 16.4 أو أحدث)." }
        : { tone: "warn", text: "المتصفح ده مش بيدعم إشعارات الموقع. استخدم Chrome أو Safari محدّث." }
  } else if (permission === "denied") {
    note = { tone: "warn", text: "الإشعارات محظورة لهذا الموقع. افتح إعدادات الموقع في المتصفح وغيّرها إلى «سماح»." }
  } else if (server && server !== "error" && !server.configured) {
    note = { tone: "warn", text: "السيرفر لم يُضبط بمفاتيح VAPID، فالإشعارات لن تصل حتى تتضاف على الاستضافة." }
  } else if (server === "error") {
    note = { tone: "warn", text: "تعذر قراءة حالة الإشعارات من السيرفر. تأكد أنك مسجل دخول كأدمن وأن الباك إند محدّث." }
  } else if (subscribed) {
    note = {
      tone: "ok",
      text: `الإشعارات مفعّلة على هذا الجهاز${server ? ` · أجهزتك المسجلة: ${server.devices}` : ""}`,
    }
  }

  return (
    <div className="flex flex-col gap-1.5" data-push-status={subscribed ? "on" : "off"}>
      <div className="flex flex-wrap items-center gap-2">
        {supported && (
          <Button
            variant="outline"
            size="sm"
            onClick={subscribed ? disable : enable}
            disabled={busy}
            aria-label={subscribed ? "إيقاف إشعارات الطلبات" : "تفعيل إشعارات الطلبات"}
          >
            {subscribed ? <BellOff className="h-4 w-4 ms-2" /> : <Bell className="h-4 w-4 ms-2" />}
            {subscribed ? "إيقاف الإشعارات" : "تفعيل إشعارات الطلبات"}
          </Button>
        )}
        {supported && subscribed && (
          <Button variant="outline" size="sm" onClick={sendTest} disabled={busy}>
            <BellRing className="h-4 w-4 ms-2" />
            إرسال إشعار تجريبي
          </Button>
        )}
      </div>
      {note && (
        <p className={`max-w-sm text-[11px] leading-snug ${note.tone === "ok" ? "text-emerald-700" : "text-amber-700"}`}>
          {note.text}
        </p>
      )}
    </div>
  )
}
