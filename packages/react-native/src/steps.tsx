import {
  resolveStepsDescriptor, stepsDefaults, stepsRecipe, validateStepsPresentation,
  type ComposeStepsAccessibleName, type StepStatus, type StepsDescriptor,
  type StepsPresentation, type StepsStatusLabels,
} from "@hjmds/design-contracts/components/steps";
import { opacity as controlOpacity, glyph } from "@hjmds/design-contracts/foundations";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, View, type ViewStyle } from "react-native";
import { PressableSurface } from "./internal/pressable-surface.js";
import Check from "lucide-react-native/icons/check";
import X from "lucide-react-native/icons/x";
import { Text } from "./primitives.js";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";
import { settleValue } from "./internal/settle-value.js";

export type StepsProps<Id extends string = string> = Readonly<{
  descriptor: StepsDescriptor<Id>;
  statusLabels: StepsStatusLabels;
  composeAccessibleName: ComposeStepsAccessibleName;
  presentation?: StepsPresentation;
  /** Required localized toggle label for compact presentation. */
  overviewLabel?: string;
  /** Vertical-only slot. Keep drafts in the product's controlled state. */
  renderStepContent?: (id: Id) => ReactNode;
  /**
   * Vertical-only slot at the end of a step's row, beside its label: a short value of that step, such as the time
   * spent on the current one. Return null for steps without one. It stays its own accessibility element (the row's
   * name is the step), so give it its own label. Added 2026-12-08 for Utilverse 만들기, whose timer sat in
   * `renderStepContent` as a separate block under the step it measured.
   */
  renderStepTrailing?: (id: Id) => ReactNode;
  /**
   * `visible` (default) draws each step's status word ("완료", "진행 중") under its label in vertical rows and the compact
   * header. `hidden` leaves it to the mark and the label, for steps whose wording already says it ("정했어요" ·
   * "그리고 있어요"); the status stays in each step's accessibility hint either way (2026-12-08 Utilverse 만들기:
   * "완료 / 진행 중 / 대기" under every step repeated the check mark, the highlighted number and the wording).
   */
  statusLabelVisibility?: "visible" | "hidden";
  renderMark?: (status: StepStatus, position: number) => ReactNode;
  onStepPress?: (id: Id) => void;
  layoutStyle?: HjmCompositionStyleProp;
}>;

function StepMark({ status, position, renderMark }: { status: StepStatus; position: number; renderMark?: StepsProps["renderMark"] }) {
  const { colors, environment, palette } = useHjmNativeTheme();
  const [opacity] = useState(() => new Animated.Value(1));
  const previous = useRef(status);
  useEffect(() => {
    opacity.stopAnimation();
    if (previous.current !== status && !environment.reducedMotion) {
      opacity.setValue(0.5);
      Animated.timing(opacity, { toValue: 1, duration: stepsRecipe.transitionDuration, useNativeDriver: true }).start();
    } else settleValue(opacity, 1);
    previous.current = status;
    return () => opacity.stopAnimation();
  }, [status, environment.reducedMotion, opacity]);
  const { indicator } = stepsRecipe;
  const color = (reference: Parameters<typeof resolveColorReference>[0]) => resolveColorReference(reference, palette);
  const size = renderMark ? indicator.customSize : indicator.size;
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ opacity, width: size, height: size, alignItems: "center", justifyContent: "center",
    borderRadius: size / 2, borderWidth: status === "error" ? indicator.activeBorderWidth : indicator.borderWidth,
    borderColor: color(indicator.border[status]), backgroundColor: renderMark || indicator.background[status] === null ? colors.bg : color(indicator.background[status]!) }}>
    {status === "current" ? <View pointerEvents="none" style={{ position: "absolute", top: -4, bottom: -4, left: -4, right: -4, borderWidth: 1, borderColor: colors.border, borderRadius: size }} /> : null}
    {renderMark?.(status, position) ?? (status === "complete"
      ? <LucideGlyph icon={Check} size={glyph.sm} color={renderMark ? colors.text : color(indicator.content[status])} />
      // Lucide has no bare exclamation mark (framed alerts would double the indicator ring), so an error step shows
      // Lucide X like Web; the position is copy, not artwork.
      : status === "error"
        ? <LucideGlyph icon={X} size={glyph.sm} color={color(indicator.content[status])} />
        : <Text align="center" emphasis="medium" style={{ color: renderMark ? colors.text : color(indicator.content[status]) }} variant="label">{position}</Text>)}
  </Animated.View>;
}

