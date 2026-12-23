import { useState } from "react";
import { ImageOff } from "lucide-react";
import { Skeleton } from "@hjmds/react/feedback";
import { Text } from "@hjmds/react/layout";

/** A `media` preview: ChatMessage paints nothing in the cell, so the product draws waiting, arrived and failed. */
export function ChatPhoto({ src, onFail, fit = "cover" }: { src: string; onFail?(): void; fit?: "cover" | "contain" }) {
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  if (status === "failed") return <div style={{ height: "100%", display: "grid", placeContent: "center", justifyItems: "center", textAlign: "center", gap: "var(--hjm-space-xxs)" }}>
    <ImageOff size={20} color="var(--hjm-color-text-muted)" aria-hidden /><Text variant="caption" tone="muted">불러오지 못했어요</Text>
  </div>;
  return <>
    {status === "loading" ? <Skeleton height="100%" /> : null}
    <img src={src} alt="" onLoad={() => setStatus("ready")} onError={() => { setStatus("failed"); onFail?.(); }}
      style={{ display: status === "ready" ? "block" : "none", width: "100%", height: "100%", objectFit: fit }} />
  </>;
}
