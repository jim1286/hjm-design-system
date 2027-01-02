import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { notificationRowRecipe, screenPatternRecipe } from "@hjmds/design-contracts/screen-patterns";
import { AvatarMaxSizeContext, AvatarSlotContext, PortraitSizeContext } from "./internal/avatar-slot.js";
import { IdentityAction } from "./internal/identity-action.js";
import { ChosenMark } from "./internal/chosen-mark.js";
import { FilledSlotContext } from "./internal/filled-slot.js";
import { resolveNativeCardLift } from "./internal/card-lift.js";
import { PressableSurface, resolvePressTarget } from "./internal/pressable-surface.js";
import { ListItemLeadingContext, ListItemMotionContext, MessageHoldContext } from "./internal/slot-contexts.js";
import { FrameContentContext, noFrameEdges, resolveFrameContent, resolveFrameEdges, RowFrameEdgesContext, SurfaceFrameContext } from "./internal/surface-frame.js";
import { DisclosureMark, DisclosurePanel } from "./internal/disclosure.js";
import { HeldPictureContext } from "./internal/held-picture.js";
import { steadySize, useContainerWidth, useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
import { resolveCurrentLabelStyle, resolveCurrentRowStyle } from "./internal/selection-treatment.js";
import { resolveDensityDefault } from "@hjmds/design-contracts/components/design-system-provider";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { resolveAvatarInitials, resolveAvatarTint } from "@hjmds/design-contracts/avatar-fallback";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { GlyphAppearanceProvider, IconInkProvider } from "./internal/glyph-appearance.js";
import { control, fontWeight, glyph, overlayMotion, opacity as opacityScale, radius, spacing, stroke } from "@hjmds/design-contracts/foundations";
import { resolveDescriptionListColumnCount, resolveDescriptionListDescriptor, } from "@hjmds/design-contracts/components/description-list";
import { resolveStatisticDescriptor, validateStatisticGroup, validateStatisticGroupDensity, } from "@hjmds/design-contracts/components/statistic";
import { resolveTagDescriptor, resolveTagPresentation, tagRecipe, } from "@hjmds/design-contracts/components/tag";
import { NotificationDot, NotificationSentence } from "./internal/notification-parts.js";
import { cardRecipe, resolveCardRadius } from "@hjmds/design-contracts/components/card";
import { imageRecipe, nativeResizeModes, resolveImageAspectRatio, resolveImageDescriptor, resolveImageFallbackAccessibilityLabel, } from "@hjmds/design-contracts/components/image";
import { resolveTimelineDescriptor, timelineDefaults, timelineRecipe, validateTimelineSelection, } from "@hjmds/design-contracts/components/timeline";
import { surfaceGeometry } from "@hjmds/design-contracts/recipes/base";
import { avatarRecipe, resolveAvatarInitialsTextVariant, resolveAvatarSize, skeletonRecipe, validateAvatarPresentation } from "@hjmds/design-contracts/recipes";
import { accordionRecipe, counterBadgeRecipe, badgeRecipe, cardEdge, listRecipe, formatCounterBadgeCount, iconRecipe, listRowRecipe, statisticRecipe, resolveBadgeCategoryColor, resolveStatusSurface, validateListRowTrailingAccessory, validateListRowCompletion, resolveListRowTextSteps, resolveListRowTitleFloor, dividerRecipe, validateDividerLineStyle, } from "@hjmds/design-contracts/recipes";
import { Children, isValidElement, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { Animated, Image as NativeImage, Pressable, StyleSheet, View, } from "react-native";
import { useControllableState } from "./internal/state.js";
import { useSkeletonOpacity } from "./internal/skeleton-pulse.js";
import { useRegionViewport } from "./internal/overlay-region-context.js";
import { minimumTargetStyle } from "./internal/styles.js";
import { webDisclosureProps, webOnly } from "./internal/web-a11y.js";
import TrendingUp from "lucide-react-native/icons/trending-up";
import TrendingDown from "lucide-react-native/icons/trending-down";
import Equal from "lucide-react-native/icons/equal";
import Quote from "lucide-react-native/icons/quote";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { useGroundFill } from "./internal/surface-fill.js";
import { Surface, Text, } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
export function Badge({ label, tone: toneProp, categoryColor, size = badgeRecipe.defaults.size, variant = badgeRecipe.defaults.variant, leading, trailing, accessibilityLabel, layoutStyle, ...props }) {
    assertNoRemovedStyleProps("Badge", props, ["style", "labelStyle"]);
    if (categoryColor !== undefined && toneProp !== undefined)
        throw new TypeError("Badge takes either tone or categoryColor, not both");
    const tone = toneProp ?? badgeRecipe.defaults.tone;
    const theme = useHjmNativeTheme();
    const presentation = badgeRecipe.tones[tone];
    const metrics = badgeRecipe.sizes[size];
    const variantPresentation = badgeRecipe.variants[variant];
    const outlined = !variantPresentation.usesToneBackground;
    const category = categoryColor === undefined ? null : resolveBadgeCategoryColor(categoryColor, {
        theme: theme.environment.theme,
        variant,
        palette: theme.palette.theme,
    });
    const soft = variant === "soft";
    // null: `strong` stays the solid plate in `soft` too (badgeRecipe.soft).
    const softSurface = soft ? badgeRecipe.soft.surfaces[tone] : null;
    const contentColor = category?.content ?? resolveColorReference(softSurface !== null
        ? (tone === "neutral" ? badgeRecipe.soft.neutralInk : presentation.outlineContent)
        : outlined ? presentation.outlineContent : presentation.content, theme.palette);
    const iconContext = { color: contentColor, size: metrics.iconSize, strokeWidth: badgeRecipe.iconStrokeWidth };
    const borderReference = variant === "outline" ? presentation.border ?? variantPresentation.borderFallback : null;
    const borderColor = category
        ? category.border ?? "transparent"
        : borderReference === null ? "transparent" : resolveColorReference(borderReference, theme.palette);
    const hasBorder = category ? category.border !== null : borderReference !== null;
    return (_jsxs(View, { ...props, accessibilityLabel: accessibilityLabel ?? String(label), accessible: true, style: [
            {
                alignSelf: "flex-start",
                alignItems: "center",
                backgroundColor: outlined
                    ? "transparent"
                    : category?.background ?? (softSurface !== null
                        ? resolveStatusSurface(softSurface, theme.environment.theme, theme.palette)
                        : resolveColorReference(presentation.background, theme.palette)),
                borderColor,
                borderRadius: theme.tokens.radius[badgeRecipe.radius],
                borderWidth: hasBorder ? badgeRecipe.borderWidth : 0,
                direction: theme.environment.direction,
                flexDirection: "row",
                gap: metrics.gap,
                justifyContent: "center",
                minHeight: metrics.minHeight,
                paddingHorizontal: metrics.paddingHorizontal,
            },
            layoutStyle,
        ], children: [leading === undefined ? null : (_jsx(GlyphAppearanceProvider, { color: contentColor, size: metrics.iconSize, children: _jsx(IconInkProvider, { color: contentColor, children: _jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", children: typeof leading === "function" ? leading(iconContext) : leading }) }) })), _jsx(Text, { accessible: false, align: "center", emphasis: "strong", 
                // Shrink beside a leading/trailing glyph so a long label wraps inside the pill (badge.md: labels wrap). At its
                // natural width the label plus the glyph overran the pill and its parent (2026-10-23 flex audit).
                style: [
                    {
                        fontWeight: soft ? badgeRecipe.soft.fontWeight : badgeRecipe.fontWeight,
                        color: contentColor,
                        flexShrink: 1,
                    },
                ], variant: metrics.textVariant, children: label }), trailing === undefined ? null : (_jsx(GlyphAppearanceProvider, { color: contentColor, size: metrics.iconSize, children: _jsx(IconInkProvider, { color: contentColor, children: _jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", children: typeof trailing === "function" ? trailing(iconContext) : trailing }) }) }))] }));
}
export function Tag({ children, tone, variant, accessibilityLabel, layoutStyle, ...props }) {
    assertNoRemovedStyleProps("Tag", props, ["style", "labelStyle"]);
    const theme = useHjmNativeTheme();
    const resolvedLabel = children;
    if (resolvedLabel === undefined) {
        throw new TypeError("Tag requires children");
    }
    const descriptor = resolveTagDescriptor({
        label: resolvedLabel,
        ...(tone === undefined ? {} : { tone }),
        ...(variant === undefined ? {} : { variant }),
    });
    const presentation = resolveTagPresentation(descriptor.tone, theme.palette, descriptor.variant, theme.environment.theme);
    const outlined = descriptor.variant === "outline";
    // Strong shares the outline capsule geometry; only the border and text strength differ.
    const capsule = outlined || descriptor.variant === "strong";
    return (_jsx(View, { ...props, accessibilityLabel: accessibilityLabel ?? descriptor.label, accessible: true, style: [
            {
                alignItems: "center",
                alignSelf: "flex-start",
                backgroundColor: presentation.background,
                borderColor: presentation.border ?? "transparent",
                borderRadius: theme.tokens.radius[capsule ? tagRecipe.outline.radius : tagRecipe.radius],
                borderWidth: tagRecipe.borderWidth,
                direction: theme.environment.direction,
                flexDirection: "row",
                gap: tagRecipe.size.gap,
                minHeight: capsule ? tagRecipe.outline.minHeight : tagRecipe.size.minHeight,
                paddingHorizontal: capsule ? tagRecipe.outline.paddingHorizontal : tagRecipe.size.paddingHorizontal,
                paddingVertical: capsule ? tagRecipe.outline.paddingVertical : 0,
            },
            layoutStyle,
        ], children: _jsx(Text, { align: "center", emphasis: capsule ? "regular" : "medium", style: [{ color: presentation.content }], variant: tagRecipe.size.textVariant, children: descriptor.label }) }));
}
export function Card({ children, title, description, titleLines, textSize = cardRecipe.defaults.textSize, leading, leadingAction, media, backgroundMedia, backgroundInteraction, mediaBadges, badges, badgesAlign = cardRecipe.defaults.badgesAlign, badgesPlacement = cardRecipe.defaults.badgesPlacement, mediaAction, actions, headerActions, selected = cardRecipe.defaults.selected, onActivate, disabled = false, pressMotion, accessibilityLabel, accessibilityHint, tone = cardRecipe.defaults.tone, bordered: borderedProp, padding = cardRecipe.defaults.padding, layoutStyle, radius: radiusProp, ...props }) {
    const surfaceTone = selected ? cardRecipe.selectedTone : tone;
    const { environment, tokens, colors } = useHjmNativeTheme();
    const cornerRadius = radiusProp === undefined ? resolveCardRadius(tokens.radius) : tokens.radius[radiusProp];
    if (onActivate && !accessibilityLabel?.trim()) {
        throw new TypeError("Interactive Card requires accessibilityLabel");
    }
    if (mediaAction && (onActivate || !media || !mediaAction.label.trim()))
        throw new TypeError("Card mediaAction requires passive media, a label, and no whole-card onActivate");
    if (backgroundMedia && (media || mediaAction || onActivate))
        throw new TypeError("Card backgroundMedia is decorative and cannot combine with media, mediaAction or onActivate");
    if ((backgroundInteraction !== undefined || mediaBadges !== undefined) && !backgroundMedia)
        throw new TypeError("Card backgroundInteraction/mediaBadges require backgroundMedia");
    const [headerActionSize, setHeaderActionSize] = useState({ width: 0, height: 0 });
    const [headerBodyTop, setHeaderBodyTop] = useState(0);
    const [headerRow, setHeaderRow] = useState(null);
    const bodyPadding = surfaceGeometry.paddings[padding];
    const [leadingActionSize, setLeadingActionSize] = useState({ width: 0, height: 0 });
    // The commands sit outside the header row, which reserves their measured size. Both are measured before the first
    // paint; from onLayout alone a long title was first drawn under the commands and then wrapped again.
    const headerActionRef = useRef(null);
    const leadingActionRef = useRef(null);
    const headerBodyRef = useRef(null);
    const headerRowRef = useRef(null);
    const commandsLaidOut = useRef(false);
    // The commands are centred on the row by these sizes, so each is held steady.
    const steadyBox = (current, width, height) => {
        const next = { width: steadySize(current.width, width), height: steadySize(current.height, height) };
        return current.width === next.width && current.height === next.height ? current : next;
    };
    const measureHeaderAction = (width, height) => setHeaderActionSize(current => steadyBox(current, width, height));
    const measureLeadingAction = (width, height) => setLeadingActionSize(current => steadyBox(current, width, height));
    const measureHeaderRow = (top, measured) => setHeaderRow(current => {
        const height = steadySize(current?.height ?? null, measured);
        return current?.top === top && current.height === height ? current : { top, height };
    });
    const commandsPending = () => !commandsLaidOut.current && Boolean(headerActions || leadingAction);
    useMeasureBeforePaint(headerActionRef, commandsPending, ({ width, height }) => measureHeaderAction(width, height));
    useMeasureBeforePaint(leadingActionRef, commandsPending, ({ width, height }) => measureLeadingAction(width, height));
    useMeasureBeforePaint(headerBodyRef, commandsPending, ({ y }) => setHeaderBodyTop(y));
    useMeasureBeforePaint(headerRowRef, commandsPending, ({ y, height }) => measureHeaderRow(y, height));
    const hasHeader = leading !== undefined || title !== undefined || description !== undefined || headerActions !== undefined;
    // Whole-card open plus separate commands (2026-10-18 unairplane journey card: open + delete); see `onActivate`.
    const split = onActivate !== undefined && Boolean(actions || headerActions || leadingAction);
    const activate = () => { if (!disabled)
        onActivate?.(); };
    const hold = useMessageHold();
    const activationA11y = {
        accessibilityRole: "button",
        accessibilityLabel,
        accessibilityHint,
        accessibilityState: { selected, disabled },
    };
    const feedbackOpacity = (pressed) => disabled ? cardRecipe.interaction.disabledOpacity : pressed ? cardRecipe.interaction.pressedOpacity : 1;
    const fillsSlot = useContext(FilledSlotContext);
    // The activation host owns placement; its inner frame/body fill a stretched collection slot.
    const frame = (_jsx(Surface, { ...props, ...(selected ? { bordered: true } : borderedProp === undefined ? {} : { bordered: borderedProp }), padding: "none", ...(radiusProp === undefined ? {} : { radius: radiusProp }), ...(onActivate ? {} : { accessibilityLabel, accessibilityHint }), ...(onActivate && !split ? { layoutStyle: { flexGrow: 1 } } : layoutStyle === undefined ? {} : { layoutStyle }), tone: surfaceTone, children: _jsxs(View, { pointerEvents: backgroundMedia ? "box-none" : "auto", style: {
                overflow: "hidden",
                flexGrow: 1,
                borderRadius: cornerRadius,
                ...(backgroundMedia ? { flex: 1, justifyContent: "flex-end" } : {}),
            }, children: [badges !== undefined && badgesPlacement === "corner" ? _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: cardRecipe.cornerBadge.inset, right: cardRecipe.cornerBadge.inset, transform: [{ rotate: `${cardRecipe.cornerBadge.rotation}deg` }], zIndex: 1 }, children: badges }) : null, backgroundMedia ? _jsxs(View, { pointerEvents: "none", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: StyleSheet.absoluteFill, children: [backgroundMedia, _jsx(View, { style: [StyleSheet.absoluteFill, { backgroundColor: cardRecipe.backgroundMedia.scrim }] })] }) : null, backgroundInteraction === undefined ? null : _jsx(View, { pointerEvents: "box-none", style: StyleSheet.absoluteFill, children: backgroundInteraction }), mediaBadges === undefined ? null : _jsx(View, { pointerEvents: "box-none", style: { position: "absolute", top: cardRecipe.mediaAction.inset, end: cardRecipe.mediaAction.inset, flexDirection: "row", flexWrap: "wrap", gap: cardRecipe.body.gap, zIndex: 1 }, children: mediaBadges }), _jsxs(CardActivationRegion, { split: split, activation: activationA11y, disabled: disabled, onPress: activate, feedbackOpacity: feedbackOpacity, children: [media === undefined ? null : mediaAction ? _jsxs(Pressable, { accessibilityRole: "button", accessibilityLabel: mediaAction.label, accessibilityState: { disabled }, disabled: disabled, onPress: () => { if (!disabled)
                                mediaAction.onActivate(); }, style: ({ pressed }) => [minimumTargetStyle, { opacity: feedbackOpacity(pressed) }], children: [media, mediaAction.icon ? _jsx(View, { pointerEvents: "none", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { position: "absolute", end: cardRecipe.mediaAction.inset, bottom: cardRecipe.mediaAction.inset, width: cardRecipe.mediaAction.diameter, height: cardRecipe.mediaAction.diameter, alignItems: "center", justifyContent: "center", borderRadius: tokens.radius.full, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border }, children: mediaAction.icon({ color: colors.text, size: cardRecipe.mediaAction.iconSize }) }) : null] }) : _jsx(View, { children: media }), _jsxs(View, { ref: headerBodyRef, onLayout: ({ nativeEvent: { layout } }) => setHeaderBodyTop(layout.y), style: { gap: cardRecipe.body.gap, padding: bodyPadding, flexGrow: backgroundMedia ? 0 : 1 }, children: [badges === undefined || badgesPlacement !== "body" ? null : _jsx(View, { style: { flexDirection: "row", flexWrap: "wrap", justifyContent: badgesAlign === "center" ? "center" : "flex-start", gap: cardRecipe.body.gap }, children: badges }), hasHeader ? (_jsxs(View, { ref: headerRowRef, onLayout: ({ nativeEvent: { layout } }) => measureHeaderRow(layout.y, layout.height), style: {
                                        alignItems: cardRecipe.header.alignItems,
                                        direction: environment.direction,
                                        flexDirection: "row",
                                        gap: cardRecipe.header.gap,
                                        ...(headerActionSize.width > 0 ? { marginEnd: headerActionSize.width + cardRecipe.header.gap, minHeight: headerActionSize.height } : {}),
                                    }, children: [leading === undefined ? null : (_jsx(View, { style: { flexShrink: 0, ...(leadingAction ? { width: leadingActionSize.width, height: leadingActionSize.height } : {}) }, children: leadingAction ? null : leading })), _jsxs(View, { style: { flex: 1, gap: cardRecipe.body.gap, minWidth: 0 }, children: [title === undefined ? null : (_jsx(Text, { accessibilityRole: "header", emphasis: cardRecipe.title.emphasis, tone: "primary", ...(backgroundMedia ? { color: cardRecipe.backgroundMedia.foreground } : {}), variant: cardRecipe.textSizes[textSize].title, ...(titleLines === undefined ? {} : { numberOfLines: titleLines }), children: title })), description === undefined ? null : (_jsx(Text, { emphasis: "regular", tone: "muted", ...(backgroundMedia ? { color: cardRecipe.backgroundMedia.foreground } : {}), variant: cardRecipe.textSizes[textSize].description, children: description }))] })] })) : null, children === undefined ? null : _jsx(SurfaceFrameContext.Provider, { value: bodyPadding, children: _jsx(FrameContentContext.Provider, { value: resolveFrameContent(children, bodyPadding, !hasHeader && (badges === undefined || badgesPlacement !== "body")), children: _jsx(View, { style: { flexGrow: 1 }, children: children }) }) })] })] }), leadingAction && leading !== undefined ? _jsx(View, { ref: leadingActionRef, onLayout: ({ nativeEvent: { layout } }) => { commandsLaidOut.current = true; measureLeadingAction(layout.width, layout.height); }, style: { position: "absolute", top: headerBodyTop + (headerRow?.top ?? bodyPadding) + Math.max(0, ((headerRow?.height ?? leadingActionSize.height) - leadingActionSize.height) / 2), start: bodyPadding, zIndex: 1 }, children: _jsx(IdentityAction, { action: leadingAction, children: leading }) }) : null, headerActions === undefined ? null : _jsx(View, { ref: headerActionRef, onLayout: ({ nativeEvent: { layout } }) => { commandsLaidOut.current = true; measureHeaderAction(layout.width, layout.height); }, 
                    // Commands stay outside the accessible card target; measured row height also centers wrapped copy.
                    style: { position: "absolute", top: headerBodyTop + (headerRow?.top ?? bodyPadding) + Math.max(0, ((headerRow?.height ?? headerActionSize.height) - headerActionSize.height) / 2), end: bodyPadding, flexDirection: "row", alignItems: cardRecipe.header.alignItems, gap: cardRecipe.body.gap, zIndex: 1 }, children: headerActions }), actions === undefined ? null : (_jsx(View, { style: {
                        direction: environment.direction,
                        flexDirection: "row",
                        flexWrap: "wrap",
                        gap: cardRecipe.actions.gap,
                        paddingBottom: padding === "none" ? cardRecipe.actions.paddingBottom : bodyPadding,
                        paddingHorizontal: padding === "none" ? cardRecipe.actions.paddingHorizontal : bodyPadding,
                    }, children: actions }))] }) }));
    if (!onActivate || split)
        return frame;
    // Keep Surface's material/clip inside one native action host. App-owned wrappers
    // previously had to reinvent disabled/selected naming and press feedback.
    return _jsx(PressableSurface, { ...activationA11y, press: resolvePressTarget(pressMotion, "surface"), scrollAware: true, disabled: disabled, onPress: activate, ...hold, layoutStyle: layoutStyle, style: ({ pressed }) => [minimumTargetStyle, { opacity: feedbackOpacity(pressed) }, fillsSlot ? { flexGrow: 1 } : null], children: frame });
}
/** Inside a message with a menu, holding a card that opens something brings up that menu, like holding the bubble. */
function useMessageHold() {
    const message = useContext(MessageHoldContext);
    return message ? { delayLongPress: screenPatternRecipe.reactionHoldMs, onLongPress: event => message.open(event.nativeEvent.pageY) } : {};
}
/** Media and body as the card's own target when actions sit beside it; otherwise a transparent passthrough. */
function CardActivationRegion({ split, activation, disabled, onPress, feedbackOpacity, children }) {
    const hold = useMessageHold();
    if (!split)
        return _jsx(_Fragment, { children: children });
    // Part of a card: shrinking it alone would pull it off the card's edge and away from the actions beside it.
    return _jsx(PressableSurface, { press: "none", scrollAware: true, ...activation, disabled: disabled, onPress: onPress, ...hold, style: ({ pressed }) => [minimumTargetStyle, { flexGrow: 1, opacity: feedbackOpacity(pressed) }], children: children });
}
/** The quotation and caption stay one visual unit; nested disclosures remain independently accessible. */
export function QuoteCard({ children, attribution, renderMark, ...props }) {
    const { colors } = useHjmNativeTheme();
    return _jsx(Card, { ...props, leading: _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: renderMark?.({ color: colors.contentBrand, size: cardRecipe.quotation.markSize }) ?? _jsx(LucideGlyph, { icon: Quote, size: cardRecipe.quotation.markSize, color: colors.contentBrand }) }), children: _jsxs(View, { style: { gap: cardRecipe.quotation.gap }, children: [children, attribution === undefined ? null : _jsx(Text, { variant: "caption", tone: "muted", children: attribution })] }) });
}
function ListRowLeadingIconMark({ icon, danger }) {
    const { palette } = useHjmNativeTheme();
    const recipe = listRowRecipe.leadingIcon;
    if (icon.presentation === "glyph") {
        const color = icon.color ?? resolveColorReference(danger ? recipe.glyph.dangerContent : recipe.glyph.defaultContent, palette);
        return _jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", children: icon.render({ color, size: recipe.glyph.size, strokeWidth: recipe.glyph.strokeWidth }) });
    }
    const plate = recipe.plate;
    return (_jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", style: {
            alignItems: "center",
            backgroundColor: icon.color ?? resolveColorReference(plate.neutralBackground, palette),
            borderCurve: "continuous",
            borderRadius: plate.size * plate.radiusShare,
            height: plate.size,
            justifyContent: "center",
            width: plate.size,
        }, testID: "hjm-list-row-leading-icon", children: icon.render({
            color: icon.color === undefined ? resolveColorReference(plate.neutralContent, palette) : plate.content,
            size: plate.glyphSize,
            strokeWidth: plate.strokeWidth,
        }) }));
}
/** The whole value: whether the row has one, and its spoken name. */
const wholeRowValue = (value) => typeof value === "string" ? value : value?.map((part) => part.text).join("");
export function ListRow({ title, tone = listRowRecipe.defaults.tone, description: descriptionValue, descriptionTone, trailingTextTone, titleLines, descriptionLines, leading: leadingProp, leadingIcon, leadingAction, trailing, trailingAccessory = listRowRecipe.defaults.trailingAccessory, titleMetadata, trailingAction, trailingText: trailingValue, metadataLabel, trailingLabel, onPress, accessibilityLabel, accessibilityHint, disabled = false, density: suppliedDensity, textSize = listRowRecipe.defaults.textSize, loading = false, loadingLabel, loadingLeading, selected: selectedProp, completed, leadingShape = "square", leadingSize = leadingShape === "circle" ? "large" : "default", layoutStyle, leadingStyle, contentStyle, titleRowStyle, trailingStyle, trailingActionStyle, containerProps, accessibilityState, ...forwarded }) {
    assertNoRemovedStyleProps("ListRow", forwarded, ["titleStyle", "descriptionStyle"]);
    const { hjmSentence, hjmSpokenUnread, hjmSpokenMeta, hjmUnread, hjmPortrait, ...props } = forwarded;
    const theme = useHjmNativeTheme();
    if (leadingIcon && leadingProp)
        throw new TypeError("ListRow takes either leading or leadingIcon, not both");
    const leading = leadingIcon ? _jsx(ListRowLeadingIconMark, { icon: leadingIcon, danger: tone === "danger" }) : leadingProp;
    // A bare glyph passed as `leading` takes the same ink and edge as a `leadingIcon` glyph (useGlyphAppearance). The
    // provider sits outside the leading frame so the frame stays the visual's direct parent.
    const leadingInk = resolveColorReference(tone === "danger" ? listRowRecipe.leadingIcon.glyph.dangerContent : listRowRecipe.leadingIcon.glyph.defaultContent, theme.palette);
    const density = suppliedDensity ?? resolveDensityDefault(theme.environment.density, { comfortable: listRowRecipe.defaults.density, compact: "compact" });
    const description = wholeRowValue(descriptionValue);
    const trailingText = wholeRowValue(trailingValue);
    // Tell the enclosing List item whether this row has a leading frame, so the indented separator after it starts at
    // this row's text column (listRecipe.separators). Runs before the loading early return to keep hook order.
    const reportLeading = useContext(ListItemLeadingContext);
    const hasLeading = Boolean(leading);
    const [leadingWidth, setLeadingWidth] = useState(listRowRecipe.leadingSize);
    const measureLeading = (event) => {
        if (!reportLeading)
            return;
        const width = event.nativeEvent.layout.width;
        if (Number.isFinite(width) && width >= 0)
            setLeadingWidth(current => current === width ? current : width);
        leadingMeasured.current = true;
    };
    // Before the first paint, so the separator beside a leading wider than the default does not move after it (2026-12-23).
    const leadingRef = useRef(null), leadingMeasured = useRef(false);
    useMeasureBeforePaint(leadingRef, () => reportLeading !== null && !leadingMeasured.current, ({ width }) => {
        leadingMeasured.current = true;
        setLeadingWidth(width);
    });
    useLayoutEffect(() => {
        if (!reportLeading)
            return undefined;
        // Ranking rows may compose rank + portrait in a wider public leading slot (2026-10-19).
        reportLeading(hasLeading ? leadingWidth + listRowRecipe.gap : 0);
        return () => reportLeading(0);
    }, [reportLeading, hasLeading, leadingWidth]);
    // Skeleton's pulse, so loading rows and Skeleton blocks on one screen read as one state. Called before the loading
    // return to keep hook order; a row that is not loading runs no animation.
    const loadingOpacity = useSkeletonOpacity(loading);
    const metrics = listRowRecipe.density[density];
    // The first and last row of a list in a card overlap their own padding with the card's: the two added up to a gap
    // nearly three times the sides' (2026-12-23 iOS captures). The row keeps its height and target.
    const frameEdges = useContext(RowFrameEdgesContext), inFrame = useContext(SurfaceFrameContext) !== null;
    const frameOverlap = {
        ...(inFrame && frameEdges.top > 0 ? { marginTop: -Math.min(frameEdges.top, metrics.paddingVertical) } : {}),
        ...(inFrame && frameEdges.bottom > 0 ? { marginBottom: -Math.min(frameEdges.bottom, metrics.paddingVertical) } : {}),
    };
    const textSteps = resolveListRowTextSteps(textSize);
    const textVariants = {
        title: listRowRecipe.textSizes[textSteps.title].title,
        description: listRowRecipe.textSizes[textSteps.description].description,
        trailing: listRowRecipe.textSizes[textSteps.trailing].trailing,
    };
    validateListRowTrailingAccessory(trailingAccessory);
    validateListRowCompletion(selectedProp, completed);
    const accessory = trailingAccessory === "none" ? null : listRowRecipe.accessories[trailingAccessory];
    const separateActions = Boolean(trailingAction || leadingAction);
    const interactive = onPress !== undefined;
    const selected = selectedProp ?? listRowRecipe.defaults.selected;
    // A row that states `selected` belongs to a selectable set: it keeps the check's box while unselected so choosing it
    // never moves trailing content or rewraps the title (listRowRecipe.selectionMark).
    const selectionMark = selectedProp === undefined ? null : listRowRecipe.selectionMark;
    const resolvedMetadata = titleMetadata;
    const resolvedTrailingLabel = trailingLabel ?? trailingText;
    // A pressable row announces only this composed name, so the NotificationItem state has to be in it (found 2026-10-23).
    const composedLabel = accessibilityLabel ?? [
        title,
        hjmSpokenUnread,
        metadataLabel,
        description,
        hjmSpokenMeta,
        resolvedTrailingLabel,
    ].filter(Boolean).join(", ");
    const visualState = {
        direction: theme.environment.direction,
        minHeight: description ? metrics.twoLineMinHeight : metrics.oneLineMinHeight,
        opacity: disabled ? listRowRecipe.states.disabledOpacity : 1,
    };
    // `leadingSize` was declared by the recipe but unbound, so consumers rebuilt
    // the avatar box themselves. The frame belongs here; `leadingStyle` keeps
    // only composition keys.
    // Inline placement (listRowRecipe.surfaceBleed, 2026-10-17 user decision): the row content sits on the container's
    // content edge and the pressable surface (pressed fill, hit area) bleeds outward by `paddingHorizontal` through the
    // same negative margin. The row has no border: the 1pt transparent one existed only for the selected box, which the
    // trailing check replaced (listRowRecipe.selectionMark, 2026-12-08), so the full recipe padding is the inset again.
    const leadingRadius = listRowRecipe.leadingShapes[leadingShape];
    // Also the profile command's box, so the text starts where an indented separator does (40 + gap); its hitSlop keeps 44.
    const leadingFrameSize = hjmPortrait ? notificationRowRecipe.avatarSize : leadingSize === "large" ? avatarRecipe.sizes.large : listRowRecipe.leadingSize;
    const leadingFrameStyle = {
        alignItems: "center",
        height: leadingFrameSize,
        justifyContent: "center",
        overflow: hjmPortrait ? "visible" : "hidden",
        width: leadingFrameSize,
        ...(leadingRadius === null ? {} : { borderRadius: theme.tokens.radius[leadingRadius] }),
    };
    if (loading) {
        // Search and other collections share ListRow geometry instead of approximating it with
        // loose Skeletons. Never mount placeholder actions or forward touch handlers while loading.
        // Same placeholder fill as Skeleton so a loading screen mixing both reads as one state (2026-10-17).
        const placeholder = { backgroundColor: resolveColorReference(skeletonRecipe.background, theme.palette), borderRadius: theme.tokens.radius.sm };
        // Text slots as Skeleton `text` draws them: a text-height bar centred in the line the words will take (line height ×
        // text scale). A bar the full line tall read as a heavier, darker block than the Skeleton lines beside it, and the
        // row did not pulse at all (2026-12-12 Utilverse 랭킹: rows darker than the podium covers above them).
        const line = (variant, width) => (_jsx(View, { style: { height: theme.tokens.typography[variant].lineHeight * theme.textScaling.scale, justifyContent: "center" }, children: _jsx(View, { style: [placeholder, { width, height: skeletonRecipe.shapes.text.defaultHeight }] }) }));
        return _jsxs(Animated.View, { testID: props.testID, onLayout: props.onLayout, accessible: Boolean(loadingLabel), accessibilityRole: "progressbar", accessibilityLabel: loadingLabel, accessibilityState: { busy: true }, importantForAccessibility: loadingLabel ? "yes" : "no-hide-descendants", style: [{ alignItems: "center", flexDirection: "row", direction: theme.environment.direction,
                    gap: listRowRecipe.gap, minHeight: visualState.minHeight, marginHorizontal: -metrics.paddingHorizontal,
                    paddingHorizontal: metrics.paddingHorizontal, paddingVertical: metrics.paddingVertical, opacity: loadingOpacity, ...frameOverlap }, layoutStyle], children: [leading ? loadingLeading != null
                    ? _jsx(View, { ref: leadingRef, onLayout: measureLeading, style: [leadingFrameStyle, { borderRadius: 0, overflow: "visible" }, leadingStyle], children: loadingLeading })
                    : _jsx(View, { ref: leadingRef, onLayout: measureLeading, style: [placeholder, leadingFrameStyle, leadingStyle] }) : null, _jsxs(View, { style: { flex: 1, minWidth: 0, gap: spacing.xxs }, children: [line(textVariants.title, `${listRowRecipe.loading.titleWidthPercent}%`), description ? line(textVariants.description, `${listRowRecipe.loading.descriptionWidthPercent}%`) : null] }), trailing || trailingText ? line(textVariants.trailing, listRowRecipe.loading.trailingWidth) : null, selectionMark ? _jsx(ChosenMark, { markTestID: "hjm-list-row-selection", selected: false, followsTrailing: Boolean(trailing || trailingText), rowGap: listRowRecipe.gap }) : null, accessory ? _jsx(View, { testID: "hjm-list-row-accessory", style: { width: glyph[accessory.glyph], height: glyph[accessory.glyph],
                        ...(trailing || trailingText || selectionMark ? { marginStart: accessory.gap - listRowRecipe.gap } : {}) } }) : null] });
    }
    const titleFloor = trailingText ? resolveListRowTitleFloor(title) * theme.tokens.typography[textVariants.title].fontSize * theme.textScaling.scale : 0;
    const titleText = {
        color: resolveColorReference(completed ? listRowRecipe.completed.titleColor : listRowRecipe.tones[tone].titleColor, theme.palette),
        flexShrink: 1,
        fontWeight: listRowRecipe.title.fontWeight,
        ...(completed ? { textDecorationLine: listRowRecipe.completed.titleDecoration } : {}),
    };
    const rowContent = (_jsxs(_Fragment, { children: [leading && !leadingAction ? (_jsx(GlyphAppearanceProvider, { color: leadingInk, size: listRowRecipe.leadingIcon.glyph.size, children: _jsx(View, { ref: leadingRef, onLayout: measureLeading, accessible: interactive ? false : undefined, importantForAccessibility: interactive ? "no-hide-descendants" : "auto", style: [leadingFrameStyle, leadingStyle], children: _jsx(AvatarMaxSizeContext.Provider, { value: leadingFrameSize, children: leading }) }) })) : null, _jsxs(View, { style: [{ flex: 1, gap: spacing.xxs, minWidth: titleFloor }, contentStyle], children: [_jsxs(View, { style: [
                            {
                                alignItems: "center",
                                direction: theme.environment.direction,
                                flexDirection: "row",
                                // A limited title shrinks beside its metadata; wrapping would move the badge to a line of its own.
                                flexWrap: titleLines === undefined ? "wrap" : "nowrap",
                                gap: spacing.xxs,
                            },
                            titleRowStyle,
                        ], children: [hjmSentence ? _jsx(NotificationSentence, { sentence: hjmSentence.content, time: hjmSentence.time, lines: titleLines, variant: textVariants.title, style: { ...titleText, fontWeight: fontWeight.regular }, spoken: interactive ? undefined : [title, hjmSpokenUnread, hjmSpokenMeta].filter(Boolean).join(", ") }) : (_jsx(Text, { style: titleText, variant: textVariants.title, ...(titleLines === undefined ? {} : { numberOfLines: titleLines }), children: title })), resolvedMetadata === undefined ? null : (_jsx(View, { accessible: interactive ? false : undefined, importantForAccessibility: interactive ? "no-hide-descendants" : "auto", children: resolvedMetadata }))] }), description ? (_jsx(Text, { style: [
                            { color: resolveColorReference(descriptionTone ? listRowRecipe.valueTones[descriptionTone] : listRowRecipe.description.color, theme.palette) },
                        ], variant: textVariants.description, ...(descriptionLines === undefined ? {} : { numberOfLines: descriptionLines }), children: typeof descriptionValue === "string" ? descriptionValue : descriptionValue?.map((part, index) => part.tone === undefined ? part.text : (_jsx(Text, { variant: textVariants.description, style: { color: resolveColorReference(listRowRecipe.valueTones[part.tone], theme.palette) }, children: part.text }, index))) })) : null] }), trailingText || trailing ? (_jsx(View, { accessible: interactive ? false : undefined, importantForAccessibility: interactive ? "no-hide-descendants" : "auto", 
                // A value wraps once the title is down to its floor; a control keeps its size.
                style: [{ flexShrink: trailingText ? 1 : 0 }, trailingStyle], children: trailingText ? (_jsx(Text, { numeric: "tabular", 
                    // `right` is the end in both directions: React Native mirrors left and right by the layout direction.
                    style: { textAlign: "right", fontWeight: listRowRecipe.trailing.fontWeight, color: resolveColorReference(trailingTextTone ? listRowRecipe.valueTones[trailingTextTone] : listRowRecipe.trailing.textColor, theme.palette) }, variant: textVariants.trailing, children: typeof trailingValue === "string" ? trailingValue : trailingValue?.map((part, index) => part.tone === undefined ? part.text : (_jsx(Text, { numeric: "tabular", variant: textVariants.trailing, style: { fontWeight: listRowRecipe.trailing.fontWeight, color: resolveColorReference(listRowRecipe.valueTones[part.tone], theme.palette) }, children: part.text }, index))) })) : trailing })) : null, selectionMark ? (_jsx(ChosenMark, { markTestID: "hjm-list-row-selection", selected: selected, followsTrailing: Boolean(trailing || trailingText), rowGap: listRowRecipe.gap })) : null, accessory ? (_jsx(View, { testID: "hjm-list-row-accessory", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", 
                // A preceding trailing value or check pulls the chevron to the tighter accessory gap (iOS detail → chevron).
                style: { flexShrink: 0, ...(trailing || trailingText || selectionMark ? { marginStart: accessory.gap - listRowRecipe.gap } : {}) }, children: _jsx(ChevronGlyph, { direction: "end", size: glyph[accessory.glyph], color: resolveColorReference(accessory.color, theme.palette), strokeWidth: iconRecipe.weights[accessory.weight] }) })) : null] }));
    // With a picture the dot is the portrait's (internal/notification-parts.tsx); without one it stands in the row's own padding.
    const unreadDot = hjmUnread && !hjmPortrait ? _jsx(NotificationDot, { start: metrics.paddingHorizontal - notificationRowRecipe.unreadDot.gap - notificationRowRecipe.unreadDot.size }) : null;
    const rowStyle = [
        minimumTargetStyle,
        {
            alignItems: "center",
            direction: visualState.direction,
            flex: separateActions ? 1 : undefined,
            flexDirection: "row",
            gap: listRowRecipe.gap,
            minHeight: visualState.minHeight,
            opacity: separateActions ? 1 : visualState.opacity,
            // With trailingAction the outer frame owns the bleed; the command keeps the start padding.
            ...(separateActions
                ? { paddingStart: leadingAction ? 0 : metrics.paddingHorizontal, ...(trailingAction ? {} : { paddingEnd: metrics.paddingHorizontal }), paddingVertical: metrics.paddingVertical }
                : { marginHorizontal: -metrics.paddingHorizontal, paddingHorizontal: metrics.paddingHorizontal,
                    paddingVertical: metrics.paddingVertical, ...frameOverlap }),
        },
        separateActions ? undefined : layoutStyle,
    ];
    const main = interactive ? (
    // A row never changes size, only its fill: neighbours share an edge, so a shrinking row would open gaps.
    _jsx(PressableSurface, { ...props, press: "none", scrollAware: true, accessibilityHint: accessibilityHint, accessibilityLabel: composedLabel, accessibilityRole: "button", accessibilityState: {
            ...accessibilityState,
            disabled,
            ...(selectedProp === undefined ? {} : { selected: selectedProp }),
            ...(completed === undefined ? {} : { checked: completed }),
        }, disabled: disabled, onPress: onPress, style: rowStyle, children: ({ pressed }) => _jsxs(_Fragment, { children: [separateActions ? null : unreadDot, pressed ? _jsx(View, { testID: "hjm-list-row-pressed", pointerEvents: "none", style: {
                        position: "absolute", top: 0, bottom: 0,
                        start: separateActions && leadingAction ? 0 : listRowRecipe.states.pressedInset,
                        end: separateActions && trailingAction ? 0 : listRowRecipe.states.pressedInset,
                        borderRadius: theme.tokens.radius[listRowRecipe.states.pressedRadius],
                        backgroundColor: resolveColorReference(listRowRecipe.states.pressedBackground, theme.palette),
                    } }) : null, rowContent] }) })) : (_jsxs(View, { ...props, accessibilityHint: accessibilityHint, accessibilityLabel: accessibilityLabel, accessible: accessibilityLabel === undefined ? undefined : true, style: rowStyle, children: [separateActions ? null : unreadDot, rowContent] }));
    if (!separateActions)
        return main;
    return (_jsxs(View, { ...containerProps, style: [
            {
                alignItems: "center",
                direction: visualState.direction,
                flexDirection: "row",
                // Command and action sit listRowRecipe.gap apart, as Web's frame.
                gap: listRowRecipe.gap,
                marginHorizontal: -metrics.paddingHorizontal,
                minHeight: visualState.minHeight,
                opacity: visualState.opacity,
                ...frameOverlap,
            },
            layoutStyle,
        ], children: [unreadDot, leadingAction && leading ? _jsx(GlyphAppearanceProvider, { color: leadingInk, size: listRowRecipe.leadingIcon.glyph.size, children: _jsx(View, { style: { paddingStart: metrics.paddingHorizontal, flexShrink: 0 }, children: _jsx(View, { ref: leadingRef, onLayout: measureLeading, children: _jsx(IdentityAction, { action: leadingAction, visibleSize: leadingFrameSize, children: _jsx(AvatarMaxSizeContext.Provider, { value: leadingFrameSize, children: leading }) }) }) }) }) : null, main, trailingAction ? _jsx(View, { style: [
                    // The action box ends on the content edge, so an `edge="end"` IconButton puts its glyph on that line.
                    { flexShrink: 0, paddingEnd: metrics.paddingHorizontal },
                    trailingActionStyle,
                ], children: trailingAction }) : null] }));
}
export function Avatar({ imageFit = "cover", action, source, renderImage, name, initials, tintSeed, renderFallback, size: sizeProp = avatarRecipe.defaults.size, shape = avatarRecipe.defaults.shape, frame = avatarRecipe.defaults.frame, accessory, accessoryPlacement = avatarRecipe.defaults.accessoryPlacement, decorative = false, accessibilityLabel, layoutStyle, }) {
    const slot = useContext(AvatarSlotContext);
    const portrait = useContext(PortraitSizeContext);
    const maxSize = useContext(AvatarMaxSizeContext);
    const size = slot ?? portrait ?? Math.min(resolveAvatarSize(sizeProp), maxSize ?? Number.POSITIVE_INFINITY);
    validateAvatarPresentation({ shape, frame, accessoryPlacement });
    const { palette, tokens, environment } = useHjmNativeTheme();
    const initialsVariant = resolveAvatarInitialsTextVariant(size);
    const sourceKey = source === undefined ? "none" : resolveImageSourceKey(source);
    const [failedSource, setFailedSource] = useState(null);
    // URI equality alone cannot reject an old A callback after A→B→A. A source
    // generation token preserves product cache/display hosts without stale failures.
    const sourceGeneration = useMemo(() => ({ key: sourceKey }), [sourceKey]);
    const currentGeneration = useRef(sourceGeneration);
    currentGeneration.current = sourceGeneration;
    const failImage = () => {
        if (currentGeneration.current === sourceGeneration)
            setFailedSource(sourceKey);
    };
    // A replacement photo must retry even when the previous URI failed. Key by
    // content rather than object identity, since hosts commonly inline { uri }.
    const failed = failedSource === sourceKey;
    useEffect(() => setFailedSource(null), [sourceKey]);
    // The default host reports its load, so the fallback fills the frame until then and leaves before artwork with
    // transparent areas could show it. A product host (renderImage) already receives the fallback and decides itself.
    const [loadedGeneration, setLoadedGeneration] = useState(null);
    const loadImage = () => {
        if (currentGeneration.current === sourceGeneration)
            setLoadedGeneration(sourceGeneration);
    };
    // Without a name or initials (decorative, or a member who has not set one) only the frame shows, or the product fallback.
    const fallback = !name?.trim() && !initials?.trim() ? null : resolveAvatarInitials(name ?? "", initials);
    const tint = fallback === null || renderFallback ? null : resolveAvatarTint(environment.theme, tintSeed ?? name ?? initials ?? "");
    // A photo covers the plate once it has loaded; artwork with transparent areas keeps the plain frame.
    const tinted = tint !== null && frame !== "none" && slot === null && (source === undefined || failed);
    const mediaAccessibility = decorative
        ? { accessible: false }
        : { accessible: true, accessibilityLabel, accessibilityRole: "image" };
    const frameRecipe = avatarRecipe.frames[slot === null ? frame : "none"];
    const imageSize = imageFit === "contain" ? (size - frameRecipe.borderWidth * 2) * avatarRecipe.containedImageRatio : size;
    // Rounded follows the nearest design profile like Asset; circle keeps its geometry.
    const cornerRadius = shape === "rounded" ? tokens.radius.md : radius.full;
    const fallbackNode = renderFallback?.({ size, decorative: true }) ?? (fallback === null ? null
        : _jsx(Text, { align: "center", style: { color: tinted ? tint.content : resolveColorReference(avatarRecipe.content, palette) }, variant: initialsVariant, emphasis: avatarRecipe.initialsWeight, children: fallback }));
    // Outward overhang, as Asset/IconTile; `0 -` keeps a zero offset positive.
    const offset = 0 - avatarRecipe.accessory.offset;
    const avatarNode = (_jsxs(View, { ...mediaAccessibility, style: [{ height: size, position: "relative", width: size }, action ? undefined : layoutStyle], children: [_jsx(View, { style: {
                    alignItems: "center",
                    backgroundColor: tinted ? tint.background : frameRecipe.background ? resolveColorReference(frameRecipe.background, palette) : "transparent",
                    borderColor: tinted ? "transparent" : frameRecipe.border ? resolveColorReference(frameRecipe.border, palette) : "transparent",
                    borderWidth: frameRecipe.borderWidth,
                    borderRadius: cornerRadius,
                    height: size,
                    justifyContent: "center",
                    overflow: "hidden",
                    width: size,
                }, children: source !== undefined && !failed ? (renderImage ? (_jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { height: imageSize, width: imageSize }, children: renderImage({ source, size: imageSize, onError: failImage, fallback: fallbackNode }) })) : (_jsxs(_Fragment, { children: [loadedGeneration === sourceGeneration || fallbackNode === null ? null : (_jsx(View, { testID: "hjm-avatar-loading", accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: [StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }], children: fallbackNode })), _jsx(NativeImage, { accessible: false, onError: failImage, onLoad: loadImage, source: source, resizeMode: imageFit, style: [{ height: imageSize, width: imageSize }] })] }))) : (_jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", children: fallbackNode })) }), accessory ? (_jsx(View, { style: [{ position: "absolute", end: offset }, accessoryPlacement === "top-end" ? { top: offset } : { bottom: offset }], children: accessory })) : null] }));
    return action ? _jsx(IdentityAction, { action: action, visibleSize: size, ...(layoutStyle ? { layoutStyle } : {}), children: avatarNode }) : avatarNode;
}
export function Divider({ orientation = "horizontal", inset = 0, lineStyle = dividerRecipe.defaults.lineStyle, layoutStyle }) {
    if (!Number.isFinite(inset) || inset < 0)
        throw new RangeError("Divider inset must be non-negative");
    validateDividerLineStyle(lineStyle);
    const { colors } = useHjmNativeTheme();
    const horizontal = orientation === "horizontal";
    const thickness = dividerRecipe.thickness;
    // RN `borderStyle: "dashed"` on a single side renders solid on iOS (Diairy 2026-09-19 simulator), so the dashed
    // line is drawn as recipe-sized segments across the measured length — no optional SVG peer in this entry.
    const [length, setLength] = useState(0);
    const dashed = lineStyle === "dashed" ? dividerRecipe.lineStyles.dashed : null;
    // Before the first paint: from onLayout alone the dashes came in late (2026-12-23).
    const lineRef = useRef(null);
    useMeasureBeforePaint(lineRef, dashed !== null && length === 0, ({ width, height }) => setLength(horizontal ? width : height));
    const segments = dashed && length > 0 ? Math.ceil(length / (dashed.dash + dashed.gap)) : 0;
    return (_jsx(View, { ref: lineRef, accessible: false, ...(dashed ? { onLayout: (event) => {
                const next = horizontal ? event.nativeEvent.layout.width : event.nativeEvent.layout.height;
                setLength(current => current === next ? current : next);
            } } : {}), style: [
            horizontal
                ? { backgroundColor: dashed ? undefined : colors.border, height: thickness, marginHorizontal: inset, width: "auto" }
                : { alignSelf: "stretch", backgroundColor: dashed ? undefined : colors.border, marginVertical: inset, width: thickness },
            dashed ? { flexDirection: horizontal ? "row" : "column", gap: dashed.gap, overflow: "hidden" } : null,
            layoutStyle,
        ], children: Array.from({ length: segments }, (_, index) => _jsx(View, { style: horizontal
                ? { width: dashed.dash, height: thickness, backgroundColor: colors.border }
                : { height: dashed.dash, width: thickness, backgroundColor: colors.border } }, index)) }));
}
/** Draws nothing while `items` is empty. */
export function Accordion(props) {
    return props.items.length === 0 ? null : _jsx(FilledAccordion, { ...props });
}
// UI control labels keep the ui font even when their metric variant is body; content still uses reading.
function FilledAccordion({ label, items, expandedValues, defaultExpandedValues = [], onExpandedValuesChange, multiple = accordionRecipe.defaults.allowsMultipleExpanded, density = accordionRecipe.defaults.density, renderIndicator, layoutStyle, }) {
    const itemValues = new Set(items.map((item) => item.value));
    if (itemValues.size !== items.length)
        throw new TypeError("Accordion values must be unique");
    const theme = useHjmNativeTheme();
    const metrics = accordionRecipe.density[density];
    const indicatorColor = resolveColorReference(accordionRecipe.indicator.color, theme.palette);
    const [storedExpanded, setExpanded] = useControllableState({
        ...(expandedValues === undefined ? {} : { value: expandedValues }),
        defaultValue: defaultExpandedValues,
        ...(onExpandedValuesChange === undefined ? {} : { onChange: onExpandedValuesChange }),
    });
    const committed = useRef(false);
    const expanded = expandedValues === undefined && committed.current ? storedExpanded.filter(value => itemValues.has(value)) : storedExpanded;
    if (expanded.some(value => !itemValues.has(value)))
        throw new RangeError("Accordion expanded values must match items");
    if (!multiple && expanded.length > 1)
        throw new RangeError("Accordion only accepts one expanded value unless multiple is true");
    useLayoutEffect(() => {
        committed.current = true;
        // Retire expansion with the deleted item instead of reopening it when its key returns.
        if (expanded.length !== storedExpanded.length)
            setExpanded(expanded);
    }, [expanded, storedExpanded, setExpanded]);
    return (_jsx(View, { accessibilityLabel: label, accessibilityRole: "list", style: [layoutStyle], children: items.map((item) => {
            const isExpanded = expanded.includes(item.value);
            return (_jsxs(View, { style: [
                    {
                        borderBottomColor: resolveColorReference(accordionRecipe.divider, theme.palette),
                        borderBottomWidth: 1,
                    },
                ], children: [_jsxs(PressableSurface, { press: "none", scrollAware: true, accessibilityHint: item.accessibilityHint, accessibilityLabel: item.accessibilityLabel ?? item.title, accessibilityRole: "button", accessibilityState: { disabled: item.disabled === true, expanded: isExpanded }, ...webOnly(webDisclosureProps(isExpanded, item.disabled === true)), disabled: item.disabled, onPress: () => {
                            if (isExpanded) {
                                setExpanded(expanded.filter((value) => value !== item.value));
                            }
                            else {
                                setExpanded(multiple ? [...expanded, item.value] : [item.value]);
                            }
                        }, style: ({ pressed }) => [
                            minimumTargetStyle,
                            {
                                alignItems: "center",
                                backgroundColor: pressed
                                    ? resolveColorReference(accordionRecipe.states.pressedBackground, theme.palette)
                                    : "transparent",
                                direction: theme.environment.direction,
                                flexDirection: "row",
                                gap: accordionRecipe.gap,
                                minHeight: metrics.triggerMinHeight,
                                opacity: item.disabled
                                    ? accordionRecipe.states.disabledOpacity
                                    : 1,
                                paddingHorizontal: accordionRecipe.paddingHorizontal,
                                marginHorizontal: -accordionRecipe.paddingHorizontal,
                                paddingVertical: metrics.paddingVertical,
                            },
                        ], children: [_jsxs(View, { style: { flex: 1, gap: spacing.xxs }, children: [_jsx(Text, { fontRole: "ui", style: [
                                            {
                                                color: resolveColorReference(accordionRecipe.title.color, theme.palette),
                                                fontWeight: accordionRecipe.title.fontWeight,
                                            },
                                        ], variant: accordionRecipe.title.textVariant, children: item.title }), item.description ? _jsx(Text, { tone: "muted", variant: "caption", children: item.description }) : null] }), _jsx(View, { accessible: false, children: renderIndicator ? (renderIndicator({
                                    value: item.value,
                                    expanded: isExpanded,
                                    disabled: item.disabled === true,
                                    color: indicatorColor,
                                    size: glyph[accordionRecipe.indicator.glyph],
                                })) : (_jsx(DisclosureMark, { open: isExpanded, transition: overlayMotion.disclosure, size: glyph[accordionRecipe.indicator.glyph], color: indicatorColor })) })] }), _jsx(DisclosurePanel, { open: isExpanded, transition: overlayMotion.disclosure, accessibilityLabel: item.contentAccessibilityLabel, style: [
                            {
                                paddingBottom: accordionRecipe.panel.paddingBottom,
                                // Both sides, as Web's panel: the copy ends on the trigger's inner edge, not past its indicator.
                                paddingHorizontal: 0,
                            },
                        ], children: item.content })] }, item.value));
        }) }));
}
/** Draws nothing while `descriptor.items` is empty. */
export function DescriptionList(props) {
    return props.descriptor.items.length === 0 ? null : _jsx(FilledDescriptionList, { ...props });
}
function FilledDescriptionList({ label, descriptor, availableWidth, layoutStyle, onLayout, ...props }) {
    assertNoRemovedStyleProps("DescriptionList", props, ["style", "itemStyle"]);
    const resolved = resolveDescriptionListDescriptor(descriptor);
    // Before it measures itself, the list's columns come from the nearest OverlayRegion's width, not the window's.
    const { width: windowWidth } = useRegionViewport();
    const { environment, colors } = useHjmNativeTheme();
    const inline = resolved.layout === "inline";
    // Cells sized from the window do not fit a narrower card and wrapped to one column for a frame, so the container is
    // measured before the first paint.
    const rootRef = useRef(null);
    const { width: containerWidth, onWidthLayout } = useContainerWidth(rootRef, availableWidth);
    const innerWidth = containerWidth ?? windowWidth;
    if (!Number.isFinite(innerWidth) || innerWidth <= 0) {
        throw new RangeError("DescriptionList availableWidth must be positive");
    }
    const columns = resolveDescriptionListColumnCount(innerWidth, resolved.columns, environment.textScale);
    const itemWidth = (innerWidth - spacing.sm * (columns - 1)) / columns;
    const handleLayout = (event) => {
        onLayout?.(event);
        onWidthLayout(event.nativeEvent.layout.width);
    };
    return (_jsx(View, { ...props, ref: rootRef, accessibilityLabel: label, accessibilityRole: "list", onLayout: handleLayout, style: [
            {
                direction: environment.direction,
                flexDirection: "row",
                flexWrap: "wrap",
                gap: inline ? 0 : spacing.sm,
            },
            layoutStyle,
        ], children: resolved.items.map((item, index) => (_jsxs(View, { accessibilityLabel: `${item.label}, ${item.value}`, accessible: true, style: [{ gap: spacing.xxs, width: itemWidth }, inline && {
                    flexDirection: "row", alignItems: "flex-start", gap: spacing.sm,
                    paddingVertical: spacing.sm, borderTopWidth: index === 0 ? 0 : 1, borderColor: colors.border,
                }], children: [_jsx(Text, { accessible: false, tone: "muted", variant: "label", layoutStyle: inline ? { width: "24%" } : undefined, children: item.label }), _jsx(Text, { accessible: false, tone: "primary", layoutStyle: inline ? { flex: 1, minWidth: 0 } : undefined, children: item.value })] }, item.id))) }));
}
function resolveImageSourceKey(source) {
    if (typeof source === "number")
        return `asset:${source}`;
    try {
        return `source:${JSON.stringify(source)}`;
    }
    catch {
        return `source:${String(source)}`;
    }
}
/** Intrinsic-size Native image with canonical fit, accessibility, and fallback semantics. */
export function Image(imageProps) {
    const { src, width, height, fit, decorative, accessibilityLabel, sourceAdapter, fallback, onError, onLoad, onLoadStatusChange, renderImage, resizeMode, style, layoutStyle, ...nativeProps } = imageProps;
    const theme = useHjmNativeTheme();
    const descriptor = resolveImageDescriptor({
        src, width, height,
        ...(fit === undefined ? {} : { fit }),
        ...(decorative === undefined ? {} : { decorative }),
        ...(accessibilityLabel === undefined ? {} : { accessibilityLabel }),
    });
    const resolvedDecorative = descriptor.decorative;
    const resolvedAccessibilityLabel = descriptor.decorative ? undefined : descriptor.accessibilityLabel;
    const resolvedResizeMode = nativeResizeModes[descriptor.fit];
    const source = useMemo(() => sourceAdapter?.(descriptor) ?? { uri: descriptor.src }, [descriptor.accessibilityLabel, descriptor.decorative, descriptor.fit,
        descriptor.height, descriptor.src, descriptor.width, sourceAdapter]);
    // Auth/cache changes can create a new request at the same URL. Compare the
    // resolved source contents, not the inline adapter function's identity.
    const sourceKey = JSON.stringify([descriptor.src, resolveImageSourceKey(source)]);
    // Match the Web image lifecycle: a replaced/unmounted host cannot publish
    // results, including an old A request after the product changes A→B→A.
    const generation = useMemo(() => ({}), [sourceKey]);
    const activeGeneration = useRef(generation);
    useLayoutEffect(() => {
        activeGeneration.current = generation;
        return () => { activeGeneration.current = null; };
    }, [generation]);
    const [state, setState] = useState({ generation, status: "loading" });
    const status = state.generation === generation ? state.status : "loading";
    const held = useContext(HeldPictureContext) && status === "loading";
    const reportLoad = (event) => {
        if (activeGeneration.current !== generation)
            return;
        setState({ generation, status: "loaded" });
        onLoadStatusChange?.("loaded");
        onLoad?.(event);
    };
    const reportError = (event) => {
        if (activeGeneration.current !== generation)
            return;
        setState({ generation, status: "error" });
        onLoadStatusChange?.("error");
        onError?.(event);
    };
    const handleLoad = reportLoad;
    const handleError = reportError;
    const assetStyle = [StyleSheet.absoluteFill, style];
    const adapterBase = {
        source,
        accessible: !resolvedDecorative,
        ...(!resolvedDecorative && resolvedAccessibilityLabel !== undefined
            ? {
                accessibilityRole: "image",
                accessibilityLabel: resolvedAccessibilityLabel,
            }
            : {}),
        onError: handleError,
        onLoad: handleLoad,
        reportError,
        reportLoad,
        ...(resolvedResizeMode === undefined ? {} : { resizeMode: resolvedResizeMode }),
        status: status === "loaded" ? "loaded" : "loading",
        ...(assetStyle === undefined ? {} : { style: assetStyle }),
        nativeProps: {
            ...nativeProps,
            ...(resolvedResizeMode === undefined ? {} : { resizeMode: resolvedResizeMode }),
        },
    };
    const placeholderBackground = resolveColorReference(imageRecipe.placeholder.background, theme.palette);
    const fallbackLabel = resolveImageFallbackAccessibilityLabel(descriptor);
    let visual;
    if (status === "error") {
        visual = (_jsx(View, { ...(resolvedDecorative
                ? {
                    accessibilityElementsHidden: true,
                    accessible: false,
                    importantForAccessibility: "no-hide-descendants",
                }
                : {
                    accessible: true,
                    accessibilityLabel: fallbackLabel,
                    accessibilityRole: "image",
                }), style: StyleSheet.absoluteFill, children: _jsx(View, { accessibilityElementsHidden: true, accessible: false, importantForAccessibility: "no-hide-descendants", style: styles.imageFallbackContent, children: fallback ?? (_jsx(View, { accessible: false, style: [
                        styles.imageFallbackIcon,
                        { borderColor: theme.colors.textMuted },
                    ], children: _jsx(Text, { accessible: false, emphasis: "strong", style: { color: theme.colors.textMuted }, variant: "label", children: "!" }) })) }) }));
    }
    else if (renderImage === undefined) {
        visual = (_jsx(NativeImage, { ...adapterBase.nativeProps, ...(resolvedDecorative
                ? { accessible: false }
                : {
                    accessible: true,
                    accessibilityLabel: resolvedAccessibilityLabel,
                    accessibilityRole: "image",
                }), onError: handleError, onLoad: handleLoad, resizeMode: resolvedResizeMode, source: source, style: assetStyle }));
    }
    else {
        visual = renderImage({
            ...adapterBase,
            descriptor,
            src: descriptor.src,
            width: descriptor.width,
            height: descriptor.height,
            fit: descriptor.fit,
        });
    }
    return (_jsxs(View, { style: [
            {
                alignItems: "center",
                backgroundColor: placeholderBackground,
                borderRadius: theme.tokens.radius[imageRecipe.radius],
                justifyContent: "center",
                overflow: "hidden",
                aspectRatio: resolveImageAspectRatio(descriptor.width, descriptor.height),
                width: descriptor.width,
            },
            layoutStyle,
        ], children: [visual, held ? _jsx(View, { testID: "hjm-image-hold", pointerEvents: "none", style: [StyleSheet.absoluteFill, { backgroundColor: placeholderBackground }] }) : null] }));
}
const styles = StyleSheet.create({
    imageFallbackContent: {
        alignItems: "center",
        flex: 1,
        justifyContent: "center",
    },
    imageFallbackIcon: {
        alignItems: "center",
        borderRadius: radius.full,
        borderWidth: 2,
        height: glyph.lg,
        justifyContent: "center",
        width: glyph.lg,
    },
});
export function CounterBadge({ count, accessibilityLabel, max = counterBadgeRecipe.defaults.max, tone = counterBadgeRecipe.defaults.tone, size = counterBadgeRecipe.defaults.size, variant = counterBadgeRecipe.defaults.variant, dot = false, layoutStyle, }) {
    if (accessibilityLabel !== undefined && !accessibilityLabel.trim()) {
        throw new TypeError("CounterBadge accessibilityLabel must not be empty");
    }
    if (dot && accessibilityLabel === undefined) {
        // A dot with no name is a decoration that nobody can read (same rule as Web).
        throw new TypeError("CounterBadge dot requires an accessibilityLabel");
    }
    // A zero count hides the badge, but must not change its Hook call order.
    const { colors } = useHjmNativeTheme(), ground = useGroundFill();
    const visibleLabel = formatCounterBadgeCount(count, max);
    if (visibleLabel === null)
        return null;
    const presentation = {
        danger: { background: colors.dangerFill, content: colors.onDanger },
        brand: { background: colors.primary, content: colors.onPrimary },
        neutral: { background: colors.textBody, content: colors.bg },
    };
    const metrics = counterBadgeRecipe.sizes[size];
    const ring = counterBadgeRecipe.variants[variant];
    if (dot) {
        // Same box as Web (border-box): dotSize is the outer edge and a floating ring is drawn inside it, so the dot stays a
        // separate mark where it overlaps an icon stroke.
        const edge = counterBadgeRecipe.dotSize;
        return (_jsx(View, { accessibilityLabel: accessibilityLabel, accessibilityRole: accessibilityLabel === undefined ? undefined : "image", accessible: accessibilityLabel !== undefined, importantForAccessibility: accessibilityLabel === undefined ? "no-hide-descendants" : "yes", testID: "hjm-counter-badge-dot", style: [
                {
                    alignSelf: "flex-start",
                    backgroundColor: presentation[tone].background,
                    borderColor: ring.border === null ? "transparent" : ground,
                    borderRadius: radius.full,
                    borderWidth: ring.borderWidth,
                    height: edge,
                    width: edge,
                },
                layoutStyle,
            ] }));
    }
    return (_jsx(View, { accessibilityLabel: accessibilityLabel, accessibilityRole: accessibilityLabel === undefined ? undefined : "text", accessible: accessibilityLabel !== undefined, importantForAccessibility: accessibilityLabel === undefined ? "no-hide-descendants" : "yes", style: [
            {
                alignItems: "center",
                alignSelf: "flex-start",
                backgroundColor: presentation[tone].background,
                borderColor: variant === "floating" ? ground : "transparent",
                borderRadius: radius.full,
                borderWidth: variant === "floating" ? 2 : 0,
                justifyContent: "center",
                minHeight: metrics.height,
                minWidth: metrics.minWidth,
                paddingHorizontal: metrics.paddingHorizontal,
            },
            layoutStyle,
        ], children: _jsx(Text, { accessible: false, align: "center", numeric: "tabular", style: { color: presentation[tone].content, fontWeight: counterBadgeRecipe.fontWeight }, variant: "caption", children: visibleLabel }) }));
}
/** Semantic list container that owns separator rhythm around composed rows. */
export function List(listProps) {
    const { label, children, separator = listRecipe.defaults.separator, appearance = listRecipe.defaults.appearance, layoutStyle, ...props } = listProps;
    assertNoRemovedStyleProps("List", props, ["style"]);
    const theme = useHjmNativeTheme();
    const { colors, environment, tokens } = theme;
    const raised = useContext(RaisedSurfaceContext);
    const items = Children.toArray(children);
    const separatorContract = listRecipe.separators[separator];
    if (!(appearance in listRecipe.appearances))
        throw new TypeError(`Unsupported List appearance: ${String(appearance)}`);
    const card = listRecipe.appearances[appearance];
    if (!label.trim())
        throw new TypeError("List label must not be empty");
    const frame = useContext(SurfaceFrameContext);
    const frameContent = useContext(FrameContentContext);
    // `grouped` keeps a card of its own inside another, so its rows stand against that one.
    const nested = frame !== null && appearance in listRecipe.nestedAppearance;
    const touching = frame !== null && appearance !== "grouped" ? resolveFrameEdges(frameContent, listProps) : noFrameEdges;
    const motion = useContext(ListItemMotionContext);
    // A `filled` list is a card beside other cards, so it has their corner and lift; `grouped` lies on the canvas and only clips.
    const lift = appearance === "filled" && !nested ? resolveNativeCardLift(theme, raised) : null;
    const edge = card && !nested && !lift?.separates
        ? cardEdge(colors[raised ? card.raisedBackground : card.background], raised ? colors.surface : colors.bg, card.edge === null ? null : colors[card.edge])
        : null;
    const rows = items.map((item, index) => (_jsx(ListItem, { borderColor: colors.border, separator: index < items.length - 1 ? separatorContract : null, 
        // Items that are not the ListMotion's rows one for one have no place in its plan.
        motion: motion && (motion.length === items.length ? motion[index] : { raised: false, line: null }), frameEdges: { top: index === 0 ? touching.top : 0, bottom: index === items.length - 1 ? touching.bottom : 0 }, children: item }, isValidElement(item) && item.key !== null ? item.key : `hjm-list-${index}`)));
    // A card clips its rows to its corner, so it keeps at least the row surface bleed as inline padding
    // (listRecipe.appearances); a plain list lets rows bleed into the host's inset (2026-10-17).
    const clip = card && !nested ? {
        borderRadius: resolveCardRadius(tokens.radius),
        overflow: "hidden",
        paddingHorizontal: card.paddingInline,
        paddingVertical: card.paddingBlock,
    } : null;
    return (_jsx(View, { ...props, accessibilityLabel: label, accessibilityRole: "list", style: [
            {
                direction: environment.direction,
                // Inside a card the list has no frame of its own; only a host without padding still needs its insets.
                ...(card && nested
                    ? {
                        paddingHorizontal: Math.max(0, card.paddingInline - frame),
                        paddingVertical: frame === 0 ? card.paddingBlock : 0,
                    }
                    : card
                        ? {
                            // Where the lift cannot be seen, a card of its ground's colour draws the hairline edge instead of a grey
                            // fill (listRecipe.appearances rationale, cardEdge).
                            backgroundColor: colors[raised ? card.raisedBackground : card.background],
                            ...(edge ? { borderColor: edge, borderWidth: stroke.subtle } : {}),
                            ...(lift ? { borderRadius: resolveCardRadius(tokens.radius) } : clip),
                        }
                        : {}),
            },
            lift?.style,
            layoutStyle,
        ], children: lift ? _jsx(View, { style: clip, children: rows }) : rows }));
}
/** Decorative separator for a product-owned virtual collection; never replaces its accessible row. */
export function ListSeparator({ separator = "content", leading = false, layoutStyle }) {
    const { colors } = useHjmNativeTheme();
    const insets = listRecipe.separators[separator];
    return insets ? _jsx(ListSeparatorFrame, { color: colors.border, start: leading ? insets.leadingInsetStart : insets.insetStart, end: insets.insetEnd, layoutStyle: layoutStyle }) : null;
}
// List and virtual hosts share the actual line. List keeps its measured leading width for custom row slots.
function ListSeparatorFrame({ color, start, end, layoutStyle }) {
    // Keep host placement outside the line: Yoga's explicit logical marginStart/End would otherwise override
    // a caller's marginHorizontal even when the content-edge inset is zero.
    return _jsx(View, { accessible: false, importantForAccessibility: "no", style: layoutStyle, children: _jsx(View, { accessible: false, importantForAccessibility: "no", style: { backgroundColor: color, height: 1, marginStart: start, marginEnd: end } }) });
}
/** One list item and the separator that belongs to it (drawn after it, as an iOS cell separator). */
function ListItem({ borderColor, children, separator, frameEdges, motion, }) {
    const [contentInset, setContentInset] = useState(0);
    const line = separator ? _jsx(ListSeparatorFrame, { color: borderColor, start: separator.leadingInsetStart === separator.insetStart ? separator.insetStart : contentInset, end: separator.insetEnd }) : null;
    return (
    // Inside a ListMotion another row may be drawn over this item's place, so the item itself takes no press. The zIndex is
    // there at rest too: gaining one would lift the row out of its flattened parent while it is being pressed.
    _jsxs(View, { ...(motion ? { pointerEvents: "box-none", style: { zIndex: motion.raised ? 1 : 0 } } : {}), children: [_jsx(RowFrameEdgesContext.Provider, { value: frameEdges, children: _jsx(ListItemLeadingContext.Provider, { value: setContentInset, children: children }) }), motion && line ? _jsx(Animated.View, { pointerEvents: "none", style: motion.line ?? { opacity: 1, transform: [] }, children: line }) : line] }));
}
export function Statistic(props) {
    return renderStatistic(props);
}
// StatisticGroup reuses this renderer with its calculated layout width.
function renderStatistic({ descriptor, density = "comfortable", presentation = "plain", contextLabel, accessibilityLabel, composeAccessibilityLabel, leading, valueColor, renderTrendMark, renderValue, layoutStyle, }, bar = false, barDivider = false) {
    const resolved = resolveStatisticDescriptor(descriptor);
    const theme = useHjmNativeTheme();
    const densityContract = statisticRecipe.density[density];
    const presentationContract = statisticRecipe.presentations[presentation];
    const valueCopy = `${resolved.prefix ?? ""}${resolved.value}${resolved.suffix ?? ""}`;
    if (contextLabel !== undefined && !contextLabel.trim()) {
        throw new TypeError("Statistic contextLabel must not be empty");
    }
    const announcement = accessibilityLabel ?? composeAccessibilityLabel?.({
        ...(contextLabel === undefined ? {} : { contextLabel }),
        descriptor: resolved,
        valueText: valueCopy,
    }) ?? [contextLabel, resolved.label, valueCopy, resolved.trend?.label, resolved.hint]
        .filter(Boolean)
        .join(", ");
    if (!announcement.trim()) {
        throw new TypeError("Statistic accessibility label must not be empty");
    }
    const trendMark = resolved.trend
        ? statisticRecipe.trend.marks[resolved.trend.direction]
        : undefined;
    const trendColor = resolved.trend
        ? resolveColorReference(statisticRecipe.trend.tones[resolved.trend.tone], theme.palette)
        : undefined;
    const valueStyle = {
        color: valueColor ?? resolveColorReference(statisticRecipe.value.color, theme.palette),
        flexShrink: 1,
        fontVariant: ["tabular-nums"],
        fontWeight: statisticRecipe.value.fontWeight,
        // Hero only: the result number draws above the type scale (heroNumeric, 2026-12-07 exception).
        ...densityContract.valueSize,
    };
    const labelNode = (_jsx(Text, { accessible: false, style: [
            {
                color: resolveColorReference(statisticRecipe.label.color, theme.palette),
                fontWeight: statisticRecipe.label.fontWeight,
                ...(bar ? { textAlign: "center" } : {}),
            },
        ], variant: densityContract.labelVariant, children: resolved.label }));
    return (_jsxs(View, { accessibilityLabel: announcement, accessible: true, style: [
            {
                backgroundColor: presentationContract.background
                    ? resolveColorReference(presentationContract.background, theme.palette)
                    : "transparent",
                borderColor: presentationContract.border
                    ? resolveColorReference(presentationContract.border, theme.palette)
                    : "transparent",
                borderRadius: bar ? 0 : theme.tokens.radius[presentationContract.radius],
                borderWidth: presentationContract.borderWidth,
                gap: bar ? statisticRecipe.group.bar.valueGap : densityContract.gap,
                ...(bar ? { alignItems: "center", paddingHorizontal: statisticRecipe.group.bar.cellPadding, borderStartWidth: barDivider ? 1 : 0, borderStartColor: theme.colors.border } : {}),
                minWidth: 0,
                // Plain statistics align with surrounding text; only the surface plate is inset (Web keys on data-presentation).
                padding: presentation === "surface" ? densityContract.padding : 0,
            },
            layoutStyle,
        ], children: [!bar && labelNode, _jsxs(View, { accessible: false, style: {
                    alignItems: leading ? "center" : "baseline",
                    ...(bar ? { justifyContent: "center" } : {}),
                    direction: theme.environment.direction,
                    flexDirection: "row",
                    // A leading glyph labels its value: keep them on one line so a long value wraps beside the
                    // icon instead of dropping under a lone icon (2026-10-23 Unairplane arrival time).
                    flexWrap: leading === undefined ? "wrap" : "nowrap",
                    gap: spacing.xxs,
                    minWidth: 0,
                }, children: [leading === undefined ? null : _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { flexShrink: 0 }, children: leading }), resolved.prefix ? (_jsx(Text, { accessible: false, style: [
                            {
                                color: resolveColorReference(statisticRecipe.affix.color, theme.palette),
                                fontWeight: statisticRecipe.affix.fontWeight,
                            },
                        ], variant: densityContract.affixVariant, children: resolved.prefix })) : null, renderValue ? renderValue(resolved.value, { variant: densityContract.valueVariant, style: valueStyle }) : _jsx(Text, { accessible: false, ...(densityContract.fitValue
                            ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: densityContract.fitValue.minimumFontScale }
                            : {}), style: valueStyle, variant: densityContract.valueVariant, children: resolved.value }), resolved.suffix ? (_jsx(Text, { accessible: false, style: [
                            {
                                color: resolveColorReference(statisticRecipe.affix.color, theme.palette),
                                fontWeight: statisticRecipe.affix.fontWeight,
                            },
                        ], variant: densityContract.affixVariant, children: resolved.suffix })) : null] }), bar && labelNode, resolved.trend ? (_jsxs(View, { accessible: false, style: {
                    alignItems: "center",
                    flexDirection: "row",
                    // The mark labels its trend: one line whose label wraps beside the mark. A wrapping row dropped a long
                    // label under a lone arrow in a narrow bar cell (2026-10-23, same fault as the value row; Web is nowrap).
                    flexWrap: "nowrap",
                    gap: statisticRecipe.trend.gap,
                    minWidth: 0,
                }, children: [renderTrendMark && trendMark && trendColor ? (_jsx(View, { accessible: false, style: { flexShrink: 0 }, children: renderTrendMark({ name: trendMark, color: trendColor, size: glyph.sm }) })) : (
                    // Without a product renderer, draw the Lucide marks the contract names for trendUp/trendDown/trendFlat
                    // (semanticIconLucideNames), the same glyphs icon-svg renders for those names.
                    _jsx(View, { accessible: false, style: { flexShrink: 0 }, children: _jsx(LucideGlyph, { icon: resolved.trend.direction === "up" ? TrendingUp : resolved.trend.direction === "down" ? TrendingDown : Equal, size: glyph.sm, color: trendColor ?? theme.colors.text }) })), _jsx(Text, { accessible: false, style: [
                            {
                                color: trendColor,
                                flexShrink: 1,
                                fontWeight: statisticRecipe.trend.fontWeight,
                            },
                        ], variant: statisticRecipe.trend.textVariant, children: resolved.trend.label })] })) : null, resolved.hint ? (_jsx(Text, { accessible: false, style: [
                    { color: resolveColorReference(statisticRecipe.hint.color, theme.palette) },
                ], variant: statisticRecipe.hint.textVariant, children: resolved.hint })) : null] }));
}
/** Draws nothing while `descriptor.items` is empty. */
export function StatisticGroup(props) {
    return props.descriptor.items.length === 0 ? null : _jsx(FilledStatisticGroup, { ...props });
}
function FilledStatisticGroup({ label, descriptor, availableWidth, density, presentation, composeAccessibilityLabel, arrangement = "grid", renderLeading, getItemAction, getValueColor, renderTrendMark, layoutStyle, onLayout, ...props }) {
    assertNoRemovedStyleProps("StatisticGroup", props, ["style", "itemStyle"]);
    validateStatisticGroup(descriptor);
    validateStatisticGroupDensity(density);
    if (arrangement !== "grid" && arrangement !== "bar" && arrangement !== "inline") {
        throw new TypeError(`Unknown StatisticGroup arrangement: ${String(arrangement)}`);
    }
    if (getItemAction !== undefined && arrangement !== "inline") {
        throw new TypeError("StatisticGroup getItemAction is for arrangement=\"inline\"; a grid or bar cell is not a button");
    }
    if (arrangement === "inline") {
        return (_jsx(InlineStatisticLine, { ...props, label: label, descriptor: descriptor, density: density ?? "comfortable", ...(composeAccessibilityLabel === undefined ? {} : { composeAccessibilityLabel }), ...(renderLeading === undefined ? {} : { renderLeading }), ...(getItemAction === undefined ? {} : { getItemAction }), ...(getValueColor === undefined ? {} : { getValueColor }), ...(layoutStyle === undefined ? {} : { layoutStyle }), ...(onLayout === undefined ? {} : { onLayout }) }));
    }
    return _jsx(StatisticGrid, { ...props, label: label, descriptor: descriptor, arrangement: arrangement, ...(availableWidth === undefined ? {} : { availableWidth }), ...(density === undefined ? {} : { density }), ...(presentation === undefined ? {} : { presentation }), ...(composeAccessibilityLabel === undefined ? {} : { composeAccessibilityLabel }), ...(renderLeading === undefined ? {} : { renderLeading }), ...(getValueColor === undefined ? {} : { getValueColor }), ...(renderTrendMark === undefined ? {} : { renderTrendMark }), ...(layoutStyle === undefined ? {} : { layoutStyle }), ...(onLayout === undefined ? {} : { onLayout }) });
}
/**
 * `arrangement="inline"`: counts as one wrapping metadata line. Each count is its own accessible item (or button), value
 * before label; the value never truncates, so a long label wraps the line instead of hiding a number.
 */
function InlineStatisticLine({ label, descriptor, density, composeAccessibilityLabel, renderLeading, getItemAction, getValueColor, layoutStyle, ...props }) {
    const theme = useHjmNativeTheme();
    const inline = statisticRecipe.group.inline;
    const actions = descriptor.items.map((item) => getItemAction?.(item));
    const actionable = actions.some((action) => action !== undefined);
    const iconColor = resolveColorReference(inline.iconColor, theme.palette);
    const labelColor = resolveColorReference(statisticRecipe.label.color, theme.palette);
    const valueDefault = resolveColorReference(statisticRecipe.value.color, theme.palette);
    return (_jsx(View, { ...props, accessibilityLabel: label, accessibilityRole: "list", style: [
            {
                alignItems: "center",
                columnGap: renderLeading ? inline.iconColumnGap : inline.columnGap,
                direction: theme.environment.direction,
                flexDirection: "row",
                flexWrap: "wrap",
                rowGap: actionable ? 0 : inline.rowGap,
            },
            layoutStyle,
        ], children: descriptor.items.map((item, index) => {
            const resolved = resolveStatisticDescriptor(item);
            const valueCopy = `${resolved.prefix ?? ""}${resolved.value}${resolved.suffix ?? ""}`;
            const action = actions[index];
            const announcement = action?.accessibilityLabel ?? composeAccessibilityLabel?.({
                contextLabel: label,
                descriptor: resolved,
                valueText: valueCopy,
            }) ?? [resolved.label, valueCopy].join(", ");
            if (!announcement.trim())
                throw new TypeError("Statistic accessibility label must not be empty");
            const leading = renderLeading?.(item, { color: iconColor, size: inline.iconSize });
            const content = (_jsxs(View, { accessible: false, style: { alignItems: "center", flexDirection: "row", gap: inline.iconGap }, children: [leading ? _jsx(View, { accessible: false, importantForAccessibility: "no-hide-descendants", children: leading }) : null, _jsxs(View, { style: { alignItems: "baseline", flexDirection: "row", flexShrink: 1, gap: inline.valueGap }, children: [_jsx(Text, { accessible: false, emphasis: "strong", numberOfLines: 1, style: { color: getValueColor?.(item) ?? valueDefault, fontVariant: ["tabular-nums"] }, variant: inline.valueVariant[density], children: valueCopy }), _jsx(Text, { accessible: false, style: { color: labelColor, flexShrink: 1 }, variant: inline.labelVariant, children: resolved.label })] })] }));
            const itemStyle = actionable ? { justifyContent: "center", minHeight: control.minTouchTarget } : null;
            return action ? (_jsx(PressableSurface, { press: "control", accessibilityLabel: announcement, accessibilityRole: "button", accessibilityState: { disabled: action.disabled === true }, disabled: action.disabled, onPress: action.onPress, style: ({ pressed }) => [itemStyle, { opacity: action.disabled ? opacityScale.disabled : pressed ? inline.pressedOpacity : 1 }], children: content }, item.id)) : (_jsx(View, { accessible: true, accessibilityLabel: announcement, style: itemStyle, children: content }, item.id));
        }) }));
}
function StatisticGrid({ label, descriptor, availableWidth, density, presentation, composeAccessibilityLabel, arrangement = "grid", renderLeading, getValueColor, renderTrendMark, layoutStyle, onLayout, ...props }) {
    // Same pre-measurement width as DescriptionList: the nearest OverlayRegion's, not the window's.
    const { width: windowWidth } = useRegionViewport();
    const { environment, colors } = useHjmNativeTheme();
    // Cells sized from the window do not fit a narrower card and wrapped to one column for a frame, so the container is
    // measured before the first paint.
    const rootRef = useRef(null);
    const { width: containerWidth, onWidthLayout } = useContainerWidth(rootRef, availableWidth);
    const innerWidth = containerWidth ?? windowWidth;
    if (!Number.isFinite(innerWidth) || innerWidth <= 0) {
        throw new RangeError("StatisticGroup availableWidth must be positive");
    }
    const requested = descriptor.columns ?? statisticRecipe.defaults.columns;
    const minItemWidth = statisticRecipe.group.minItemWidth * Math.max(1, environment.textScale);
    let columns = arrangement === "bar" ? descriptor.items.length : requested;
    const gap = arrangement === "bar" ? 0 : statisticRecipe.group.gap;
    while (arrangement !== "bar" && columns > 1 &&
        (innerWidth - gap * (columns - 1)) / columns < minItemWidth) {
        columns -= 1;
    }
    const itemWidth = (innerWidth - gap * (columns - 1)) / columns;
    const remainder = descriptor.items.length % columns;
    const finalRowCount = remainder === 0 ? columns : remainder;
    const finalRowStart = descriptor.items.length - finalRowCount;
    const finalRowItemWidth = finalRowCount === columns
        ? itemWidth
        : (innerWidth - gap * (finalRowCount - 1)) / finalRowCount;
    const handleLayout = (event) => {
        onLayout?.(event);
        onWidthLayout(event.nativeEvent.layout.width);
    };
    return (_jsx(View, { ...props, ref: rootRef, accessibilityLabel: label, accessibilityRole: "list", onLayout: handleLayout, style: [
            {
                direction: environment.direction,
                flexDirection: "row",
                // A bar is one row by definition. Until onLayout answers, cells are sized from the viewport, which is wider than
                // any card holding them; wrapping there dropped the last cell to a second line for a frame (2026-12-22 오늘야구 홈).
                flexWrap: arrangement === "bar" ? "nowrap" : "wrap",
                gap,
            },
            layoutStyle,
        ], children: descriptor.items.map((item, index) => {
            const valueColor = getValueColor?.(item);
            return (_jsx(StatisticGroupItem, { bar: arrangement === "bar", barDivider: index > 0, ...(valueColor ? { valueColor } : {}), ...(renderLeading ? { leading: renderLeading(item, { color: valueColor ?? colors.text, size: statisticRecipe.group.bar.iconSize }) } : {}), contextLabel: label, descriptor: item, ...(composeAccessibilityLabel === undefined ? {} : { composeAccessibilityLabel }), ...(density === undefined ? {} : { density }), ...(presentation === undefined ? {} : { presentation }), ...(renderTrendMark === undefined ? {} : { renderTrendMark }), layoutStyle: { width: index >= finalRowStart ? finalRowItemWidth : itemWidth, ...(arrangement === "bar" ? { flexShrink: 1, minWidth: 0 } : {}) } }, item.id));
        }) }));
}
/** Group cell: same render as Statistic without attributing the group's styles to the caller. */
function StatisticGroupItem({ bar, barDivider, ...props }) {
    return renderStatistic(props, bar, barDivider);
}
/** Ordered record of completed events; unlike Steps it has no current cursor. Draws nothing while `items` is empty. */
export function Timeline(props) {
    return props.items.length === 0 ? null : _jsx(FilledTimeline, { ...props });
}
function FilledTimeline({ items, variant = timelineDefaults.variant, composeAccessibleName, renderMetadata, renderActions, renderList, selectedId, onSelectedIdChange, layoutStyle, ...props }) {
    assertNoRemovedStyleProps("Timeline", props, ["style"]);
    const theme = useHjmNativeTheme();
    validateTimelineSelection(selectedId, onSelectedIdChange, { hasActions: renderActions !== undefined, variant });
    const selectable = onSelectedIdChange !== undefined;
    const journal = variant === "journal";
    const [disclosure, setDisclosure] = useState({ id: selectedId, collapsed: false });
    // A map or day change selects a new record and opens it; collapsing never clears the map selection.
    if (disclosure.id !== selectedId)
        setDisclosure({ id: selectedId, collapsed: false });
    const recordPadding = journal ? timelineRecipe.journal.paddingBlock : timelineRecipe.item.padding;
    const recordGap = journal ? timelineRecipe.journal.gap : timelineRecipe.gap;
    const dotDiameter = journal ? timelineRecipe.journal.dotDiameter : timelineRecipe.dot.diameter;
    const resolved = resolveTimelineDescriptor(selectable ? { items, selectedId: selectedId ?? null } : { items }, { composeAccessibleName });
    // Dot, label first line and timestamp share the label's rendered first line box (token × text scale), matching
    // Web's 1lh anchor (2026-10-17 measured audit: the dot sat at the top and the caption rode the baseline).
    const labelLineHeight = theme.tokens.typography[timelineRecipe.label.textVariant].lineHeight * theme.textScaling.scale;
    const renderRecord = (item, index) => {
        const actions = renderActions?.(item);
        const expanded = !selectable || (item.selected && (disclosure.id !== selectedId || !disclosure.collapsed));
        const tone = timelineRecipe.dot.tones[item.tone];
        const accessibilityLabel = [
            item.accessibleName,
            !journal || expanded ? item.description : undefined,
            item.timestamp,
        ]
            .filter(Boolean)
            .join(", ");
        // The selected record is the shared `current` treatment (timelineRecipe.item.selected =
        // selectionTreatmentContract.current): a borderless fill and a 600 label. With the 1pt ring gone (2026-12-08) the
        // record keeps the full recipe padding, so the text sits where it did.
        const current = !journal && item.selected;
        const recordStyle = {
            flexDirection: "row",
            gap: spacing.sm,
            padding: journal ? 0 : recordPadding,
            ...(journal ? { paddingVertical: recordPadding, minHeight: 44 } : {}),
            borderRadius: radius.md,
            backgroundColor: journal ? undefined : current
                ? resolveCurrentRowStyle(theme.palette, true).backgroundColor
                : item.emphasized ? resolveColorReference(timelineRecipe.item.emphasisBackground, theme.palette) : undefined,
        };
        const Record = selectable ? Pressable : View;
        return (_jsxs(Record, { accessible: !actions, accessibilityLabel: actions ? undefined : accessibilityLabel, ...(selectable ? {
                accessibilityRole: "button",
                accessibilityState: journal ? { selected: item.selected, expanded } : { selected: item.selected },
                onPress: () => {
                    if (journal)
                        setDisclosure({ id: item.id, collapsed: item.id === selectedId && !disclosure.collapsed });
                    if (item.id !== selectedId)
                        onSelectedIdChange?.(item.id);
                },
            } : {}), style: recordStyle, children: [_jsxs(View, { importantForAccessibility: "no-hide-descendants", style: { alignItems: "center", width: 16 }, children: [_jsx(View, { style: {
                                backgroundColor: resolveColorReference(journal && item.tone === "neutral" ? item.selected ? timelineRecipe.label.color : timelineRecipe.connector.tone : tone.fill, theme.palette),
                                borderColor: !journal && tone.border
                                    ? resolveColorReference(tone.border, theme.palette)
                                    : "transparent",
                                borderRadius: radius.full,
                                borderWidth: !journal && tone.border
                                    ? timelineRecipe.dot.borderWidth
                                    : 0,
                                height: dotDiameter,
                                marginTop: (labelLineHeight - dotDiameter) / 2,
                                width: dotDiameter,
                            } }), index < resolved.length - 1 ? (_jsx(View, { style: {
                                backgroundColor: resolveColorReference(timelineRecipe.connector.tone, theme.palette),
                                position: "absolute",
                                top: (labelLineHeight + dotDiameter) / 2,
                                bottom: -recordGap - 2 * recordPadding - labelLineHeight / 2,
                                width: timelineRecipe.connector.width,
                            } })) : null] }), _jsxs(View, { accessible: !!actions, accessibilityLabel: actions ? accessibilityLabel : undefined, importantForAccessibility: actions ? "auto" : "no-hide-descendants", style: { flex: 1, gap: spacing.xxs, minWidth: 0, paddingBottom: spacing.xxs }, children: [_jsxs(View, { style: {
                                alignItems: "flex-start",
                                flexDirection: "row",
                                flexWrap: "wrap",
                                gap: spacing.xs,
                            }, children: [_jsx(Text, { emphasis: "medium", style: {
                                        ...(journal ? { flex: 1 } : {}),
                                        color: resolveColorReference(timelineRecipe.label.color, theme.palette),
                                        ...resolveCurrentLabelStyle(theme.palette, current),
                                    }, variant: timelineRecipe.label.textVariant, numberOfLines: item.labelLines, children: item.label }), !journal ? renderMetadata?.(item) : selectable ? _jsx(DisclosureMark, { open: expanded, transition: overlayMotion.disclosure, size: glyph.sm, color: theme.colors.textMuted }) : null] }), journal && item.timestamp ? _jsx(Text, { tone: "muted", variant: timelineRecipe.timestamp.textVariant, children: item.timestamp }) : null, journal && expanded ? renderMetadata?.(item) : null, item.description && (!journal || expanded) ? (_jsx(Text, { style: {
                                color: resolveColorReference(timelineRecipe.description.color, theme.palette),
                            }, variant: timelineRecipe.description.textVariant, children: item.description })) : null, !journal && item.timestamp ? _jsx(Text, { tone: "muted", variant: timelineRecipe.timestamp.textVariant, children: item.timestamp }) : null] }), actions ? _jsx(View, { style: { flexDirection: "row", alignSelf: "center", alignItems: "center", gap: spacing.xs }, children: actions }) : null] }, item.id));
    };
    return _jsx(View, { ...props, style: [renderList ? {} : { gap: recordGap }, layoutStyle], children: renderList ? renderList({ items: resolved, renderItem: renderRecord, separator: _jsx(View, { style: { height: recordGap } }) }) : resolved.map(renderRecord) });
}
//# sourceMappingURL=data-display.js.map