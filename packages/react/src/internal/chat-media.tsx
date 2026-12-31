"use client";

import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { chatMessageRecipe, resolveChatMediaColumns, resolveChatMediaStackCard, resolveChatMediaStackFrame, resolveChatMediaStackIndex, type ChatMediaLayout } from "@hjmds/design-contracts/screen-patterns";
import { useOptionalHjmTheme } from "../provider.js";
import { VisuallyHidden } from "../layout.js";

type ChatMediaItem = Readonly<{ id: string; label: string; preview: ReactNode; aspectRatio?: number; onPress?(): void }>;
type ChatMediaProps = Readonly<{
  media: readonly ChatMediaItem[];
  /** Present once the message hands its double tap to its photos (`reactions.mediaHold`): opening waits for a second click. */
  tap?: (open: () => void) => void;
}>;
type ChatMediaStackProps = ChatMediaProps & Readonly<{ index: number; onIndexChange(index: number): void }>;

export function ChatMediaView({ layout, index, onIndexChange, ...props }: ChatMediaStackProps & Readonly<{ layout: ChatMediaLayout }>) {
  return layout === "stack" && props.media.length > 1
    ? <ChatMediaStack {...props} index={index} onIndexChange={onIndexChange} />
    : <ChatMediaGrid {...props} />;
}

/** A key press (`detail` 0) is never the first half of a double click, so it opens at once. */
const open = (item: ChatMediaItem, tap: ChatMediaProps["tap"], detail: number) => { if (tap && detail > 0) tap(() => item.onPress?.()); else item.onPress?.(); };

function ChatMediaGrid({ media, tap }: ChatMediaProps) {
  return <div className="hjm-chat-message__media" style={{ inlineSize: chatMessageRecipe.mediaWidth, gap: chatMessageRecipe.mediaGap, gridTemplateColumns: `repeat(${resolveChatMediaColumns(media.length)}, minmax(0, 1fr))` }}>
    {media.map(item => { const style = { aspectRatio: media.length > 1 ? 1 : item.aspectRatio ?? 1 }; return item.onPress ? <button key={item.id} type="button" className="hjm-chat-message__media-item" aria-label={item.label} style={style} onClick={event => open(item, tap, event.detail)}>{item.preview}</button> : <div key={item.id} role="img" aria-label={item.label} className="hjm-chat-message__media-item" style={style}>{item.preview}</div>; })}
  </div>;
}

function ChatMediaStack({ media, tap, index, onIndexChange }: ChatMediaStackProps) {
  const theme = useOptionalHjmTheme();
  const count = media.length;
  const { maxBehind, startDistance } = chatMessageRecipe.mediaStack;
  const { width, height, travel } = resolveChatMediaStackFrame(count, media.map(item => item.aspectRatio));
  const sign = theme?.environment.direction === "rtl" ? -1 : 1;
  const start = useRef<{ id: number; x: number; y: number; time: number; turning: boolean } | null>(null);
  /** A drag that turned the photo ends in a click on it. */
  const dragged = useRef(false);
  /** How much of the front photo the drag has turned, toward the next one; null at rest. */
  const [drag, setDrag] = useState<number | null>(null);
  const turn = (step: number) => { const next = Math.max(0, Math.min(count - 1, index + step)); if (next !== index) onIndexChange(next); };
  const toward = (event: PointerEvent) => (start.current!.x - event.clientX) * sign;
  const cancel = (event: PointerEvent) => { if (start.current?.id === event.pointerId) { start.current = null; setDrag(null); } };
  const at = index + (drag ?? 0);
  const shown = media[index]!;
  const face = {
    className: "hjm-chat-message__stack-face", style: { inlineSize: width, blockSize: height }, "aria-label": shown.label, "aria-keyshortcuts": "ArrowLeft ArrowRight",
  } as const;
  const cards: ReactNode[] = [];
  // The farthest card first, so each nearer one is drawn over it. Photos further back mount as their turn comes.
  for (let card = Math.min(count - 1, index + maxBehind + 1); card >= Math.max(0, index - 1); card -= 1) {
    const place = resolveChatMediaStackCard(card - at, count);
    cards.push(<div key={media[card]!.id} aria-hidden="true" className="hjm-chat-message__stack-card" style={{
      inlineSize: width, blockSize: height, opacity: place.opacity, transform: `translateX(${place.offset * sign}px) scale(${place.scale})`,
      transition: drag !== null || theme?.environment.reducedMotion ? "none" : undefined,
    }}>{media[card]!.preview}</div>);
  }
  return <div className="hjm-chat-message__stack" style={{ inlineSize: chatMessageRecipe.mediaWidth, blockSize: height, "--hjm-chat-media-gap": `${chatMessageRecipe.mediaGap}px`, "--hjm-chat-bubble-radius": `${chatMessageRecipe.bubbleRadius}px` } as CSSProperties}
    onDragStart={event => event.preventDefault()}
    onPointerDown={event => {
      if (start.current || event.button !== 0) return;
      dragged.current = false;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, turning: false };
    }}
    onPointerMove={event => {
      const from = start.current;
      if (from?.id !== event.pointerId) return;
      const distance = toward(event);
      if (!from.turning) {
        if (Math.abs(distance) <= startDistance || Math.abs(distance) <= Math.abs(event.clientY - from.y)) return;
        from.turning = true;
        dragged.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      setDrag(Math.max(-1, -index, Math.min(1, count - 1 - index, distance / travel)));
    }}
    onPointerUp={event => {
      const from = start.current;
      if (from?.id !== event.pointerId) return;
      const distance = toward(event);
      cancel(event);
      if (from.turning) turn(resolveChatMediaStackIndex(index, count, { distance, velocity: distance / Math.max(1, event.timeStamp - from.time) }) - index);
    }}
    onPointerCancel={cancel}
    onClickCapture={event => { if (dragged.current) { dragged.current = false; event.preventDefault(); event.stopPropagation(); } }}
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
      event.preventDefault();
      turn((event.key === "ArrowRight" ? 1 : -1) * sign);
    }}>
    {cards}
    {/* One target over the front photo for the whole stack, so focus stays on it while the photos turn. */}
    {shown.onPress ? <button {...face} type="button" onClick={event => open(shown, tap, event.detail)} /> : <div {...face} role="img" tabIndex={0} />}
    <VisuallyHidden><span aria-live="polite">{`${index + 1}/${count}`}</span></VisuallyHidden>
  </div>;
}
