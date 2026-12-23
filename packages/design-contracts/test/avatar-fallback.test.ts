import { expect, it } from "vitest";
import { resolveAvatarInitials, resolveBlobatarFallback } from "../src/avatar-fallback.js";
it("keeps case-sensitive identity and rejects empty identifiers", () => {
  expect(resolveBlobatarFallback({ seed: "User-A" })).toEqual({ seed: "User-A", expression: "idle" });
  expect(() => resolveBlobatarFallback({ seed: " " })).toThrow();
});
// One initials rule for both renderers (Web took the first two words, Native the first and last).
it("derives initials from the first and last word in code points", () => {
  expect(resolveAvatarInitials("kim min jun")).toBe("KJ");
  expect(resolveAvatarInitials("  Ada  ")).toBe("A");
  expect(resolveAvatarInitials("황지민")).toBe("황");
  expect(resolveAvatarInitials("Jane Doe")).toBe("JD");
  expect(resolveAvatarInitials("𝒜da 𝒵oe")).toBe("𝒜𝒵");
  expect(resolveAvatarInitials("Kim Min Jun", " ab😀d ")).toBe("AB😀");
  expect(() => resolveAvatarInitials("   ")).toThrow(TypeError);
});
// 2026-12-23: "주말 산책 모임" read "주모", another word. One syllable or ideograph stands for the name instead.
it("keeps one character for names that start in Hangul, Han or kana", () => {
  expect(resolveAvatarInitials("주말 산책 모임")).toBe("주");
  expect(resolveAvatarInitials("주말 Club")).toBe("주");
  expect(resolveAvatarInitials("山田 太郎")).toBe("山");
  expect(resolveAvatarInitials("さくら 会")).toBe("さ");
  expect(resolveAvatarInitials("カフェ 部")).toBe("カ");
  // The first character decides; a Latin name keeps both ends, and a product's own initials always win.
  expect(resolveAvatarInitials("Studio 모임")).toBe("S모");
  expect(resolveAvatarInitials("주말 산책 모임", "주모")).toBe("주모");
});
