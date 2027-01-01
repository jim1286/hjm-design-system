import { motion, stagger } from "@hjmds/design-contracts/foundations";
import { useEffect, useState, type CSSProperties } from "react";
import { useHjmTheme } from "../provider.js";
import { cssEasing } from "./motion.js";

/**
 * True from the first render until `duration` has passed. The mark is taken off afterwards, because a CSS animation left
 * on an element starts again whenever a hidden tab or Activity shows it.
 */
export function useEntering(enabled: boolean, duration: number): boolean {
  const [entering, setEntering] = useState(enabled);
  useEffect(() => {
    if (!entering) return undefined;
    const timer = setTimeout(() => setEntering(false), duration);
    return () => clearTimeout(timer);
  }, [entering, duration]);
  return entering;
}

/** Values the `hjm-enter-*` keyframes read. Literal ms: the motion tokens are 0ms under reduced motion, where the fade stays. */
export function useEntranceStyle(): CSSProperties {
  const still = useHjmTheme().environment.reducedMotion;
  return {
    "--hjm-enter-duration": `${motion.normal}ms`,
    "--hjm-enter-easing": cssEasing("enter"),
    "--hjm-enter-step": still ? "0ms" : `${stagger.step}ms`,
    "--hjm-enter-distance": still ? "0px" : `${stagger.distance}px`,
  } as CSSProperties;
}
