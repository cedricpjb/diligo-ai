"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { BrandMark } from "./brand-mark"
import { activeHref, NAV_ITEMS, REPO_URL } from "./nav"

const FOCUS = "rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function AppHeader() {
  const current = activeHref(usePathname())

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background">
      <div className="mx-auto flex h-14 w-full max-w-[1520px] items-center gap-2 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className={cn(FOCUS, "flex shrink-0 items-center gap-2.5")} aria-label="Diligo.ai home">
          <BrandMark />
          <span className="hidden text-base font-bold tracking-tight sm:inline">Diligo.ai</span>
        </Link>
        <nav aria-label="Main" className="flex min-w-0 flex-1 items-center justify-end sm:justify-start sm:gap-1">
          {NAV_ITEMS.map((item) => {
            const active = item.href === current
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  FOCUS,
                  "px-2 py-2.5 text-[13px] whitespace-nowrap transition-colors sm:px-3 sm:text-sm",
                  active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.title}
              </Link>
            )
          })}
        </nav>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(FOCUS, "hidden px-2 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:block")}
        >
          View the code
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </header>
  )
}
