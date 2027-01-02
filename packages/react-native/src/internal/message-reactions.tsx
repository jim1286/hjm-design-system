import type { ComponentRef } from "react";
import { createContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { AccessibilityInfo, Keyboard, Pressable, ScrollView, StyleSheet, View, findNodeHandle, useWindowDimensions, type GestureResponderEvent, type ViewStyle } from "react-native";
import { control, glyph, resolveScrim } from "@hjmds/design-contracts/foundations";
import { chatMessageRecipe, holdMenuRecipe, screenPatternRecipe, type ChatReactionSummaryItem } from "@hjmds/design-contracts/screen-patterns";
import { resolveIconButtonPresentation, type MenuItemTone } from "@hjmds/design-contracts/recipes";
import { useHjmNativeSafeAreaInsets, useHjmNativeTheme } from "../provider.js";
import { IconButton } from "../actions.js";
import EllipsisVertical from "lucide-react-native/icons/ellipsis-vertical";
import { OverlayGround, useDeclaredLook } from "./overlay-ground.js";
import { RaisedSurfaceContext } from "./raised-surface.js";
import { ChevronGlyph, LucideGlyph } from "./lucide-glyph.js";
import { FixedGlyph } from "./fixed-glyph.js";
import { WindowModal } from "./overlay-containment.js";
import { MessageHoldContext } from "./slot-contexts.js";
import { steadySize } from "./use-measure-before-paint.js";
import { useOverlayGate } from "./overlay-gate.js";
import { Text } from "../primitives.js";
import { ReactionPicker, type ReactionPickerProps } from "../reaction-picker.js";

/** One row of the hold menu. Products supply copy and icons; HJM owns order, size and tone. */
export type MessageMenuAction = Readonly<{ id: string; label: string; icon?: ReactNode; onPress(): void; disabled?: boolean; /** Shows a reading-end chevron for rows that open a further list (e.g. "Load more"). */ submenu?: boolean;
  /** Same vocabulary as Menu items: `danger` for destructive rows such as delete (default `neutral`). */ tone?: MenuItemTone }>;
/** Lets the owning message open the same hold menu from its reaction summary. */
export type MessageReactionsHandle = Readonly<{ open(): void }>;
type Props = ReactionPickerProps & Readonly<{ closeLabel: string; menuAction?: Readonly<{label:string;onPress():void;disabled?:boolean}>; children: ReactNode; interactiveContent?:boolean; replyAction?: Readonly<{label:string;onPress():void;disabled?:boolean;icon?:ReactNode}>;
  /** Shown above the actions, e.g. the exact send time that a run only shows once. */
  menuTitle?: string;
  menuActions?: readonly MessageMenuAction[];
  /** Always last and in the danger tone, matching the measured reference menu (2026-10-16). */
  reportAction?: Readonly<{label:string;onPress():void;disabled?:boolean;icon?:ReactNode}>;
  /** Side of the pressed content: own messages align the preview and action card to the end. */
  align?: "start" | "end";
  /** Comments are plain text, so their preview gets a surface; chat bubbles already have one. */
  previewSurface?: boolean;
  /** The option two quick taps on the content give; it only adds. */
  doubleTapValue?: string;
  /** The content's photos carry the hold, the double tap and the menu's accessibility action themselves, so no ⋮ button is drawn. */
  mediaHold?: boolean;
  /** Hangs on the content's lower edge without taking height. `null` keeps its place, so the content is not remounted when one comes. */
  attachment?: ReactNode;
  menuRef?: Ref<MessageReactionsHandle> }>;
/** True inside the hold menu's preview, a second copy of the content that is only looked at. */
export const HoldMenuPreviewContext = createContext(false);

/**
 * A press on something that opens, inside content that also takes a double tap: it opens once the double-tap window has
 * passed without a second tap. Taps that go on after the second one open nothing. Without `react` it opens at once.
 */
export function useHeldTap(react: (() => void) | undefined) {
  const waiting = useRef<Readonly<{ timer: ReturnType<typeof setTimeout>; open: (() => void) | undefined }> | null>(null);
  const reacted = useRef(false);
  const drop = () => { if (waiting.current) clearTimeout(waiting.current.timer); waiting.current = null; };
  useEffect(() => drop, []);
  const wait = (open: (() => void) | undefined, ms: number) => {
    drop();
    waiting.current = { open, timer: setTimeout(() => { waiting.current = null; open?.(); }, ms) };
  };
  return {
    /** A finger is down again: until it is known for a tap or a hold, nothing may open under it. */
    press() { if (waiting.current) wait(waiting.current.open, screenPatternRecipe.reactionHoldMs + chatMessageRecipe.doubleTapMs); },
    tap(open: (() => void) | undefined) {
      if (!react) { open?.(); return; }
      const first = waiting.current === null;
      if (first) reacted.current = false;
      else if (!reacted.current) { reacted.current = true; react(); }
      wait(first ? open : undefined, chatMessageRecipe.doubleTapMs);
    },
    /** It became a hold: the tap before it opens nothing. */
    drop,
  };
}

/** Core RN composition: no optional context-menu/Expo dependency enters the screens subpath. */
export function MessageReactions({ children, closeLabel, replyAction, menuAction, menuTitle, menuActions = [], reportAction, interactiveContent=false, align = "start", previewSurface = false, doubleTapValue, mediaHold = false, attachment, menuRef, ...picker }: Props) {
  // Reply leads and report trails; legacy single menuAction keeps its place before report.
  const rows: MessageMenuAction[] = [
    ...(replyAction ? [{ id: "reply", ...replyAction }] : []),
    ...menuActions,
    ...(menuAction ? [{ id: "menu", ...menuAction }] : []),
    ...(reportAction ? [{ id: "report", ...reportAction, tone: "danger" as const }] : []),
  ];
  const { colors, tokens, environment, palette } = useHjmNativeTheme();
  const insets = useHjmNativeSafeAreaInsets();
  const { width: windowWidth, height } = useWindowDimensions();
  /** The pressed content in the window. The horizontal frame is absent only where the host cannot measure. */
  const [anchor, setAnchor] = useState<Readonly<{ y: number; x?: number; width?: number; windowWidth: number; windowHeight: number }>>();
  // The closing fade still draws the menu, where it was.
  const lastAnchor = useRef(anchor);
  if (anchor) lastAnchor.current = anchor;
  const frame = anchor ?? lastAnchor.current;
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const asDeclared = useDeclaredLook();
  const firstAction = useRef<ComponentRef<typeof View>>(null);
  const close = () => setAnchor(undefined);
  const { shown: open, departedRef, capture } = useOverlayGate({ open: anchor !== undefined && !picker.disabled, windowOnly: true, notifyLeave: close });
  // Once the menu is up its preview stands for the pressed content, so the original is not drawn: opening the menu puts
  // the keyboard away, the thread moves down, and the same message showed twice (2026-12-30 Utilverse DM QA).
  const [presented, setPresented] = useState(false);
  useEffect(() => { if (!open) setPresented(false); }, [open]);
  const lifted = open && presented ? { opacity: 0 } : null;
  /** Whether the screen has stayed in front since the menu came up: neither focus nor a row's action belongs over the next one. */
  const stillHere = useRef<() => boolean>(() => true);
  useEffect(() => { if (open) stillHere.current = capture(); }, [capture, open]);
  // iOS must dismiss this modal before the product opens its action sheet.
  const queuedAction = useRef<(() => void) | null>(null);
  const runQueuedAction = () => { const action = queuedAction.current; queuedAction.current = null; if (stillHere.current()) action?.(); };
  useEffect(() => () => { queuedAction.current = null; }, []);
  useEffect(() => { if (picker.disabled) setAnchor(undefined); }, [picker.disabled]);
  /** The product's picker is another modal, so it waits for this one to be gone like the rows' actions do. */
  const queueMore = () => { if (departedRef.current || !picker.more || !("onPress" in picker.more)) return; queuedAction.current = picker.more.onPress; close(); };
  const restore = () => { if (!stillHere.current()) return; const handle = findNodeHandle(trigger.current); if (handle) AccessibilityInfo.setAccessibilityFocus(handle); };
  const focusPicker = () => { const handle = findNodeHandle(firstAction.current); if (handle) AccessibilityInfo.setAccessibilityFocus(handle); };
  // The anchor is the pressed content's top edge, so the preview stays where it was (strip above it,
  // actions below), as in the measured hold menus. A fixed −76 offset lifted action-only comment menus.
  const stripOffset = picker.options.length ? holdMenuRecipe.stripHeight + holdMenuRecipe.gap : 0;
  // Where the actions go: under the bubble while they fit there, else over it (and its strip) while that fits, so the
  // pressed bubble stays where it was, as iOS puts a context menu over a preview near the bottom. Only when neither
  // fits does the whole menu move, and then by its measured height. A guessed reserve (rows × row height + 160, +240
  // with more) lifted a DM's last bubble ~70pt over the bubble above it (2026-12-18 Utilverse QA round 19). Until the
  // first layout the menu sits at the anchor; the fade-in covers the move.
  const [menuHeight, setMenuHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const upper = (insets.top ?? 0) + tokens.spacing.sm;
  const lower = height - (insets.bottom ?? 0) - tokens.spacing.sm;
  // The comment preview's own surface goes around the text, which stays where it was.
  const surfacePadding = previewSurface ? tokens.spacing.sm : 0;
  // A message taller than the screen shows its beginning: at full height it filled the window and its actions lay below
  // the edge with nothing to say so (2026-12-29 Utilverse DM QA). The floor keeps a glimpse of it in a very low window,
  // where the menu scrolls instead.
  const [previewHeight, setPreviewHeight] = useState(0);
  const previewRoom = Math.max(holdMenuRecipe.actionRowHeight, lower - upper - stripOffset - surfacePadding * 2 - (menuHeight > 0 ? menuHeight + holdMenuRecipe.gap : 0));
  // A window of another size (rotation, split view) laid the original out anew, so the old frame says nothing about it:
  // the menu opens from the middle, and by the message's own side.
  const heldY = frame?.windowWidth === windowWidth && frame.windowHeight === height ? frame.y : undefined;
  const at = (heldY ?? height / 2) - surfacePadding - stripOffset;
  const menuAbove = heldY !== undefined && menuHeight > 0 && contentHeight > 0 && at + contentHeight > lower && at - menuHeight - holdMenuRecipe.gap >= upper;
  const top = Math.max(upper, Math.min(menuAbove ? at - menuHeight - holdMenuRecipe.gap : at, lower - contentHeight));
  // Sideways too the preview covers the pressed content: laid out from the menu's own edge it sat over the avatar column,
  // with the original showing beside it (2026-12-23 Utilverse DM). Measured in window coordinates, placed from the reading
  // start, so avatars, own messages, tails and RTL need no cases of their own.
  const heldWidth = frame?.windowWidth === windowWidth ? frame.width : undefined;
  const heldStart = frame?.x === undefined || heldWidth === undefined ? undefined
    : (environment.direction === "rtl" ? windowWidth - frame.x - heldWidth : frame.x);
  // Beside a landscape camera the menu's own edge is the safe area's.
  const rtl = environment.direction === "rtl";
  const startInset = holdMenuRecipe.inset + ((rtl ? insets.right : insets.left) ?? 0), endInset = holdMenuRecipe.inset + ((rtl ? insets.left : insets.right) ?? 0);
  const ownSide = { alignSelf: align === "end" ? "flex-end" as const : "flex-start" as const, marginStart: startInset, marginEnd: endInset };
  // The original's width, not its content's: a bubble that shares its row with a time wraps earlier. One device pixel
  // more is allowed because the measured frame is rounded to pixels and a hair less room would wrap the last word.
  const previewPlace = heldStart === undefined || heldWidth === undefined
    ? { ...ownSide, maxWidth: screenPatternRecipe.messageMaxWidth }
    : { alignSelf: "flex-start" as const, marginStart: Math.max(0, heldStart - surfacePadding), minWidth: heldWidth + surfacePadding * 2, maxWidth: heldWidth + surfacePadding * 2 + StyleSheet.hairlineWidth };
  const menuPlace = heldStart === undefined || heldWidth === undefined
    ? ownSide
    : { alignSelf: "flex-start" as const, marginStart: Math.max(startInset, Math.min(windowWidth - endInset - holdMenuRecipe.actionWidth,
        align === "end" ? heldStart + heldWidth + surfacePadding - holdMenuRecipe.actionWidth : heldStart - surfacePadding)) };
  // Opening the menu puts the keyboard away and the thread follows it down, so a frame measured before that held the
  // preview hundreds of points above the message's own place (2026-12-31 Yajalal chat). The keyboard goes first.
  const awaitingKeyboard = useRef<{ remove(): void } | null>(null);
  useEffect(() => () => awaitingKeyboard.current?.remove(), []);
  const openAt = (fallbackY: number) => {
    const measure = () => {
      const node = trigger.current;
      if (node && typeof node.measureInWindow === "function") node.measureInWindow((x, y, width) => setAnchor({ x, y, width, windowWidth, windowHeight: height }));
      else setAnchor({ y: fallbackY, windowWidth, windowHeight: height });
    };
    awaitingKeyboard.current?.remove();
    awaitingKeyboard.current = null;
    if (!Keyboard.isVisible()) { measure(); return; }
    awaitingKeyboard.current = Keyboard.addListener("keyboardDidHide", () => {
      awaitingKeyboard.current?.remove();
      awaitingKeyboard.current = null;
      // One frame later the thread has taken its new height.
      requestAnimationFrame(measure);
    });
    Keyboard.dismiss();
  };
  // Opened from the summary, the menu still anchors on the pressed bubble so the preview stays in place.
  useImperativeHandle(menuRef, () => ({ open: () => { if (!picker.disabled) openAt(height / 2); } }), [picker.disabled, height, windowWidth]);
  // One object for the life of the message, so opening or measuring the menu does not draw its card again.
  const openLatest = useRef(openAt);
  useEffect(() => { openLatest.current = openAt; });
  const hold = useMemo(() => picker.disabled ? null : { open: (pageY: number) => openLatest.current(pageY) }, [picker.disabled]);
  const lastTap = useRef(0);
  const onTap = (time: number) => {
    const second = time - lastTap.current <= chatMessageRecipe.doubleTapMs;
    lastTap.current = second ? 0 : time;
    if (second && picker.value !== doubleTapValue) picker.onValueChange(doubleTapValue!);
  };
  const menu = menuTitle || rows.length ? <View onLayout={event => { const next = event.nativeEvent.layout.height; setMenuHeight(held => steadySize(held, next)); }} style={{ ...menuPlace, width: holdMenuRecipe.actionWidth, backgroundColor: colors.bg, borderRadius: holdMenuRecipe.actionRadius, paddingVertical: tokens.spacing.xs, overflow: "hidden" }}>
            {menuTitle ? <View style={{ paddingHorizontal: tokens.spacing.md, paddingVertical: tokens.spacing.xs }}><Text variant="caption" tone="muted">{menuTitle}</Text></View> : null}
            {/* Queue the action until the modal is gone: iOS cannot present a product sheet over it. */}
            {rows.map(row => <Pressable key={row.id} accessibilityRole="button" accessibilityLabel={row.label} accessibilityState={{ disabled: row.disabled ?? false }} disabled={row.disabled ?? false}
              onPress={() => { if (departedRef.current) return; queuedAction.current = row.onPress; close(); }}
              style={({ pressed }) => ({ minHeight: holdMenuRecipe.actionRowHeight, flexDirection: "row", alignItems: "center", gap: tokens.spacing.sm, paddingHorizontal: tokens.spacing.md, opacity: row.disabled ? 0.5 : 1, backgroundColor: pressed ? colors.surface : "transparent" })}>
              {row.icon ? <View style={{ width: holdMenuRecipe.iconSize, alignItems: "center" }}>{row.icon}</View> : null}
              <View style={{ flex: 1, minWidth: 0 }}><Text tone={row.tone === "danger" ? "danger" : "body"}>{row.label}</Text></View>
              {row.submenu ? <ChevronGlyph direction="end" size={glyph.sm} color={colors.textMuted} /> : null}
            </Pressable>)}
          </View> : null;
  const target = <>
    {/* No accessibilityLabel: the platform names the target from the bubble text, so the message is
        read. picker.label was the name before and hid the body (2026-10-06 review); it is now the hint. */}
    {/* flexShrink lets a long bubble wrap beside its time instead of pushing the time off screen. */}
    <Pressable ref={trigger} style={attachment === undefined && lifted ? { flexShrink: 1, ...lifted } : { flexShrink: 1 }} accessible={!interactiveContent} disabled={picker.disabled ?? false} accessibilityRole="button" accessibilityHint={picker.label}
      accessibilityState={{ disabled: picker.disabled ?? false }} delayLongPress={screenPatternRecipe.reactionHoldMs}
      onLongPress={event => openAt(event.nativeEvent.pageY)}
      {...(doubleTapValue === undefined ? {} : { onPress: (event: GestureResponderEvent) => onTap(event.nativeEvent.timestamp) })}
      accessibilityActions={[{ name: "activate", label: picker.label }, ...(replyAction && !replyAction.disabled ? [{name:"reply",label:replyAction.label}] : [])]}
      onAccessibilityAction={event => { if(event.nativeEvent.actionName === "reply") { if(replyAction && !replyAction.disabled) replyAction.onPress(); } else if (!picker.disabled) openAt(height / 2); }}><MessageHoldContext.Provider value={hold}>{children}</MessageHoldContext.Provider></Pressable>
  </>;
  return <>
    {/* As wide as the wider of the two, so a long row of reactions on a one-letter message stays inside the screen. */}
    {attachment === undefined ? target : <View style={{ flexShrink: 1, alignItems: align === "end" ? "flex-end" : "flex-start", ...lifted }}>{target}{attachment}</View>}
    {/* An interactive album must keep its own page buttons in the AX tree. A separate menu target
        preserves reaction/reply access instead of merging the whole album into one button. */}
    {/* Match the comment menu's vertical dots (2026-10-25 user decision): the same Lucide EllipsisVertical, independent of font metrics. */}
    {interactiveContent&&!mediaHold?<IconButton label={picker.label} tone="ghost" size="small" disabled={picker.disabled??false} onPress={()=>openAt(height / 2)} accessibilityActions={replyAction&&!replyAction.disabled?[{name:"reply",label:replyAction.label}]:[]} onAccessibilityAction={event=>{if(event.nativeEvent.actionName==="reply"&&replyAction&&!replyAction.disabled)replyAction.onPress();}}><LucideGlyph icon={EllipsisVertical} size={glyph.sm} color={resolveIconButtonPresentation("ghost",palette).content}/></IconButton>:null}
    <WindowModal visible={open} transparent statusBarTranslucent animationType={environment.reducedMotion ? "none" : "fade"}
      onRequestClose={close} onDismiss={() => { restore(); runQueuedAction(); }} onShow={() => { if (open) { setPresented(true); focusPicker(); } }}>
      <OverlayGround><View style={{ flex: 1 }}>
        <Pressable accessible={false} importantForAccessibility="no-hide-descendants" onPress={close} style={{ position: "absolute", inset: 0, backgroundColor: resolveScrim(environment.theme) }} />
        <View pointerEvents="box-none" accessibilityViewIsModal onAccessibilityEscape={close} style={{ position: "absolute", top, left: 0, right: 0, direction: environment.direction, maxHeight: Math.max(0,height-top-(insets.bottom??0)-tokens.spacing.sm) }}>
          {/* A full album can exceed the menu reservation. Scroll its content while keeping Close
              pinned inside the safe area; the device audit found Close clipped below the screen. */}
          <ScrollView style={{flexShrink:1}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* The scroll host covers the gaps beside the preview/actions. Its own backdrop must
              receive those taps; the modal backdrop behind the scroll host cannot receive them. */}
          <Pressable accessible={false} importantForAccessibility="no-hide-descendants" onPress={close} style={{ position: "absolute", inset: 0 }} />
          <View pointerEvents="box-none" style={{gap:holdMenuRecipe.gap}} onLayout={event => { const next = event.nativeEvent.layout.height; setContentHeight(held => steadySize(held, next)); }}>
          {menuAbove ? menu : null}
          {/* Action-only menus (comments, 2026-10-16 reference) pass no options and show no strip. */}
          {picker.options.length ? <View style={{ marginStart: startInset, marginEnd: endInset, backgroundColor: colors.bg, borderRadius: picker.more && !("onPress" in picker.more) ? tokens.radius.lg : tokens.radius.full, minHeight: holdMenuRecipe.stripHeight, justifyContent: "center", paddingHorizontal: tokens.spacing.xs }}>
            <ReactionPicker {...picker} {...(picker.more && "onPress" in picker.more ? { more: { label: picker.more.label, onPress: queueMore } } : {})} layout="strip" onValueChange={value => { if (departedRef.current) return; picker.onValueChange(value); close(); }} />
          </View> : null}
          {/* The pressed bubble itself is the preview, over the original. */}
          <View style={[previewPlace, previewSurface ? { backgroundColor: colors.bg, borderRadius: tokens.radius.lg, padding: surfacePadding } : null]}>
            {/* On a surface of its own the preview stands on the page colour, whatever the thread itself stood on. */}
            <View style={{ maxHeight: previewRoom, ...(previewHeight > previewRoom ? { overflow: "hidden", borderRadius: previewSurface ? 0 : chatMessageRecipe.bubbleRadius } : {}) }}>
              <View testID="hjm-hold-menu-preview" onLayout={event => { const next = event.nativeEvent.layout.height; setPreviewHeight(held => steadySize(held, next)); }}>
                <HoldMenuPreviewContext.Provider value={true}>{asDeclared(previewSurface ? <RaisedSurfaceContext.Provider value={false}>{children}</RaisedSurfaceContext.Provider> : children)}</HoldMenuPreviewContext.Provider>
              </View>
            </View>
          </View>
          {menuAbove ? null : menu}
          </View>
          </ScrollView>
          {/* onAccessibilityTap is iOS-only, so TalkBack could not close through this focus target.
              The standard activate action is delivered on both platforms. */}
          {/* No visible ×: the measured hold menus close on a backdrop tap (2026-10-16). This 1pt target keeps
              the first screen-reader focus and an activate-to-close action on both platforms. */}
          <View ref={firstAction} accessible accessibilityRole="button" accessibilityLabel={closeLabel}
            accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={event => { if (event.nativeEvent.actionName === "activate") close(); }}
            style={{ position: "absolute", top: 0, start: 0, width: 1, height: 1, overflow: "hidden" }} />
        </View>
      </View></OverlayGround>
    </WindowModal>
  </>;
}

/** ChatMessage strips its summary before spreading the rest into the hold menu. */
export function omitReactionSummary<T extends Readonly<{ summary?: unknown }>>({ summary: _summary, ...rest }: T): Omit<T, "summary"> {
  return rest;
}

/**
 * Current reactions as one button beside the time; pressing it opens the hold menu. The pill is the single target and
 * carries the product's label, so per-emoji parts are not separate elements. hitSlop extends the 24pt pill to the 44pt
 * touch target without changing the timeline row height.
 */
export function ReactionSummaryButton({ label, items, selected, disabled, onPress }: Readonly<{ label: string; items: readonly (ChatReactionSummaryItem & Readonly<{ showCount: boolean }>)[]; selected: string | null; disabled: boolean; onPress(): void }>) {
  const { colors, tokens } = useHjmNativeTheme();
  const r = chatMessageRecipe.reactionSummary;
  const mine = items.some(item => item.id === selected);
  const slop = Math.max(0, (control.minTouchTarget - r.minHeight) / 2);
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={{ top: slop, bottom: slop }}
    style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: r.itemGap, minHeight: r.minHeight, paddingHorizontal: r.paddingInline, borderRadius: tokens.radius.full, borderWidth: 1, borderColor: mine ? colors.contentBrand : colors.border, backgroundColor: pressed ? colors.surfaceAlt : colors.surface, opacity: disabled ? 0.5 : 1 })}>
    {items.map(item => <View key={item.id} style={{ flexDirection: "row", alignItems: "center", gap: r.emojiGap }}><Text variant="caption">{item.emoji}</Text>{item.showCount ? <Text variant="caption">{String(item.count)}</Text> : null}</View>)}
  </Pressable>;
}

