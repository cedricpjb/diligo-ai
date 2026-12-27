export interface NavItem {
  title: string
  href: string
}

export const NAV_ITEMS: NavItem[] = [
  { title: "Demo", href: "/demo" },
  { title: "Full deal", href: "/demo/kestrel" },
  { title: "Your files", href: "/new" },
  { title: "Results", href: "/results" },
]

/** The most specific item the path falls under, so /demo/kestrel does not also light up Demo. */
export function activeHref(pathname: string): string | undefined {
  return NAV_ITEMS.map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0]
}

export const REPO_URL = "https://github.com/cedricpjb/diligo-ai"
