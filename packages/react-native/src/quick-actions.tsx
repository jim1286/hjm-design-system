import { useContext, type ReactNode } from "react";
import { stroke } from "@hjmds/design-contracts/foundations";
import { Pressable, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { cardEdge, quickActionsRecipe } from "@hjmds/design-contracts/recipes";
import { validateQuickActions, type QuickActionDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type QuickActionIconRenderProps = Readonly<{ size: number; strokeWidth: number; color: string }>;

export type QuickAction = QuickActionDescriptor & Readonly<{
  onPress(): void;
  /**
   * The product's Lucide glyph at the recipe size and stroke. `color` is the neutral ink; a product may give an action
   * its role colour (a like in the brand accent) or a filled glyph for `selected`, since selection is told by the glyph.
   */
  renderIcon: (props: QuickActionIconRenderProps) => ReactNode;
}>;

/**
 * QuickActions (beta): two to four peer actions of an item page as equal tiles, glyph over word (GitHub Mobile
 * Star · Fork · Watch; Utilverse mini-app info page like · remix · add to home · share, absorbed 2026-12-07). A tile that is
 * busy (`loading`) is announced busy and ignores presses; HJM draws no spinner because the tile keeps its glyph.
 */
export type QuickActionsProps = Readonly<{
  /** Toolbar name for assistive tech ("Mini-app actions"). */
  label: string;
  actions: readonly QuickAction[];
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export function QuickActions({ label, actions, layoutStyle }: QuickActionsProps) {
  validateQuickActions(actions, label);
  const { colors, environment, palette, tokens } = useHjmNativeTheme();
  const raised = useContext(RaisedSurfaceContext);
  const { tile, icon } = quickActionsRecipe;
  const background = resolveColorReference(tile.background, palette);
  // A tile of its ground's colour (a sheet's `surface`, or a canvas equal to it) is set off by a hairline
  // (quickActionsRecipe.tile.edge, cardEdge).
  const edge = cardEdge(background, raised ? colors.surface : colors.bg, resolveColorReference(tile.edge, palette));
  const borderStyle = edge ? { borderColor: edge, borderWidth: stroke.subtle } : {};
  const iconColor = resolveColorReference(icon.color, palette);
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="toolbar"
      style={[{ direction: environment.direction, flexDirection: "row", gap: quickActionsRecipe.gap }, layoutStyle]}
    >
      {actions.map((action) => {
        const busy = action.loading === true;
        const disabled = action.disabled === true;
        return (
          <View key={action.id} style={{ flex: 1, minWidth: 0 }}>
            <Pressable
              accessibilityLabel={action.accessibilityLabel ?? action.label}
              accessibilityRole="button"
              accessibilityState={{ busy, disabled, ...(action.selected === undefined ? {} : { selected: action.selected }) }}
              disabled={disabled || busy}
              onPress={action.onPress}
              style={({ pressed }) => ({
                alignItems: "center",
                backgroundColor: background,
                ...borderStyle,
                borderCurve: "continuous",
                borderRadius: tokens.radius[tile.radius],
                gap: tile.gap,
                justifyContent: "center",
                minHeight: tile.minHeight,
                opacity: disabled ? tile.disabledOpacity : pressed ? tile.pressedOpacity : 1,
                paddingHorizontal: tile.paddingInline,
                paddingVertical: tile.paddingBlock,
              })}
            >
              <View accessible={false} importantForAccessibility="no-hide-descendants">
                {action.renderIcon({ size: icon.size, strokeWidth: icon.strokeWidth, color: iconColor })}
              </View>
              <Text
                accessible={false}
                align="center"
                emphasis={quickActionsRecipe.label.emphasis}
                numberOfLines={quickActionsRecipe.label.lines}
                variant={quickActionsRecipe.label.textVariant}
              >
                {action.label}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
