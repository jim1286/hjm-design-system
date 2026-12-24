import type { ReactNode } from "react";
import { View } from "react-native";
import { useHjmNativeTheme } from "../provider.js";

/**
 * The place of a badge beside a title. A Badge keeps itself at the start so that a column does not stretch it, which in a
 * row put it at the top of the title line instead of its middle (2026-12-25 Unairplane, CompositionLayout, 1dp).
 */
export function TitleBadge({ children }: Readonly<{ children?: ReactNode }>) {
  const { tokens } = useHjmNativeTheme();
  if (children == null || children === false) return null;
  return <View style={{ alignSelf: "center", alignItems: "center", flexDirection: "row", flexWrap: "wrap", gap: tokens.spacing.xs, maxWidth: "100%" }}>{children}</View>;
}
