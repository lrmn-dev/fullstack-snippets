import { useEffect, useRef, type RefObject } from "react";

export interface UseClickOutsideOptions {
  /** Attach listeners only when true (default: true) */
  enabled?: boolean;
  /** Also trigger handler when pressing Escape (default: false) */
  closeOnEscape?: boolean;
}

/**
 * Triggers a callback when a pointer event occurs outside the referenced element(s).
 * SSR-safe, supports multiple refs, and keeps the latest handler without re-subscribing.
 */
export function useClickOutside<T extends HTMLElement = HTMLElement>(
  refs: RefObject<T | null> | ReadonlyArray<RefObject<T | null>>,
  handler: (event: PointerEvent | KeyboardEvent) => void,
  options: UseClickOutsideOptions = {}
): void {
  const { enabled = true, closeOnEscape = false } = options;
  const handlerRef = useRef(handler);
  const refsRef = useRef(refs);

  handlerRef.current = handler;
  refsRef.current = refs;

  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      const list = Array.isArray(refsRef.current) ? refsRef.current : [refsRef.current];
      const isInside = list.some((ref) => ref.current?.contains(target));

      if (!isInside) {
        handlerRef.current(event);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handlerRef.current(event);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    if (closeOnEscape) {
      document.addEventListener("keydown", onKeyDown);
    }

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      if (closeOnEscape) {
        document.removeEventListener("keydown", onKeyDown);
      }
    };
  }, [enabled, closeOnEscape]);
}
