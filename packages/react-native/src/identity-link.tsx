import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { identityLinkRecipe } from "@hjmds/design-contracts/recipes";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { validateIdentityLink } from "@hjmds/design-contracts/screen-patterns";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

/**
 * IdentityLink (beta): a small avatar and a member's name as ONE profile action, with an optional muted suffix
 * ("· 2 days ago") outside the target. It is the maker/owner line above an item title (a feed card's maker, a repository's
 * owner), absorbed from Utilverse MakerLink on 2026-12-07. One target instead of an Avatar beside a link Button: the
 * Button's inline padding left an uneven gap between picture and name. The portfolio avatar rule (2026-10-25) applies:
 * the picture and the name open that member's profile, so `action` is required.
 */
export type IdentityLinkProps = Readonly<{
  /** The visible name; one line, truncated at the end. */
  name: string;
  /** Opens the member's profile. `label` is the localized action name ("Open Jimin's profile"). */
  action: Readonly<{ label: string; onPress(): void; disabled?: boolean }>;
  /**
   * The product's avatar at `size` (identityLinkRecipe.avatarSize), drawn decorative: the link already names the member.
   * Usually HJM `Avatar` with `decorative` and the product's photo/fallback renderers.
   */
  renderAvatar: (context: Readonly<{ size: number }>) => ReactNode;
  /** Muted trailing context ("2 days ago", "remix"), not part of the target. The separator comes from the recipe. */
  suffix?: string;
  /** Canonical layout-only placement. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;

export function IdentityLink({ name, action, renderAvatar, suffix, layoutStyle }: IdentityLinkProps) {
  validateIdentityLink({ name, accessibilityLabel: action.label, ...(suffix === undefined ? {} : { suffix }) });
  const { environment, palette } = useHjmNativeTheme();
  const disabled = action.disabled === true;
  return (
    <View style={[{ alignItems: "center", direction: environment.direction, flexDirection: "row", flexShrink: 1, gap: identityLinkRecipe.suffixGap }, layoutStyle]}>
      <Pressable
        accessibilityLabel={action.label}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        // The visible chip is avatar-tall (22); the block slop keeps the 44 touch target without spacing the line apart.
        hitSlop={{ top: identityLinkRecipe.hitSlopBlock, bottom: identityLinkRecipe.hitSlopBlock }}
        onPress={(event) => { event.stopPropagation(); if (!disabled) action.onPress(); }}
        style={({ pressed }) => ({
          alignItems: "center",
          flexDirection: "row",
          flexShrink: 1,
          gap: identityLinkRecipe.gap,
          opacity: pressed ? identityLinkRecipe.pressedOpacity : 1,
        })}
      >
        <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {renderAvatar({ size: identityLinkRecipe.avatarSize })}
        </View>
        <Text
          accessible={false}
          emphasis={identityLinkRecipe.name.emphasis}
          numberOfLines={1}
          variant={identityLinkRecipe.name.textVariant}
          layoutStyle={{ flexShrink: 1 }}
        >
          {name}
        </Text>
      </Pressable>
      {suffix === undefined ? null : (
        <Text color={resolveColorReference(identityLinkRecipe.suffix.color, palette)} numberOfLines={1} variant={identityLinkRecipe.suffix.textVariant} layoutStyle={{ flexShrink: 1 }}>
          {`${identityLinkRecipe.suffix.separator} ${suffix}`}
        </Text>
      )}
    </View>
  );
}
