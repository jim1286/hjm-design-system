import type { PhotoSource } from "@hjmds/design-contracts/screen-patterns";

import { Camera, Images } from "lucide";

import { renderLucideNodes } from "../semantic-lucide.js";

export function PhotoSourceIcon({ source }: { source: PhotoSource }) {
  return <span className="hjm-photo-source__icon" aria-hidden="true"><PhotoSourceGlyph source={source} /></span>;
}

/** The source mark without its plate in the current text color, for a quiet inline action (PhotoAttachmentField, 2026-11-03). */
export function PhotoSourceGlyph({ source, size, strokeWidth = 2 }: Readonly<{ source: PhotoSource; size?: number; strokeWidth?: number }>) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
    focusable="false" aria-hidden="true" {...(size ? { width: size, height: size } : {})}>
      {renderLucideNodes(source === "camera" ? Camera : Images)}
    </svg>;
}
