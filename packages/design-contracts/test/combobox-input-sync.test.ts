import { describe, expect, it } from "vitest";
import { resolveComboboxInputSync, type ComboboxInputSync } from "../src/collection.js";

const alpha: ComboboxInputSync = { key: "a", label: "Alpha", pending: false };
const idle = { typed: false, editing: false };
const beta = { key: "b", label: "Beta" };
const none = { key: null, label: null };

describe("resolveComboboxInputSync", () => {
  it("returns the same sync when nothing changed", () => {
    const result = resolveComboboxInputSync(alpha, { key: "a", label: "Alpha" }, { ...idle, value: "Al", typed: true });
    expect(result.sync).toBe(alpha);
    expect(result.value).toBe("Al");
  });

  it("follows a changed or emptied key", () => {
    expect(resolveComboboxInputSync(alpha, beta, { ...idle, value: "Alpha" }).value).toBe("Beta");
    expect(resolveComboboxInputSync(alpha, none, { ...idle, value: "Alpha" }).value).toBe("");
  });

  it("keeps the text whose typing emptied the key", () => {
    const result = resolveComboboxInputSync(alpha, none, { value: "Be", typed: true, editing: true });
    expect(result).toEqual({ sync: { ...none, pending: false }, value: "Be", typed: true });
  });

  it("holds a rewrite during an edit and applies it once afterwards", () => {
    const held = resolveComboboxInputSync(alpha, beta, { value: "서", typed: true, editing: true });
    expect(held).toEqual({ sync: { ...beta, pending: true }, value: "서", typed: true });
    const still = resolveComboboxInputSync(held.sync, beta, { value: "서울", typed: true, editing: true });
    expect(still.sync).toBe(held.sync);
    const applied = resolveComboboxInputSync(held.sync, beta, { value: "서울", typed: true, editing: false });
    expect(applied).toEqual({ sync: { ...beta, pending: false }, value: "Beta", typed: false });
  });

  it("follows a relabelled or late option only while the text is the old label", () => {
    const korean = { key: "a", label: "알파" };
    expect(resolveComboboxInputSync(alpha, korean, { ...idle, value: "Alpha" }).value).toBe("알파");
    expect(resolveComboboxInputSync(alpha, korean, { ...idle, value: "Al" }).value).toBe("Al");
    expect(resolveComboboxInputSync({ key: "b", label: null, pending: false }, beta, { ...idle, value: "" }).value).toBe("Beta");
  });
});
