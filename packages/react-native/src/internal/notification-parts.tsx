import { Children, isValidElement, useContext, useRef, useState, type ReactNode } from "react";
import { StyleSheet, Text as NativeText, View, type LayoutChangeEvent, type TextStyle } from "react-native";
import { compositeColor } from "@hjmds/design-contracts/colors";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import type { TextVariant } from "@hjmds/design-contracts/foundations";
import { badgeRecipe, listRowRecipe } from "@hjmds/design-contracts/recipes";
import { notificationRowRecipe } from "@hjmds/design-contracts/screen-patterns";
import type { ListRowLeadingIconRenderProps } from "../data-display.js";
import { Text, useHjmTextFace } from "../primitives.js";
import { useHjmNativeTheme } from "../provider.js";
import { GlyphAppearanceProvider, IconInkProvider } from "./glyph-appearance.js";
import { PortraitSizeContext } from "./avatar-slot.js";
import { RaisedSurfaceContext } from "./raised-surface.js";
import { SurfaceFrameContext } from "./surface-frame.js";

/** The kind of a notification as one Lucide glyph on a tone's solid fill; HJM draws the disc and its ring. */
export type NotificationKindBadge = Readonly<{
  render: (props: ListRowLeadingIconRenderProps) => ReactNode;
  /** Badge tones; default `brand`. A like is `danger`, the red LikeButton draws. */
  tone?: keyof typeof badgeRecipe.tones;
}>;
export type NotificationBadgeContent = ReactNode | NotificationKindBadge;

function isKindBadge(badge: NotificationBadgeContent): badge is NotificationKindBadge {
  return typeof badge === "object" && badge !== null && !isValidElement(badge) && "render" in badge;
}

/**
 * The actor's picture with the kind on its bottom-end corner. RN has no mask to cut the ring out of the picture as Web
 * does, so the ring is painted in the row's own ground: the page (or the card/sheet around it), under the unread tint.
 * The slot owns the size, so no product sets it.
 */
export function NotificationPortrait({ children, badge, unread }: Readonly<{ children: ReactNode; badge?: NotificationBadgeContent; unread: boolean }>) {
  const { colors, palette } = useHjmNativeTheme();
  const framed = useContext(SurfaceFrameContext) !== null, raised = useContext(RaisedSurfaceContext);
  const size = notificationRowRecipe.avatarSize;
  const { size: disc, glyph, ringWidth, offset } = notificationRowRecipe.badge;
  const page = framed || raised ? colors.surface : colors.bg;
  const { key, alpha = 1 } = notificationRowRecipe.unreadBackground;
  const ground = unread ? compositeColor(palette.theme[key], alpha, page) : page;
  const outer = disc + ringWidth * 2;
  const kind = isKindBadge(badge) ? badge : undefined;
  const tone = kind ? badgeRecipe.tones[kind.tone ?? "brand"] : undefined;
  const ink = tone ? resolveColorReference(tone.content, palette) : colors.contentBrand;
  return <View style={{ flexShrink: 0, width: size, height: size }}>
    <View style={{ width: size, height: size, overflow: "hidden", borderRadius: size / 2, alignItems: "center", justifyContent: "center" }}><PortraitSizeContext.Provider value={size}>{children}</PortraitSizeContext.Provider></View>
    {badge ? <View testID="hjm-notification-badge" style={{ position: "absolute", bottom: offset - ringWidth, end: offset - ringWidth, width: outer, height: outer, borderRadius: outer / 2, alignItems: "center", justifyContent: "center", backgroundColor: ground }}>
      <View style={{ width: disc, height: disc, borderRadius: disc / 2, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: tone ? resolveColorReference(tone.background, palette) : colors.surface }}>
        {kind ? kind.render({ color: ink, size: glyph, strokeWidth: listRowRecipe.leadingIcon.plate.strokeWidth })
          : <GlyphAppearanceProvider color={ink} size={glyph}><IconInkProvider color={ink}>{badge as ReactNode}</IconInkProvider></GlyphAppearanceProvider>}
      </View>
    </View> : null}
  </View>;
}

/** The words of an inline text node, to notice that the sentence changed. */
function wordsOf(node: ReactNode): string {
  return Children.toArray(node).map(child => typeof child === "string" || typeof child === "number" ? String(child)
    : isValidElement<{ children?: ReactNode }>(child) ? wordsOf(child.props.children) : "").join("");
}

/**
 * The sentence with its time right after it. `lines` cuts the sentence, never the time: when the two do not fit in that
 * many lines the time takes a line of its own. Only the laid-out text can tell, so the run is first allowed one more
 * line, which is the height it ends at, and nothing below it moves when the time drops.
 * `spoken` names the sentence where no row command does.
 */