/** Draws nothing while `descriptor.steps` is empty. */
export function Steps<Id extends string>(props: StepsProps<Id>) {
  return props.descriptor.steps.length === 0 ? null : <FilledSteps {...props} />;
}

/** All presentations share one resolver: changing the layout never skips form validation. */
function FilledSteps<Id extends string>({ descriptor, statusLabels, composeAccessibleName, presentation = stepsDefaults.presentation,
  overviewLabel, renderStepContent, renderStepTrailing, renderMark, onStepPress, statusLabelVisibility = "visible", layoutStyle }: StepsProps<Id>) {
  const { colors, environment, palette, tokens } = useHjmNativeTheme();
  const steps = resolveStepsDescriptor(descriptor, { statusLabels, composeAccessibleName });
  validateStepsPresentation(presentation, overviewLabel);
  if (renderStepContent && presentation !== "vertical") throw new TypeError("Steps renderStepContent requires vertical presentation");
  if (renderStepTrailing && presentation !== "vertical") throw new TypeError("Steps renderStepTrailing requires vertical presentation");
  const showStatus = statusLabelVisibility === "visible";
  const [expanded, setExpanded] = useState(false);
  const compact = presentation === "compact";
  const collapsed = compact && !expanded;
  const vertical = presentation === "vertical" || (compact && expanded);
  const current = steps.find(step => step.id === descriptor.currentStepId)!;
  const size = renderMark ? stepsRecipe.indicator.customSize : stepsRecipe.indicator.size;
  const color = (reference: Parameters<typeof resolveColorReference>[0]) => resolveColorReference(reference, palette);
  const rail = <View accessibilityRole="summary" style={{ flexDirection: vertical ? "column" : "row", gap: collapsed ? tokens.spacing.xxs : 0, paddingHorizontal: collapsed ? 0 : stepsRecipe.paddingInline }}>
    {steps.map((step, index) => {
      const last = index === steps.length - 1;
      // The last step hangs from the line that reaches it. One on its own has no line and stands at the start.
      const terminal = last && index > 0;
      const cursor = step.id === descriptor.currentStepId;
      const selected = step.status === "current" || step.status === "error";
      if (collapsed) return <View accessible accessibilityLabel={step.accessibleName} accessibilityHint={step.statusLabel} key={step.id}
        style={{ flex: 1, height: stepsRecipe.segmentHeight, borderRadius: tokens.radius.full, backgroundColor: step.status === "error" ? colors.danger : color(step.status === "pending" ? stepsRecipe.connector.tone.unreached : stepsRecipe.connector.tone.reached) }} />;
      const cell: ViewStyle = vertical ? { paddingBottom: last ? 0 : tokens.spacing.md } : { flexGrow: terminal ? 0 : 1, flexBasis: terminal ? "auto" : 0, flexShrink: 1, minWidth: size, ...(terminal ? { maxWidth: `${100 / steps.length}%` } : {}) };
      const segment = (reached: boolean) => <View style={{ flex: 1, height: stepsRecipe.connector.height, backgroundColor: color(reached ? stepsRecipe.connector.tone.reached : stepsRecipe.connector.tone.unreached) }} />;
      const copy = <View style={{ flexShrink: 1, ...(vertical ? { flex: 1 } : {}), gap: tokens.spacing.xxs }}>
        <Text align={!vertical && terminal ? "end" : "start"} emphasis={selected ? "medium" : "regular"} variant="label" style={{ color: color(stepsRecipe.label.color[step.status]), ...(!vertical && !terminal ? { paddingEnd: stepsRecipe.gap } : {}) }}>{step.label}</Text>
        {step.description !== undefined && (!vertical || cursor) ? <Text variant="caption" tone="muted" align={!vertical && terminal ? "end" : "start"}>{step.description}</Text> : null}
        {vertical && showStatus ? <Text variant="caption" tone="muted" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{step.statusLabel}</Text> : null}
      </View>;
      const mark = <StepMark status={step.status} position={step.position} {...(renderMark ? { renderMark } : {})} />;
      const content = vertical ? <>{mark}{copy}</> : <><View accessible={false} style={{ flexDirection: "row", alignItems: "center" }}>{terminal ? segment(steps[index - 1]?.status === "complete") : null}{mark}{last ? null : segment(step.status === "complete")}</View>{copy}</>;
      const headerStyle: ViewStyle = { minHeight: stepsRecipe.press.minTouchTarget, gap: vertical ? tokens.spacing.md : stepsRecipe.gap, ...(vertical ? { flexDirection: "row", alignItems: "center" } : {}) };
      const canPress = (descriptor.navigationMode === "free" || step.revisitable) && onStepPress;
      // The trailing value sits beside the step's header, not inside it: an accessible header names the step and would
      // swallow the value's own label.
      const trailing = presentation === "vertical" ? renderStepTrailing?.(step.id) : null;
      const hasTrailing = trailing !== null && trailing !== undefined && trailing !== false;
      const rowStyle: ViewStyle = hasTrailing ? { ...headerStyle, flex: 1 } : headerStyle;
      const header = canPress ? <Pressable accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={step.accessibleName} accessibilityHint={step.statusLabel}
        onPress={() => onStepPress(step.id)} style={({ pressed }) => [rowStyle, { opacity: pressed ? controlOpacity.pressed : 1 }]}>{content}</Pressable>
        : <View accessible accessibilityLabel={step.accessibleName} accessibilityHint={step.statusLabel} style={rowStyle}>{content}</View>;
      return <View key={step.id} style={cell}>
        {/* Behind the marks, which are centred in taller rows: ending at the row left a gap above the next one (2026-12-24). */}
        {vertical && !last ? <View pointerEvents="none" style={{ position: "absolute", start: size / 2, top: size, bottom: -size, width: stepsRecipe.connector.height, backgroundColor: color(step.status === "complete" ? stepsRecipe.connector.tone.reached : stepsRecipe.connector.tone.unreached) }} /> : null}
        {hasTrailing ? <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm }}>{header}<View style={{ flexShrink: 0 }}>{trailing}</View></View> : header}
        {presentation === "vertical" && cursor && renderStepContent ? <View style={{ marginStart: size + tokens.spacing.md, paddingVertical: tokens.spacing.sm }}>{renderStepContent(step.id)}</View> : null}
      </View>;
    })}
  </View>;
  return <View style={[{ direction: environment.direction }, layoutStyle]}>
    {compact ? <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tokens.spacing.sm, marginBottom: tokens.spacing.xs }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flex: 1 }}><Text variant="label">{current.position} / {current.total} · {current.label}</Text>{showStatus ? <Text variant="caption" tone="muted">{current.statusLabel}</Text> : null}</View>
      <PressableSurface press="control" accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={overviewLabel} onPress={() => setExpanded(value => !value)}
        style={({ pressed }) => ({ minHeight: stepsRecipe.press.minTouchTarget, justifyContent: "center", opacity: pressed ? controlOpacity.pressed : 1 })}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: tokens.spacing.xxs }}>
          <Text variant="label" tone="muted">{overviewLabel}</Text>
          <ChevronGlyph direction={expanded ? "up" : "down"} size={glyph.xs} color={colors.textMuted} />
        </View>
      </PressableSurface>
    </View> : null}{rail}
  </View>;
}
