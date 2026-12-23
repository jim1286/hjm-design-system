import type { ReactNode } from "react";
import { View } from "react-native";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";

/** The screen gutter for component content on an edge-to-edge story canvas (`hjm.edgeToEdge`). */
export function PreviewInset({ children }: { children: ReactNode }) {
  const { tokens } = useHjmNativeTheme();
  return <View style={{ padding: tokens.spacing.md }}>{children}</View>;
}
