import { cn } from "@/lib/utils"

/** The Diligo.ai mark: two documents and the thread that ties a claim to its proof. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect x="2" y="5" width="11" height="22" rx="1.5" fill="var(--foreground)" />
      <rect x="19" y="5" width="11" height="22" rx="1.5" fill="var(--foreground)" />
      <path d="M7 11.5h2.5c7 0 6 9 13 9H25" fill="none" stroke="var(--background)" strokeWidth="5" />
      <path d="M7 11.5h2.5c7 0 6 9 13 9H25" fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
