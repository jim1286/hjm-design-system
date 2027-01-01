"use client";

import { cardRecipe } from "@hjmds/design-contracts/components/card";
import { PAPER_INSETS, paperPieceRecipe, resolvePaperOutline, type PaperShape, type PaperTear } from "@hjmds/design-contracts/components/paper-piece";
import { resolveSpringCurve, spacing } from "@hjmds/design-contracts/foundations";
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { cssEasing } from "./internal/motion.js";
import { useHjmTheme } from "./provider.js";

export type { PaperShape, PaperTear };

type PaperCommonProps = Readonly<{
  /** What is printed on the paper. It gives the piece its size. */
  children?: ReactNode;
  /** CSS colour of the paper and of its hairline. Default: the theme's surface and border. */
  fill?: string;
  line?: string;
  /** `none` prints up to the cut edge; the product then keeps clear of the notches, holes or teeth itself. */
  padding?: "default" | "none";
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;
type PaperActivationProps =
  /** The whole piece is one button. Its text is read through `label`; commands go to `headAction` and `stubAction`. */
  | Readonly<{ onActivate: () => void; label: string; hint?: string }>
  | Readonly<{ onActivate?: never; label?: never; hint?: never }>;
type PaperPartsProps =
  | Readonly<{
      shape: "ticket";
      /** Printed across the top, clipped to the paper's corners. */
      head?: ReactNode;
      /** Picture or colour under the head, `headAction` included. */
      headBackdrop?: ReactNode;
      /** A command at the head's end, reached on its own. */
      headAction?: ReactNode;
      /** The part beyond the tear line. Without it the ticket has no notches. */
      stub?: ReactNode;
      /** A command at the stub's end, reached on its own. */
      stubAction?: ReactNode;
      /** Default `horizontal`: the stub is below. `vertical`: at the end side. */
      tear?: PaperTear;
      /** The stub is off. Turning true tears it; a piece mounted torn simply lies there. */
      torn?: boolean;
      /** The moment the stub comes off, once a tear. */
      onTorn?: () => void;
    }>
  | Readonly<{
      shape: "stamp" | "receipt";
      head?: never; headBackdrop?: never; headAction?: never; stub?: never; stubAction?: never; tear?: never; torn?: never; onTorn?: never;
    }>;
export type PaperPieceProps = PaperCommonProps & PaperActivationProps & PaperPartsProps;

type Frame = Readonly<{ width: number; height: number; extent: number }>;

/**
 * PaperPiece (beta): a ticket with a tear-off stub, a perforated stamp or a toothed receipt. One inline SVG path carries the
 * fill and the hairline, and what lies behind shows through the cuts. Everything printed on it is the product's.
 */
export function PaperPiece({
  children, shape, fill, line, padding = "default", layoutStyle, onActivate, label, hint,
  head, headBackdrop, headAction, stub, stubAction, tear = "horizontal", torn = false, onTorn,
}: PaperPieceProps) {
  const { environment, designProfile } = useHjmTheme();
  const { line: hairline, ticket, torn: fall } = paperPieceRecipe;
  const upright = tear === "vertical", rtl = environment.direction === "rtl";
  const hasHead = head !== undefined || headAction !== undefined;
  const hasStub = stub !== undefined || stubAction !== undefined;
  const corner = designProfile?.tokens.radius.lg ?? ticket.corner;

  const root = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), loose = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  useLayoutEffect(() => {
    const whole = root.current, part = body.current;
    if (!whole || !part) return;
    // Layout sizes, not getBoundingClientRect: a sheet still scaling in would give a smaller paper than it ends with.
    const now = { width: whole.offsetWidth, height: whole.offsetHeight, extent: upright ? part.offsetWidth : part.offsetHeight };
    const commit = () => setFrame((held) => (held?.width === now.width && held.height === now.height && held.extent === now.extent ? held : { ...now }));
    commit();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const box = entry.borderBoxSize[0];
        if (!box) continue;
        if (entry.target === whole) { now.width = box.inlineSize; now.height = box.blockSize; }
        else now.extent = upright ? box.inlineSize : box.blockSize;
      }
      commit();
    });
    observer.observe(whole);
    observer.observe(part);
    return () => observer.disconnect();
  }, [upright]);

  const paths = useMemo(() => {
    if (!frame) return null;
    const mirrored = upright && rtl;
    // The line's edges, not its centre, belong on the pixel grid.
    const splitAt = hasStub ? Math.round((mirrored ? frame.width - frame.extent : frame.extent) - hairline / 2) + hairline / 2 : null;
    const drawn = resolvePaperOutline(shape, frame.width, frame.height, { splitAt, tear, corner });
    if (!drawn) return null;
    return { outline: drawn.outline, tearLine: drawn.tear?.line, body: mirrored ? drawn.tear?.second : drawn.tear?.first, stub: mirrored ? drawn.tear?.first : drawn.tear?.second };
  }, [corner, frame, hairline, hasStub, rtl, shape, tear, upright]);

  const away = upright ? `translate(${rtl ? -fall.distance : fall.distance}px, 0px)` : `translate(0px, ${fall.distance}px)`;
  const resting = `${away} rotate(${fall.rotate}deg)`;
  const wasTorn = useRef(torn);
  const latest = useRef({ onTorn, resting, reduced: environment.reducedMotion });
  latest.current = { onTorn, resting, reduced: environment.reducedMotion };
  useLayoutEffect(() => {
    const tears = torn && !wasTorn.current;
    wasTorn.current = torn;
    if (!tears) return;
    latest.current.onTorn?.();
    const node = loose.current;
    if (!node || latest.current.reduced || document.hidden || typeof node.animate !== "function") return;
    const curve = resolveSpringCurve(fall.spring);
    // `animate()` throws on an easing it cannot parse; an engine without linear() gets the enter curve.
    const sprung = typeof CSS !== "undefined" && CSS.supports?.("animation-timing-function", "linear(0, 1)");
    const falling = node.animate({ transform: ["translate(0px, 0px) rotate(0deg)", latest.current.resting] }, { duration: curve.duration, easing: sprung ? curve.easing : cssEasing("enter") });
    return () => falling.cancel();
  }, [fall, torn]);

  const hintId = useId();
  const stubPath = torn ? paths?.stub : undefined;
  const tearLine = torn ? undefined : paths?.tearLine;
  const outline = stubPath === undefined ? paths?.outline : paths?.body;
  const ink = { fill: fill ?? "var(--hjm-color-surface)", stroke: line ?? "var(--hjm-color-border)", strokeWidth: hairline } as const satisfies CSSProperties;
  // The button under the print speaks for it.
  const printed = onActivate ? { "aria-hidden": true as const } : {};
  const inset = PAPER_INSETS[shape];
  const room = (top: number, end: number, bottom: number, start: number): CSSProperties =>
    (padding === "none" ? {} : { paddingBlock: `${top}px ${bottom}px`, paddingInline: `${start}px ${end}px` });
  const beside = ticket.notch + spacing.xs;
  const roundEnd = upright && hasStub ? 0 : corner - hairline;

  return (
    <div ref={root} className="hjm-paper-piece" data-tear={tear} data-activation={onActivate ? "overlay" : undefined}
      style={{ "--hjm-paper-pressed-opacity": cardRecipe.interaction.pressedOpacity, ...layoutStyle } as CSSProperties}>
      {outline === undefined ? null : (
        <svg aria-hidden className="hjm-paper-piece__outline hjm-paper-piece__print">
          <path d={outline} style={ink} />
          {tearLine === undefined ? null : <path d={tearLine} style={{ fill: "none", stroke: ink.stroke, strokeWidth: hairline, strokeDasharray: ticket.dash.join(" ") }} />}
        </svg>
      )}
      {onActivate ? (
        <button type="button" className="hjm-paper-piece__activator" aria-label={label} aria-describedby={hint === undefined ? undefined : hintId} onClick={onActivate} />
      ) : null}
      {onActivate && hint !== undefined ? <span id={hintId} className="hjm-visually-hidden">{hint}</span> : null}
      <div ref={body} className="hjm-paper-piece__body">
        {hasHead || headBackdrop !== undefined ? (
          <div className="hjm-paper-piece__head" style={{ margin: hairline, borderStartStartRadius: corner - hairline, borderStartEndRadius: roundEnd, ...(upright && hasStub ? { marginInlineEnd: 0 } : {}) }}>
            {headBackdrop === undefined ? null : <div aria-hidden className="hjm-paper-piece__head-backdrop hjm-paper-piece__print">{headBackdrop}</div>}
            <div className="hjm-paper-piece__row" style={{ gap: spacing.xs, ...room(spacing.xs, inset.right - hairline, spacing.xs, inset.left - hairline) }}>
              <div {...printed} className="hjm-paper-piece__fill hjm-paper-piece__print">{head}</div>
              {headAction === undefined ? null : <div className="hjm-paper-piece__action">{headAction}</div>}
            </div>
          </div>
        ) : null}
        <div {...printed} className="hjm-paper-piece__print"
          style={room(hasHead ? spacing.sm : inset.top, hasStub && upright ? beside : inset.right, hasStub && !upright ? beside : inset.bottom, inset.left)}>{children}</div>
      </div>
      {hasStub ? (
        <div ref={loose} className="hjm-paper-piece__stub" style={torn ? { transform: resting } : undefined}>
          {/* The stub's own paper, in the coordinates of the whole piece. */}
          {stubPath === undefined || !frame ? null : (
            <svg aria-hidden className="hjm-paper-piece__outline hjm-paper-piece__print"
              style={{ inset: "auto", insetBlockStart: upright ? 0 : -frame.extent, insetInlineStart: upright ? -frame.extent : 0, inlineSize: frame.width, blockSize: frame.height }}>
              <path d={stubPath} style={ink} />
            </svg>
          )}
          <div className="hjm-paper-piece__row" style={{ gap: spacing.sm, ...room(upright ? inset.top : beside, inset.right, inset.bottom, upright ? beside : inset.left) }}>
            {stub === undefined ? null : <div {...printed} className="hjm-paper-piece__fill hjm-paper-piece__print">{stub}</div>}
            {stubAction === undefined ? null : <div className={stub === undefined ? "hjm-paper-piece__action hjm-paper-piece__fill" : "hjm-paper-piece__action"}>{stubAction}</div>}
          </div>
        </div>
      ) : null}
    </div>
  );
}
