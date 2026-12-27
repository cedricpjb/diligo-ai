import { useEffect, useSyncExternalStore } from "react"
import { useSearchParams } from "next/navigation"

// The current view of a deal lives in the address bar, so a copied link opens the same view.
// Typing is shown at once and written to the address a moment later: browsers limit how often that may happen.

const WRITE_DELAY_MS = 250

let pending: { path: string; search: string } | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((run) => run())

function subscribe(run: () => void) {
  listeners.add(run)
  window.addEventListener("popstate", onPopState)
  return () => {
    listeners.delete(run)
    if (listeners.size === 0) window.removeEventListener("popstate", onPopState)
  }
}

function onPopState() {
  clearTimeout(timer)
  pending = null
  notify()
}

/** What the address says, or is about to say. */
const read = () => (pending?.path === window.location.pathname ? pending.search : window.location.search.replace(/^\?/, ""))

function write(push: boolean) {
  clearTimeout(timer)
  if (!pending || pending.path !== window.location.pathname) {
    pending = null
    return
  }
  const { path, search } = pending
  try {
    window.history[push ? "pushState" : "replaceState"](null, "", `${path}${search ? `?${search}` : ""}${window.location.hash}`)
    pending = null
  } catch {
    // The browser refused. The view still works, and the next change tries again.
  }
}

type Change = (params: URLSearchParams) => URLSearchParams | void

/** The page's URL parameters, and a way to change them. Pass `push` for a step the Back button should undo. */
export function useUrlParams(): [URLSearchParams, (change: Change, options?: { push?: boolean }) => void] {
  const search = useSyncExternalStore(subscribe, read, () => "")
  return [new URLSearchParams(search), changeParams]
}

function changeParams(change: Change, { push = false }: { push?: boolean } = {}) {
  const params = new URLSearchParams(read())
  const next = change(params) ?? params
  // Anything still waiting belongs to the step being left.
  if (push) write(false)
  pending = { path: window.location.pathname, search: next.toString() }
  clearTimeout(timer)
  if (push) write(true)
  else timer = setTimeout(() => write(false), WRITE_DELAY_MS)
  notify()
}

/**
 * Notices when a link on the page changes only the address, which the browser does not announce.
 * Render it inside <Suspense>: Next.js cannot know the parameters while it builds the page.
 */
export function UrlWatcher() {
  const search = useSearchParams().toString()
  useEffect(notify, [search])
  return null
}

/** Writes any waiting change now, and returns the full link to this view. */
export function currentLink(): string {
  write(false)
  return window.location.href
}
