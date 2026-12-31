import { useEffect, useState } from "react";

/**
 * Delays unmount briefly so overlay/drawer CSS exit transitions finish cleanly.
 */
export function usePresence(isOpen, exitDurationMs = 220) {
  const [rendered, setRendered] = useState(isOpen);
  const [visible, setVisible] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      const raf = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });
      return () => window.cancelAnimationFrame(raf);
    }

    setVisible(false);
    const timer = window.setTimeout(() => {
      setRendered(false);
    }, exitDurationMs);
    return () => window.clearTimeout(timer);
  }, [isOpen, exitDurationMs]);

  return {
    shouldRender: rendered || isOpen,
    state: visible && isOpen ? "open" : "closed",
  };
}
