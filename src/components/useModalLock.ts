import { useEffect } from "react";

/** While mounted: the app root is inert and the page does not scroll. */
export function useModalLock(): void {
  useEffect(() => {
    const root = document.getElementById("root");
    const html = document.documentElement;
    root?.setAttribute("inert", "");
    html.classList.add("modal-open");
    return () => {
      root?.removeAttribute("inert");
      html.classList.remove("modal-open");
    };
  }, []);
}
