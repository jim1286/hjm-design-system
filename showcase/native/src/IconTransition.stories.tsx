import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Check, Copy } from "lucide-react-native";
import { useHjmNativeTheme } from "@hjmds/react-native";
import { IconButton } from "@hjmds/react-native/actions";
import { IconTransition } from "@hjmds/react-native/content-transition";
import { iconTransitionExample as copy } from "../../shared/redesign-parts";

function IconTransitionPreview() {
  const { colors } = useHjmNativeTheme();
  const [copied, setCopied] = useState(false);
  return <IconButton label={copied ? copy.copiedLabel : copy.copyLabel} tone="outline" onPress={() => setCopied(current => !current)}>
    <IconTransition stateKey={copied ? "copied" : "copy"}>{copied ? <Check size={20} color={colors.text} /> : <Copy size={20} color={colors.text} />}</IconTransition>
  </IconButton>;
}

const meta = { title: "배포/컴포넌트/글자와 아이콘/아이콘 전환", component: IconTransitionPreview } satisfies Meta<typeof IconTransitionPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const ReducedMotion: Story = { name: "동작 줄이기", globals: { motion: "reduced" } };
