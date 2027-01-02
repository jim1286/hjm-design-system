import { useEffect, useLayoutEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, Platform, View } from "react-native";
import { spacing } from "@hjmds/design-contracts/foundations";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { createFieldGroupEditSession, resolveFieldGroup, fieldGroupRecipe, type FieldGroupLayout, type FieldGroupDescriptor } from "@hjmds/design-contracts/field-group";
import { useHjmNativeTheme } from "./provider.js";
import { Text } from "./primitives.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";

export type FieldGroupBinding = Readonly<{
  id: string;
  controlProps: Readonly<{ label: string; accessibilityLabel: string; accessibilityHint?: string; disabled: boolean; invalid: boolean }>;
  guardChange: <Args extends unknown[]>(callback: (...args: Args) => void) => (...args: Args) => void;
}>;
export type FieldGroupProps = Readonly<{
  descriptor: FieldGroupDescriptor;
  renderField: (field: FieldGroupBinding) => ReactNode;
  layout?: FieldGroupLayout;
  /** "text": parts are plain short inputs without stepper buttons. */
  inlineParts?: "stepper" | "text";
  layoutStyle?: HjmCompositionStyleProp;
}>;

export function FieldGroup({ descriptor, renderField, layout = fieldGroupRecipe.defaults.layout, inlineParts = "stepper", layoutStyle }: FieldGroupProps) {
  const resolved = resolveFieldGroup(descriptor);
  const recipe = fieldGroupRecipe;
  const { environment, colors } = useHjmNativeTheme();
  const session = useRef(createFieldGroupEditSession(resolved.fields));
  // fieldGroupRecipe.inline.wrap "all-or-none": parts share one row (each up to maxWidth) only when all fit,
  // otherwise each takes the full row — the same breakpoint as Web's flex-basis rule.
  // Read before the first paint: from onLayout alone the parts were drawn at other widths and then moved (2026-12-23).
  const rowRef = useRef<ComponentRef<typeof View>>(null);
  const { width: rowWidth, onWidthLayout } = useContainerWidth(rowRef, undefined);
  const gap = spacing[recipe.gap];
  const count = resolved.fields.length;
  const minWidth = (inlineParts === "text" ? recipe.inline.textMinWidth : recipe.inline.minWidth) * environment.textScale;
  const maxWidth = recipe.inline.maxWidth * environment.textScale;
  const partWidth = rowWidth === null ? null
    : rowWidth >= count * minWidth + (count - 1) * gap ? Math.min(maxWidth, (rowWidth - gap * (count - 1)) / count) : rowWidth;
  useLayoutEffect(() => { session.current.update(resolved.fields); return () => session.current.suspend(); }, [resolved.fields]);
  useEffect(() => {
    // iOS does not announce live regions; one group announcement avoids repeating errors per input.
    if (resolved.error && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(resolved.error);
  }, [resolved.error]);
  // accessible=true on this container would combine and hide independently editable children.
  return <View accessible={false} style={[layoutStyle, { gap: spacing[recipe.headingGap] }]}>
    <Text variant={recipe.heading.textVariant} emphasis={recipe.heading.emphasis}>{resolved.label}</Text>
    {resolved.description ? <Text tone="muted">{resolved.description}</Text> : null}
    {resolved.error ? <Text tone="danger" accessibilityLiveRegion="assertive">{resolved.error}</Text> : null}
    <View ref={layout === "inline" ? rowRef : undefined} onLayout={layout === "inline" ? event => onWidthLayout(event.nativeEvent.layout.width) : undefined}
      style={{ gap, ...(layout === "inline" ? { flexDirection: "row", flexWrap: "wrap" } as const : {}) }}>
      {resolved.fields.map(field => {
        const hint = field.support.map(message => message.text).join("\n");
        return <View key={field.id} accessible={false} style={{ minWidth: 0, gap: spacing[recipe.supportGap], ...(layout === "inline" ? partWidth === null ? { flexGrow: 1, flexBasis: minWidth } : { width: partWidth } : {}) }}>
          {renderField({ id: field.id, controlProps: { label: field.label, accessibilityLabel: `${field.groupLabel}, ${field.label}`,
            disabled: field.disabled, invalid: field.invalid, ...(hint ? { accessibilityHint: hint } : {}) },
            guardChange: callback => session.current.guard(field.id, callback) })}
          {field.support.filter(message => message.scope === "field").map(message => <Text key={message.kind}
            variant={fieldRecipe.support.textVariant} style={{ color: colors[message.kind === "error" ? fieldRecipe.support.errorColor : fieldRecipe.support.hintColor] }}
            {...(message.kind === "error" ? { tone: "danger" as const, accessibilityLiveRegion: "assertive" as const } : { tone: "muted" as const })}>{message.text}</Text>)}
        </View>;
      })}
    </View>
  </View>;
}
