import { cn } from "@/lib/utils"

interface FormCardProps {
  titleId: string
  title: string
  description: string
  className?: string
  children: React.ReactNode
}

/** One part of the Check your files page: a heading and a helper line, then its content. */
export function FormCard({ titleId, title, description, className, children }: FormCardProps) {
  return (
    <section aria-labelledby={titleId} className={cn("flex min-w-0 flex-col gap-3", className)}>
      <header>
        <h2 id={titleId} className="font-semibold">
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </header>
      {children}
    </section>
  )
}
