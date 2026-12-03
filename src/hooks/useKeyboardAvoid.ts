import { useEffect, useState, type RefObject } from "react";

/** Gap kept between a focused field and the top of the keyboard, in px. */
const MARGIN = 12;

function isTextField(el: Element | null): el is HTMLElement {
  if (el instanceof HTMLTextAreaElement) return true;
  if (!(el instanceof HTMLInputElement)) return false;
  return !["button", "checkbox", "radio", "range", "submit", "reset", "file", "color"].includes(el.type);
}

/**
 * Keeps a focused text field inside `scroller` above the on-screen keyboard.
 *
 * Chrome on Android (and Safari) overlay the keyboard on the page by default
 * rather than shrinking it, and our root is `position: fixed` with
 * `overflow: hidden`, so the browser has nothing it can scroll to reveal a
 * field near the bottom of the screen. While a field in `scroller` has focus
 * this returns the keyboard's height, which the caller adds as bottom space
 * inside the scroller, and scrolls the field clear of the keyboard.
 *
 * Where the browser does shrink the page instead, the height is 0 and the
 * scroll still brings the field into view.
 */
export function useKeyboardAvoid(scroller: RefObject<HTMLElement | null>): number {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const el = scroller.current;
    const vv = window.visualViewport;
    if (!el || !vv) return;

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = document.activeElement;
        const focused = isTextField(field) && el.contains(field);
        setInset(focused ? Math.max(0, Math.round(window.innerHeight - vv.height)) : 0);
        if (!focused) return;
        // Measure once the bottom space has rendered.
        frame = requestAnimationFrame(() => {
          const r = field.getBoundingClientRect();
          const top = vv.offsetTop + MARGIN;
          const bottom = vv.offsetTop + vv.height - MARGIN;
          if (r.bottom > bottom) el.scrollTop += Math.min(r.bottom - bottom, r.top - top);
          else if (r.top < top) el.scrollTop -= top - r.top;
        });
      });
    };

    vv.addEventListener("resize", update);
    el.addEventListener("focusin", update);
    el.addEventListener("focusout", update);
    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener("resize", update);
      el.removeEventListener("focusin", update);
      el.removeEventListener("focusout", update);
    };
  }, [scroller]);

  return inset;
}
