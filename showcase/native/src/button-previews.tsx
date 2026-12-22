import { useState } from "react";
import { Heart } from "lucide-react-native";
import { Button, IconButton } from "@hjmds/react-native/actions";
import { Card } from "@hjmds/react-native/data-display";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";
import { Stack } from "@hjmds/react-native/primitives";
import { PreviewToolButton, PreviewTools } from "./preview-tools";
import { buttonExample as copy } from "../../shared/component-examples";

function LikeIcon() {
  const { colors } = useHjmNativeTheme();
  return <Heart size={20} color={colors.text} />;
}

/** Weight order in one place: one filled action, then tinted, bordered and text. */
export function ButtonTonesPreview() {
  return <Stack gap="xl">
    <Stack gap="xs">{copy.tones.map(item => <Button key={item.tone} tone={item.tone} fullWidth>{item.label}</Button>)}</Stack>
    <Stack gap="xs">{copy.dangers.map(item => <Button key={item.tone} tone={item.tone} fullWidth>{item.label}</Button>)}</Stack>
  </Stack>;
}

/** Larger surfaces move less, so each press reads the same; `pressMotion="none"` keeps only the colour change. */
export function ButtonPressPreview() {
  const [liked, setLiked] = useState(false);
  return <Stack gap="lg">
    <Stack axis="inline" gap="sm" align="center"><Button>{copy.press.button}</Button><IconButton label={copy.press.icon} tone="ghost" selected={liked} onPress={() => setLiked(value => !value)}><LikeIcon /></IconButton></Stack>
    <Button fullWidth>{copy.press.wide}</Button>
    <Card title={copy.press.card.title} accessibilityLabel={copy.press.card.title} description={copy.press.card.description} onActivate={() => {}} />
    <Button tone="secondary" fullWidth pressMotion="none">{copy.press.still}</Button>
  </Stack>;
}

/** Text → progress → check keeps the button's width; the request here is a local timer. */
export function ButtonCompletionPreview() {
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const save = () => { if (state !== "idle") return; setState("pending"); setTimeout(() => setState("done"), 1200); };
  return <Stack gap="lg">
    <Button loading={state === "pending"} completion={{ confirmed: state === "done", label: copy.completion.done }} onPress={save}>{copy.completion.label}</Button>
    <PreviewTools><PreviewToolButton disabled={state !== "done"} onPress={() => setState("idle")}>{copy.completion.again}</PreviewToolButton></PreviewTools>
  </Stack>;
}
