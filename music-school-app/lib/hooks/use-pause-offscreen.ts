import { useEffect, type RefObject } from "react";

/**
 * Pauses the looping CSS animations inside an element while it is scrolled
 * out of view, so they don't keep the browser busy for nothing. The pausing
 * itself is the [data-offscreen] rule in globals.css.
 */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-offscreen", !entry.isIntersecting);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
}
