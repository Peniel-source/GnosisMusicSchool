// Shared by the server layout and the client theme store (no "use client").
export const THEME_STORAGE_KEY = "gnosis-theme";

/**
 * Runs inline in <head> before first paint so the page never flashes the
 * wrong theme. The site opens in light mode; dark mode only applies once the
 * visitor picks it with the toggle (their choice is then remembered).
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='dark'){t='light'}var d=document.documentElement;d.classList.toggle('dark',t==='dark');d.style.colorScheme=t}catch(e){}})();`;
