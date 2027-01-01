"use client";

import { forwardRef, useState } from "react";
import { IconButton, type IconButtonProps } from "./actions.js";
import { BurstGlyph } from "./internal/burst-glyph.js";

export type LikeButtonProps = Readonly<{
  /** The product's value; show the new one at once and put it back if the request fails. */
  liked: boolean;
  onLikedChange: (liked: boolean) => void;
  /** What is liked, the same in both states: `aria-pressed` says whether it is on. */
  label: string;
  disabled?: boolean;
}> & Pick<IconButtonProps, "edge" | "layoutStyle">;

/** An icon-only heart. It bursts only when this person turns it on, never on mount or for a value from elsewhere. */
export const LikeButton = forwardRef<HTMLButtonElement, LikeButtonProps>(function LikeButton(
  { liked, onLikedChange, label, disabled = false, ...placement }, ref,
) {
  const [plays, setPlays] = useState(0);
  return <IconButton {...placement} ref={ref} tone="ghost" label={label} selected={liked} disabled={disabled}
    onClick={() => { setPlays(liked ? 0 : count => count + 1); onLikedChange(!liked); }}>
    <BurstGlyph selected={liked} plays={plays} />
  </IconButton>;
});
