"use client";

import { isBrowserChord } from "./internal/key-chord.js";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { composeRefs } from "./internal.js";
import { forwardRef, useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode, type PointerEvent } from "react";
import { circularPhotoCoverScale, circularPhotoCropRecipe, clampCircularPhotoCrop, imageViewerTriggerRecipe, resolveCircularPhotoCrop, validateImageViewerTriggerLabel, type CircularPhotoCropRect, type CircularPhotoCropState } from "@hjmds/design-contracts/components/image";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { classNames } from "./internal.js";
import { HjmPortal, getModalLayer, useModalFocus } from "./modal.js";
import { Button, IconButton } from "./actions.js";
import { createAttachedPhoto, createPhotoAttachmentField } from "./internal/photo-attachment.js";
import { ChevronLeft, ChevronRight, X } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";

export type ImageViewerItem = {
  id: string; uri: string;
  /** The photo's name: what a screen reader says, and the line under the photo unless `caption` says otherwise. */
  label: string;
  /** The line under the photo. Omitted, `label` is drawn; null draws none, for photos whose name says nothing to a sighted reader. */
  caption?: string | null;
};
export type ImageViewerProps = {
  actions?: ReactNode;
  open: boolean; items: readonly ImageViewerItem[]; initialIndex?: number;
  onClose: () => void;
  /**
   * The viewer is gone and focus is back where it was; called once for each closing. Focus a field or open another overlay
   * here. Keep the viewer rendered with `open={false}`. `left` is Native's (another screen came in front) and never set on Web.
   */
  onDismissComplete?: (detail: Readonly<{ left?: true }>) => void;
  /** Called once as the viewer opens, or starts over with other photos, with the photo it starts at; then whenever the photo changes. */
  onIndexChange?: (index: number) => void;
  closeLabel: string; previousLabel: string; nextLabel: string;
  loadingLabel: string; errorLabel: string; retryLabel: string;
  /** Authorized image hosts keep their fetching, loading and retry policy. Only the selected item mounts. */
  renderImage?: (item: ImageViewerItem) => ReactNode;
};

export type ImageViewerTriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label" | "type" | "style"> & Readonly<{
  /** Localized accessible name, e.g. "View photo". The media inside is decorative. */
  label: string;
  /** Product media (HJM `Image` with `decorative`, `<img alt="">`). */
  children: ReactNode;
  /** Layout-only placement; the trigger fills its container width by default, set `width` for a thumbnail. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * Button around product media that opens ImageViewer. The product keeps the viewer's `open` state and calls it from
 * `onClick`; the trigger owns the name, focus ring on the image frame radius, zoom cursor and pressed opacity.
 */
export const ImageViewerTrigger = forwardRef<HTMLButtonElement, ImageViewerTriggerProps>(function ImageViewerTrigger(
  { label, children, className, layoutStyle, ...props }, ref,
) {
  validateImageViewerTriggerLabel(label);
  return <button {...props} ref={ref} type="button" aria-label={label} aria-haspopup="dialog"
    className={classNames("hjm-image-viewer-trigger", className)}
    style={{ ...layoutStyle, "--hjm-image-viewer-trigger-pressed-opacity": imageViewerTriggerRecipe.pressedOpacity,
      "--hjm-image-viewer-trigger-disabled-opacity": imageViewerTriggerRecipe.disabledOpacity,
      "--hjm-image-viewer-trigger-cursor": imageViewerTriggerRecipe.cursor } as CSSProperties}>
    {children}
  </button>;
});

