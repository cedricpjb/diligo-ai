import type { Metadata, Viewport } from "next"

import { AppHeader } from "@/components/shell/app-header"
import { THEME_SCRIPT } from "@/components/shell/theme-script"
import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Diligo.ai: every claim, verified by evidence",
    template: "%s | Diligo.ai",
  },
  description:
    "Diligo.ai checks financial answers twice: does the filing back them, and do they answer the question that was asked?",
}

export const viewport: Viewport = {
  themeColor: "#F7F7F9",
  colorScheme: "light dark",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Runs before the first paint, so a saved dark choice never flashes light. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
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
