import { type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export { sceneBump, sceneOvershoot, sceneSeg } from "@hjmds/design-contracts/components/scripted-scene";
/** Read `value` inside `useSceneFrame`; React does not render again as it moves. */
export type SceneValue = Readonly<{
    value: number;
}>;
export type SceneClock = Readonly<{
    /** Milliseconds since the scene began, linear. The scene owns every curve: `sceneSeg(t, from, to)`. */
    t: SceneValue;
    /** 0 to 1 while leaving, over `leaveMs`; stays 0 under reduced motion. */
    leave: SceneValue;
    /** The scene shows its settled picture: `t` stands at `durationMs`. Decided once, when the scene mounts. */
    reduced: boolean;
    /** Calls `draw` after every step of the clock. `useSceneFrame` is the usual way in. */
    onFrame: (draw: () => void) => () => void;
}>;
export type SceneControl = SceneClock & Readonly<{
    /** Leaves now. The beats still ahead are never cued. */
    skip: () => void;
    leaving: boolean;
}>;
/** Read once when the scene mounts, except the callbacks and `active`. Another playing is another `key`. */
export type SceneClockOptions<Beat extends string = string> = Readonly<{
    /** How long the clock runs, the time to read the last picture included. */
    durationMs: number;
    /** Named moments in ms. `onCue` hears each as the clock passes it. */
    beats?: {
        readonly [Name in Beat]: number;
    };
    /** `false` holds the clock where it is. A hidden page always does. */
    active?: boolean;
    /** The scene's own way out (parts moving away) before it is over. Default 0. */
    leaveMs?: number;
    /** How long the settled picture stays under reduced motion. Default 1540. */
    holdMs?: number;
    /** A beat is passed: the product's sound or next step. At most once each; not for beats that were skipped. */
    onCue?: (beat: Beat) => void;
    /** The one beat still cued under reduced motion, at the start. */
    reducedCue?: NoInfer<Beat>;
    /** The scene is over, once. Not called when the scene is unmounted first. */
    onDone?: () => void;
}>;
/**
 * Draws one part of a scene, Web's counterpart of Native's `useAnimatedStyle`: set `transform` and `opacity` on a ref. Runs
 * after every render as well, so a part that mounts late or renders again is drawn at the clock's present time.
 */
export declare function useSceneFrame({ t, leave, onFrame }: SceneClock, draw: (t: number, leave: number) => void): void;
/**
 * The clock of a moment played once (beta), on requestAnimationFrame. `ScriptedScene` adds the placement, the press to skip
 * and the announcement; use the hook alone when the scene is part of a screen that owns those.
 */
export declare function useSceneClock<Beat extends string = string>({ durationMs, beats, active, leaveMs, holdMs, onCue, reducedCue, onDone, }: SceneClockOptions<Beat>): SceneControl;
export type ScriptedSceneProps<Beat extends string = string> = SceneClockOptions<Beat> & Readonly<{
    /** `overlay` covers the page; `inline` takes its place in the layout and keeps its last picture. */
    placement?: "overlay" | "inline";
    /** What happens, in one sentence, read once at the start. The picture itself is hidden from screen readers. */
    announcement: string;
    /** Name of the press that ends the scene early ("Close"); Escape does the same. Without it the scene cannot be skipped. */
    skipLabel?: string;
    /** Overlay only: colour behind the scene, a veil or a ground. It fades with the overlay. */
    ground?: string;
    /** Runs once the scene has left, with an overlay still covering the page below; `resume` uncovers it. Always call it. */
    beforeReveal?: (resume: () => void) => void;
    /** The picture. It takes no presses: the whole scene is the skip target. */
    children: (clock: SceneClock) => ReactNode;
    /** Inline only. Canonical layout-only placement. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * ScriptedScene (beta): a moment of the product played once, such as a pass being printed or a letter opened. HJM keeps the
 * clock, the cues, the press to skip, the way out, reduced motion and the announcement; the product draws everything.
 */
export declare function ScriptedScene<Beat extends string = string>(props: ScriptedSceneProps<Beat>): import("react").JSX.Element;
//# sourceMappingURL=scripted-scene.d.ts.map