"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { NavigationMenu } from "@base-ui/react/navigation-menu"
import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  FileSearch,
  Files,
  ListChecks,
  Menu,
  Moon,
  Scale,
  Sun,
  Target,
  Upload,
  type LucideIcon,
} from "lucide-react"

import evalResults from "@/lib/eval-results.json"
import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { BrandMark } from "./brand-mark"
import { activeHref, REPO_URL } from "./nav"
import { setDark, useDark } from "./theme"

interface Entry {
  icon: LucideIcon
  title: string
  detail: string
  href: string
}

const DEMOS: Entry[] = [
  { icon: Target, title: "Right number, wrong question", detail: "An AI answer about JPMorgan Chase, checked twice", href: "/demo" },
  { icon: Files, title: "A full deal", detail: "Ten claims from one call, tied to their proof", href: "/demo/kestrel" },
]

const ABOUT: Entry[] = [
  { icon: Scale, title: "Who decides what", detail: "The AI reads. Code decides.", href: "/#how" },
  { icon: ListChecks, title: "Accuracy test", detail: "Every case, scored against a plain lookup", href: "/#accuracy" },
  { icon: CircleHelp, title: "What it cannot do yet", detail: "Known limits, in plain words", href: "/#limits" },
]

const YOURS: Entry[] = [
  { icon: Upload, title: "Check your files", detail: "A call and the documents behind it", href: "/new" },
  { icon: FileSearch, title: "Your results", detail: "The last check made in this tab", href: "/results" },
]

const TRIGGER =
  "group/trigger flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[15px] whitespace-nowrap text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-popup-open:text-foreground aria-[current=page]:text-foreground"

export function AppHeader() {
  const pathname = usePathname()
  const current = activeHref(pathname)
  const scrolled = useScrolled()

  return (
    <header className="pointer-events-none sticky top-0 z-40 px-2 pt-2 sm:px-4 sm:pt-3">
      <NavigationMenu.Root
        aria-label="Main"
        delay={40}
        closeDelay={120}
        className={cn(
          "pointer-events-auto mx-auto flex h-16 w-full max-w-[1488px] items-center gap-1 rounded-full pr-2.5 pl-4 transition-[background-color,box-shadow] duration-200 sm:pl-5",
          scrolled && "floating"
        )}
      >
        <Link
          href="/"
          aria-label="Diligo.ai home"
          className="mr-2 flex h-11 shrink-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring lg:mr-5"
        >
          <BrandMark />
          <span className="text-lg font-bold tracking-tight">Diligo.ai</span>
        </Link>

        <NavigationMenu.List className="flex items-center max-md:order-3">
          <NavigationMenu.Item className="hidden md:block">
            <Trigger current={pathname.startsWith("/demo")}>Demos</Trigger>
            <NavigationMenu.Content className="w-[min(46rem,calc(100vw-2rem))] p-4">
              <Heading>See it work, no sign-up</Heading>
              <div className="grid grid-cols-2 gap-3">
                {DEMOS.map((entry, index) => (
                  <DemoTile key={entry.href} entry={entry} index={index + 1} current={entry.href === current} />
                ))}
              </div>
              <YourFilesBar index={3} />
            </NavigationMenu.Content>
          </NavigationMenu.Item>

          <NavigationMenu.Item className="hidden md:block">
            <Trigger>How it works</Trigger>
            <NavigationMenu.Content className="w-[min(44rem,calc(100vw-2rem))] p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_15rem] gap-4">
                <div>
                  <Heading>How it works</Heading>
                  {ABOUT.map((entry, index) => (
                    <Row key={entry.href} entry={entry} index={index + 1} />
                  ))}
                </div>
                <ScoreTile index={2} />
              </div>
            </NavigationMenu.Content>
          </NavigationMenu.Item>

          {YOURS.map((entry) => (
            <NavigationMenu.Item key={entry.href} className="hidden md:block">
              <NavigationMenu.Link
                className={TRIGGER}
                aria-current={entry.href === current ? "page" : undefined}
                render={<Link href={entry.href} />}
              >
                {entry.href === "/new" ? "Your files" : "Results"}
              </NavigationMenu.Link>
            </NavigationMenu.Item>
          ))}

          {/* Phones get one menu with everything in it. */}
          <NavigationMenu.Item className="md:hidden">
            <NavigationMenu.Trigger aria-label="Menu" className="raised ml-2 grid size-11 cursor-pointer place-items-center outline-none">
              <Menu className="size-5" aria-hidden />
            </NavigationMenu.Trigger>
            <NavigationMenu.Content className="max-h-[calc(100dvh-6rem)] w-[calc(100vw-1rem)] overflow-y-auto p-3">
              {[...DEMOS, ...YOURS, ...ABOUT].map((entry, index) => (
                <Row key={entry.href} entry={entry} index={index} current={entry.href === current} />
              ))}
            </NavigationMenu.Content>
          </NavigationMenu.Item>
        </NavigationMenu.List>

        <div className="ml-auto flex items-center gap-2.5 max-md:order-2 max-md:ml-auto">
          <ThemeButton />
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: scrolled ? "default" : "outline" }), "h-11 px-5 max-lg:hidden")}
          >
            View the code
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>

        <NavigationMenu.Portal>
          <NavigationMenu.Positioner
            sideOffset={14}
            align="start"
            collisionPadding={8}
            className="z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[left] duration-200 ease-out data-instant:transition-none"
          >
            <NavigationMenu.Popup className="menu-popup floating relative h-(--popup-height) w-(--popup-width) origin-top rounded-[28px] text-foreground transition-[opacity,transform,width,height] outline-none">
              <NavigationMenu.Viewport className="relative size-full overflow-hidden rounded-[28px]" />
            </NavigationMenu.Popup>
          </NavigationMenu.Positioner>
        </NavigationMenu.Portal>
      </NavigationMenu.Root>
    </header>
  )
}

