"use client"

import { useSyncExternalStore } from "react"

import { THEME_KEY } from "./theme-script"

const listeners = new Set<() => void>()

function subscribe(run: () => void) {
  listeners.add(run)
  return () => void listeners.delete(run)
}

export function useDark(): boolean {
  return useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("dark"), () => false)
}

export function setDark(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark)
  try {
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light")
  } catch {
    // Storage can be blocked. The choice then lasts until the page is reloaded.
  }
  listeners.forEach((run) => run())
}
