import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Children, isValidElement, useContext, useRef, useState } from "react";
import { Text as NativeText, View } from "react-native";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { badgeRecipe, listRowRecipe } from "@hjmds/design-contracts/recipes";
import { notificationRowRecipe } from "@hjmds/design-contracts/screen-patterns";
import { Text, useHjmTextFace } from "../primitives.js";
import { useHjmNativeTheme } from "../provider.js";
import { GlyphAppearanceProvider, IconInkProvider } from "./glyph-appearance.js";
import { PortraitSizeContext } from "./avatar-slot.js";
import { RaisedSurfaceContext } from "./raised-surface.js";
import { SurfaceFrameContext } from "./surface-frame.js";
function isKindBadge(badge) {
    return typeof badge === "object" && badge !== null && !isValidElement(badge) && "render" in badge;
}
/**
 * The actor's picture with the kind on its bottom-end corner. RN has no mask to cut the ring out of the picture as Web
 * does, so the ring is painted in the row's own ground: the page (or the card/sheet around it).
 * The slot owns the size, so no product sets it. The unread dot stands before the picture, in the row's gutter.
 */
export function NotificationPortrait({ children, badge, unread }) {
    const { colors, palette } = useHjmNativeTheme();
    const framed = useContext(SurfaceFrameContext) !== null, raised = useContext(RaisedSurfaceContext);
    const size = notificationRowRecipe.avatarSize;
    const { size: disc, glyph, ringWidth, offset } = notificationRowRecipe.badge;
    const ground = framed || raised ? colors.surface : colors.bg;
    const outer = disc + ringWidth * 2;
    const kind = isKindBadge(badge) ? badge : undefined;
    const tone = kind ? badgeRecipe.tones[kind.tone ?? "brand"] : undefined;
    const ink = tone ? resolveColorReference(tone.content, palette) : colors.contentBrand;
    return _jsxs(View, { style: { flexShrink: 0, width: size, height: size }, children: [_jsx(View, { style: { width: size, height: size, overflow: "hidden", borderRadius: size / 2, alignItems: "center", justifyContent: "center" }, children: _jsx(PortraitSizeContext.Provider, { value: size, children: children }) }), unread ? _jsx(NotificationDot, { start: -(notificationRowRecipe.unreadDot.gap + notificationRowRecipe.unreadDot.size) }) : null, badge ? _jsx(View, { testID: "hjm-notification-badge", style: { position: "absolute", bottom: offset - ringWidth, end: offset - ringWidth, width: outer, height: outer, borderRadius: outer / 2, alignItems: "center", justifyContent: "center", backgroundColor: ground }, children: _jsx(View, { style: { width: disc, height: disc, borderRadius: disc / 2, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: tone ? resolveColorReference(tone.background, palette) : colors.surface }, children: kind ? kind.render({ color: ink, size: glyph, strokeWidth: listRowRecipe.leadingIcon.plate.strokeWidth })
                        : _jsx(GlyphAppearanceProvider, { color: ink, size: glyph, children: _jsx(IconInkProvider, { color: ink, children: badge }) }) }) }) : null] });
}
/** The words of an inline text node, to notice that the sentence changed. */
function wordsOf(node) {
    return Children.toArray(node).map(child => typeof child === "string" || typeof child === "number" ? String(child)
        : isValidElement(child) ? wordsOf(child.props.children) : "").join("");
}
/**
 * The sentence with its time right after it. `lines` cuts the sentence, never the time: when the two do not fit in that
 * many lines the time takes a line of its own. Only the laid-out text can tell, so the run is first allowed one more
 * line, which is the height it ends at, and nothing below it moves when the time drops.
 * `spoken` names the sentence where no row command does.
 */