function Trigger({ current = false, children }: { current?: boolean; children: React.ReactNode }) {
  return (
    <NavigationMenu.Trigger className={cn(TRIGGER, current && "text-foreground")}>
      {children}
      <ChevronDown className="size-4 transition-transform duration-200 group-data-popup-open/trigger:rotate-180" aria-hidden />
    </NavigationMenu.Trigger>
  )
}

const arrive = (index: number) => ({ "--i": index }) as React.CSSProperties

function Heading({ children }: { children: React.ReactNode }) {
  return <p className="arrive px-2.5 pb-3 text-sm text-muted-foreground">{children}</p>
}

function Row({ entry, index, current = false }: { entry: Entry; index: number; current?: boolean }) {
  const { icon: Icon, title, detail, href } = entry
  return (
    <NavigationMenu.Link
      closeOnClick
      style={arrive(index)}
      className="row arrive flex items-center gap-3.5 p-2.5"
      aria-current={current ? "page" : undefined}
      render={<Link href={href} />}
    >
      <span className="icon-tile grid size-12 shrink-0 place-items-center">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-semibold">{title}</span>
        <span className="block text-sm leading-snug text-muted-foreground">{detail}</span>
      </span>
      <ArrowRight className="row-arrow size-4 shrink-0 text-brand" aria-hidden />
    </NavigationMenu.Link>
  )
}

function DemoTile({ entry, index, current }: { entry: Entry; index: number; current: boolean }) {
  const { icon: Icon, title, detail, href } = entry
  return (
    <NavigationMenu.Link
      closeOnClick
      style={arrive(index)}
      className="row arrive flex flex-col bg-surface p-5 shadow-[inset_0_0_0_1px_var(--border)]"
      aria-current={current ? "page" : undefined}
      render={<Link href={href} />}
    >
      <span className="icon-tile grid size-12 place-items-center bg-surface-raised">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="mt-5 text-lg leading-snug font-bold tracking-tight">{title}</span>
      <span className="mt-1 text-sm leading-relaxed text-muted-foreground">{detail}</span>
      <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-semibold">
        Open
        <ArrowRight className="row-arrow size-4 text-brand" aria-hidden />
      </span>
    </NavigationMenu.Link>
  )
}

function YourFilesBar({ index }: { index: number }) {
  return (
    <NavigationMenu.Link
      closeOnClick
      style={arrive(index)}
      className="raised raised-solid arrive group/bar mt-3 flex items-center gap-3.5 rounded-2xl! p-3.5 outline-none"
      render={<Link href="/new" />}
    >
      <Upload className="ml-1 size-5 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1 text-left">
        <span className="block leading-snug font-semibold">Check your own files</span>
        <span className="block text-sm leading-snug opacity-75">Needs the full app running on your computer</span>
      </span>
      <ArrowRight className="nudge mr-1 size-4 shrink-0" aria-hidden />
    </NavigationMenu.Link>
  )
}

/** The accuracy test in two numbers, straight from the last run. */
function ScoreTile({ index }: { index: number }) {
  const { cases, engine } = evalResults
  return (
    <div style={arrive(index)} className="arrive flex flex-col justify-between rounded-2xl bg-surface p-5 shadow-[inset_0_0_0_1px_var(--border)]">
      <p className="text-sm text-muted-foreground">Last accuracy test</p>
      <div>
        <p className="num text-4xl leading-none font-bold">
          {engine.correct}
          <span className="text-xl text-muted-foreground"> of {cases}</span>
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          right. {engine.sentToReview} went to a person, and {engine.falseYes + engine.falseNo} were wrong.
        </p>
      </div>
    </div>
  )
}

function ThemeButton() {
  const dark = useDark()
  const Icon = dark ? Moon : Sun
  return (
    <button
      type="button"
      aria-label={dark ? "Use the light look" : "Use the dark look"}
      title={dark ? "Use the light look" : "Use the dark look"}
      onClick={() => setDark(!dark)}
      className="groove grid size-11 cursor-pointer place-items-center p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="raised grid size-full place-items-center">
        <Icon className="size-4" aria-hidden />
      </span>
    </button>
  )
}

/** True once the page has moved, so the header can lift off it. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const read = () => setScrolled(window.scrollY > 8)
    read()
    window.addEventListener("scroll", read, { passive: true })
    return () => window.removeEventListener("scroll", read)
  }, [])
  return scrolled
}
