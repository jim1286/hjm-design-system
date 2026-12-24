import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { itemSummaryRecipe } from "@hjmds/design-contracts/recipes";
import { validateItemSummary, type ItemSummaryOriginDescriptor } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text } from "./primitives.js";
import { TitleBadge } from "./internal/title-badge.js";
import { useHjmNativeTheme } from "./provider.js";

export type ItemSummaryOrigin = ItemSummaryOriginDescriptor & Readonly<{
  /** Opens the item this one came from. */
  onPress(): void;
  /** The product's Lucide glyph (a fork) at the recipe size, in the muted ink. */
  renderIcon: (props: Readonly<{ size: number; color: string }>) => ReactNode;
}>;

/**
 * ItemSummary (beta): the head of an item page in the repository layout (GitHub Mobile repository head; Utilverse
 * mini-app info page, absorbed 2026-12-07). Artwork beside the owner line over the title, then the one-line description, the
 * origin ("forked from") and a statistic line. The title is the page's one `title` step and its header; the
 * artwork is an avatar-sized tile, not a hero. Each slot is optional except the title and artwork.
 */
export type ItemSummaryProps = Readonly<{
  title: string;
  /** The item's artwork at `size` (itemSummaryRecipe.artworkSize), decorative. */
  renderArtwork: (context: Readonly<{ size: number }>) => ReactNode;
  /** Usually an IdentityLink: who owns or made the item. */
  owner?: ReactNode;
  /** A short state beside the title (a `Badge` "Only me"). */
  badge?: ReactNode;
  description?: string;
  origin?: ItemSummaryOrigin;
  /** Usually `StatisticGroup arrangement="inline" density="compact"`. */
  statistics?: ReactNode;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export function ItemSummary({ title, renderArtwork, owner, badge, description, origin, statistics, layoutStyle }: ItemSummaryProps) {
  validateItemSummary(title, origin);
  const { environment, palette } = useHjmNativeTheme();
  const muted = resolveColorReference(itemSummaryRecipe.description.color, palette);
  const row = { direction: environment.direction, flexDirection: "row", alignItems: "center" } as const;
  return (
    <View style={[{ gap: itemSummaryRecipe.gap }, layoutStyle]}>
      <View style={[row, { gap: itemSummaryRecipe.headGap }]}>
        <View accessible={false} importantForAccessibility="no-hide-descendants">
          {renderArtwork({ size: itemSummaryRecipe.artworkSize })}
        </View>
        <View style={{ flex: 1, gap: itemSummaryRecipe.titleBlockGap, minWidth: 0 }}>
          {owner}
          <View style={[row, { gap: itemSummaryRecipe.titleGap }]}>
            <Text
              accessibilityRole="header"
              emphasis={itemSummaryRecipe.title.emphasis}
              numberOfLines={itemSummaryRecipe.title.lines}
              variant={itemSummaryRecipe.title.textVariant}
              layoutStyle={{ flexShrink: 1 }}
            >
              {title}
            </Text>
            <TitleBadge>{badge}</TitleBadge>
          </View>
        </View>
      </View>
      {description ? <Text color={muted} variant={itemSummaryRecipe.description.textVariant}>{description}</Text> : null}
      {origin ? (
        <Pressable
          accessibilityLabel={origin.accessibilityLabel ?? origin.label}
          accessibilityRole="link"
          // The line is 16 tall; the block slop keeps the 44 target without spacing the head apart.
          hitSlop={{ top: itemSummaryRecipe.origin.hitSlopBlock, bottom: itemSummaryRecipe.origin.hitSlopBlock }}
          onPress={origin.onPress}
          style={({ pressed }) => [row, { alignSelf: "flex-start", gap: itemSummaryRecipe.origin.gap, opacity: pressed ? itemSummaryRecipe.origin.pressedOpacity : 1 }]}
        >
          <View accessible={false} importantForAccessibility="no-hide-descendants">
            {origin.renderIcon({ size: itemSummaryRecipe.origin.iconSize, color: muted })}
          </View>
          <Text accessible={false} color={muted} numberOfLines={1} variant={itemSummaryRecipe.origin.textVariant} layoutStyle={{ flexShrink: 1 }}>
            {origin.label}
          </Text>
        </Pressable>
      ) : null}
      {statistics}
    </View>
  );
}
