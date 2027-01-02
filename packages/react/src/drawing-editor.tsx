'use client';
import { useEffect, useReducer, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { PaintBucket, Redo2, Palette, Trash2, Undo2 } from 'lucide-react';
import { EditorScreen } from './screen-flows.js';
import { Stack } from './layout.js';
import { SegmentedControl } from './selection.js';
import { ColorPicker, ColorSwatchPicker } from './color-picker.js';
import { Slider } from './slider.js';
import { Sheet } from './overlays.js';
import { Notice } from './feedback.js';
import { IconButton } from './actions.js';
import {
  DRAWING_BACKGROUND_COLORS, DRAWING_INK_COLORS, DRAWING_PAPER, DRAWING_TRANSPARENT, drawingEraseRuns, drawingInkPath, drawingReducer, emptyDrawing, drawingHasContent,
  drawingQuickColors, drawingStrokeColor, drawingEditorRecipe, type DrawingStroke, type DrawingEditorProps as DrawingEditorContractProps,
} from '@hjmds/design-contracts/components/drawing-editor';
import { spacing } from '@hjmds/design-contracts/foundations';
import type { HjmCompositionStyleProp } from './composition-style.js';
export type { DrawingEditorLabels, DrawingImage } from '@hjmds/design-contracts/components/drawing-editor';

/** The shared contract plus Web placement of the editor screen root (every in-flow Web root takes `layoutStyle`). */
export type DrawingEditorProps = DrawingEditorContractProps & Readonly<{ layoutStyle?: HjmCompositionStyleProp }>;

/** How long the brush-size circle stays on the canvas after the size slider is released. */
const SIZE_PREVIEW_MS = drawingEditorRecipe.sizePreviewMs;

/** Shared paint editor extracted from Diairy and Spint (2026-10-27).
 * Tools, history, crop preview and failed-save draft preservation have one owner per renderer.
 * The product supplies localized labels, upload and navigation; SVG/lucide stay optional entry peers. */
export function DrawingEditor({ labels, getColorLabel, onSave, resolveErrorMessage, onCancel, onDirtyChange, cropPreview = 'none', ground = 'paper', testID = 'drawing-editor', layoutStyle }: DrawingEditorProps) {
  const [history, dispatch] = useReducer(drawingReducer, emptyDrawing);
  const [draft, setDraft] = useState<DrawingStroke | null>(null);
  const strokes = draft ? [...history.present, draft] : history.present;
  const [brushWidth, setBrushWidth] = useState<number>(drawingEditorRecipe.brush.initial);
  const [colorOpen, setColorOpen] = useState(false);
  const [color, setColor] = useState<string>(DRAWING_INK_COLORS[0]);
  const transparent = ground === 'transparent';
  const [chosenBackground, setBackground] = useState<string>(DRAWING_PAPER);
  const background = transparent ? DRAWING_TRANSPARENT : chosenBackground;
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [sizePreview, setSizePreview] = useState(false);
  const [pointer, setPointer] = useState<[number, number] | null>(null);
  const sizeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (sizeTimer.current) clearTimeout(sizeTimer.current); }, []);
  const [recent, setRecent] = useState<readonly string[]>([]);
  const [tool, setTool] = useState('pen');
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const active = useRef<{ pointer: number; stroke: DrawingStroke } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const hasInk = drawingHasContent(strokes, background);
  // The router's guard is the product's, and only the editor knows whether there is a drawing to lose (2026-12-25 Diairy:
  // Android back dropped one without a word).
  const dirtyListener = useRef(onDirtyChange);
  dirtyListener.current = onDirtyChange;
  const reportedDirty = useRef(false);
  useEffect(() => {
    if (reportedDirty.current === hasInk) return;
    reportedDirty.current = hasInk;
    dirtyListener.current?.(hasInk);
  }, [hasInk]);
  // Pen and eraser share the slider value: the size shown is the size drawn (2026-10-25; a hidden 2× eraser confused people).
  const strokeWidth = brushWidth;
  const quickColors = drawingQuickColors(recent);
  const colorLabel = (value: string) => getColorLabel?.(value) ?? value;
  const point = (event: PointerEvent<SVGSVGElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [Math.max(0, Math.min(256, (event.clientX - rect.left) / rect.width * 256)), Math.max(0, Math.min(256, (event.clientY - rect.top) / rect.height * 256))];
  };
  const finishStroke = (event: PointerEvent<SVGSVGElement>) => {
    if (!active.current || active.current.pointer !== event.pointerId) return;
    dispatch({ type: 'add', stroke: active.current.stroke }); active.current = null; setDraft(null);
  };
  const pickColor = (next: string) => { setColor(next); setTool('pen'); };
  const closeColors = (open: boolean) => {
    setColorOpen(open);
    if (!open) setRecent(previous => previous.includes(color) || quickColors.includes(color) ? previous : [color, ...previous].slice(0, 4));
  };
  const inkPath = (stroke: DrawingStroke, key: number | string, colorOverride?: string) => <path key={key} d={drawingInkPath(stroke)}
    stroke={colorOverride ?? drawingStrokeColor(stroke, background)} strokeWidth={stroke.width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
  // Same as native: on a transparent ground each eraser run masks everything drawn before it.
  const paths: ReactNode = transparent
    ? drawingEraseRuns(strokes).reduce<ReactNode[]>((layer, run, runIndex) => run.erase
      ? [<g key={`e${runIndex}`} mask={`url(#hjm-erase-${runIndex})`}>
          <defs><mask id={`hjm-erase-${runIndex}`} maskUnits="userSpaceOnUse" x={0} y={0} width={256} height={256}>
            <rect width="256" height="256" fill="#ffffff" />{run.strokes.map((stroke, i) => inkPath(stroke, i, '#000000'))}
          </mask></defs>{layer}</g>]
      : [...layer, ...run.strokes.map((stroke, i) => inkPath(stroke, `${runIndex}-${i}`))], [])
    : strokes.map((stroke, index) => inkPath(stroke, index));
  // The same rule as AlertDialog's and Form's `resolveErrorMessage`: the product's copy, never the raw error.
  const failureMessage = (error: unknown) => {
    try { return resolveErrorMessage?.(error)?.trim() || labels.failed; } catch { return labels.failed; }
  };
  const store = async () => {
    if (saving.current || busy || draft || !svg.current || !hasInk) return;
    saving.current = true; setBusy(true); setFailure(null);
    // Only the product's own failure is the product's to explain; a drawing that could not be exported never reached it.
    let explain = (_error: unknown) => labels.failed;
    try {
      const markup = new XMLSerializer().serializeToString(svg.current);
      const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
      let photo: string;
      try {
        const image = new Image();
        await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('drawing_decode')); image.src = url; });
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
        const context = canvas.getContext('2d'); if (!context) throw new Error('drawing_canvas');
        context.drawImage(image, 0, 0, 512, 512);
        // JPEG has no alpha: a transparent ground must stay PNG or the cut-out turns black.
        photo = (transparent ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9)).split(',')[1]!;
      } finally { URL.revokeObjectURL(url); }
      explain = failureMessage;
      await onSave({ base64: photo, mimeType: transparent ? 'image/png' : 'image/jpeg' });
    } catch (error) { setFailure(explain(error)); } finally { saving.current = false; setBusy(false); }
  };
  const showSize = (width: number) => { setBrushWidth(width); setSizePreview(true); if (sizeTimer.current) clearTimeout(sizeTimer.current); };
  const hideSize = () => { if (sizeTimer.current) clearTimeout(sizeTimer.current); sizeTimer.current = setTimeout(() => setSizePreview(false), SIZE_PREVIEW_MS); };

  return <EditorScreen as="section" title={labels.title} initialFocus="none" dirty={hasInk} {...(layoutStyle === undefined ? {} : { layoutStyle })}
    submit={{ label: labels.save, disabled: !hasInk || !!draft, pending: busy, onAction: () => void store() }}
    cancel={{ label: labels.close, disabled: busy, onAction: onCancel }}
    discard={{ mode: 'confirm', tone: 'danger', title: labels.discardTitle, description: labels.discardBody, confirmLabel: labels.discardConfirm,
      cancelLabel: labels.cancel, fallbackErrorMessage: labels.failed }}
    notice={failure ? <Notice tone="danger" title={failure} /> : undefined}>
    {/* marginInline, not alignSelf: the editor body is a block box, where alignSelf is ignored and the canvas column sat
        on the start edge while the save footer spanned the screen (2026-10-30 Diairy desktop web report). */}
    <Stack gap="md" layoutStyle={{ width: '100%', maxWidth: drawingEditorRecipe.maxCanvas, marginInline: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* An emptied history is aria-disabled: these buttons turn themselves off, and disabled would drop their focus. */}
        <div style={{ display: 'flex' }}>
          <IconButton label={labels.undo} tone="ghost" edge="start" disabled={busy || !!draft} aria-disabled={!history.past.length} onClick={() => dispatch({ type: 'undo' })}><Undo2 aria-hidden size={20} /></IconButton>
          <IconButton label={labels.redo} tone="ghost" disabled={busy || !!draft} aria-disabled={!history.future.length} onClick={() => dispatch({ type: 'redo' })}><Redo2 aria-hidden size={20} /></IconButton>
        </div>
        <div style={{ display: 'flex' }}>
          {transparent ? null : <IconButton label={labels.background} tone="ghost" disabled={busy || !!draft} onClick={() => setBackgroundOpen(true)}><PaintBucket aria-hidden size={20} /></IconButton>}
          <IconButton label={labels.clear} tone="ghost" edge="end" disabled={busy || !!draft} aria-disabled={!strokes.length} onClick={() => dispatch({ type: 'clear' })}><Trash2 aria-hidden size={20} /></IconButton>
        </div>
      </div>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1', borderRadius: drawingEditorRecipe.radius, overflow: 'hidden', border: '1px solid var(--hjm-color-border)',
        // On-screen only: the checkerboard is the container's background, never part of the exported SVG.
        ...(transparent ? { backgroundImage: `repeating-conic-gradient(${drawingEditorRecipe.checkerColors.dark} 0% 25%, ${drawingEditorRecipe.checkerColors.light} 0% 50%)`, backgroundSize: `${(drawingEditorRecipe.checker / 128) * 100}% ${(drawingEditorRecipe.checker / 128) * 100}%` } : {}) }}>
        <svg ref={svg} xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 256 256"
          role="img" aria-label={labels.title} data-testid={`${testID}-canvas`}
          // touch-action none keeps a stroke from scrolling the page; the pointer capture keeps it on the canvas.
          style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none', cursor: 'crosshair' }}
          onPointerDown={event => {
            if (busy || active.current || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            const points: [number, number][] = [point(event)];
            const stroke: DrawingStroke = tool === 'eraser' ? { erase: true, width: strokeWidth, points } : { color, width: strokeWidth, points };
            active.current = { pointer: event.pointerId, stroke }; setDraft(stroke);
          }}
          onPointerMove={event => {
            // The size ring follows a hovering mouse or pen as well as an active stroke.
            setPointer(point(event));
            if (!active.current || active.current.pointer !== event.pointerId) return;
            const stroke = { ...active.current.stroke, points: [...active.current.stroke.points, point(event)] };
            active.current = { pointer: event.pointerId, stroke }; setDraft(stroke);
          }} onPointerUp={finishStroke} onPointerCancel={finishStroke} onPointerLeave={() => setPointer(null)}>
          {transparent ? null : <rect width="256" height="256" fill={background} />}{paths}
        </svg>
        {/* The saved photo is shown as a circle; shade the corners it will lose. Not part of the exported image. */}
        <svg aria-hidden viewBox="0 0 256 256" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {cropPreview === 'circle' ? <><path d="M0 0H256V256H0Z M128 0A128 128 0 1 0 128 256A128 128 0 1 0 128 0Z" fillRule="evenodd" style={{ fill: 'var(--hjm-color-text)', fillOpacity: 0.06 }} />
          <circle cx="128" cy="128" r="127" fill="none" strokeWidth="1" strokeDasharray="4 4" style={{ stroke: 'var(--hjm-color-text-muted)', strokeOpacity: 0.5 }} /></> : null}
          {sizePreview && !draft ? <circle data-testid={`${testID}-size`} cx="128" cy="128" r={strokeWidth / 2} fill={tool === 'eraser' ? (transparent ? 'none' : background) : color} strokeWidth="0.5" style={{ stroke: 'var(--hjm-color-text)', strokeOpacity: 0.4 }} /> : null}
          {pointer && !busy ? <circle cx={pointer[0]} cy={pointer[1]} r={strokeWidth / 2 + 1} fill="none" strokeWidth="0.5" style={{ stroke: 'var(--hjm-color-text)', strokeOpacity: 0.5 }} /> : null}
        </svg>
      </div>
      <SegmentedControl value={tool} onValueChange={setTool} disabled={busy} label={labels.pen}
        items={[{ value: 'pen', label: labels.pen }, { value: 'eraser', label: labels.eraser }]} />
      <Slider label={labels.width} min={drawingEditorRecipe.brush.min} max={drawingEditorRecipe.brush.max} step={drawingEditorRecipe.brush.step} value={brushWidth} onValueChange={showSize} onValueChangeEnd={hideSize} disabled={busy} />
      <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
        <ColorSwatchPicker label={labels.penColor} labelVisibility="hidden" layout="scroll" layoutStyle={{ flex: 1, minWidth: 0 }}
          colors={quickColors} getColorLabel={colorLabel} value={tool === 'pen' && quickColors.includes(color) ? color : null} onValueChange={pickColor} disabled={busy} />
        <IconButton label={labels.moreColors} tone="secondary" disabled={busy} onClick={() => setColorOpen(true)}><Palette aria-hidden size={20} /></IconButton>
      </div>
    </Stack>
    <Sheet open={colorOpen} onOpenChange={closeColors} title={labels.moreColors} closeLabel={labels.close}>
      <ColorPicker label={labels.penColor} value={color} onValueChange={pickColor} disabled={busy}
        labels={{ hex: labels.hex, hue: labels.hue, saturation: labels.saturation, brightness: labels.brightness,
          opacity: labels.opacity, invalid: labels.invalidColor }} />
    </Sheet>
    <Sheet open={backgroundOpen} onOpenChange={setBackgroundOpen} title={labels.background} closeLabel={labels.close}>
      <ColorPicker label={labels.background} value={background} onValueChange={setBackground} disabled={busy} presets={DRAWING_BACKGROUND_COLORS} getPresetLabel={colorLabel}
        labels={{ hex: labels.hex, hue: labels.hue, saturation: labels.saturation, brightness: labels.brightness,
          opacity: labels.opacity, invalid: labels.invalidColor, presets: labels.backgroundPresets }} />
    </Sheet>
  </EditorScreen>;
}
