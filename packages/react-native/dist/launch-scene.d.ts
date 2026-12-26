import { type ReactNode } from "react";
import { type SharedValue } from "react-native-reanimated";
/**
 * The launch animation's shell. The system splash can only be a still picture, so an app keeps it up, draws the same
 * picture here, and this takes over: one clock, a touch to skip, a way out once the app is ready, reduced motion.
 * What moves is the app's own (its icon character); HJM stays free of expo-splash-screen, so the app hides the system
 * splash in `onStart`. The numbers come from Utilverse's launch (2026-12-22), which the user chose as the model.
 */
export declare const launchTiming: {
    /** The scene has been told by here: it leaves as soon as the app is ready. */
    readonly hold: 1350;
    /** How long leaving takes. */
    readonly leave: 360;
    /** It leaves by here even if the app never reports ready. */
    readonly cap: 4000;
    /** If the first picture never reports back, the system splash still goes away after this long. */
    readonly pictureLimit: 1000;
};
/** How far `t` is through `from`..`to`, held to 0..1. */
export declare function launchPart(t: number, from: number, to: number): number;
/** Up and back down once over `from`..`to`: 0 at both ends, 1 in the middle. */
export declare function launchBump(t: number, from: number, to: number): number;
/** Ease-out that runs a little past 1 and settles back on it. */
export declare function launchOvershoot(p: number): number;
/** Whether to leave now: the scene is told (or was touched away) and the app is ready, or time is up. */
export declare function launchShouldLeave(t: number, ready: boolean, skipped: boolean): boolean;
export type LaunchClock = Readonly<{
    /** Milliseconds since the system splash was hidden. 0 must draw exactly the system splash's picture. */
    t: SharedValue<number>;
    /** 0 to 1 while leaving. The scene fades or moves its own parts away; the ground clears by itself. */
    leave: SharedValue<number>;
    /** Call once every picture of the first frame is decoded (`Image.onLoadEnd`). Until then the system splash stays. */
    pictureReady: () => void;
}>;
export type LaunchSceneProps = Readonly<{
    /** The app underneath can be seen. Never wait for the network here. */
    ready: boolean;
    /** The system splash's background colour. It is the splash's, not the theme's: both must be the same picture. */
    ground: string;
    /** Status bar text over `ground` while the scene plays; the app's own style returns once the ground is half gone. */
    statusBar?: "dark-content" | "light-content";
    /** The first frame is on screen: hide the system splash now, without a fade. */
    onStart: () => void;
    /** Nothing covers the app any more. Open launch-time sheets and permission prompts from here: a native modal draws
     * over the scene. Also called when the scene does not play again, so an app can wait for it safely. */
    onDone?: () => void;
    children: (clock: LaunchClock) => ReactNode;
}>;
/** Mount beside the app, after it; the app mounts and loads underneath. */
export declare function LaunchScene(props: LaunchSceneProps): import("react").JSX.Element | null;
//# sourceMappingURL=launch-scene.d.ts.map