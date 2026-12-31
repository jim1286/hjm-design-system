export type BarcodeFormat = "ean13" | "code128";
/** `x` and `width` are counted in modules (the narrowest bar), from the left edge of the quiet zone. */
export type BarcodeBar = Readonly<{
    x: number;
    width: number;
}>;
export type ResolvedBarcode = Readonly<{
    /** The number or text the symbol carries, with the EAN-13 check digit added when 12 digits were given. */
    text: string;
    bars: readonly BarcodeBar[];
    /** Whole width in modules, quiet zones included. */
    modules: number;
    quiet: Readonly<{
        left: number;
        right: number;
    }>;
}>;
export declare const barcodeRecipe: {
    readonly foreground: "#000000";
    readonly background: "#ffffff";
    readonly height: 72;
    /** dp. Narrower than 1 and a shop scanner stops reading a phone screen; wider than 3 only takes room. */
    readonly minModuleSize: 1;
    readonly maxModuleSize: 3;
    /** Modules of white the two standards ask for beside the bars. */
    readonly quietZone: {
        readonly ean13: {
            readonly left: 11;
            readonly right: 7;
        };
        readonly code128: {
            readonly left: 10;
            readonly right: 10;
        };
    };
    /** Digits, two to a symbol, still fit a phone at this length; letters run out of width at about 26 (343 dp). */
    readonly maxLength: 48;
    readonly textGap: 4;
    readonly plate: {
        readonly paddingY: 8;
        readonly radius: "sm";
    };
    readonly empty: {
        readonly border: 1;
        readonly borderColor: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly padding: 16;
        readonly radius: "sm";
    };
};
export declare function ean13CheckDigit(digits: string): number;
/**
 * Sets B (printable ASCII) and C (two digits a symbol). Set A, the control characters, is not offered: no product or
 * member number holds one.
 */
export declare function code128Values(value: string): number[] | null;
/** null: this format cannot carry the value (letters in EAN-13, a wrong check digit, Korean, too long). */
export declare function resolveBarcode(value: string, format: BarcodeFormat): ResolvedBarcode | null;
export declare function barcodePath(bars: readonly BarcodeBar[], height: number): string;
/**
 * dp per module for a box this wide, a whole number of device pixels so every bar keeps its share; null when the box is
 * too narrow for the symbol.
 */
export declare function resolveBarcodeModuleSize(width: number, modules: number, pixelRatio: number): number | null;
//# sourceMappingURL=barcode.d.ts.map