const attachedOverlap = (overText: boolean) => chatMessageRecipe.attachedReactions[overText ? "textOverlap" : "overlap"];
/** How far the attached reactions reach below the bubble. */
export const attachedReactionsReach = (overText: boolean) => chatMessageRecipe.attachedReactions.height - attachedOverlap(overText);

/**
 * The reactions on the bubble's own lower edge (Instagram, 2026-12-29): up to three different emoji and how many people
 * reacted once there is more than one.
 */
export function AttachedReactions({ label, items, disabled, overText, onPress }: Readonly<{ overText: boolean; label: string; items: readonly ChatReactionSummaryItem[]; disabled: boolean; onPress?(): void }>) {
  const { colors, tokens } = useHjmNativeTheme();
  const r = chatMessageRecipe.attachedReactions;
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const slop = Math.max(0, (control.minTouchTarget - r.height) / 2);
  const content = <>
    {items.slice(0, r.maxEmoji).map(item => <FixedGlyph key={item.id} fontSize={r.emojiSize} lineHeight={r.emojiSize + 4}>{item.emoji}</FixedGlyph>)}
    {total > 1 ? <Text variant="label">{String(total)}</Text> : null}
  </>;
  const pill = (pressed: boolean): ViewStyle => ({
    flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: r.itemGap, height: r.height, paddingHorizontal: r.paddingInline,
    borderRadius: tokens.radius.full, borderWidth: r.borderWidth, borderColor: colors.border, backgroundColor: pressed ? colors.surfaceAccent : colors.bg,
    // The margins cancel its height: the time beside the bubble stays on the bubble's own last line.
    marginStart: r.inset, marginTop: -attachedOverlap(overText), marginBottom: -attachedReactionsReach(overText),
  });
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={{ bottom: slop, left: slop, right: slop }} style={({ pressed }) => pill(pressed)}>{content}</Pressable>
    : <View accessible accessibilityRole="text" accessibilityLabel={label} style={pill(false)}>{content}</View>;
}

/**
 * Read-only counts (`summary.readOnly`, 2026-10-18 Utilverse guests who cannot react): the same place and items as
 * the pill, as plain caption text without the pill surface or press target. One text element carries the product
 * label, so screen readers read the counts once and not as a button.
 */
export function ReactionSummaryText({ label, items }: Readonly<{ label: string; items: readonly (ChatReactionSummaryItem & Readonly<{ showCount: boolean }>)[] }>) {
  const r = chatMessageRecipe.reactionSummary;
  return <View accessible accessibilityRole="text" accessibilityLabel={label} style={{ flexDirection: "row", alignItems: "center", gap: r.itemGap, minHeight: r.minHeight }}>
    {items.map(item => <View key={item.id} style={{ flexDirection: "row", alignItems: "center", gap: r.emojiGap }}><Text variant="caption">{item.emoji}</Text>{item.showCount ? <Text variant="caption" tone="muted">{String(item.count)}</Text> : null}</View>)}
  </View>;
}
