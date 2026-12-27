import type { Metadata } from "next"
import Link from "next/link"

import { hasApi } from "@/lib/api"
import { NewInvestigationForm } from "@/components/investigation/new-investigation-form"
import { REPO_URL } from "@/components/shell/nav"
import { buttonVariants } from "@/components/ui/button"

export const metadata: Metadata = {
  title: "Check your files",
}

export default function NewInvestigationPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-20 sm:px-6 sm:pt-14">
      <header className="mb-10 max-w-2xl">
        <h1 className="text-3xl leading-[1.15] font-bold tracking-tight text-balance sm:text-4xl">
          Check a call against the documents
        </h1>
        <p className="mt-3 leading-relaxed text-pretty text-muted-foreground">
          Add what management said, then the documents that should back it up. Every claim comes back as YES, NO or
          NEEDS REVIEW, with the passage that decided it.
        </p>
      </header>
      {hasApi ? <NewInvestigationForm /> : <NoServer />}
    </div>
  )
}

/** A hosted copy without the API. Better to say so than to show a form that cannot work. */
function NoServer() {
  return (
    <section className="max-w-2xl border-t pt-8">
      <h2 className="text-xl font-bold tracking-tight">Uploads need the full app</h2>
      <p className="mt-2 leading-relaxed text-pretty text-muted-foreground">
        This online copy has no server behind it, so it cannot read files. You can run the full app on your own computer
        with no AI keys, or look through a finished check here.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/demo" className={buttonVariants({ className: "h-11 px-5" })}>
          Open the demo deal
        </Link>
        <a href={`${REPO_URL}#run-it`} className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
          How to run it
        </a>
      </div>
    </section>
  )
}
