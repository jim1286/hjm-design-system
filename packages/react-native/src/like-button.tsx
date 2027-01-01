import { forwardRef, useState, type ComponentRef } from "react";
import type { View as NativeView } from "react-native";
import { IconButton, type IconButtonProps } from "./actions.js";
import { BurstGlyph } from "./internal/burst-glyph.js";
import { useHaptics } from "./internal/haptics.js";

export type LikeButtonProps = Readonly<{
  /** The product's value; show the new one at once and put it back if the request fails. */
  liked: boolean;
  onLikedChange: (liked: boolean) => void;
  /** What is liked, the same in both states: the selected state says whether it is on. */
  label: string;
  disabled?: boolean;
}> & Pick<IconButtonProps, "edge" | "layoutStyle">;

/** An icon-only heart. It bursts only when this person turns it on, never on mount or for a value from elsewhere. */
export const LikeButton: ReturnType<typeof forwardRef<ComponentRef<typeof NativeView>, LikeButtonProps>> = forwardRef<ComponentRef<typeof NativeView>, LikeButtonProps>(function LikeButton(
  { liked, onLikedChange, label, disabled = false, ...placement }, ref,
) {
  const [plays, setPlays] = useState(0);
  const haptics = useHaptics();
  return <IconButton {...placement} ref={ref} tone="ghost" label={label} selected={liked} disabled={disabled}
    onPress={() => {
      if (!liked) haptics("selection");
      setPlays(liked ? 0 : count => count + 1);
      onLikedChange(!liked);
    }}>
    <BurstGlyph selected={liked} plays={plays} />
  </IconButton>;
});