/** Full viewport photo presentation; shares modal isolation, focus return and Escape with Dialog. */
export function ImageViewer(props: ImageViewerProps) {
  const viewer = useViewerCycle(props);
  const complete = useRef(props.onDismissComplete);
  complete.current = props.onDismissComplete;
  const wasVisible = useRef(viewer.visible);
  useEffect(() => {
    if (viewer.visible) { wasVisible.current = true; return; }
    if (!wasVisible.current) return;
    wasVisible.current = false;
    // After useModalFocus has restored focus in its own microtask, as Dialog does.
    queueMicrotask(() => queueMicrotask(() => complete.current?.({})));
  }, [viewer.visible]);
  if (!viewer.visible) return null;
  return <OpenImageViewer key={viewer.cycle} {...viewer.shown} open={props.open} surfaceRef={viewer.setNode} />;
}
/** Keeps the last open content through the exit; every opening is a new session with its own start photo and zoom. */
function useViewerCycle<Props extends Readonly<{ open: boolean }>>(props: Props) {
  const theme = useOptionalHjmTheme();
  const { visible, setNode } = useOverlayMotion(props.open, { kind: "fade", reduced: theme?.environment.reducedMotion });
  const shown = useRetained(props.open, props);
  const opening = useRef({ open: props.open, count: 0 });
  if (opening.current.open !== props.open) opening.current = { open: props.open, count: opening.current.count + (props.open ? 1 : 0) };
  return { visible, setNode, shown, cycle: opening.current.count };
}
type SurfaceRef = Readonly<{ surfaceRef: (node: HTMLElement | null) => void }>;
function OpenImageViewer(props: ImageViewerProps & SurfaceRef) {
  if (!props.items.length || new Set(props.items.map(item => item.id)).size !== props.items.length ||
    props.items.some(item => !item.id.trim() || !item.uri.trim() || !item.label.trim()) ||
    [props.closeLabel, props.previousLabel, props.nextLabel, props.loadingLabel, props.errorLabel, props.retryLabel].some(label => !label.trim()) ||
    !Number.isInteger(props.initialIndex ?? 0) || (props.initialIndex ?? 0) < 0 || (props.initialIndex ?? 0) >= props.items.length)
    throw new TypeError("ImageViewer needs named images, localized controls and a valid index");
  return <ViewerSession key={JSON.stringify(props.items.map(item => [item.id, item.uri]))} {...props} />;
}
/**
 * 2026-10-30 user request, a default for every product: pulling an unzoomed photo down closes the viewer, like
 * photo viewers elsewhere (Native shares the thresholds). Touch and pen only; a mouse keeps the button and Escape.
 */
const PULL_CLOSE_DISTANCE = 120;
const PULL_CLOSE_VELOCITY = 0.9; // px per ms

