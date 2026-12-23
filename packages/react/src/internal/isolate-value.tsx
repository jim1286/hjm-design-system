import { Children, type ReactNode } from "react";

/**
 * A value in its own direction. "-3", ".934" and "99+" hold no letter that says left-to-right, so in an RTL paragraph
 * their sign or point moved to the other end ("934."). `bdi` settles the direction from the value alone and is inline, so
 * the parent's alignment stays. Product nodes pass through: only their owner knows what is a value inside them.
 */
export function isolateValue(value: ReactNode): ReactNode {
  const parts = Children.toArray(value);
  return parts.length > 0 && parts.every((part) => typeof part === "string" || typeof part === "number") ? <bdi>{value}</bdi> : value;
}