export function NotificationSentence({ sentence, time, lines, variant = "body", style, spoken }: Readonly<{
  sentence: ReactNode; time: string; lines?: number | undefined; variant?: TextVariant; style?: TextStyle; spoken?: string | undefined;
}>) {
  const { textScaling, colors } = useHjmNativeTheme();
  const run = `${wordsOf(sentence)}\n${time}\n${variant}\n${textScaling.scale}`;
  const [cutRun, setCutRun] = useState<string | null>(null);
  const width = useRef<number | null>(null);
  const timeColor = { subtle: colors.textSub }[notificationRowRecipe.timeTone];
  const name = spoken === undefined ? {} : { accessible: true, accessibilityLabel: spoken };
  // A time broken inside ("3분 / 전") reads as two facts.
  // Both systems also break between a digit and Hangul, and Android inside a Hangul word ("15 / 시간 전", 2027-01-01 QA).
  const shownTime = time.replaceAll(" ", "\u00a0").replace(/(?<=\S)(?=\p{Script=Hangul})|(?<=\p{Script=Hangul})(?=\S)/gu, "\u2060");
  const inline = <Text variant={variant} {...(style ? { style } : {})} {...name}
    {...(lines === undefined ? {} : { numberOfLines: lines + 1, onTextLayout: (event: Readonly<{ nativeEvent: Readonly<{ lines: readonly unknown[] }> }>) => { if (event.nativeEvent.lines.length > lines) setCutRun(run); } })}>
    {sentence}{" "}<NativeText allowFontScaling={textScaling.mode === "native"} style={{ color: timeColor }}>{shownTime}</NativeText>
  </Text>;
  if (lines === undefined) return inline;
  const resize = ({ nativeEvent }: LayoutChangeEvent) => {
    const next = nativeEvent.layout.width;
    if (width.current !== null && width.current !== next) setCutRun(null);
    width.current = next;
  };
  // Fills its row, so its width answers the row and not the words: a width that followed them would reset the measure.
  return <View onLayout={resize} style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }} {...(cutRun === run ? name : {})}>
    {cutRun === run ? <>
      <Text variant={variant} numberOfLines={lines} {...(style ? { style } : {})}>{sentence}</Text>
      <Text variant={variant} style={[style, { color: timeColor }]}>{shownTime}</Text>
    </> : inline}
  </View>;
}

type ActorAction = Readonly<{ onPress(): void; disabled?: boolean }>;

/** A run inside the sentence: weight only, so size and ink stay the sentence's. */
function ActorRun({ children, action }: Readonly<{ children: string; action: ActorAction | undefined }>) {
  const { textScaling } = useHjmNativeTheme();
  const face = useHjmTextFace({ weight: notificationRowRecipe.actorFontWeight });
  return <NativeText allowFontScaling={textScaling.mode === "native"} style={face} suppressHighlighting
    {...(action ? { onPress: (event: { stopPropagation(): void }) => { event.stopPropagation(); if (!action.disabled) action.onPress(); } } : {})}>{children}</NativeText>;
}

/**
 * The sentence with the actor's name as its one strong run. With a profile action the name is a second place to press
 * for it. The row is one control, so the name adds none of its own: the picture beside it already names the same action
 * for assistive technology.
 */
export function actorSentence(sentence: string, actorName: string | undefined, action: ActorAction | undefined): ReactNode {
  const at = actorName ? sentence.indexOf(actorName) : -1;
  if (!actorName || at < 0) return sentence;
  return <>{sentence.slice(0, at)}<ActorRun action={action}>{actorName}</ActorRun>{sentence.slice(at + actorName.length)}</>;
}

/** What assistive technology hears for the unread ground, unless the product's own words already say it. */
export function spokenUnread(unread: boolean, unreadLabel: string | undefined, said: string): string | undefined {
  return unread && unreadLabel !== undefined && !said.includes(unreadLabel) ? unreadLabel : undefined;
}

/**
 * NotificationItem's unread ground. `bleed` is the gutter left beyond the row: past it the ground meets the screen edges.
 * No corner: rounded, three unread rows in a row read as three separate plates (2027-01-01).
 */
export function NotificationGround({ bleed }: Readonly<{ bleed: number }>) {
  const { palette } = useHjmNativeTheme();
  return <View testID="hjm-notification-ground" pointerEvents="none" style={[StyleSheet.absoluteFill, { start: -bleed, end: -bleed,
    backgroundColor: resolveColorReference(notificationRowRecipe.unreadBackground, palette) }]} />;
}