function ViewerSession(props: ImageViewerProps & SurfaceRef) {
  const contentRef = useRef<HTMLDivElement>(null), closeRef = useRef<HTMLButtonElement>(null);
  const surfaceRefs = useCallback(composeRefs(contentRef, props.surfaceRef), [props.surfaceRef]);
  const [index, setIndex] = useState(props.initialIndex ?? 0);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pullStart = useRef<{ id: number; y: number; time: number } | null>(null);
  const [pull, setPull] = useState(0);
  const [settling, setSettling] = useState(false);
  const item = props.items[index]!;
  const caption = item.caption === undefined ? item.label : item.caption?.trim();
  useModalFocus({ active: props.open, contentRef, initialFocusRef: closeRef, onEscape: props.onClose });
  // The photo each session starts at is told too: opened again or given other photos, the viewer is back at `initialIndex`
  // while the product still held the number of the photo last seen (2026-12-26, as Native).
  const reported = useRef<number | null>(null);
  const report = (next: number) => {
    if (reported.current === next) return;
    reported.current = next;
    props.onIndexChange?.(next);
  };
  useEffect(() => { report(index); }, []);
  const move = (next: number) => { pointers.current.clear(); setView({ scale: 1, x: 0, y: 0 }); setIndex(next); report(next); };
  const clamp = (scale: number, x = view.x, y = view.y) => {
    const bounds = contentRef.current?.querySelector(".hjm-image-viewer__stage")?.getBoundingClientRect();
    const image = contentRef.current?.querySelector('img');
    const fit = image?.naturalWidth && bounds ? Math.min(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight) : 1;
    const imageWidth = image?.naturalWidth ? image.naturalWidth * fit : bounds?.width ?? 0;
    const imageHeight = image?.naturalHeight ? image.naturalHeight * fit : bounds?.height ?? 0;
    const limitX = Math.max(0, imageWidth * scale - (bounds?.width ?? 0)) / 2;
    const limitY = Math.max(0, imageHeight * scale - (bounds?.height ?? 0)) / 2;
    setView({ scale, x: Math.max(-limitX, Math.min(limitX, x)), y: Math.max(-limitY, Math.min(limitY, y)) });
  };
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const old = pointers.current.get(event.pointerId);
    if (!old) return;
    if (pullStart.current?.id === event.pointerId && pointers.current.size === 1) {
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      setPull(Math.max(0, event.clientY - pullStart.current.y));
      return;
    }
    const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (other) {
      const before = Math.hypot(old.x - other.x, old.y - other.y);
      if (before > 0) clamp(Math.max(1, Math.min(4, view.scale * Math.hypot(event.clientX - other.x, event.clientY - other.y) / before)));
    } else if (view.scale > 1) clamp(view.scale, view.x + event.clientX - old.x, view.y + event.clientY - old.y);
  };
  return <HjmPortal><div className="hjm-image-viewer" style={{ zIndex: getModalLayer(0) }} ref={surfaceRefs}
    role="dialog" aria-modal={props.open || undefined} {...exitingProps(props.open)} aria-label={item.label} data-hjm-modal-content="" tabIndex={-1}>
    <div className="hjm-image-viewer__header" style={{ opacity: 1 - 0.8 * Math.min(1, pull / PULL_CLOSE_DISTANCE) }}><IconButton ref={closeRef} label={props.closeLabel} tone="ghost" onClick={props.onClose}><LucideGlyph node={X} /></IconButton>{props.actions ? <div className="hjm-image-viewer__actions">{props.actions}</div> : null}</div>
    <div className="hjm-image-viewer__stage" onDoubleClick={() => clamp(view.scale === 1 ? 2 : 1, 0, 0)}
      onPointerDown={event => {
        if ((event.target as HTMLElement).closest("button")) return;
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); event.currentTarget.setPointerCapture(event.pointerId);
        setSettling(false);
        // A second finger turns the gesture into a pinch; only a lone touch at the resting scale can pull.
        pullStart.current = pointers.current.size === 1 && view.scale === 1 && event.pointerType !== "mouse"
          ? { id: event.pointerId, y: event.clientY, time: event.timeStamp } : null;
        if (!pullStart.current) setPull(0);
      }} onPointerMove={pointerMove}
      onPointerUp={event => {
        pointers.current.delete(event.pointerId);
        const start = pullStart.current;
        if (start?.id !== event.pointerId) return;
        pullStart.current = null;
        const distance = event.clientY - start.y;
        if (distance > PULL_CLOSE_DISTANCE || (distance > 0 && distance / Math.max(1, event.timeStamp - start.time) > PULL_CLOSE_VELOCITY)) props.onClose();
        else { setSettling(true); setPull(0); }
      }}
      onPointerCancel={event => { pointers.current.delete(event.pointerId); if (pullStart.current?.id === event.pointerId) { pullStart.current = null; setSettling(true); setPull(0); } }}
      onKeyDown={event => {
        // ⌘+ and ⌘- zoom the page, Alt+← goes back.
        if (isBrowserChord(event)) return;
        if (event.key === "+" || event.key === "=") { event.preventDefault(); clamp(Math.min(4, view.scale + 1)); }
        if (event.key === "-") { event.preventDefault(); clamp(Math.max(1, view.scale - 1)); }
        if (event.key.startsWith('Arrow')) {
          event.preventDefault();
          if (view.scale > 1) clamp(view.scale, view.x + (event.key === 'ArrowLeft' ? 40 : event.key === 'ArrowRight' ? -40 : 0), view.y + (event.key === 'ArrowUp' ? 40 : event.key === 'ArrowDown' ? -40 : 0));
          else if (event.key === 'ArrowLeft' && index > 0) move(index - 1);
          else if (event.key === 'ArrowRight' && index + 1 < props.items.length) move(index + 1);
        }
      }} tabIndex={0} aria-label={item.label}>
      <div className="hjm-image-viewer__image" style={{ transform: `translate(${view.x}px, ${view.y + pull}px) scale(${view.scale * (1 - 0.15 * Math.min(1, pull / (PULL_CLOSE_DISTANCE * 3)))})`,
        transition: settling ? "transform 200ms ease-out" : "none" }}>
        {props.renderImage ? props.renderImage(item) : <ViewerImage key={item.uri} item={item} {...props} />}
      </div>
    </div>
    <div className="hjm-image-viewer__footer" style={{ opacity: 1 - 0.8 * Math.min(1, pull / PULL_CLOSE_DISTANCE) }}>
      {/* aria-disabled ends keep the focus of the press that reached them inside the dialog (as Carousel). */}
      {props.items.length > 1 ? <IconButton label={props.previousLabel} tone="ghost" aria-disabled={index === 0} onClick={() => move(index - 1)}><LucideGlyph node={ChevronLeft} mirrored /></IconButton> : null}
      <span aria-live="polite">{caption || <span className="hjm-visually-hidden">{item.label}{props.items.length > 1 ? " · " : ""}</span>}{caption && props.items.length > 1 ? " · " : ""}{props.items.length > 1 ? `${index + 1}/${props.items.length}` : ""}</span>
      {props.items.length > 1 ? <IconButton label={props.nextLabel} tone="ghost" aria-disabled={index === props.items.length - 1} onClick={() => move(index + 1)}><LucideGlyph node={ChevronRight} mirrored /></IconButton> : null}
    </div>
  </div></HjmPortal>;
}
function ViewerImage({ item, loadingLabel, errorLabel, retryLabel }: ImageViewerProps & { item: ImageViewerItem }) {
  const [attempt, setAttempt] = useState(0);
  // A retry retires the whole host, so an old image callback cannot mark a new attempt ready.
  return <ImageAttempt key={attempt} item={item} loadingLabel={loadingLabel} errorLabel={errorLabel} retryLabel={retryLabel} onRetry={() => setAttempt(n => n + 1)} />;
}
function ImageAttempt({ item, loadingLabel, errorLabel, retryLabel, onRetry }: Pick<ImageViewerProps, 'loadingLabel' | 'errorLabel' | 'retryLabel'> & { item: ImageViewerItem; onRetry: () => void }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  return <><img src={item.uri} alt={item.label} draggable={false} onLoad={() => setStatus(current => current === 'error' ? current : 'ready')} onError={() => setStatus("error")} />
    {status === "loading" ? <span role="status">{loadingLabel}</span> : status === "error" ? <div role="alert">{errorLabel}<Button tone="secondary" onClick={onRetry}>{retryLabel}</Button></div> : null}</>;
}

