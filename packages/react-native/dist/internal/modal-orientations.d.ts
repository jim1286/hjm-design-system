import type { ModalProps } from "react-native";
/**
 * Every orientation the app itself allows. React Native gives an iPhone Modal without `supportedOrientations` portrait
 * only, so opening one in landscape turned the whole screen. UIKit keeps only what the app's Info.plist also allows, so
 * a portrait-only app stays portrait.
 */
export declare const appOrientations: NonNullable<ModalProps["supportedOrientations"]>;
//# sourceMappingURL=modal-orientations.d.ts.map