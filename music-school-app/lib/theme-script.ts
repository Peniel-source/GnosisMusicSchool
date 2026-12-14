// Shared by the server layout and the client theme store (no "use client").
export const THEME_STORAGE_KEY = "gnosis-theme";

/**
 * Runs inline in <head> before first paint so the page never flashes the
 * wrong theme. Uses the saved choice, otherwise the visitor's system setting.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}var d=document.documentElement;d.classList.toggle('dark',t==='dark');d.style.colorScheme=t}catch(e){}})();`;