export function NotificationSentence({ sentence, time, lines, variant = "body", style, spoken }) {
    const { textScaling, colors } = useHjmNativeTheme();
    const run = `${wordsOf(sentence)}\n${time}\n${variant}\n${textScaling.scale}`;
    const [cutRun, setCutRun] = useState(null);
    const width = useRef(null);
    const timeColor = { subtle: colors.textSub }[notificationRowRecipe.timeTone];
    const name = spoken === undefined ? {} : { accessible: true, accessibilityLabel: spoken };
    // A time broken inside ("3분 / 전") reads as two facts.
    // Both systems also break between a digit and Hangul, and Android inside a Hangul word ("15 / 시간 전", 2027-01-01 QA).
    const shownTime = time.replaceAll(" ", "\u00a0").replace(/(?<=\S)(?=\p{Script=Hangul})|(?<=\p{Script=Hangul})(?=\S)/gu, "\u2060");
    const inline = _jsxs(Text, { variant: variant, ...(style ? { style } : {}), ...name, ...(lines === undefined ? {} : { numberOfLines: lines + 1, onTextLayout: (event) => { if (event.nativeEvent.lines.length > lines)
                setCutRun(run); } }), children: [sentence, " ", _jsx(NativeText, { allowFontScaling: textScaling.mode === "native", style: { color: timeColor }, children: shownTime })] });
    if (lines === undefined)
        return inline;
    const resize = ({ nativeEvent }) => {
        const next = nativeEvent.layout.width;
        if (width.current !== null && width.current !== next)
            setCutRun(null);
        width.current = next;
    };
    // Fills its row, so its width answers the row and not the words: a width that followed them would reset the measure.
    return _jsx(View, { onLayout: resize, style: { flexGrow: 1, flexShrink: 1, minWidth: 0 }, ...(cutRun === run ? name : {}), children: cutRun === run ? _jsxs(_Fragment, { children: [_jsx(Text, { variant: variant, numberOfLines: lines, ...(style ? { style } : {}), children: sentence }), _jsx(Text, { variant: variant, style: [style, { color: timeColor }], children: shownTime })] }) : inline });
}
/** A run inside the sentence: weight only, so size and ink stay the sentence's. */
function ActorRun({ children, action }) {
    const { textScaling } = useHjmNativeTheme();
    const face = useHjmTextFace({ weight: notificationRowRecipe.actorFontWeight });
    return _jsx(NativeText, { allowFontScaling: textScaling.mode === "native", style: face, suppressHighlighting: true, ...(action ? { onPress: (event) => { event.stopPropagation(); if (!action.disabled)
                action.onPress(); } } : {}), children: children });
}
/**
 * The sentence with the actor's name as its one strong run. With a profile action the name is a second place to press
 * for it. The row is one control, so the name adds none of its own: the picture beside it already names the same action
 * for assistive technology.
 */
export function actorSentence(sentence, actorName, action) {
    const at = actorName ? sentence.indexOf(actorName) : -1;
    if (!actorName || at < 0)
        return sentence;
    return _jsxs(_Fragment, { children: [sentence.slice(0, at), _jsx(ActorRun, { action: action, children: actorName }), sentence.slice(at + actorName.length)] });
}
/** What assistive technology hears for the unread dot, unless the product's own words already say it. */
export function spokenUnread(unread, unreadLabel, said) {
    return unread && unreadLabel !== undefined && !said.includes(unreadLabel) ? unreadLabel : undefined;
}
/** The unread mark, centred on its row's height. NotificationPortrait places it; a row without a picture places it itself. */
export function NotificationDot({ start }) {
    const { palette } = useHjmNativeTheme();
    const { size, color } = notificationRowRecipe.unreadDot;
    return _jsx(View, { testID: "hjm-notification-unread", pointerEvents: "none", style: { position: "absolute", start, top: 0, bottom: 0, justifyContent: "center" }, children: _jsx(View, { style: { width: size, height: size, borderRadius: size / 2, backgroundColor: resolveColorReference(color, palette) } }) });
}
//# sourceMappingURL=notification-parts.js.map