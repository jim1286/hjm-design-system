import { describe, expect, it } from "vitest";
import { resolveVirtualListRowHeight } from "../src/virtual-list.js";
import { layout } from "../src/foundations.js";

describe("VirtualList row height (design 2 §3)", () => {
  it("resolves the two names to layout.rowHeight and keeps a positive number", () => {
    expect(resolveVirtualListRowHeight("singleLine")).toBe(layout.rowHeight.singleLine);
    expect(resolveVirtualListRowHeight("twoLine")).toBe(layout.rowHeight.twoLine);
    expect(resolveVirtualListRowHeight("singleLine")).toBe(56);
    expect(resolveVirtualListRowHeight("twoLine")).toBe(68);
    expect(resolveVirtualListRowHeight(44)).toBe(44);
  });

  it("rejects zero, negative, infinite and unknown names", () => {
    for (const bad of [0, -1, Number.POSITIVE_INFINITY, Number.NaN, "threeLine"]) {
      expect(() => resolveVirtualListRowHeight(bad as never)).toThrow(TypeError);
    }
  });
});
