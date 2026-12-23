import { useContext, useEffect, useId, useMemo, useRef, useState, type ComponentRef } from 'react';
import { PanResponder, ScrollView, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Pattern, Rect, Stop } from 'react-native-svg';
import {
  colorPickerRecipe, normalizePickerColor, pickerHexFromHsv, pickerHsv, pickerHueColor, pickerHueStops, pickerOpacity, resolveColorPickerLayout, resolveColorSwatchPitch, withPickerOpacity,
  type PickerHsv,
} from '@hjmds/design-contracts/components/color-picker';
import { withAlpha } from '@hjmds/design-contracts/colors';
import { radius, spacing } from '@hjmds/design-contracts/foundations';
import { TextField } from './inputs.js';
import { Slider, type SliderPrivateProps } from './slider.js';
import { ColorEdge, ColorThumb } from './internal/color-thumb.js';
import { FieldMessage } from './internal/field-frame.js';
import { Text } from './primitives.js';
import { PressableSurface } from './internal/pressable-surface.js';
import { useContainerWidth } from './internal/use-measure-before-paint.js';
import { useHjmNativeTheme } from './provider.js';
import { SheetScrollOwnershipContext } from './internal/sheet-body-scroll.js';
import type { HjmCompositionStyleProp } from './composition-style.js';

export type ColorPickerLabels = Readonly<{
  hex: string; hue: string; saturation: string; brightness: string; opacity: string; invalid: string;
  /** Group name of the preset swatches; required when `presets` is not empty. */
  presets?: string;
}>;
export type ColorPickerProps = Readonly<{
  label: string; labels: ColorPickerLabels; value: string; onValueChange(value: string): void;
  /**
   * `false` while the HEX text is not a colour (incomplete or mistyped): `onValueChange`'s last value is then not what
   * the field shows, so a save must not read it. `true` again once it is. Called on changes only; the field starts
   * valid. Same contract as NumberField.
   */
  onDraftValidityChange?(valid: boolean): void;
  alpha?: boolean; disabled?: boolean; presets?: readonly string[];
  /** Accessible name of a preset swatch. Defaults to its HEX code; products pass a localized colour name when they have one. */
  getPresetLabel?(color: string): string;
  layoutStyle?: HjmCompositionStyleProp;
}>;

const ColorBar = Slider as unknown as (props: Parameters<typeof Slider>[0] & SliderPrivateProps) => ReturnType<typeof Slider>;
const svgId = (id: string) => id.replace(/[^a-zA-Z0-9]/g, '');

/** Light/grey checkerboard under transparent colours, as every editor draws it. */
function Checker({ id }: { id: string }) {
  return <>
    <Defs><Pattern id={`hjmChecker${id}`} width={12} height={12} patternUnits="userSpaceOnUse">
      <Rect width={12} height={12} fill="#ffffff" /><Rect width={6} height={6} fill="#d6d6d6" /><Rect x={6} y={6} width={6} height={6} fill="#d6d6d6" />
    </Pattern></Defs>
    <Rect width="100%" height="100%" fill={`url(#hjmChecker${id})`} />
  </>;
}

/**
 * Controlled sRGB HEX value edited as HSV: a saturation/brightness area, a hue bar, an optional opacity bar, HEX text
 * and preset swatches (2026-10-25 redesign; the first Native candidate used RGB channel sliders). Requires
 * `react-native-svg` for the gradients, like Chart.
 */
