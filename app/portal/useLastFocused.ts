import React from "react";

// Remembers the element the person was on, to take them back to it. A dialog
// that answers a request cannot rely on the focus it finds when it opens: the
// button that sent the request is disabled meanwhile, and loses it.
export const useLastFocused = (watching: boolean, ownClassName: string) => {
  const last = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    if (!watching) return undefined;
    const remember = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      // Not what is inside its own dialog on its way out, nor the frame another
      // dialog focuses when the button it holds loses the focus.
      if (
        !target.closest(`.${ownClassName}`) &&
        !target.matches(".MuiDialog-container")
      )
        last.current = target;
    };
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, [watching, ownClassName]);

  return React.useCallback(() => {
    if (last.current?.isConnected) last.current.focus();
  }, []);
};
