import type { ResolvedTheme } from "./colors.js";

export type AvatarTint = Readonly<{ background: string; content: string }>;

/**
 * Plates for a member without a photo (2027-01-01 user decision: a list of white circles with grey letters had no
 * faces). Every ink reads 4.5:1 or better on its plate. Status hues keep their meaning, so none of these is one.
 */
export const avatarTints = {
  light: [
    { background: "#dceafe", content: "#1d4f91" }, { background: "#fde4d8", content: "#9a3d14" }, { background: "#dcf3e4", content: "#14653a" },
    { background: "#efe3fb", content: "#6a35a0" }, { background: "#fdeebf", content: "#7a5200" }, { background: "#fbdfe9", content: "#9d2456" },
  ],
  dark: [
    { background: "#1d3557", content: "#b9d6fb" }, { background: "#50291a", content: "#fbc9b2" }, { background: "#1b4230", content: "#b2e6c8" },
    { background: "#3e2a58", content: "#dcc5f6" }, { background: "#463610", content: "#f3dc98" }, { background: "#4f2236", content: "#f7c0d5" },
  ],
} as const satisfies Readonly<Record<ResolvedTheme, readonly AvatarTint[]>>;

/** The same member gets the same plate on every screen and platform; pass a stable public id, else the name decides. */
export function resolveAvatarTint(theme: ResolvedTheme, seed: string): AvatarTint {
  let hash = 2166136261;
  for (const character of seed.trim()) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619) >>> 0;
  // FNV leaves its low bits weak, and the remainder reads only those: half of a ten-name list came out pink.
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507) >>> 0;
  hash = (hash ^ (hash >>> 13)) >>> 0;
  const tints = avatarTints[theme];
  return tints[hash % tints.length]!;
}
