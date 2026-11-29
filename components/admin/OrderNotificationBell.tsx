'use client'

/**
 * OrderNotificationBell
 * Real-time order notifications for admin dashboard via Socket.IO.
 * Plays a short audio chime when a new order arrives.
 * Shows an unread badge and a dropdown list of recent notifications.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import { Bell, BellRing, Package, X, Check, CheckCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthProvider'

interface OrderNotif {
  id: string
  orderNumber: string
  customerName?: string
  totalAmount?: number
  itemCount?: number
  createdAt: Date
  read: boolean
}

const MAX_NOTIFICATIONS = 20

// ---------- tiny Web Audio chime (no external file needed) -------------------
const SOUND_KEY = 'mirvory-order-sound'
const ADMIN_ROLES = ['admin', 'super_admin']
let sharedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  try {
    if (!sharedCtx) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctor) return null
      sharedCtx = new Ctor()
    }
    return sharedCtx
  } catch {
    return null
  }
}

/** Must run inside a click/tap/key handler so the browser allows sound. */
function unlockAudio(): boolean {
  const ctx = getAudioContext()
  if (!ctx) return false
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  return true
}

/**
 * Cash-register "cha-ching", synthesized with Web Audio (no audio file, nothing copied):
 * a short register clack ("cha": high-passed noise + a low thunk) followed by two bright
 * bell strikes ("ching"). Returns false when the browser still blocks sound.
 */
function playChime(): boolean {
  try {
    const ctx = getAudioContext()
    if (!ctx) return false
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    if (ctx.state !== 'running') return false
    const t0 = ctx.currentTime

    // "cha": a very short burst of high-passed noise
    const frames = Math.floor(ctx.sampleRate * 0.07)
    const buf = ctx.createBuffer(1, frames, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let n = 0; n < frames; n++) data[n] = (Math.random() * 2 - 1) * (1 - n / frames)
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 2500
    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.4, t0)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07)
    noise.connect(hp)
    hp.connect(noiseGain)
    noiseGain.connect(ctx.destination)
    noise.start(t0)

    // low "thunk" under the clack
    const thunk = ctx.createOscillator()
    const thunkGain = ctx.createGain()
    thunk.type = 'sine'
    thunk.frequency.setValueAtTime(180, t0)
    thunkGain.gain.setValueAtTime(0.3, t0)
    thunkGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09)
    thunk.connect(thunkGain)
    thunkGain.connect(ctx.destination)
    thunk.start(t0)
    thunk.stop(t0 + 0.1)

    // "ching": bell = inharmonic partials that ring and fade
    const strike = (at: number, base: number, peak: number) => {
      ;[[1, 1], [2.76, 0.6], [5.4, 0.35], [8.93, 0.2]].forEach(([ratio, level]) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const ring = 1.2 / Math.sqrt(ratio)
        osc.type = 'sine'
        osc.frequency.setValueAtTime(base * ratio, at)
        gain.gain.setValueAtTime(0.0001, at)
        gain.gain.exponentialRampToValueAtTime(peak * level, at + 0.003)
        gain.gain.exponentialRampToValueAtTime(0.0001, at + ring)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(at)
        osc.stop(at + ring + 0.05)
      })
    }
    strike(t0 + 0.11, 2093, 0.2)  // C7
    strike(t0 + 0.24, 2637, 0.22) // E7
    return true
  } catch {
    return false
  }
}

