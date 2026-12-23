import { useSyncExternalStore } from "react";
import { breakpoint } from "@hjmds/design-contracts/foundations";

// Desktop screen examples have their own composition from the HJM `expanded` width; below it Web shows the app's screen.
const query = `(min-width: ${breakpoint.expanded}px)`;
const subscribe = (notify: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
export const useExpanded = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
