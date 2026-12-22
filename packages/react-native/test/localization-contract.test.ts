import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, expectTypeOf, it } from "vitest";

import type { FormProps, SelectProps, ComboboxProps } from "../src/forms.js";
import type { SearchFieldProps } from "../src/inputs.js";
import type { MenuProps } from "../src/navigation.js";
import type { DialogProps, SheetProps } from "../src/overlays.js";

type IsRequired<Props, Key extends keyof Props> =
  Record<never, never> extends Pick<Props, Key> ? false : true;

function sourceFiles(directory: string): readonly string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.[cm]?[jt]sx?$/u.test(entry.name) ? [path] : [];
  });
}

/** The source without its comments, which quote the screens and reports a rule came from. */
function code(path: string): string {
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, false, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  return ts.createPrinter({ removeComments: true }).printFile(file);
}

describe("renderer localization ownership", () => {
  it("does not embed Korean product or accessibility copy in renderer source", () => {
    const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), "../src");
    // The printer escapes non-ASCII text in some literals, so both spellings count.
    const korean = sourceFiles(sourceRoot).filter((path) => /[\u3131-\uD79D]|\\u(?:3[1-9A-D]|[A-C][0-9A-F]|D[0-7])[0-9A-F]{2}/iu.test(code(path)));
    expect(korean).toEqual([]);
  });

  it("keeps every user-visible fallback owned by the consumer type", () => {
    expectTypeOf<IsRequired<FormProps<unknown>, "fallbackErrorMessage">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<SearchFieldProps, "clearLabel">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<SearchFieldProps, "busyLabel">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<SelectProps, "placeholder">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<SelectProps, "dismissLabel">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<ComboboxProps, "emptyMessage">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<ComboboxProps, "loadingMessage">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<ComboboxProps, "clearLabel">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<ComboboxProps, "dismissLabel">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<MenuProps, "dismissLabel">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<DialogProps, "closeLabel">>().toEqualTypeOf<true>();
    expectTypeOf<IsRequired<SheetProps, "closeLabel">>().toEqualTypeOf<true>();
  });
});
