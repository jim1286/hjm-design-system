import { useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { useScreenBodyScrollRoom } from "@hjmds/react/screens";

export type ChatTimelineHandle = Readonly<{ scrollToLatest(): void }>;

/** A short conversation's scroller under ChatScreen's default `scroll="content"`. A reversed column rests on its end, so
 * the latest message is what shows first and stays above the composer when a message arrives or the composer grows; the
 * messages keep their reading order inside one child. A long history needs a virtualized list with the same resting edge. */
export function ChatTimeline({ children, ref }: { children: ReactNode; ref?: Ref<ChatTimelineHandle> }) {
  const scroller = useRef<HTMLDivElement>(null);
  const room = useScreenBodyScrollRoom();
  // The end of a reversed column is offset 0.
  useImperativeHandle(ref, () => ({ scrollToLatest: () => { if (scroller.current) scroller.current.scrollTop = 0; } }), []);
  return <div ref={scroller} role="group" aria-label="대화 내용" tabIndex={0} data-chat-timeline=""
    style={{ ...room.style, display: "flex", flexDirection: "column-reverse", flex: 1, minBlockSize: 0, overflowY: "auto" }}>
    <div style={{ flexShrink: 0 }}>{children}</div>
  </div>;
}
