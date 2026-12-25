import { createContext, useContext, useSyncExternalStore } from "react";
import { StatusBar, type StatusBarProps } from "react-native";

/** Whether an iOS window stands: UIKit has begun to present it and nobody has asked it to go. */
export type WindowStanding = Readonly<{ get: () => boolean; set: (standing: boolean) => void; subscribe: (listener: () => void) => () => void }>;

export function createWindowStanding(): WindowStanding {
  let standing = false;
  const listeners = new Set<() => void>();
  return {
    get: () => standing,
    set: (next) => {
      if (next === standing) return;
      standing = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

/** The nearest iOS window; null outside one and on Android. */
export const WindowStandingContext = createContext<WindowStanding | null>(null);

const nothing = () => () => undefined;
const always = () => true;

/**
 * The status bar over a window's own ground. React Native applies a mounted `StatusBar` before it presents the window of
 * the same commit. Its iOS Modal (0.88.2, RCTFabricModalHostViewController) then keeps the bar it finds on the screen until
 * JS changes the style again, and what it finds is still the app's: dark glyphs stayed on the black photo surfaces
 * (2026-12-25 Spint, iPhone, light theme). So on iOS this one is set once the window stands.
 */
export function WindowStatusBar(props: StatusBarProps) {
  const standing = useContext(WindowStandingContext);
  const up = useSyncExternalStore(standing?.subscribe ?? nothing, standing?.get ?? always, standing?.get ?? always);
  return up ? <StatusBar {...props} /> : null;
}
