import { type BarcodeFormat } from "@hjmds/design-contracts/components/barcode";
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type { BarcodeFormat } from "@hjmds/design-contracts/components/barcode";
export type BarcodeProps = Readonly<{
    /** EAN-13: 12 digits, or 13 with a correct check digit. Code 128: printable ASCII. */
    value: string;
    format?: BarcodeFormat;
    /** Accessible name; the carried number is read after it. */
    label: string;
    /** Shown in the empty slot when the value cannot be drawn or the box is too narrow. */
    invalidMessage: string;
    /** The number in small print under the bars, for the till to type. Default true. */
    showValue?: boolean;
    /** Height of the bars in dp. */
    height?: number;
    layoutStyle?: HjmCompositionStyleProp;
    testID?: string;
}>;
/**
 * Barcode (beta): bars on a white plate in either theme, as wide as the box allows up to 3 dp per module. It does not
 * raise the screen brightness; that is the product's to do on the screen that is scanned.
 */
export declare function Barcode({ value, format, label, invalidMessage, showValue, height, layoutStyle, testID }: BarcodeProps): import("react").JSX.Element;
//# sourceMappingURL=barcode.d.ts.map