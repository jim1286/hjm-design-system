import { type ModalProps } from "react-native";
import { type HjmNativeSafeAreaInsets } from "../provider.js";
/**
 * Safe-area insets in the overlay's own coordinate space: the window's (provider) for a Modal, the region's for a
 * contained overlay. Window insets inside a region would pad for a status bar the host's top bar already clears.
 */
export declare function useOverlaySafeAreaInsets(): HjmNativeSafeAreaInsets;
export declare function useOverlayKeyboardViewport(active: boolean, enabled?: boolean): {
    viewportHeight: number;
    keyboardInset: number;
    dockedKeyboard: boolean;
    setLayerHeight: import("react").Dispatch<import("react").SetStateAction<number | null>>;
};
export type OverlayPresenterProps = Omit<ModalProps, "onRequestClose"> & Readonly<{
    onRequestClose?: () => void;
}>;
/**
 * Where an HJM overlay presents. Outside a region it is the very same React Native `Modal` with the same props, so
 * existing behaviour is untouched. Inside one it re-supplies the Modal signals the overlays' state machines rely on
 * (`onShow`, `onDismiss`, `onRequestClose`) in the same order, so those machines stay as they are.
 */
export declare function OverlayPresenter(props: OverlayPresenterProps): import("react").JSX.Element;
//# sourceMappingURL=overlay-containment.d.ts.map