export type CircularPhotoCropperProps = Readonly<{
  open: boolean;
  /** The picked photo with its intrinsic pixel size (read from the decoded image). */
  source: Readonly<{ uri: string; width: number; height: number }>;
  title: string;
  /** Short instruction under the circle, e.g. "Drag and scroll or pinch to fit". */
  hint?: string;
  confirmLabel: string;
  cancelLabel: string;
  /** While the product crops/uploads; both actions are locked. */
  busy?: boolean;
  onCancel(): void;
  /** Source-pixel square under the circle; the product crops (canvas) and uploads it. */
  onConfirm(crop: CircularPhotoCropRect): void;
}>;

/**
 * Instagram-style circular framing for profile photos (2026-10-29 user rule, all apps and web): drag to move, wheel or
 * pinch to zoom inside a circular mask on the black photo surface. Same geometry as Native (contract functions).
 */
export function CircularPhotoCropper(props: CircularPhotoCropperProps) {
  const cropper = useViewerCycle(props);
  if (!cropper.visible) return null;
  return <OpenPhotoCropper key={cropper.cycle} {...cropper.shown} open={props.open} surfaceRef={cropper.setNode} />;
}
function OpenPhotoCropper(props: CircularPhotoCropperProps & SurfaceRef) {
  if ([props.title, props.confirmLabel, props.cancelLabel].some(label => !label.trim()) || !props.source.uri.trim() ||
    !(props.source.width > 0 && props.source.height > 0)) throw new TypeError("CircularPhotoCropper needs labels and a sized source");
  return <CropSession key={props.source.uri} {...props} />;
}
function CropSession({ open, surfaceRef, source, title, hint, confirmLabel, cancelLabel, busy = false, onCancel, onConfirm }: CircularPhotoCropperProps & SurfaceRef) {
  const contentRef = useRef<HTMLDivElement>(null), cancelRef = useRef<HTMLButtonElement>(null);
  const [viewport, setViewport] = useState(0);
  const [state, setState] = useState<CircularPhotoCropState>({ zoom: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const surfaceRefs = useCallback(composeRefs(contentRef, surfaceRef), [surfaceRef]);
  useModalFocus({ active: open, contentRef, initialFocusRef: cancelRef, onEscape: () => { if (!busy) onCancel(); } });
  const update = (next: CircularPhotoCropState) => { if (viewport > 0) setState(clampCircularPhotoCrop(next, source.width, source.height, viewport)); };
  const cover = viewport > 0 ? circularPhotoCoverScale(source.width, source.height, viewport) : 0;
  return <HjmPortal><div className="hjm-image-viewer hjm-photo-cropper" style={{ zIndex: getModalLayer(0) }} ref={surfaceRefs}
    role="dialog" aria-modal={open || undefined} {...exitingProps(open)} aria-label={title} data-hjm-modal-content="" tabIndex={-1}>
    <div className="hjm-image-viewer__header hjm-photo-cropper__title"><h2>{title}</h2></div>
    <div className="hjm-image-viewer__stage hjm-photo-cropper__stage" aria-label={hint ?? title}
      ref={node => { if (node && !viewport) { const box = node.getBoundingClientRect(); setViewport(Math.max(1, Math.min(box.width - circularPhotoCropRecipe.gutter * 2, box.height - circularPhotoCropRecipe.gutter * 2))); } }}
      onWheel={event => update({ ...state, zoom: state.zoom * (event.deltaY < 0 ? 1.1 : 1 / 1.1), x: state.x, y: state.y })}
      onPointerDown={event => { pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY }); event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={event => {
        const previous = pointers.current.get(event.pointerId);
        if (!previous) return;
        const others = [...pointers.current.entries()].filter(([id]) => id !== event.pointerId).map(([, point]) => point);
        if (others.length) {
          // Two-finger pinch: zoom by the change in finger distance around the circle centre.
          const other = others[0]!, before = Math.hypot(previous.x - other.x, previous.y - other.y), after = Math.hypot(event.clientX - other.x, event.clientY - other.y);
          const zoom = before > 0 ? state.zoom * after / before : state.zoom;
          update({ zoom, x: state.x * zoom / state.zoom, y: state.y * zoom / state.zoom });
        } else update({ ...state, x: state.x + event.clientX - previous.x, y: state.y + event.clientY - previous.y });
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }}
      onPointerUp={event => pointers.current.delete(event.pointerId)} onPointerCancel={event => pointers.current.delete(event.pointerId)}>
      {viewport > 0 ? <>
        <img src={source.uri} alt="" draggable={false} className="hjm-photo-cropper__image"
          style={{ inlineSize: source.width * cover, blockSize: source.height * cover, transform: `translate(-50%, -50%) translate(${state.x}px, ${state.y}px) scale(${state.zoom})` }} />
        <div className="hjm-photo-cropper__mask" aria-hidden="true"
          style={{ inlineSize: viewport, blockSize: viewport, "--hjm-photo-cropper-mask": `rgba(0,0,0,${circularPhotoCropRecipe.maskOpacity})` } as CSSProperties} />
      </> : null}
    </div>
    <div className="hjm-photo-cropper__footer">
      {hint ? <p>{hint}</p> : null}
      <div className="hjm-photo-cropper__actions">
        <Button ref={cancelRef} tone="secondary" fullWidth disabled={busy} onClick={onCancel}>{cancelLabel}</Button>
        <Button tone="primary" fullWidth loading={busy} disabled={busy || viewport <= 0}
          onClick={() => onConfirm(resolveCircularPhotoCrop(state, source.width, source.height, viewport))}>{confirmLabel}</Button>
      </div>
    </div>
  </div></HjmPortal>;
}

// One optional photo under written content (2026-11-03, Spint marks and Diairy letters). It opens this viewer, so it
// shares the subpath; the factory hands ImageViewer over without an import cycle.
export type { AttachedPhotoProps, PhotoAttachmentFieldProps, PhotoAttachmentImageHost, PhotoAttachmentLabels, PhotoAttachmentPhoto, PhotoAttachmentViewerLabels } from "./internal/photo-attachment.js";
export const PhotoAttachmentField = createPhotoAttachmentField({ Viewer: ImageViewer, Trigger: ImageViewerTrigger });
export const AttachedPhoto = createAttachedPhoto({ Viewer: ImageViewer, Trigger: ImageViewerTrigger });
