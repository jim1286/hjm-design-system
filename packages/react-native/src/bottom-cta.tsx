import { bottomCtaRecipe, actionGroupRecipe } from "@hjmds/design-contracts/recipes";
import { isValidElement, useContext, type ComponentRef, type ReactNode, type Ref } from "react";
import { View, type PressableProps, type View as NativeView } from "react-native";
import { Button, type ButtonSize, type ButtonTone } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { ScreenFooterContext, resolveScreenBottomPadding } from "./internal/screen-footer.js";
import { ContentBelowContext, ScrollEdgeFade } from "./internal/scroll-edge-fade.js";
import { ScreenBodyInsetContext } from "./internal/screen-body-inset.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type BottomCTAAction = Readonly<{
  label: string;
  onPress: NonNullable<PressableProps["onPress"]>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: ReactNode;
  /** Default `bottomCtaRecipe.button.size` (large). */
  size?: ButtonSize;
  tone?: ButtonTone;
  /** Decorative Button adornments; label remains the action name. */
  leading?: ReactNode;
  trailing?: ReactNode;
  /**
   * Ref to this action's button. Native overlays return focus only to an explicit target
   * (`ImmersiveOverlay`/`Dialog` `returnFocusRef`), so the action that opens one must expose its button
   * (2026-10-18 Utilverse display board: focus did not come back after closing the board).
   */
  buttonRef?: Ref<ComponentRef<typeof NativeView>>;
}>;

export type BottomCTAProps = Readonly<{
  primaryAction: BottomCTAAction;
  /** A second HJM action descriptor or an arbitrary product-owned action node. */
  secondaryAction?: BottomCTAAction | ReactNode;
  description?: string;
  /** Above the copy and buttons: what the user confirms with this action (a total, an agreement row, a short notice). */
  topAccessory?: ReactNode;
  /** Under the buttons: a quiet way out or a condition ("나중에 할게요", a terms link). Keep it to one line. */
  bottomAccessory?: ReactNode;
  /**
   * Whether content continues under the bar's top edge, which then dissolves into the ground (`bottomCtaRecipe.fade`).
   * Inside a ScreenLayout the screen knows and this is not needed. Outside one the default is `true`; pass `false` when
   * the page fits or is scrolled to its end.
   */
  contentBelow?: boolean;
  accessibilityLabel?: string;
  safeAreaBottom?: number;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
  testID?: string;
}>;

function BottomCTAButton({ action, fallbackTone }: Readonly<{ action: BottomCTAAction; fallbackTone: ButtonTone }>) {
  return (
    <Button
      ref={action.buttonRef}
      {...(action.accessibilityLabel === undefined ? {} : { accessibilityLabel: action.accessibilityLabel })}
      {...(action.accessibilityHint === undefined ? {} : { accessibilityHint: action.accessibilityHint })}
      {...(action.disabled === undefined ? {} : { disabled: action.disabled })}
      {...(action.loading === undefined ? {} : { loading: action.loading })}
      {...(action.loadingLabel === undefined ? {} : { loadingLabel: action.loadingLabel })}
      leading={action.leading}
      trailing={action.trailing}
      fullWidth
      onPress={action.onPress}
      size={action.size ?? bottomCtaRecipe.button.size}
      tone={action.tone ?? fallbackTone}
    >
      {action.label}
    </Button>
  );
}

export function isBottomCTAAction(value: BottomCTAAction | ReactNode): value is BottomCTAAction {
  return typeof value === "object"
    && value !== null
    && !isValidElement(value)
    && "label" in value
    && typeof value.label === "string"
    && "onPress" in value
    && typeof value.onPress === "function";
}

/** Native sticky-action content; products own its screen-edge positioning. */
export function BottomCTA({
  primaryAction,
  secondaryAction,
  description,
  topAccessory,
  bottomAccessory,
  contentBelow,
  accessibilityLabel,
  safeAreaBottom = 0,
  layoutStyle,
  testID,
  ...removedProps
}: BottomCTAProps) {
  assertNoRemovedStyleProps("BottomCTA", removedProps, ["style"]);
  if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) {
    throw new RangeError("BottomCTA safeAreaBottom must be non-negative");
  }
  const { colors, environment } = useHjmNativeTheme();
  const screenFooter = useContext(ScreenFooterContext);
  // A ScreenLayout with contentInset="none" leaves the bar to BottomCTA but still knows what its body holds.
  const screenContentBelow = useContext(ContentBelowContext);
  // A padded ScreenLayout body already holds the gutter; a second one pushed the actions off the content edge (2027-01-02).
  const bodyInset = useContext(ScreenBodyInsetContext);
  const stackActions = environment.textScale >= 1.6;
  const renderedSecondary = secondaryAction === undefined || secondaryAction === null
    ? null
    : isBottomCTAAction(secondaryAction)
      ? <BottomCTAButton action={secondaryAction} fallbackTone="secondary" />
      : secondaryAction;
  // bottomCtaRecipe.contentMaxWidth: accessories, copy and actions stop at the reading width on tablets, as on Web.
  const column = { alignSelf: "center", maxWidth: bottomCtaRecipe.contentMaxWidth, width: "100%" } as const;
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="toolbar"
      testID={testID}
      style={[
        // Inside ScreenLayout's footer the footer owns padding, surface, fade and the bottom inset; an explicit
        // safeAreaBottom adds only what the footer padding does not already cover, so the gap is the one ScreenLayout
        // gives (resolveScreenBottomPadding) rather than their sum (2026-10-17 user report: too much space below buttons; Web data-placement="screen-footer").
        screenFooter ? { gap: bottomCtaRecipe.gap, paddingBottom: screenFooter.bottomPadding >= safeAreaBottom ? 0 : resolveScreenBottomPadding(screenFooter.bottomPadding, safeAreaBottom, false) - screenFooter.bottomPadding } : {
          backgroundColor: colors.bg,
          gap: bottomCtaRecipe.gap,
          minHeight: bottomCtaRecipe.minHeight + safeAreaBottom,
          paddingBottom: resolveScreenBottomPadding(bottomCtaRecipe.paddingBottom, safeAreaBottom, false),
          paddingHorizontal: Math.max(0, bottomCtaRecipe.paddingHorizontal - bodyInset),
          paddingTop: bottomCtaRecipe.paddingTop,
        },
        layoutStyle,
      ]}
    >
      {screenFooter ? null : <ScrollEdgeFade testID="hjm-bottom-cta-fade" visible={contentBelow ?? screenContentBelow ?? true} color={colors.bg} />}
      {topAccessory == null || topAccessory === false ? null : <View style={column}>{topAccessory}</View>}
      {description ? <View style={column}><Text tone="muted" variant="caption">{description}</Text></View> : null}
      <View
        style={{
          ...column,
          direction: environment.direction,
          flexDirection: stackActions ? "column-reverse" : "row",
          gap: actionGroupRecipe.inlineGap,
        }}
      >
        {renderedSecondary !== null ? (
          <View style={{ flex: stackActions ? undefined : 1 }}>
            {renderedSecondary}
          </View>
        ) : null}
        <View style={{ flex: stackActions ? undefined : 1 }}>
          <BottomCTAButton action={primaryAction} fallbackTone="primary" />
        </View>
      </View>
      {bottomAccessory == null || bottomAccessory === false ? null : <View style={{ ...column, alignItems: "center" }}>{bottomAccessory}</View>}
    </View>
  );
}
