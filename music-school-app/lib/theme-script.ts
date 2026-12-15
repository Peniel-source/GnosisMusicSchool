// Shared by the server layout and the client theme store (no "use client").
// Renamed from "gnosis-theme" so dark choices saved before light became the
// default (including ones made while testing) no longer apply.
export const THEME_STORAGE_KEY = "gnosis-theme-v2";
const OLD_THEME_KEY = "gnosis-theme";

/**
 * Runs inline in <head> before first paint so the page never flashes the
 * wrong theme. The site opens in light mode; dark mode only applies once the
 * visitor picks it with the toggle (their choice is then remembered).
 */
export const themeInitScript = `(function(){try{localStorage.removeItem('${OLD_THEME_KEY}')}catch(e){}try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='dark'){t='light'}var d=document.documentElement;d.classList.toggle('dark',t==='dark');d.style.colorScheme=t}catch(e){}})();`;
