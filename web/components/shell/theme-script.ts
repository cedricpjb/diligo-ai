export const THEME_KEY = "diligo-theme"

/** Inlined in the page head by app/layout.tsx. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.classList.add("dark")}catch{}`
