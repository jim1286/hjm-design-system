import { resolveSurfaceFillOpacity } from "@hjmds/design-contracts/palette-contrast";
import { backdrop, pressFeedback, pressScale, rowTitleWeight, resolvePressScale, resolveScrimOpacity, resolveSpringCurve, spring, control, easing, glyph, fontFamily, resolveFontFamilyStack, fontWeight, heroNumeric, motion, opacity, layer, radius, shadow, spacing, stroke, typography, } from "@hjmds/design-contracts/foundations";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { semanticColors } from "@hjmds/design-contracts/tokens";
import { withAlpha } from "@hjmds/design-contracts/colors";
import { notificationRowRecipe } from "@hjmds/design-contracts/screen-patterns";
import { focusIndicatorContract, selectionTreatmentContract } from "@hjmds/design-contracts/contracts";
import { visibleControlHeight, } from "@hjmds/design-contracts/components/design-system-provider";
import { buttonRecipe, fieldRecipe, resolveButtonColors, resolveButtonEdgeOverhang, resolveButtonRadius, resolveDefaultButtonShape, resolveFieldInsideLabelColor, resolveFieldInsideRadius, resolveSurfaceEdge } from "@hjmds/design-contracts/recipes/base";
import { resolveOptionCorners, actionGroupRecipe, bottomNavigationRecipe, cardEdge, groupedCanvas, chipRecipe, iconButtonRecipe, resolveIconButtonBadgeOffset, resolveIconButtonDotOffset, resolveIconButtonEdgeOverhang, comboboxRecipe, dialogRecipe, listRecipe, avatarRecipe, listRowRecipe, choiceRowRecipe, dividerRecipe, menuRecipe, progressRecipe, searchFieldRecipe, selectRecipe, sheetRecipe, skeletonRecipe, tooltipRecipe, resolveSwitchThumbColor, switchRecipe, resolveSegmentedThumb, resolveStatusSurface, resolveToastMaterial, toastRecipe, textRecipe, } from "@hjmds/design-contracts/recipes";
import { cardRecipe, resolveCardLift, resolveCardRadius } from "@hjmds/design-contracts/components/card";
function kebab(value) {
    return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
// RN shadow token -> CSS; blur = radius, as react-native-web maps it.
function shadowCss(token, offsetX = 0) {
    const hex = token.color.replace("#", "");
    const [r, g, b] = [0, 2, 4].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
    return `${offsetX}px ${token.offsetY}px ${token.radius}px rgb(${r} ${g} ${b} / ${Math.round(token.opacity * 100)}%)`;
}
function rem(value) {
    return `${Number((value / 16).toFixed(5))}rem`;
}
// Constant tokens, so each curve is sampled once per page instead of on every Provider render.
const springCurves = Object.fromEntries(Object.entries(spring).map(([name, config]) => [name, resolveSpringCurve(config)]));
export function createHjmThemeStyle(value) {
    const { environment, palette } = value;
    const profileTokens = value.designProfile?.tokens;
    const style = {
        "--hjm-backdrop-modal": `color-mix(in srgb, ${backdrop.modal.color} ${resolveScrimOpacity(environment.theme) * 100}%, transparent)`,
        "--hjm-text-scale": environment.textScale,
        "--hjm-motion-scale": environment.reducedMotion ? 0 : 1,
        colorScheme: environment.theme,
        backgroundColor: palette.theme.bg,
        color: palette.theme.text,
    };
    for (const [name, color] of Object.entries(palette.theme)) {
        style[`--hjm-color-${kebab(name)}`] = color;
    }
    for (const [name, color] of Object.entries(palette.statusAccents)) {
        style[`--hjm-accent-${kebab(name)}`] = color;
    }
    for (const [name, color] of Object.entries(palette.statusAccentFills)) {
        style[`--hjm-accent-fill-${kebab(name)}`] = color;
    }
    for (const [name, value] of Object.entries(spacing)) {
        style[`--hjm-space-${kebab(name)}`] = `${value}px`;
    }
    for (const [name, value] of Object.entries(profileTokens?.radius ?? radius)) {
        style[`--hjm-radius-${kebab(name)}`] = `${value}px`;
    }
    style["--hjm-radius-card"] = `${resolveCardRadius(profileTokens?.radius)}px`;
    for (const tone of ["info", "success", "warning", "attention", "danger"]) {
        style[`--hjm-status-surface-${tone}`] = resolveStatusSurface(tone, environment.theme, palette);
    }
    for (const [name, value] of Object.entries(profileTokens?.typography ?? typography)) {
        style[`--hjm-type-${kebab(name)}-size`] =
            `calc(${rem(value.fontSize)} * var(--hjm-text-scale))`;
        style[`--hjm-type-${kebab(name)}-line-height`] =
            `calc(${rem(value.lineHeight)} * var(--hjm-text-scale))`;
        style[`--hjm-type-${kebab(name)}-weight`] = value.fontWeight;
        style[`--hjm-type-${kebab(name)}-letter-spacing`] = `${value.letterSpacing ?? 0}px`;
    }
    // The single result number above the type scale (Statistic density="hero", 2026-12-07 exception to the 24 cap).
    // Not a profile typography step, so it does not follow `profileTokens.typography`.
    style["--hjm-type-hero-numeric-size"] = `calc(${rem(heroNumeric.fontSize)} * var(--hjm-text-scale))`;
    style["--hjm-type-hero-numeric-line-height"] = `calc(${rem(heroNumeric.lineHeight)} * var(--hjm-text-scale))`;
    style["--hjm-type-hero-numeric-letter-spacing"] = `${heroNumeric.letterSpacing}px`;
    style["--hjm-row-title-weight"] = rowTitleWeight;
    for (const [name, value] of Object.entries(fontWeight)) {
        style[`--hjm-font-weight-${kebab(name)}`] = value;
    }
    for (const name of ["fast", "normal", "slow"]) {
        const value = motion[name];
        style[`--hjm-motion-${kebab(name)}`] = environment.reducedMotion
            ? "0ms"
            : `${value}ms`;
    }
    for (const [name, curve] of Object.entries(springCurves)) {
        style[`--hjm-motion-spring-${kebab(name)}`] = curve.easing;
        style[`--hjm-motion-spring-${kebab(name)}-duration`] = environment.reducedMotion ? "0ms" : `${curve.duration}ms`;
    }
    for (const size of Object.keys(pressScale)) {
        style[`--hjm-press-scale-${size}`] = resolvePressScale(size, "scale", environment.reducedMotion);
    }
    style["--hjm-font-family-ui"] = (profileTokens?.fontFamily.ui ?? fontFamily.ui).join(", ");
    style["--hjm-font-family-code"] = (profileTokens?.fontFamily.code ?? fontFamily.code).join(", ");
    // Roles resolve from the nearest Provider, including portal/nested reset contexts.
    for (const role of ["display", "reading"]) {
        style[`--hjm-font-family-${role}`] = resolveFontFamilyStack(profileTokens?.fontFamily ?? fontFamily, role).join(", ");
    }
    for (const [name, value] of Object.entries(stroke)) {
        style[`--hjm-stroke-${kebab(name)}`] = `${value}px`;
    }
    // A `surface` card on a canvas of the same colour draws its hairline; on a grey grouped canvas none (cardEdge, 2026-12-09).
    // Inside an elevated overlay the ground is always `surface`, so those rules use `--hjm-color-border` directly.
    style["--hjm-canvas-grouped"] = groupedCanvas(palette.theme);
    style["--hjm-card-edge"] = cardEdge(palette.theme.surface, palette.theme.bg, palette.theme.border) ?? "transparent";
    // State fills and quiet outlines read the active palette, so a product theme tints them (2026-12-23).
    style["--hjm-color-interaction-hover"] = resolveColorReference(semanticColors.interaction.hover, palette);
    style["--hjm-color-interaction-pressed"] = resolveColorReference(semanticColors.interaction.pressed, palette);
    style["--hjm-notification-dot-color"] = resolveColorReference(notificationRowRecipe.unreadDot.color, palette);
    style["--hjm-notification-dot-size"] = `${notificationRowRecipe.unreadDot.size}px`;
    style["--hjm-notification-dot-gap"] = `${notificationRowRecipe.unreadDot.gap}px`;
    style["--hjm-notification-portrait-size"] = `${notificationRowRecipe.avatarSize}px`;
    style["--hjm-color-quiet-border"] = resolveColorReference(semanticColors.border.controlSubtle, palette);
    // An overlay is told from the page by its shadow; where none shows (dark, a profile without shadows) by a hairline.
    const shadows = profileTokens?.shadow ?? shadow;
    const edgeFor = (step) => resolveSurfaceEdge({ elevated: true, shadowVisible: shadows[step].opacity > 0, theme: environment.theme });
    const overlayEdge = edgeFor("floating");
    style["--hjm-overlay-edge"] = overlayEdge ? palette.theme.border : "transparent";
    // The two steps differ: a profile can drop the raised shadow and keep the floating one (editorial). A profile with its
    // own raised shadow keeps the edge rule; otherwise the card lifts by brand shadow, lighter plate or line (resolveCardLift).
    const liftOn = (onRaisedGround) => resolveCardLift({ raised: shadows.raised, theme: environment.theme, palette: palette.theme, onRaisedGround });
    const cardLift = liftOn(false);
    const raisedLine = (lift) => (lift === "own" ? edgeFor("raised") : lift === "line");
    style["--hjm-surface-raised-fill"] = palette.theme[cardLift === "plate" ? cardRecipe.lift.darkBackground : "bg"];
    style["--hjm-surface-raised-edge"] = raisedLine(cardLift) ? palette.theme.border : "transparent";
    style["--hjm-surface-raised-overlay-edge"] = raisedLine(liftOn(true)) ? palette.theme.border : "transparent";
    const cardLine = style["--hjm-card-edge"];
    style["--hjm-card-overlay-edge"] = overlayEdge ? cardLine : "transparent";
    style["--hjm-card-raised-edge"] = raisedLine(cardLift) ? cardLine : "transparent";
    style["--hjm-press-scroll-delay"] = `${pressFeedback.scrollDelay}ms`;
    style["--hjm-switch-thumb-on"] = resolveSwitchThumbColor(true, palette);
    style["--hjm-switch-thumb-off"] = resolveSwitchThumbColor(false, palette);
    const segmentedThumb = resolveSegmentedThumb(environment.theme, palette.theme);
    style["--hjm-segmented-thumb"] = segmentedThumb.background;
    style["--hjm-segmented-thumb-content"] = segmentedThumb.content;
    style["--hjm-switch-track-off"] = resolveColorReference(switchRecipe.colors.trackOff, palette);
    const weak = resolveButtonColors("weak", palette.theme, environment.theme);
    style["--hjm-color-weak"] = weak.background ?? "transparent";
    style["--hjm-color-weak-content"] = weak.content;
    style["--hjm-color-danger-weak"] = resolveButtonColors("dangerWeak", palette.theme, environment.theme).background ?? "transparent";
    // Unset before 1.4.1, so focus rules were invalid and drew no ring.
    style["--hjm-color-focus"] = resolveColorReference(focusIndicatorContract.color, palette);
    style["--hjm-focus-width"] = `${focusIndicatorContract.width}px`;
    style["--hjm-focus-offset"] = `${focusIndicatorContract.offset}px`;
    // Selection treatments (selectionTreatmentContract, 2026-12-08): one stylesheet rule per meaning reads these, so no
    // component rule carries its own copy of the chosen check, the current fill or the active ring.
    const { chosen, current, active } = selectionTreatmentContract;
    style["--hjm-selection-mark-color"] = resolveColorReference(chosen.mark.color, palette);
    style["--hjm-selection-mark-size"] = `${glyph[chosen.mark.glyph]}px`;
    style["--hjm-selection-mark-gap"] = rem(chosen.mark.gap);
    style["--hjm-selection-current-background"] = resolveColorReference(current.background, palette);
    style["--hjm-selection-current-content"] = resolveColorReference(current.content, palette);
    style["--hjm-selection-current-weight"] = current.labelFontWeight;
    style["--hjm-selection-active-ring"] = `${active.ring.inset ? "inset " : ""}0 0 0 ${active.ring.width}px ${resolveColorReference(active.ring.color, palette)}`;
    style["--hjm-bottom-navigation-pressed-background"] = resolveColorReference(bottomNavigationRecipe.states.pressedBackground, palette);
    // Row rhythm and the leading frame come from the recipe so the stylesheet
    // does not carry a second copy of the same numbers.
    style["--hjm-list-row-gap"] = rem(listRowRecipe.gap);
    style["--hjm-list-row-leading-size"] = rem(listRowRecipe.leadingSize);
    style["--hjm-list-row-leading-size-large"] = rem(avatarRecipe.sizes.large);
    style["--hjm-opacity-disabled"] = opacity.disabled;
    // Trailing value → disclosure chevron spacing (listRowRecipe.accessories), tighter than the row gap as on iOS.
    style["--hjm-list-row-accessory-gap"] = rem(listRowRecipe.accessories.disclosure.gap);
    // ChoiceRow sheet item pictures share the row leading box (choiceRowRecipe.itemLeading).
    style["--hjm-choice-row-item-leading-size"] = rem(choiceRowRecipe.itemLeading.size);
    // Dashed Divider rhythm (dividerRecipe.lineStyles.dashed) so the stylesheet keeps no copy of the numbers.
    style["--hjm-divider-dash"] = rem(dividerRecipe.lineStyles.dashed.dash);
    style["--hjm-divider-gap"] = rem(dividerRecipe.lineStyles.dashed.gap);
    // Row text sits on the container content edge; the surface bleeds by this much (2026-10-17 user decision).
    style["--hjm-list-row-surface-bleed"] = rem(listRowRecipe.surfaceBleed);
    style["--hjm-list-grouped-padding-inline"] = rem(listRecipe.grouped.paddingInline);
    for (const [name, value] of Object.entries(listRecipe.separators)) {
        if (value === null)
            continue;
        style[`--hjm-list-separator-${kebab(name)}-start`] = rem(value.insetStart);
        // Start when the row above has a leading element (its text column), as Native's List reads it per row.
        style[`--hjm-list-separator-${kebab(name)}-leading-start`] = rem(value.leadingInsetStart);
        style[`--hjm-list-separator-${kebab(name)}-end`] = rem(value.insetEnd);
    }
    // A described switch row has the same padding and minimum height as Native (switchRecipe.rowPaddingVertical,
    // rowTwoLineMinHeight); Web used to let content decide, so neighbouring settings rows differed by platform.
    style["--hjm-switch-row-min-height"] = rem(switchRecipe.rowMinHeight);
    style["--hjm-switch-row-padding-vertical"] = rem(switchRecipe.rowPaddingVertical);
    style["--hjm-switch-row-two-line-min-height"] = rem(switchRecipe.rowTwoLineMinHeight);
    for (const [name, value] of Object.entries(switchRecipe.sizes)) {
        style[`--hjm-switch-${kebab(name)}-width`] = rem(value.width);
        style[`--hjm-switch-${kebab(name)}-height`] = rem(value.height);
        style[`--hjm-switch-${kebab(name)}-thumb`] = rem(value.thumb);
        style[`--hjm-switch-${kebab(name)}-inset`] = rem(value.inset);
        style[`--hjm-switch-${kebab(name)}-offset`] = rem(value.width - value.thumb - value.inset * 2);
    }
    for (const [name, value] of Object.entries(listRowRecipe.density)) {
        style[`--hjm-list-row-${kebab(name)}-one-line`] = rem(value.oneLineMinHeight);
        style[`--hjm-list-row-${kebab(name)}-two-line`] = rem(value.twoLineMinHeight);
        style[`--hjm-list-row-${kebab(name)}-padding-inline`] = rem(value.paddingHorizontal);
        style[`--hjm-list-row-${kebab(name)}-padding-block`] = rem(value.paddingVertical);
    }
    // The recipe owns these; a second copy in the stylesheet drifts silently
    // because the gates read that file as text only. Block and text heights
    // already resolve through --hjm-space-*, so they are not re-emitted.
    const skeletonCurve = easing[skeletonRecipe.animation.easing];
    style["--hjm-skeleton-circle-size"] =
        `${skeletonRecipe.shapes.circle.defaultHeight}px`;
    style["--hjm-skeleton-background"] = resolveColorReference(skeletonRecipe.background, palette);
    style["--hjm-skeleton-button-height"] = `${skeletonRecipe.shapes.button.defaultHeight}px`;
    style["--hjm-skeleton-media-aspect"] = skeletonRecipe.shapes.media.aspectRatio;
    style["--hjm-skeleton-lines-gap"] = `${skeletonRecipe.lines.gap}px`;
    style["--hjm-skeleton-last-line-width"] = `${skeletonRecipe.lines.lastLineWidthPercent}%`;
    style["--hjm-skeleton-duration"] = `${skeletonRecipe.animation.duration}ms`;
    style["--hjm-skeleton-easing"] = `cubic-bezier(${skeletonCurve.join(", ")})`;
    style["--hjm-skeleton-from-opacity"] = skeletonRecipe.animation.fromOpacity;
    style["--hjm-skeleton-to-opacity"] = skeletonRecipe.animation.toOpacity;
    // Export the shared order instead of keeping a second numeric scale in CSS.
    for (const [name, value] of Object.entries(layer)) {
        style[`--hjm-layer-${kebab(name)}`] = value;
    }
    for (const [name, token] of Object.entries(profileTokens?.shadow ?? shadow)) {
        style[`--hjm-shadow-${kebab(name)}`] = shadowCss(token);
    }
    const surfaceMaterial = value.designProfile?.material.surface;
    // Defaults are emitted on every Provider, so a nested neutral profile clears
    // inherited glass/clay. Unsupported transparency remains an opaque CSS fill.
    style["--hjm-surface-blur"] = surfaceMaterial?.blurStrength ? `blur(${surfaceMaterial.blurStrength * 32}px)` : "none";
    style["--hjm-surface-fill-opacity"] = surfaceMaterial?.blurStrength ? resolveSurfaceFillOpacity(surfaceMaterial.fillOpacity, palette.theme) : 1;
    const insetShadow = surfaceMaterial?.insetShadows.length
        ? surfaceMaterial.insetShadows.map(token => `inset ${shadowCss(token, token.offsetX)}`).join(", ")
        : "";
    style["--hjm-surface-inset-shadow"] = insetShadow || "none";
    const brandLift = cardRecipe.lift.layers.map(({ offsetY, blur, opacity }) => shadowCss({ color: palette.theme[cardRecipe.lift.color], offsetY, radius: blur, opacity }));
    const raisedShadows = cardLift === "own" ? [shadowCss(shadows.raised)] : cardLift === "shadow" ? brandLift : [];
    style["--hjm-surface-raised-shadow"] = [...raisedShadows, ...(insetShadow ? [insetShadow] : [])].join(", ") || "none";
    // Kept for stylesheets that read it; the footer separates by fading the content (bottomCtaRecipe.fade).
    style["--hjm-bottom-cta-shadow"] = "none";
    // Toast body metrics follow a selected profile; emit legacy values when no profile is selected
    // instead of inheriting a parent profile or changing standalone presentation.
    style["--hjm-toast-title-line-height"] = profileTokens ? "var(--hjm-type-body-line-height)" : "1.35";
    style["--hjm-toast-description-line-height"] = profileTokens ? "var(--hjm-type-body-line-height)" : "1.45";
    // Overlay chrome and sizes come from the recipes Native reads (1.5.0).
    for (const [name, chrome] of [["dialog", dialogRecipe.content], ["sheet", sheetRecipe.content]]) {
        style[`--hjm-${name}-background`] = resolveColorReference(chrome.background, palette);
        style[`--hjm-${name}-border`] = resolveColorReference(chrome.border, palette);
        style[`--hjm-${name}-border-width`] = `${overlayEdge ? chrome.darkBorderWidth : chrome.borderWidth}px`;
        style[`--hjm-${name}-radius`] = `var(--hjm-radius-${chrome.radius})`;
        // Recipes select the floating role. Resolve its value from the profile so
        // dialogs and sheets cannot retain neutral shadows after a theme switch.
        style[`--hjm-${name}-shadow`] = shadowCss(profileTokens?.shadow.floating ?? chrome.shadow);
    }
    // A toast leaves the page like a Card: by the brand lift on a light theme, else by the raised step and the edge rule.
    const toastLifted = cardLift === "shadow";
    style["--hjm-toast-shadow"] = (toastLifted ? brandLift : [shadowCss(shadows.raised)]).join(", ");
    style["--hjm-toast-border-width"] = `${!toastLifted && edgeFor("raised") ? toastRecipe.surface.darkBorderWidth : toastRecipe.surface.borderWidth}px`;
    const toastMaterial = resolveToastMaterial(environment.theme, palette);
    style["--hjm-toast-background"] = toastMaterial.background;
    style["--hjm-toast-border"] = toastMaterial.border;
    style["--hjm-toast-radius"] = `${toastRecipe.material.radius}px`;
    style["--hjm-toast-foreground"] = toastMaterial.foreground;
    style["--hjm-toast-secondary"] = toastMaterial.secondary;
    style["--hjm-toast-close-color"] = toastMaterial.close;
    style["--hjm-toast-blur"] = `${toastRecipe.material.blur}px`;
    style["--hjm-toast-fill-opacity"] = toastRecipe.material.opacity;
    style["--hjm-immersive-background"] = resolveColorReference(dialogRecipe.immersive.background, palette);
    style["--hjm-sheet-max-height"] = `${sheetRecipe.content.maxHeightRatio * 100}dvh`;
    style["--hjm-chip-rail-max-width"] = `${chipRecipe.railMaxWidth}px`;
    style["--hjm-sheet-max-width"] = `${sheetRecipe.web.maxWidth}px`;
    style["--hjm-sheet-handle-width"] = `${sheetRecipe.handle.width}px`;
    style["--hjm-sheet-handle-height"] = `${sheetRecipe.handle.height}px`;
    style["--hjm-sheet-handle-color"] = resolveColorReference(sheetRecipe.handle.color, palette);
    for (const [name, ratio] of Object.entries(sheetRecipe.sizes)) {
        if (ratio !== null)
            style[`--hjm-sheet-size-${name}`] = `${ratio * 100}dvh`;
    }
    // Toast badge/action colours resolve from the recipe so Web and Native share one tone table (1.10.0).
    for (const [tone, contract] of Object.entries(toastRecipe.tones)) {
        style[`--hjm-toast-accent-${tone}`] = resolveColorReference(contract.accent, palette);
        style[`--hjm-toast-badge-${tone}`] = resolveColorReference(contract.badge, palette);
    }
    // Text emphasis steps come from textRecipe so Web and Native share one scale (400/500/500 since the 2026-10-17 lighter scale).
    for (const [step, weight] of Object.entries(textRecipe.emphasis))
        style[`--hjm-text-emphasis-${step}`] = weight;
    style["--hjm-toast-badge-size"] = `${toastRecipe.icon.badgeDiameter}px`;
    // First-line anchor geometry (2026-10-17): the same padding, anchor and close overhang Native reads.
    style["--hjm-toast-padding-block"] = `${toastRecipe.surface.padding.block}px`;
    style["--hjm-toast-padding-inline"] = `${toastRecipe.surface.padding.inline}px`;
    style["--hjm-toast-anchor-size"] = `${toastRecipe.anchor.blockSize}px`;
    style["--hjm-toast-close-size"] = `${toastRecipe.close.diameter}px`;
    style["--hjm-toast-close-block-overhang"] = `${toastRecipe.close.blockOverhang}px`;
    style["--hjm-toast-close-inline-overhang"] = `${toastRecipe.close.inlineOverhang}px`;
    style["--hjm-toast-action-background"] = toastRecipe.action.background === null ? "transparent" : resolveColorReference(toastRecipe.action.background, palette);
    style["--hjm-toast-action-color"] = resolveColorReference(toastRecipe.action.color, palette);
    style["--hjm-toast-description-color"] = toastMaterial.secondary;
    // Panel toast (2026-10-10): media column, step progress and action alignment come from the same recipe Native reads.
    style["--hjm-toast-media-size"] = `${toastRecipe.media.size}px`;
    style["--hjm-toast-action-align"] = toastRecipe.action.align;
    style["--hjm-toast-pressed-opacity"] = toastRecipe.states.pressedOpacity;
    style["--hjm-toast-progress-gap"] = `${toastRecipe.progress.gap}px`;
    style["--hjm-toast-progress-dot"] = `${toastRecipe.progress.dotSize}px`;
    style["--hjm-toast-progress-current-scale"] = String(toastRecipe.progress.currentScale);
    style["--hjm-toast-progress-done"] = resolveColorReference(toastRecipe.progress.doneColor, palette);
    style["--hjm-toast-progress-upcoming"] = resolveColorReference(toastRecipe.progress.upcomingColor, palette);
    style["--hjm-toast-progress-label"] = resolveColorReference(toastRecipe.progress.labelColor, palette);
    style["--hjm-toast-progress-current-label"] = resolveColorReference(toastRecipe.progress.currentLabelColor, palette);
    const toastExit = toastRecipe.transition.web.exit;
    style["--hjm-toast-exit-duration"] = environment.reducedMotion ? "0ms" : `${toastExit.duration}ms`;
    style["--hjm-toast-exit-easing"] = `cubic-bezier(${easing[toastExit.easing].join(", ")})`;
    // SearchField geometry comes from searchFieldRecipe (2026-10-06 follow-up). Web had drawn TextField's
    // 16px padding for both sizes and a 44px clear button even at `medium`, where the recipe and Native
    // use a 36 circle with a 4px hit slop (44 target, 36 footprint).
    for (const [name, size] of Object.entries(searchFieldRecipe.sizes)) {
        style[`--hjm-search-field-padding-${name}`] = `${size.paddingHorizontal}px`;
        style[`--hjm-search-field-gap-${name}`] = `${size.gap}px`;
        style[`--hjm-search-field-clear-${name}`] = `${size.clearDiameter}px`;
        style[`--hjm-search-field-clear-slop-${name}`] = `${size.clearHitSlop}px`;
    }
    for (const [name, height] of Object.entries(progressRecipe.sizes))
        style[`--hjm-progress-height-${name}`] = `${height}px`;
    style["--hjm-menu-leading-size"] = `${glyph[menuRecipe.leading.glyph]}px`;
    style["--hjm-tooltip-max-width"] = `${tooltipRecipe.content.maxWidth}px`;
    style["--hjm-tooltip-padding"] = `${tooltipRecipe.surface.padding}px`;
    // Floating collection surfaces read their padding from the recipe (2026-10-06): the stylesheet's 4 had drifted from 8.
    style["--hjm-menu-padding"] = `${menuRecipe.surface.padding}px`;
    style["--hjm-select-popover-padding"] = `${selectRecipe.popover.padding}px`;
    style["--hjm-combobox-popover-padding"] = `${comboboxRecipe.popover.padding}px`;
    style["--hjm-tooltip-collision-padding"] = `${tooltipRecipe.positioning.collisionPadding}px`;
    style["--hjm-button-pressed-opacity"] = buttonRecipe.opacity.pressed;
    style["--hjm-button-disabled-opacity"] = buttonRecipe.opacity.disabled;
    // A `.hjm-button` without a shape attribute takes the same default as the component.
    const optionCorners = resolveOptionCorners(profileTokens?.radius);
    style["--hjm-option-group-radius"] = `${optionCorners.container}px`;
    style["--hjm-option-radius"] = `${optionCorners.item}px`;
    style["--hjm-button-radius"] = `${resolveButtonRadius(value.designProfile?.controls?.button?.shape ?? resolveDefaultButtonShape(profileTokens?.radius), "medium", profileTokens?.radius)}px`;
    style["--hjm-action-row-min-width"] = rem(actionGroupRecipe.sideBySide.minWidth);
    style["--hjm-action-row-max-width"] = rem(actionGroupRecipe.sideBySide.maxWidth);
    style["--hjm-field-border-width"] = `${fieldRecipe.borderWidth}px`;
    style["--hjm-field-invalid-border-width"] = `${fieldRecipe.states.invalid.borderWidth}px`;
    style["--hjm-field-focus-ring-width"] = `${fieldRecipe.focusRingWidth}px`;
    // Field focus (fieldRecipe.states.focused + focusHalo, 2026-12-13): the heavier stroke is drawn inward and the halo
    // outside, both as box-shadow, so the frame never resizes. Halo colours are the state colours at the recipe opacity.
    style["--hjm-field-focus-border-width"] = `${fieldRecipe.states.focused.borderWidth}px`;
    style["--hjm-field-focus-halo-width"] = `${fieldRecipe.focusHalo.width}px`;
    style["--hjm-field-focus-halo-color"] = withAlpha(palette.theme[fieldRecipe.states.focused.border], fieldRecipe.focusHalo.opacity);
    style["--hjm-field-invalid-halo-color"] = withAlpha(palette.theme[fieldRecipe.states.invalid.border], fieldRecipe.focusHalo.opacity);
    style["--hjm-field-disabled-opacity"] = fieldRecipe.disabledOpacity;
    // A frame that holds its own label (fieldRecipe.inside, 2027-01-01): the numbers and inks Native reads.
    style["--hjm-field-inside-min-height"] = `${fieldRecipe.inside.minHeight}px`;
    style["--hjm-field-inside-radius"] = `${resolveFieldInsideRadius(profileTokens?.radius)}px`;
    style["--hjm-field-inside-padding-inline"] = `${fieldRecipe.inside.paddingHorizontal}px`;
    style["--hjm-field-inside-padding-block"] = `${fieldRecipe.inside.paddingVertical}px`;
    style["--hjm-field-inside-label-weight"] = fieldRecipe.inside.label.fontWeight;
    style["--hjm-field-inside-label-color"] = palette.theme[resolveFieldInsideLabelColor({ focused: false, invalid: false })];
    style["--hjm-field-inside-label-focus-color"] = palette.theme[resolveFieldInsideLabelColor({ focused: true, invalid: false })];
    style["--hjm-field-inside-label-invalid-color"] = palette.theme[resolveFieldInsideLabelColor({ focused: false, invalid: true })];
    style["--hjm-control-min-touch-target"] = `${control.minTouchTarget}px`;
    style["--hjm-control-field-height"] = `${control.fieldHeight}px`;
    style["--hjm-field-multiline-min-height"] = rem(fieldRecipe.multilineMinHeight);
    style["--hjm-field-padding-block"] = rem(fieldRecipe.paddingVertical);
    for (const [name, value] of Object.entries(control.buttonHeight)) {
        // The axis is applied to the emitted variables rather than to each rule so
        // that every stylesheet consumer of a control height honours it at once.
        style[`--hjm-control-button-${kebab(name)}`] =
            `${visibleControlHeight(value, environment.minimumVisualTarget)}px`;
    }
    // Edge alignment (2026-10-17 measured audit): how far a ghost IconButton / Button with `edge` overhangs the
    // container edge, from the same contract helpers Native reads (glyph slot or label on the inset, hit area kept).
    for (const size of Object.keys(iconButtonRecipe.sizes)) {
        const visible = visibleControlHeight(iconButtonRecipe.sizes[size].diameter, environment.minimumVisualTarget);
        style[`--hjm-icon-button-edge-${size}`] = `${resolveIconButtonEdgeOverhang("ghost", size, visible)}px`;
        // Count badge (NotificationBell): offset from the button's top-end corner, tracking the same visible diameter.
        const badge = resolveIconButtonBadgeOffset(size, visible);
        style[`--hjm-icon-button-badge-block-start-${size}`] = `${badge.blockStart}px`;
        style[`--hjm-icon-button-badge-inline-end-${size}`] = `${badge.inlineEnd}px`;
        // Unread dot (NotificationBell indicator="dot"): on the glyph slot's top-end corner.
        const dot = resolveIconButtonDotOffset(size, visible);
        style[`--hjm-icon-button-dot-block-start-${size}`] = `${dot.blockStart}px`;
        style[`--hjm-icon-button-dot-inline-end-${size}`] = `${dot.inlineEnd}px`;
    }
    for (const size of Object.keys(buttonRecipe.sizes)) {
        style[`--hjm-button-radius-${size}`] = `${resolveButtonRadius("rounded", size, profileTokens?.radius)}px`;
        style[`--hjm-button-edge-${size}`] = `${resolveButtonEdgeOverhang("ghost", size)}px`;
    }
    return style;
}
//# sourceMappingURL=theme.js.map