import type { AlertDialogSession } from "@hjmds/design-contracts/components/alert-dialog";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

import { useOverlayContainment } from "./overlay-region-context.js";
import { OverlayScopeContext } from "./overlay-scope-context.js";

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
}>;

export const OverlayNestingContext = createContext<OverlayNesting | null>(null);

/**
 * Questions whose work was running, or had failed, when the window around them took their dialog away. A window kept up
 * for them would stand invisible over the next screen and take every touch, so they wait here for the dialog to mount
 * again.
 */
type ParkedQuestionStore = {
  /** `giveUp`: no dialog will come back for it. `ask` also asks its owner to close it. */
  readonly questions: Map<AlertDialogSession, Readonly<{ place: object; giveUp: (ask: boolean) => void }>>;
  /** Its overlay is unmounted. React cleans a removed tree up parent first, so a question can still arrive after that. */
  closed: boolean;
};

export type ParkedQuestions = Readonly<{
  /** Shared by every overlay inside the outermost one, which stays mounted while its window is down. */
  store: ParkedQuestionStore;
  /** The overlay a question was asked in. A new question replaces the ones left behind there, not a neighbour's. */
  place: object;
}>;

export const ParkedQuestionsContext = createContext<ParkedQuestions | null>(null);

export function useParkedQuestions(): ParkedQuestions {
  const outer = useContext(ParkedQuestionsContext)?.store;
  const [own] = useState<ParkedQuestionStore>(() => ({ questions: new Map(), closed: false }));
  const [place] = useState(() => ({}));
  const declared = useContext(OverlayScopeContext)();
  // As useOverlayGate: a contained overlay is part of its screen.
  const target = useOverlayContainment() === null ? declared?.id ?? "" : "";
  const parkedFor = useRef(target);
  // Left open for its owner, a question about the old target would be asked about the new one when the window is back.
  useEffect(() => {
    if (parkedFor.current === target) return;
    parkedFor.current = target;
    for (const { giveUp } of [...own.questions.values()]) giveUp(true);
  }, [own, target]);
  useEffect(() => {
    // Back after StrictMode's replay or a hidden Activity.
    own.closed = false;
    return () => {
      own.closed = true;
      for (const { giveUp } of [...own.questions.values()]) giveUp(true);
    };
  }, [own]);
  const store = outer ?? own;
  return useMemo(() => ({ store, place }), [store, place]);
}
