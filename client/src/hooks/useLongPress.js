import { useRef, useCallback } from "react";

export default function useLongPress(onLongPress, { delay = 350 } = {}) {
  const timerRef = useRef(null);

  const start = useCallback(
    (e) => {
      // Allow context menu (right click) to trigger instantly
      if (e.type === "contextmenu") {
        e.preventDefault();
        onLongPress?.(e);
        return;
      }
      timerRef.current = setTimeout(() => onLongPress?.(e), delay);
    },
    [onLongPress, delay]
  );

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  return {
    onMouseDown: start,
    onMouseUp: clear,
    onMouseLeave: clear,
    onTouchStart: start,
    onTouchEnd: clear,
    onContextMenu: start, // right click
  };
}
