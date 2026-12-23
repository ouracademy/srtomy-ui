import React from "react";

// Remembers the element the person was on, to take them back to it. A dialog
// that answers a request cannot rely on the focus it finds when it opens: the
// button that sent the request is disabled meanwhile, and loses it.
export const useLastFocused = (watching: boolean) => {
  const last = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    if (!watching) return undefined;
    const remember = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      // Not what is inside a dialog on its way out.
      if (!target.closest(".MuiDialog-root")) last.current = target;
    };
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, [watching]);

  return React.useCallback(() => {
    if (last.current?.isConnected) last.current.focus();
  }, []);
};
