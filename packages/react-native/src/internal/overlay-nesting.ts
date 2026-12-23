import type { AlertDialogSession } from "@hjmds/design-contracts/components/alert-dialog";
import { createContext } from "react";

/**
 * What the content of an overlay's window (or region layer) knows about it. The content is mounted inside: once the
 * window goes, React Native drops the tree in it, an overlay opened from there included.
 */
export type OverlayNesting = Readonly<{
  /** The window was asked to go. An overlay inside closes with it, without a word to its owner (useOverlayGate). */
  closing: boolean;
  /** Keeps the window up until the overlay inside is down and has finished its own exit. Returns the release. */
  hold: () => () => void;
  /** Whether the window has gone, read after its content was unmounted: then its owner did not remove that content. */
  gone: () => boolean;
  /**
   * Questions whose work was running, or had failed, when the window took their dialog away. A window kept up for them
   * would stand invisible over the next screen and take every touch, so they wait here for the dialog to mount again.
   */
  parked: Set<AlertDialogSession>;
}>;

export const OverlayNestingContext = createContext<OverlayNesting | null>(null);
