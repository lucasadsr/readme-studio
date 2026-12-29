import type { ThemeName } from "@readme-studio/engine";
import { useLayoutEffect } from "react";

/** Paints the studio with the colors of a README theme. It sits on the root so that dialogs get them too. */
export function useStudioTheme(theme: ThemeName) {
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
}
