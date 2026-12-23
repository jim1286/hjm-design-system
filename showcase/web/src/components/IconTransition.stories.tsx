import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Check, Copy } from "lucide-react";
import { IconButton } from "@hjmds/react/actions";
import { IconTransition } from "@hjmds/react/icon-transition";
import { iconTransitionExample as copy } from "../../../shared/redesign-parts";

function IconTransitionPreview() {
  const [copied, setCopied] = useState(false);
  return <IconButton label={copied ? copy.copiedLabel : copy.copyLabel} tone="outline" onClick={() => setCopied(current => !current)}>
    <IconTransition stateKey={copied ? "copied" : "copy"}>{copied ? <Check size={20} /> : <Copy size={20} />}</IconTransition>
  </IconButton>;
}

const meta = { id: "components-text-icon-transition", title: "배포/컴포넌트/글자와 아이콘/아이콘 전환", component: IconTransitionPreview } satisfies Meta<typeof IconTransitionPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const ReducedMotion: Story = { name: "동작 줄이기", globals: { motion: "reduced" } };
