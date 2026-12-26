import { type RefObject } from "react";
import { type ModalProps } from "react-native";
import { type KeyboardGlide, type KeyboardTiming } from "./keyboard-glide.js";
import { type ParkedQuestions } from "./overlay-nesting.js";
import { type HjmNativeSafeAreaInsets } from "../provider.js";
import { type OverlayGroundProps } from "./overlay-ground.js";
/**
 * Safe-area insets in the overlay's own coordinate space: the window's (provider) for a Modal, the region's for a
 * contained overlay. Window insets inside a region would pad for a status bar the host's top bar already clears.
 */
export declare function useOverlaySafeAreaInsets(): HjmNativeSafeAreaInsets;
export declare function useOverlayKeyboardViewport(active: boolean, glide: RefObject<Pick<KeyboardGlide, "meet"> | null>, enabled?: boolean): {
    viewportHeight: number;
    keyboardInset: number;
    dockedKeyboard: boolean;
    keyboardTiming: KeyboardTiming;
    keyboardEvent: number;
    setLayerHeight: import("react").Dispatch<import("react").SetStateAction<number | null>>;
};
export type OverlayPresenterProps = Omit<ModalProps, "onRequestClose"> & Readonly<{
    onRequestClose?: () => void;
    ground?: OverlayGroundProps;
    /** From a component that unmounts its window as it closes, and so keeps the questions left behind there itself. */
    parked?: ParkedQuestions;
}>;
/** The one place that draws a React Native `Modal`: every window of HJM takes its turn in useOverlayWindow. */
export declare function WindowModal({ children, parked: kept, ...props }: ModalProps & Pick<OverlayPresenterProps, "parked">): import("react").JSX.Element;
/**
 * Where an HJM overlay presents. Outside a region it is the very same React Native `Modal` with the same props, so
 * existing behaviour is untouched. Inside one it re-supplies the Modal signals the overlays' state machines rely on
 * (`onShow`, `onDismiss`, `onRequestClose`) in the same order, so those machines stay as they are.
 */
export declare function OverlayPresenter({ ground, ...props }: OverlayPresenterProps): import("react").JSX.Element;
//# sourceMappingURL=overlay-containment.d.ts.map