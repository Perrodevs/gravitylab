import type { ReactNode } from 'react'

const icons: Record<string, ReactNode> = {
  solar: <><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><circle cx="18.4" cy="7.2" r="1.7" fill="currentColor" stroke="none"/></>,
  binary: <><ellipse cx="12" cy="12" rx="9" ry="5" transform="rotate(-32 12 12)"/><circle cx="8" cy="14" r="2" fill="currentColor" stroke="none"/><circle cx="16" cy="10" r="2" fill="currentColor" stroke="none"/></>,
  three: <><path d="m12 4 8 14H4z"/><circle cx="12" cy="4" r="2" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="2" fill="currentColor" stroke="none"/><circle cx="20" cy="18" r="2" fill="currentColor" stroke="none"/></>,
  hole: <><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/></>,
  belt: <><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-32 12 12)" strokeDasharray="2 3"/><circle cx="12" cy="12" r="2.4"/></>,
  empty: <><rect x="4" y="4" width="16" height="16" rx="5" strokeDasharray="2 3"/><path d="M12 9v6m-3-3h6"/></>,
  rocky: <circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/>,
  gas: <><circle cx="12" cy="12" r="5.5"/><path d="M7 10.5h10M7 13.5h10"/></>,
  star: <path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3z" fill="currentColor" stroke="none"/>,
  asteroid: <path d="m11 5 6 3 2 6-4 5-7-2-3-5 2-4z"/>,
  comet: <><path d="m4 19 6-8M9 20l4-6m-9 0 6-5"/><circle cx="15" cy="8" r="4"/></>,
  select: <path d="m5 3 14 10-7 1-3 6z"/>,
  pan: <path d="M7 12V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5c0 4-2 7-6 7-2 0-3.5-.5-5-2l-4-5a1.5 1.5 0 0 1 2-2z"/>,
  reset: <><path d="M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6"/></>,
  trash: <><path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 4v5m4-5v5"/></>,
  play: <path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>,
  pause: <path d="M9 6v12m6-12v12" strokeWidth="2.8"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  minus: <path d="M5 12h14"/>,
  target: <><path d="M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="2"/></>,
  chevron: <path d="m7 10 5 5 5-5"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  book: <><path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v13"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
}
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}
