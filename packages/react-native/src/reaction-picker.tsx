import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { spacing, glyph } from "@hjmds/design-contracts/foundations";
import { holdMenuRecipe } from "@hjmds/design-contracts/screen-patterns";
import { chipRecipe } from "@hjmds/design-contracts/recipes";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { FixedGlyph } from "./internal/fixed-glyph.js";
import { nextReaction, validateReactions, resolveReactionOptions, type ReactionMoreOptions, type ReactionOption } from "@hjmds/design-contracts/reactions";
import { Text } from "./primitives.js";
import { Button } from "./actions.js";
import { useHjmNativeTheme } from "./provider.js";
import Plus from "lucide-react-native/icons/plus";
import Minus from "lucide-react-native/icons/minus";
import { LucideGlyph } from "./internal/lucide-glyph.js";
export type ReactionPickerProps = Readonly<{ label: string; options: readonly ReactionOption[]; value: string | null; onValueChange: (value: string | null) => void; disabled?: boolean; layout?: "wrap" | "strip"; /** The rest of the choices behind +: `options` unfold in place; `onPress` opens the product's own picker, whose choice may then be a `value` outside `options`. */ more?: ReactionMoreOptions | ReactionMoreAction }>;
export type ReactionMoreAction = Readonly<{ label: string; onPress(): void }>;
export function ReactionPicker({ label, options, onValueChange, disabled = false, layout = "wrap", more: moreProp, value: valueProp }: ReactionPickerProps) {
  const openMore = moreProp && "onPress" in moreProp ? moreProp : undefined;
  const more = moreProp && !("onPress" in moreProp) ? moreProp : undefined;
  // A reaction picked in the product's own picker is none of these: nothing here is selected, and pressing one replaces it.
  const value = openMore && !options.some(option => option.id === valueProp) ? null : valueProp;
  const [expanded, setExpanded] = useState(false);
  const { colors, palette, tokens, environment } = useHjmNativeTheme();
  const all = resolveReactionOptions(options, more);
  validateReactions(all, value);
  const showingAll = expanded && !!more;
  const visible = showingAll ? all : options;
  const choose = (id: string) => { if (!disabled) { onValueChange(nextReaction(all, value, id)); setExpanded(false); } };
  // One text label lets Button apply Native typography; sibling strings bypass its label wrapper.
  // Strip items are 44pt circles spread across the row (measured hold menus fit 6 reactions + more);
  // pill buttons were ~52pt and pushed the sixth reaction behind a horizontal scroll (2026-10-16 review).
  const stripItem = (option: ReactionOption) => <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={option.label} accessibilityState={{ selected: value === option.id, disabled: disabled || (option.disabled ?? false) }}
    disabled={disabled || (option.disabled ?? false)} onPress={() => choose(option.id)}
    style={({ pressed }) => ({ width: holdMenuRecipe.stripItemSize, height: holdMenuRecipe.stripItemSize, borderRadius: holdMenuRecipe.stripItemSize / 2, alignItems: "center", justifyContent: "center", backgroundColor: value === option.id ? colors.surfaceSelected : pressed ? colors.surface : "transparent" })}>
    {/* Emoji keep the measured ~28pt glyph regardless of the reading text scale. */}
    <FixedGlyph fontSize={holdMenuRecipe.emojiSize} lineHeight={holdMenuRecipe.emojiSize + 6}>{option.emoji}</FixedGlyph>{option.count === undefined ? null : <Text variant="caption">{` ${option.count}`}</Text>}
  </Pressable>;
  // Chip's compact frame, but not its solid chosen plate: an emoji reads badly on it. A chosen reaction stays on the
  // pale tint and is told by a brand line and a brand count.
  const chipItem = (option: ReactionOption) => {
    const selected = value === option.id;
    const off = disabled || (option.disabled ?? false);
    const { idle } = chipRecipe.states;
    return <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={option.label} accessibilityState={{ selected, disabled: off }}
      disabled={off} hitSlop={chipRecipe.sizes.small.hitSlop} onPress={() => choose(option.id)}
      style={({ pressed }) => ({ minHeight: chipRecipe.sizes.small.height, paddingHorizontal: chipRecipe.sizes.small.paddingHorizontal, borderRadius: tokens.radius[chipRecipe.radius], borderWidth: chipRecipe.borderWidth,
        borderColor: selected ? colors.contentBrand : resolveColorReference(idle.border, palette), backgroundColor: resolveColorReference(idle.background, palette),
        alignItems: "center", justifyContent: "center", opacity: off ? chipRecipe.states.disabledOpacity : pressed ? chipRecipe.states.pressedOpacity : 1 })}>
      <Text variant="body" style={{ color: selected ? colors.contentBrand : resolveColorReference(idle.content, palette), fontWeight: selected ? chipRecipe.label.selectedFontWeight : chipRecipe.label.fontWeight }}>{`${option.emoji}${option.count === undefined ? "" : ` ${option.count}`}`}</Text>
    </Pressable>;
  };
  const strip = layout === "strip" && !showingAll;
  const content = strip ? <View accessibilityLabel={label} style={{ flexDirection: "row", flexGrow: 1, justifyContent: "space-between", gap: spacing.xxs }}>{visible.map(stripItem)}</View> : <View accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: showingAll || layout === "wrap" ? "wrap" : "nowrap", gap: spacing.xs }}>{visible.map(option => layout === "wrap" ? chipItem(option) : <Button key={option.id} tone="ghost" shape="pill" selected={value === option.id} disabled={disabled || (option.disabled ?? false)} accessibilityLabel={option.label} onPress={() => choose(option.id)}><Text variant="title">{option.emoji}{option.count === undefined ? "" : ` ${option.count}`}</Text></Button>)}</View>;
  const choices = showingAll ? <ScrollView style={{maxHeight:240}} keyboardShouldPersistTaps="handled">{content}</ScrollView> : strip ? <ScrollView horizontal style={{flexShrink:1,flexGrow:1}} contentContainerStyle={{flexGrow:1}} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">{content}</ScrollView> : content;
  return <View style={{direction:environment.direction,flexDirection:showingAll ? "column" : "row",alignItems:showingAll ? "flex-start" : "center"}}>{choices}<View style={{flexShrink:0}}>{openMore ? <Pressable accessibilityRole="button" accessibilityLabel={openMore.label} accessibilityState={{disabled}} disabled={disabled} onPress={openMore.onPress} style={({pressed}) => ({width:holdMenuRecipe.stripItemSize,height:holdMenuRecipe.stripItemSize,borderRadius:holdMenuRecipe.stripItemSize / 2,alignItems:"center",justifyContent:"center",backgroundColor:pressed ? colors.surface : "transparent"})}><LucideGlyph icon={Plus} size={glyph.md} color={colors.text} /></Pressable> : more ? (strip
    ? <Pressable accessibilityRole="button" accessibilityLabel={more.label} accessibilityState={{expanded:false,disabled}} disabled={disabled} onPress={() => setExpanded(true)} style={({pressed}) => ({width:holdMenuRecipe.stripItemSize,height:holdMenuRecipe.stripItemSize,borderRadius:holdMenuRecipe.stripItemSize / 2,alignItems:"center",justifyContent:"center",backgroundColor:pressed ? colors.surface : "transparent"})}><LucideGlyph icon={Plus} size={glyph.md} color={colors.text} /></Pressable>
    : layout === "wrap"
      ? <Pressable accessibilityRole="button" accessibilityLabel={more.label} accessibilityState={{expanded:showingAll,disabled}} disabled={disabled} hitSlop={chipRecipe.sizes.small.hitSlop} onPress={() => setExpanded(current => !current)}
        style={({pressed}) => ({minHeight:chipRecipe.sizes.small.height,paddingHorizontal:chipRecipe.sizes.small.paddingHorizontal,borderRadius:tokens.radius[chipRecipe.radius],borderWidth:chipRecipe.borderWidth,borderColor:resolveColorReference(chipRecipe.states.idle.border, palette),backgroundColor:resolveColorReference(chipRecipe.states.idle.background, palette),alignItems:"center",justifyContent:"center",opacity:disabled ? chipRecipe.states.disabledOpacity : pressed ? chipRecipe.states.pressedOpacity : 1})}><LucideGlyph icon={showingAll ? Minus : Plus} size={glyph.xs} color={colors.text} /></Pressable>
      : <Button tone="ghost" shape="pill" accessibilityLabel={more.label} accessibilityState={{expanded:showingAll}} disabled={disabled} onPress={() => setExpanded(current => !current)}><LucideGlyph icon={showingAll ? Minus : Plus} size={glyph.sm} color={colors.text} /></Button>) : null}</View></View>;
}