export function ColorPicker({ label, labels, value, onValueChange, onDraftValidityChange, alpha = false, disabled = false, presets = [], getPresetLabel, layoutStyle }: ColorPickerProps) {
  const color = normalizePickerColor(value, alpha);
  const palette = [...new Set(presets.map(preset => normalizePickerColor(preset, alpha)))];
  if (![label, labels.hex, labels.hue, labels.saturation, labels.brightness, labels.opacity, labels.invalid].every(text => text.trim())) throw new TypeError('ColorPicker labels must not be empty');
  if (palette.length && !labels.presets?.trim()) throw new TypeError('ColorPicker presets need labels.presets');
  const { colors } = useHjmNativeTheme();
  const id = svgId(useId());
  const opaque = color.slice(0, 7);
  const suffix = alpha ? color.slice(7) : '';
  const [hsv, setHsv] = useState(() => pickerHsv(color));
  const hsvRef = useRef(hsv);
  hsvRef.current = hsv;
  // An external value replaces the HSV only when it names a different colour, so hue survives black and greys.
  useEffect(() => { setHsv(previous => pickerHexFromHsv(previous) === opaque ? previous : pickerHsv(opaque, previous)); }, [opaque]);
  const [draft, setDraft] = useState(color);
  const [invalid, setInvalid] = useState(false);
  const changed = useRef(false);
  // The colour the typed text last reported. When it comes back as `value` the text stays as typed until blur.
  const typed = useRef<string | null>(null);
  useEffect(() => {
    if (typed.current === color) return;
    typed.current = null; setDraft(color); setInvalid(false); changed.current = false;
  }, [color]);
  // A typed 3/6-digit HEX names only the hue, so it keeps the current opacity.
  const parse = (text: string): string | undefined => {
    try {
      const digits = text.trim().replace(/^#/, '').length;
      return alpha && (digits === 3 || digits === 6) ? normalizePickerColor(text, false) + suffix : normalizePickerColor(text, alpha);
    } catch { return undefined; }
  };
  const draftValid = parse(draft) !== undefined;
  const draftValidityListener = useRef(onDraftValidityChange);
  draftValidityListener.current = onDraftValidityChange;
  const reportedDraftValidity = useRef(true);
  useEffect(() => {
    if (reportedDraftValidity.current === draftValid) return;
    reportedDraftValidity.current = draftValid;
    draftValidityListener.current?.(draftValid);
  }, [draftValid]);
  const emitRef = useRef<(next: string) => void>(() => undefined);
  const emit = (next: string) => {
    if (disabled) return;
    changed.current = false; typed.current = null; setDraft(next); setInvalid(false);
    if (next !== color) onValueChange(next);
  };
  emitRef.current = emit;
  const emitHsv = (next: PickerHsv) => { if (disabled) return; hsvRef.current = next; setHsv(next); emitRef.current(pickerHexFromHsv(next) + suffix); };
  const emitHsvRef = useRef(emitHsv);
  emitHsvRef.current = emitHsv;
  const commit = () => {
    if (disabled || !changed.current) return;
    const next = parse(draft);
    if (next === undefined) setInvalid(true); else emit(next);
  };
  // Pressing a Sheet's save button does not blur the field (keyboardShouldPersistTaps), so a code committed only on
  // blur was dropped and the earlier colour saved (2026-12-22 Utilverse QA round 38). A complete code reports at once.
  const type = (text: string) => {
    if (disabled) return;
    changed.current = true; setDraft(text); setInvalid(false);
    const next = parse(text);
    if (next === undefined || next === color) return;
    typed.current = next; onValueChange(next);
  };

  // A Sheet decides at touch start whether its body may be pulled; refusing termination later cannot stop that pull,
  // so a downward drag here closed the sheet (2026-12-22 Utilverse QA round 38).
  const sheet = useContext(SheetScrollOwnershipContext);
  const area = useRef({ width: 0, height: 0 });
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  // Every direction is meaningful in a 2D area, so it claims the touch at once and never yields to a parent scroll:
  // a Sheet or screen that scrolled under the finger made the colour jump (2026-10-25 Diairy drawing report).
  const responder = useMemo(() => {
    const update = (x: number, y: number) => {
      const { width, height } = area.current;
      if (!width || !height || disabledRef.current) return;
      emitHsvRef.current({ ...hsvRef.current, saturation: Math.min(1, Math.max(0, x / width)) * 100, brightness: (1 - Math.min(1, Math.max(0, y / height))) * 100 });
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !disabledRef.current,
      onMoveShouldSetPanResponder: () => !disabledRef.current,
      onPanResponderGrant: event => update(event.nativeEvent.locationX, event.nativeEvent.locationY),
      onPanResponderMove: event => update(event.nativeEvent.locationX, event.nativeEvent.locationY),
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
    });
  }, []);
  const { step, largeStep } = colorPickerRecipe;
  const nudge = (channel: 'saturation' | 'brightness', delta: number) => {
    const current = hsvRef.current[channel];
    emitHsv({ ...hsvRef.current, [channel]: Math.min(100, Math.max(0, Math.round(current) + delta)) });
  };
  const thumb = colorPickerRecipe.area.thumbDiameter;
  const bar = colorPickerRecipe.bar;
  const opacity = pickerOpacity(color);
  const edgeColor = withAlpha(colors[colorPickerRecipe.edge.color], colorPickerRecipe.edge.opacity);
  const bodyRef = useRef<ComponentRef<typeof View>>(null);
  const { width: bodyWidth, onWidthLayout } = useContainerWidth(bodyRef, undefined);
  const arrangement = bodyWidth === null ? null : resolveColorPickerLayout(bodyWidth);
  // Two columns ask for the width that chose them: with `flex: 1` (basis 0) they asked for none, and a parent that follows
  // its content switched between one and two columns without end (2026-12-24).
  const column = arrangement?.columns === 2 ? { width: colorPickerRecipe.columns.minWidth, flexGrow: 1, flexShrink: 1, minWidth: 0 } as const : null;

  return <View style={[{ gap: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, opacity: disabled ? 0.5 : 1 }, layoutStyle]}>
    <View>
      <Text variant="label">{label}</Text>
      {/* Takes no height and asks for all the width on offer, so the card fills a parent that does not stretch it. The area
          asked for it through its ratio until its height was capped; `width: '100%'` on the card would add its margins on top. */}
      <View style={{ width: '100%', aspectRatio: 10000 }} />
    </View>
    {/* One tree for both arrangements, so turning the phone keeps the HEX text being typed. */}
    <View ref={bodyRef} onLayout={event => onWidthLayout(event.nativeEvent.layout.width)} style={{ flexDirection: column ? 'row' : 'column', alignItems: column ? 'flex-start' : 'stretch', gap: colorPickerRecipe.columns.gap }}>
      {/* Colour space geometry is not reading order: saturation grows rightward in RTL too, as in every colour tool. */}
      <View {...responder.panHandlers} onTouchStartCapture={() => sheet?.keepScroll()}
        accessible accessibilityRole="adjustable"
        accessibilityLabel={`${labels.brightness}, ${labels.saturation}`}
        accessibilityValue={{ text: `${labels.brightness} ${Math.round(hsv.brightness)}%, ${labels.saturation} ${Math.round(hsv.saturation)}%` }}
        accessibilityState={{ disabled }}
        accessibilityActions={disabled ? [] : [
          { name: 'increment', label: `${labels.brightness} +` }, { name: 'decrement', label: `${labels.brightness} −` },
          { name: 'saturationIncrement', label: `${labels.saturation} +` }, { name: 'saturationDecrement', label: `${labels.saturation} −` },
        ]}
        onAccessibilityAction={event => {
          const action = event.nativeEvent.actionName;
          if (action === 'increment') nudge('brightness', largeStep);
          if (action === 'decrement') nudge('brightness', -largeStep);
          if (action === 'saturationIncrement') nudge('saturation', largeStep);
          if (action === 'saturationDecrement') nudge('saturation', -largeStep);
        }}
        onLayout={(event: LayoutChangeEvent) => { const { width, height } = event.nativeEvent.layout; area.current = { width, height }; }}
        style={{ ...(column ?? { width: '100%' }), ...(arrangement ? { height: arrangement.areaHeight } : { aspectRatio: colorPickerRecipe.area.aspectRatio }), borderRadius: radius[colorPickerRecipe.area.radius], direction: 'ltr' }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius[colorPickerRecipe.area.radius], overflow: 'hidden' }}>
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={`hjmWhite${id}`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#ffffff" stopOpacity={1} /><Stop offset="1" stopColor="#ffffff" stopOpacity={0} /></LinearGradient>
              <LinearGradient id={`hjmBlack${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000000" stopOpacity={0} /><Stop offset="1" stopColor="#000000" stopOpacity={1} /></LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={pickerHueColor(hsv.hue)} />
            <Rect width="100%" height="100%" fill={`url(#hjmWhite${id})`} />
            <Rect width="100%" height="100%" fill={`url(#hjmBlack${id})`} />
          </Svg>
          <ColorEdge color={edgeColor} radius={radius[colorPickerRecipe.area.radius]} />
        </View>
        {/* Percentages of the area: placed from its measured size, the thumb stood in the corner first (2026-12-23). */}
        <ColorThumb diameter={thumb} border={colorPickerRecipe.area.thumbBorder}
          style={{ left: `${hsv.saturation}%`, top: `${100 - hsv.brightness}%`, marginLeft: -thumb / 2, marginTop: -thumb / 2 }}>
          <View style={{ flex: 1, backgroundColor: opaque }} />
        </ColorThumb>
      </View>
      <View style={{ ...column, gap: spacing.md }}>
        <ColorBar label={labels.hue} min={0} max={360} step={step} value={Math.round(hsv.hue)} disabled={disabled}
          decrementLabel={`${labels.hue} −`} incrementLabel={`${labels.hue} +`} getValueText={next => `${next}°`}
          onValueChange={next => emitHsv({ ...hsvRef.current, hue: next })}
          hjmColorTrack={{ direction: 'ltr', height: bar.height, thumbDiameter: bar.thumbDiameter, thumbBorder: bar.thumbBorder, edgeColor,
            fill: <Svg width="100%" height="100%"><Defs><LinearGradient id={`hjmHue${id}`} x1="0" y1="0" x2="1" y2="0">{pickerHueStops.map(stop => <Stop key={stop.offset} offset={String(stop.offset)} stopColor={stop.color} />)}</LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#hjmHue${id})`} /></Svg>,
            thumbFill: <View style={{ flex: 1, backgroundColor: pickerHueColor(hsv.hue) }} /> }} />
        {alpha ? <ColorBar label={labels.opacity} min={0} max={100} step={step} value={opacity} disabled={disabled}
          decrementLabel={`${labels.opacity} −`} incrementLabel={`${labels.opacity} +`} getValueText={next => `${next}%`}
          onValueChange={next => emit(withPickerOpacity(color, next))}
          hjmColorTrack={{ direction: 'ltr', height: bar.height, thumbDiameter: bar.thumbDiameter, thumbBorder: bar.thumbBorder, edgeColor,
            fill: <Svg width="100%" height="100%"><Checker id={`a${id}`} /><Defs><LinearGradient id={`hjmAlpha${id}`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={opaque} stopOpacity={0} /><Stop offset="1" stopColor={opaque} stopOpacity={1} /></LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#hjmAlpha${id})`} /></Svg>,
            thumbFill: <Svg width="100%" height="100%"><Checker id={`t${id}`} /><Rect width="100%" height="100%" fill={opaque} fillOpacity={opacity / 100} /></Svg> }} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
          <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
            style={{ width: colorPickerRecipe.preview.size, height: colorPickerRecipe.preview.size, borderRadius: colorPickerRecipe.preview.size / 2, overflow: 'hidden' }}>
            <Svg width="100%" height="100%"><Checker id={`p${id}`} /><Rect width="100%" height="100%" fill={opaque} fillOpacity={alpha ? opacity / 100 : 1} /></Svg>
            <ColorEdge color={edgeColor} radius={colorPickerRecipe.preview.size / 2} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <TextField label={labels.hex} value={draft} disabled={disabled} autoCapitalize="none" autoCorrect={false}
              onValueChange={type} onBlur={commit} onSubmitEditing={commit}
              {...(invalid ? { invalid: true, accessibilityHint: labels.invalid } : {})} />
          </View>
          {alpha ? <View style={{ minHeight: colorPickerRecipe.minTargetSize, justifyContent: 'center' }}><Text variant="caption" tone="muted">{`${opacity}%`}</Text></View> : null}
        </View>
        {/* Below the whole row, as Web: inside the field it pushed the swatch and the opacity off the input's line. */}
        <FieldMessage {...(invalid ? { error: labels.invalid } : {})} />
        {palette.length ? <ColorSwatchPicker label={labels.presets!} colors={palette} value={color} alpha={alpha} disabled={disabled} onValueChange={emit}
          {...(getPresetLabel ? { getColorLabel: getPresetLabel } : {})} /> : null}
      </View>
    </View>
  </View>;
}

export type ColorSwatchPickerProps = Readonly<{
  /** Group name. Visible by default; `labelVisibility="hidden"` keeps it for assistive technology only. */
  label: string; colors: readonly string[];
  /** Selected colour, or `null` when the current colour is not one of the swatches. */
  value: string | null; onValueChange(value: string): void;
  alpha?: boolean; disabled?: boolean;
  /** Accessible name of a swatch. Defaults to its HEX code. */
  getColorLabel?(color: string): string;
  /** `wrap` (default) flows into rows; `scroll` keeps one horizontally scrolling row for toolbars. */
  layout?: 'wrap' | 'scroll';
  labelVisibility?: 'visible' | 'hidden';
  layoutStyle?: HjmCompositionStyleProp;
}>;
/**
 * A single choice among round colour swatches with radio semantics. Shared by ColorPicker presets and quick colour
 * rows such as a drawing toolbar, so products do not rebuild swatch buttons and selection rings.
 */
export function ColorSwatchPicker({ label, colors: swatchColors, value, onValueChange, alpha = false, disabled = false, getColorLabel, layout = 'wrap', labelVisibility = 'visible', layoutStyle }: ColorSwatchPickerProps) {
  if (!label.trim()) throw new TypeError('ColorSwatchPicker label must not be empty');
  const { colors, environment } = useHjmNativeTheme();
  const swatches = [...new Set(swatchColors.map(color => normalizePickerColor(color, alpha)))];
  const selected = value === null ? null : normalizePickerColor(value, alpha);
  const { swatch, edge } = colorPickerRecipe, edgeColor = withAlpha(colors[edge.color], edge.opacity);
  // Read before the first paint: the swatches are spread over it and otherwise moved apart after it (2026-12-23).
  const rowRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { width: rowWidth, onWidthLayout } = useContainerWidth(rowRef, undefined);
  const pitch = layout === 'scroll' ? resolveColorSwatchPitch(rowWidth ?? 0, swatches.length) : swatch.target;
  const items = swatches.map(color => {
    const checked = color === selected;
    return <PressableSurface press="icon" key={color} accessibilityRole="radio" accessibilityLabel={getColorLabel?.(color) ?? color} accessibilityState={{ checked, disabled }}
      disabled={disabled} onPress={() => { if (!checked) onValueChange(color); }}
      style={{ width: pitch, height: swatch.target, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: swatch.diameter + (swatch.ringGap + swatch.ringWidth) * 2, height: swatch.diameter + (swatch.ringGap + swatch.ringWidth) * 2,
        borderRadius: swatch.target, borderWidth: swatch.ringWidth, borderColor: checked ? colors.textBody : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: swatch.diameter, height: swatch.diameter, borderRadius: swatch.diameter / 2, backgroundColor: color, borderWidth: colorPickerRecipe.edge.width, borderColor: edgeColor }} />
      </View>
    </PressableSurface>;
  });
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[{ direction: environment.direction, gap: spacing.xs, opacity: disabled ? 0.5 : 1 }, layoutStyle]}>
    {labelVisibility === 'visible' ? <Text variant="label" accessibilityElementsHidden importantForAccessibility="no">{label}</Text> : null}
    {/* Whole swatches fill the row and scrolling rests on a whole one, so none is cut beside the next control (as Web). */}
    {layout === 'scroll'
      ? <ScrollView ref={rowRef} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" snapToInterval={pitch} decelerationRate="fast" onLayout={event => onWidthLayout(event.nativeEvent.layout.width)}>{items}</ScrollView>
      : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xxs }}>{items}</View>}
  </View>;
}
