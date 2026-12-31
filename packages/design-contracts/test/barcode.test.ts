import { expect, it } from "vitest";
import { barcodeRecipe, code128Values, ean13CheckDigit, resolveBarcode, resolveBarcodeModuleSize, type ResolvedBarcode } from "../src/barcode.js";

/** The modules between the quiet zones, "1" for a bar. */
const bits = (code: ResolvedBarcode) => {
  const out = Array<string>(code.modules - code.quiet.left - code.quiet.right).fill("0");
  for (const bar of code.bars) for (let index = 0; index < bar.width; index += 1) out[bar.x - code.quiet.left + index] = "1";
  return out.join("");
};

it("counts the check digit of published EAN-13 numbers and draws 95 modules", () => {
  expect(ean13CheckDigit("400638133393")).toBe(1);
  expect(ean13CheckDigit("590123412345")).toBe(7);
  const code = resolveBarcode("400638133393", "ean13")!;
  expect(code.text).toBe("4006381333931");
  expect(code.modules).toBe(11 + 95 + 7);
  // Start guard, then 0 in the L set and 0 in the G set, which the leading 4 asks for.
  expect(bits(code).slice(0, 17)).toBe("101" + "0001101" + "0100111");
  expect(bits(code).endsWith("101")).toBe(true);
  expect(resolveBarcode("4006381333931", "ean13")).toEqual(code);
});

it("refuses a mistyped or foreign value instead of drawing another number", () => {
  expect(resolveBarcode("4006381333932", "ean13")).toBeNull();
  expect(resolveBarcode("40063813339a", "ean13")).toBeNull();
  expect(resolveBarcode("", "code128")).toBeNull();
  expect(resolveBarcode("회원", "code128")).toBeNull();
  expect(resolveBarcode("a".repeat(barcodeRecipe.maxLength + 1), "code128")).toBeNull();
});

it("packs digits in pairs where that makes Code 128 shorter", () => {
  // Start C 105, 12, 34, check.
  expect(code128Values("1234")).toEqual([105, 12, 34, (105 + 12 + 2 * 34) % 103]);
  // Start B, "A", then C for the last four.
  expect(code128Values("A1234")!.slice(0, -1)).toEqual([104, 33, 99, 12, 34]);
  // An odd run keeps its first digit in B.
  expect(code128Values("A12345")!.slice(0, -1)).toEqual([104, 33, 17, 99, 23, 45]);
  expect(code128Values("12345")!.slice(0, -1)).toEqual([105, 12, 34, 100, 21]);
  // Every symbol is 11 modules and the stop 13.
  expect(bits(resolveBarcode("PJJ123C", "code128")!).length).toBe(11 * (code128Values("PJJ123C")!.length) + 13);
});

it("gives each module whole device pixels, or nothing when the box is too narrow", () => {
  expect(resolveBarcodeModuleSize(343, 113, 3)).toBe(3);
  expect(resolveBarcodeModuleSize(200, 113, 3)).toBeCloseTo(5 / 3);
  expect(resolveBarcodeModuleSize(100, 113, 3)).toBeNull();
});