export function OrderNotificationBell() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<OrderNotif[]>([])
  const [open, setOpen] = useState(false)
  const [audioUnlocked, setAudioUnlocked] = useState(false)
  const soundOnRef = useRef(false)
  const [showAudioPrompt, setShowAudioPrompt] = useState(false)
  const socketRef = useRef<Socket | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const seenIdsRef = useRef<Set<string>>(new Set())

  const unreadCount = notifications.filter(n => !n.read).length

  // ── restore the saved sound choice; any click/tap/key after a reload re-allows sound ──
  useEffect(() => {
    let saved = false
    try { saved = localStorage.getItem(SOUND_KEY) === 'on' } catch {}
    soundOnRef.current = saved
    setAudioUnlocked(saved)
    if (!saved) return
    const reallow = () => {
      unlockAudio()
      document.removeEventListener('pointerdown', reallow)
      document.removeEventListener('keydown', reallow)
    }
    document.addEventListener('pointerdown', reallow)
    document.addEventListener('keydown', reallow)
    return () => {
      document.removeEventListener('pointerdown', reallow)
      document.removeEventListener('keydown', reallow)
    }
  }, [])

  // ── close dropdown on outside click ──────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // ── add a new notification (dedup by orderId) ─────────────────────────────
  const addNotification = useCallback((data: any) => {
    const orderId: string = data.orderId || data._id || String(Date.now())
    if (seenIdsRef.current.has(orderId)) return   // already shown
    seenIdsRef.current.add(orderId)

    const notif: OrderNotif = {
      id: orderId,
      orderNumber: data.orderNumber || `#${orderId.slice(-6).toUpperCase()}`,
      customerName: data.customerName || data.guestName || '',
      totalAmount: data.totalAmount,
      itemCount: data.itemCount,
      createdAt: new Date(),
      read: false,
    }

    setNotifications(prev => [notif, ...prev].slice(0, MAX_NOTIFICATIONS))

    // Show sonner toast
    toast.success(`🛒 طلب جديد: ${notif.orderNumber}`, {
      description: notif.customerName ? `العميل: ${notif.customerName}` : undefined,
      duration: 8000,
    })

    // Play the chime when sound is on; if the browser still blocks it, ask for one tap
    if (soundOnRef.current) {
      if (!playChime()) setShowAudioPrompt(true)
    } else {
      setShowAudioPrompt(true)
    }
  }, [])

  // ── Socket connection (admin only) ────────────────────────────────────────
  useEffect(() => {
    if (!user || !ADMIN_ROLES.includes(user.role)) return

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000'
    const socket = io(socketUrl, { withCredentials: true })
    socketRef.current = socket

    socket.on('connect', () => {
      // join admin room if backend supports it
      socket.emit('join-admin-room')
    })

    // Listen for new-order events (backend emits 'newOrder' or 'new-order')
    socket.on('newOrder', addNotification)
    socket.on('new-order', addNotification)
    socket.on('orderCreated', addNotification)

    // Fallback: also catch generic notifications about orders
    // The backend sends type "ORDER_PLACED" on the "notification" event.
    // The buyer's own receipt message ("تم استلام طلبك") is not a new-order alert.
    socket.on('notification', (data: any) => {
      const isOrderAlert =
        data?.type === 'ORDER_PLACED' || data?.type === 'new_order' || data?.event === 'newOrder'
      if (!isOrderAlert) return
      if (typeof data?.title === 'string' && data.title.includes('تم استلام طلبك')) return
      addNotification({ ...data, orderId: data.orderId || data.data?.orderId })
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [user, addNotification])

  // ── unlock audio on first user interaction ────────────────────────────────
  const handleUnlockAudio = () => {
    unlockAudio()
    playChime()
    soundOnRef.current = true
    try { localStorage.setItem(SOUND_KEY, 'on') } catch {}
    setAudioUnlocked(true)
    setShowAudioPrompt(false)
  }

  const handleMuteAudio = () => {
    soundOnRef.current = false
    try { localStorage.setItem(SOUND_KEY, 'off') } catch {}
    setAudioUnlocked(false)
  }

  const markAllRead = () =>
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))

  const markRead = (id: string) =>
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))

  const clearAll = () => {
    setNotifications([])
    seenIdsRef.current.clear()
  }

  if (!user || !ADMIN_ROLES.includes(user.role)) return null

  return (
    <div className="relative" ref={dropdownRef}>
      {/* ── Bell button ── */}
      <button
        onClick={() => { setOpen(o => !o); if (!open) markAllRead() }}
        className="relative p-2 rounded-xl hover:bg-blue-50 transition-colors"
        title={unreadCount > 0 ? `${unreadCount} طلب جديد` : 'الإشعارات'}
      >
        {unreadCount > 0
          ? <BellRing className="h-5 w-5 text-[#1a4fba] animate-pulse" />
          : <Bell className="h-5 w-5 text-slate-500" />
        }
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-0.5 shadow">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* ── Audio unlock prompt ── */}
      {showAudioPrompt && (
        <div className="absolute top-10 end-0 z-50 bg-amber-50 border border-amber-200 rounded-xl p-3 shadow-lg w-64 text-sm">
          <p className="text-amber-800 font-medium mb-2">🔔 تفعيل صوت الإشعارات</p>
          <p className="text-amber-700 text-xs mb-3">انقر لتفعيل نغمة التنبيه عند وصول الطلبات</p>
          <div className="flex gap-2">
            <button onClick={handleUnlockAudio}
              className="flex-1 bg-[#1a4fba] text-white text-xs px-3 py-1.5 rounded-lg font-medium">
              تفعيل الصوت
            </button>
            <button onClick={() => setShowAudioPrompt(false)}
              className="text-slate-400 hover:text-slate-600 p-1">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Dropdown panel ── */}
      {open && (
        <div className="absolute top-10 end-0 z-50 bg-white border border-slate-200 rounded-2xl shadow-xl w-80 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#1a4fba] text-white">
            <span className="font-bold text-sm">إشعارات الطلبات</span>
            <div className="flex items-center gap-2">
              {notifications.length > 0 && (
                <>
                  <button onClick={markAllRead} title="تحديد الكل كمقروء"
                    className="p-1 hover:bg-white/20 rounded-lg transition">
                    <CheckCheck className="h-4 w-4" />
                  </button>
                  <button onClick={clearAll} title="مسح الكل"
                    className="p-1 hover:bg-white/20 rounded-lg transition">
                    <X className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Notifications list */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-sm">
                <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p>لا توجد إشعارات جديدة</p>
              </div>
            ) : notifications.map(n => (
              <div key={n.id}
                className={`flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition cursor-pointer ${!n.read ? 'bg-blue-50/40' : ''}`}
                onClick={() => markRead(n.id)}>
                <div className={`mt-0.5 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${!n.read ? 'bg-[#1a4fba]' : 'bg-slate-200'}`}>
                  <Package className={`h-4 w-4 ${!n.read ? 'text-white' : 'text-slate-500'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">
                    طلب جديد {n.orderNumber}
                  </p>
                  {n.customerName && (
                    <p className="text-xs text-slate-500 truncate">العميل: {n.customerName}</p>
                  )}
                  {n.totalAmount && (
                    <p className="text-xs text-[#1a4fba] font-medium">{n.totalAmount.toLocaleString()} ج.م</p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {n.createdAt.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {!n.read && (
                  <span className="w-2 h-2 rounded-full bg-[#1a4fba] mt-2 shrink-0" />
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          {audioUnlocked && (
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex gap-2">
              <button onClick={() => { unlockAudio(); playChime() }}
                className="flex-1 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg py-1.5 font-medium hover:bg-slate-100 transition">
                🔊 تجربة النغمة
              </button>
              <button onClick={handleMuteAudio}
                className="flex-1 text-xs text-slate-700 bg-white border border-slate-200 rounded-lg py-1.5 font-medium hover:bg-slate-100 transition">
                🔇 إيقاف النغمة
              </button>
            </div>
          )}
          {!audioUnlocked && (
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-100">
              <button onClick={handleUnlockAudio}
                className="w-full text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg py-1.5 font-medium hover:bg-amber-100 transition">
                🔔 تفعيل نغمة الإشعارات
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
