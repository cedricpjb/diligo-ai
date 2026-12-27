import type { Metadata } from "next"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Page not found",
}

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24">
      <h1 className="text-3xl leading-tight font-bold tracking-tight">This page does not exist</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">The link may be old or mistyped. The demo is a good place to start.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/demo" className={buttonVariants({ className: "h-11 px-5" })}>
          Open the demo
        </Link>
        <Link href="/" className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
          Go to the home page
        </Link>
      </div>
    </div>
  )
}
