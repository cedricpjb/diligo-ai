import type { Metadata, Viewport } from "next"

import { AppHeader } from "@/components/shell/app-header"
import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Diligo.ai: every claim, verified by evidence",
    template: "%s | Diligo.ai",
  },
  description:
    "Diligo.ai reads a management call, finds every claim in it, and checks each one against the company's own documents.",
}

export const viewport: Viewport = {
  themeColor: "#0B1220",
  colorScheme: "dark",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <AppHeader />
        <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
          {children}
        </main>
      </body>
    </html>
  )
}
