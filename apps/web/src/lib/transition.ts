import { flushSync } from "react-dom";

/** Lets the browser animate between two screens, when it can. */
export function withTransition(change: () => void) {
  if (!document.startViewTransition) return change();
  const { ready, finished } = document.startViewTransition(() => flushSync(change));
  // The browser gives up on the animation if the window is resized, but the change is already made
  for (const step of [ready, finished]) step.catch(() => {});
}
