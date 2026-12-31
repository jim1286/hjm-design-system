// Barcode (Native beta, 2026-12-31): a product or member number as bars a shop scanner reads, EAN-13 or Code 128.
//
// The symbols are counted here instead of by a library: two fixed tables and a check digit, and the contracts package
// keeps no dependency. The tables were compared with bwip-js, symbol by symbol (test/barcode.test.ts holds samples).
import { spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

export type BarcodeFormat = "ean13" | "code128";
/** `x` and `width` are counted in modules (the narrowest bar), from the left edge of the quiet zone. */
export type BarcodeBar = Readonly<{ x: number; width: number }>;
export type ResolvedBarcode = Readonly<{
  /** The number or text the symbol carries, with the EAN-13 check digit added when 12 digits were given. */
  text: string;
  bars: readonly BarcodeBar[];
  /** Whole width in modules, quiet zones included. */
  modules: number;
  quiet: Readonly<{ left: number; right: number }>;
}>;

export const barcodeRecipe = {
  // Fixed black on white in every theme, as QRCode: scanners need the contrast and read dark bars on light.
  foreground: "#000000",
  background: "#ffffff",
  height: 72,
  /** dp. Narrower than 1 and a shop scanner stops reading a phone screen; wider than 3 only takes room. */
  minModuleSize: 1,
  maxModuleSize: 3,
  /** Modules of white the two standards ask for beside the bars. */
  quietZone: { ean13: { left: 11, right: 7 }, code128: { left: 10, right: 10 } },
  /** Digits, two to a symbol, still fit a phone at this length; letters run out of width at about 26 (343 dp). */
  maxLength: 48,
  textGap: spacing.xxs,
  plate: { paddingY: spacing.xs, radius: "sm" },
  empty: { border: stroke.subtle, borderColor: semanticColors.border.default, padding: spacing.md, radius: "sm" },
} as const;

const eanLeft = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"] as const;
/** Which of the six left digits use the mirrored set, chosen by the first digit (which has no bars of its own). */
const eanParity = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"] as const;

export function ean13CheckDigit(digits: string): number {
  if (!/^\d{12}$/.test(digits)) throw new TypeError("EAN-13 check digit needs exactly 12 digits");
  let sum = 0;
  for (let index = 0; index < 12; index += 1) sum += Number(digits[index]) * (index % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

function ean13(value: string): { text: string; bits: string } | null {
  if (!/^\d{12,13}$/.test(value)) return null;
  const text = value.slice(0, 12) + ean13CheckDigit(value.slice(0, 12));
  // A 13th digit that disagrees is a mistyped number: drawing a corrected one would sell something else.
  if (value.length === 13 && value !== text) return null;
  const right = (digit: number) => [...eanLeft[digit]!].map((bit) => (bit === "1" ? "0" : "1")).join("");
  const parity = eanParity[Number(text[0])]!;
  let bits = "101";
  for (let index = 0; index < 6; index += 1) {
    const digit = Number(text[index + 1]);
    bits += parity[index] === "L" ? eanLeft[digit]! : [...right(digit)].reverse().join("");
  }
  bits += "01010";
  for (let index = 7; index < 13; index += 1) bits += right(Number(text[index]));
  return { text, bits: `${bits}101` };
}

/** Bar and space widths of symbol values 0..105, bar first. */
const code128Widths = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 " +
  "123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 " +
  "232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 " +
  "313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 " +
  "111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 " +
  "114311 411113 411311 113141 114131 311141 411131 211412 211214 211232"
).split(" ");
const code128Stop = "2331112";
const code128Set = { toC: 99, toB: 100, startB: 104, startC: 105 } as const;

function digitRun(value: string, from: number): number {
  let end = from;
  while (end < value.length && value[end]! >= "0" && value[end]! <= "9") end += 1;
  return end - from;
}

/**
 * Sets B (printable ASCII) and C (two digits a symbol). Set A, the control characters, is not offered: no product or
 * member number holds one.
 */
export function code128Values(value: string): number[] | null {
  if (value.length === 0 || value.length > barcodeRecipe.maxLength || !/^[\x20-\x7e]+$/.test(value)) return null;
  const leading = digitRun(value, 0);
  let inC = leading >= 4 || (leading === value.length && leading % 2 === 0);
  const values: number[] = [inC ? code128Set.startC : code128Set.startB];
  let index = 0;
  while (index < value.length) {
    const run = digitRun(value, index);
    if (inC) {
      if (run >= 2) {
        values.push(Number(value.slice(index, index + 2)));
        index += 2;
      } else {
        values.push(code128Set.toB);
        inC = false;
      }
      continue;
    }
    // Changing sets costs a symbol, so it pays from six digits in the middle and from four at the end.
    if (run >= 6 || (run >= 4 && index + run === value.length)) {
      if (run % 2 === 1) {
        values.push(value.charCodeAt(index) - 32);
        index += 1;
      }
      values.push(code128Set.toC);
      inC = true;
      continue;
    }
    values.push(value.charCodeAt(index) - 32);
    index += 1;
  }
  const check = values.reduce((sum, symbol, position) => sum + symbol * Math.max(1, position), 0) % 103;
  return [...values, check];
}

function code128(value: string): { text: string; bits: string } | null {
  const values = code128Values(value);
  if (!values) return null;
  const widths = values.map((symbol) => code128Widths[symbol]!).join("") + code128Stop;
  let bits = "";
  // Every symbol has six widths and the stop seven, so bars and spaces alternate across the joins.
  [...widths].forEach((width, index) => { bits += (index % 2 === 0 ? "1" : "0").repeat(Number(width)); });
  return { text: value, bits };
}

/** null: this format cannot carry the value (letters in EAN-13, a wrong check digit, Korean, too long). */
export function resolveBarcode(value: string, format: BarcodeFormat): ResolvedBarcode | null {
  const encoded = format === "ean13" ? ean13(value) : code128(value);
  if (!encoded) return null;
  const quiet = barcodeRecipe.quietZone[format];
  const bars: BarcodeBar[] = [];
  for (const match of encoded.bits.matchAll(/1+/g)) bars.push({ x: quiet.left + match.index!, width: match[0].length });
  return { text: encoded.text, bars, modules: quiet.left + encoded.bits.length + quiet.right, quiet };
}

export function barcodePath(bars: readonly BarcodeBar[], height: number): string {
  return bars.map((bar) => `M${bar.x} 0h${bar.width}v${height}h${-bar.width}z`).join("");
}

/**
 * dp per module for a box this wide, a whole number of device pixels so every bar keeps its share; null when the box is
 * too narrow for the symbol.
 */
export function resolveBarcodeModuleSize(width: number, modules: number, pixelRatio: number): number | null {
  const pixels = Math.floor((Math.min(width / modules, barcodeRecipe.maxModuleSize)) * pixelRatio + 1e-6);
  const size = pixels / pixelRatio;
  return size >= barcodeRecipe.minModuleSize ? size : null;
}
