// frontend/app/layout-wrapper.tsx
'use client'

// SEO: this used to load SocketProvider with next/dynamic({ ssr: false }), which made Next bail the
// whole page out to client-side rendering (empty <body> in the initial HTML: no H1, no content, no JSON-LD).
// SocketProvider only opens its socket inside useEffect, so it is safe to server-render.
import { SocketProvider } from '@/contexts/SocketProvider'

interface LayoutWrapperProps {
  children: React.ReactNode
}

export function LayoutWrapper({ children }: LayoutWrapperProps) {
  return <SocketProvider>{children}</SocketProvider>
}
