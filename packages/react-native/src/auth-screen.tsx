import { PendingContent } from "./internal/pending-content.js";
import type { ComponentRef } from "react";
import {
  authScreenRecipe,
  resolveAuthScreenDescriptor,
  validateAuthScreenHeroDescriptor,
  validateAuthScreenPolicyLinks,
  type AuthScreenDescriptor,
  type AuthScreenHeroDescriptor,
  type AuthScreenPolicyLinkDescriptor,
} from "@hjmds/design-contracts/components/auth-screen";
import { initialFocusDefaults, screenHeaderRecipe, screenPatternRecipe, validateScreenExit, type ScreenInitialFocus } from "@hjmds/design-contracts/screen-patterns";
import { Fragment, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ScreenExitButton, type ScreenExit } from "./internal/screen-exit.js";
import { Heading } from "./heading.js";
import { InitialFocusProvider, useInitialFocusScope } from "./internal/initial-focus.js";
import { AuthScreenHeroContext } from "./internal/slot-contexts.js";
import { InheritedTextAlignContext } from "./internal/text-align.js";
import { resolveScreenBottomPadding } from "./internal/screen-footer.js";
import { KeyboardAvoidanceContext, NestedKeyboardOwnersContext, useInsideKeyboardAvoidance, useKeyboardAvoidanceHost } from "./keyboard.js";
import { useFocusedInputReveal, useRevealWithGlide } from "./internal/focused-input-reveal.js";
import { KeyboardGlideContext, measurePlace, useCutInset, useGlidePart, type KeyboardLift } from "./internal/keyboard-glide.js";
import { Text } from "./primitives.js";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { useHjmNativeTheme } from "./provider.js";
import { steadySize, useContainerWidth, useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";

export type AuthScreenLayoutProps = AuthScreenDescriptor &
  Readonly<{
    /**
     * Route name in the shared screen header band (screenHeaderRecipe, centered like ScreenLayout). Login and signup
     * routes kept a TopBar above this layout only for the route name + back/close (2026-10-18: utilverse, burntok).
     * The band does not scroll; the host still owns the top safe area, as for ScreenLayout.
     */
    title?: string;
    /** Leaving the route: the same icon-only back/close as ScreenLayout `exit`, at the header's leading edge. */
    exit?: ScreenExit;
    /**
     * Decorative scene behind the top of the scrolling content (a product sky band). It scrolls with hero/main/footer
     * and is excluded from touch and accessibility; the product positions it absolutely from the content's top edge,
     * full-bleed past the inline padding. Products kept the scene fixed behind this ScrollView, so a signup step tall
     * enough to scroll slid the hero text across the picture until it could not be read (2026-10-28 diairy).
     */
    backdrop?: ReactNode;
    /** Product mark, title and description. The product owns every string here. */
    hero: ReactNode;
    /**
     * The primary action block — provider buttons, or a product's own sign-in bundle. In the `question` arrangement it is
     * the body under the title (an illustration, rules to read, one field) and fills the space down to `actions`.
     */
    main: ReactNode;
    /**
     * `question` only: the buttons, pinned to the bottom of the screen and lifted above the keyboard. `pendingLabel`
     * replaces these with the one loader; the title and body stay.
     */
    actions?: ReactNode;
    /** Product-localized progress label; presence replaces actions with one centred loader. */
    pendingLabel?: string;
    /** Let the layout own the action card; omit when the product already supplies a surface. */
    mainCard?: boolean;
    /** Consent notice and policy links. Omit with `hasFooter: false`. */
    footer?: ReactNode;
    /**
     * A result notice under the main block (a cancelled or failed sign-in). The hero and actions keep their place when it
     * appears: the centered block mirrors the notice's height above the hero (2026-12-09, diairy: an inline notice in
     * `main` grew the centered block, so the mark, title and buttons jumped 40–50pt up on a cancelled Google sign-in).
     */
    notice?: ReactNode;
    /**
     * Bottom safe-area inset of the window edge this screen reaches (`useSafeAreaInsets().bottom`; 0 inside a host that
     * already insets the bottom). The layout's bottom padding becomes max(paddingBlock, inset) — the ScreenLayout rule,
     * never their sum — so policy links clear the home indicator / Android gesture bar without a product wrapper
     * (2026-10-17 1.28 adoption: diairy, utilverse and spint each wrapped this layout in their own bottom inset).
     * Pass it instead of a bottom SafeAreaView edge, never both.
     */
    safeAreaBottom?: number;
    /**
     * Entry focus, same rules as ScreenLayout `initialFocus`. Off by default because auth screens lead with provider
     * buttons; a signup nickname step opts in with `first-input` (2026-10-18 adoption: spint and utilverse signup).
     */
    initialFocus?: ScreenInitialFocus;
    testID?: string;
    layoutStyle?: HjmCompositionStyleProp;
  }>;

function AuthActionCard({ children, style, onLayout }: { children?: ReactNode; style?: StyleProp<ViewStyle>; onLayout?: () => void }) {
  const theme = useHjmNativeTheme();
  return <View onLayout={onLayout} style={[{ width: "100%", backgroundColor: theme.colors.bg,
    // The login card uses the same lg surface role as Web; provider buttons keep
    // their separate branding recipe and pending keeps the mounted action block.
    borderRadius: theme.designProfile?.tokens.radius.lg ?? authScreenRecipe.mainCard.radius,
    padding: authScreenRecipe.mainCard.padding }, style]}>{children}</View>;
}

/** The ScreenLayout centered header band: equal side columns keep the title centered beside the exit. */
function AuthScreenHeader({ title, exit, paddingInline = screenPatternRecipe.padding }: { title: string | undefined; exit: ScreenExit | undefined; paddingInline?: number }) {
  // Before the first paint, as ScreenLayout: a long title was first wrapped without the side columns (2026-12-23).
  const exitRef = useRef<ComponentRef<typeof View>>(null);
  const { width: exitWidth, onWidthLayout } = useContainerWidth(exitRef, undefined);
  const sideWidth = exit ? exitWidth ?? 0 : 0;
  return <View style={{ minHeight: screenHeaderRecipe.minHeight, paddingHorizontal: paddingInline, paddingVertical: screenHeaderRecipe.paddingVertical, flexDirection: "row", alignItems: "center", gap: screenPatternRecipe.itemGap }}>
    <View style={{ width: sideWidth, flexShrink: 0, alignItems: "flex-start" }}>
      {/* Measure the intrinsic control, never a box constrained by its own last measurement (ScreenLayout rule). */}
      <View ref={exitRef} onLayout={event => onWidthLayout(event.nativeEvent.layout.width)} style={{ alignSelf: "flex-start", flexShrink: 0, flexDirection: "row", alignItems: "center" }}>{exit ? <ScreenExitButton {...exit} /> : null}</View>
    </View>
    <View style={{ flex: 1, minWidth: 0, alignItems: "center" }}>
      {title === undefined ? null : <Heading level={screenHeaderRecipe.centeredTitleLevel} semanticLevel={1} align="center">{title}</Heading>}
    </View>
    <View style={{ width: sideWidth, flexShrink: 0 }} />
  </View>;
}

/**
 * Two regions: hero + main stay one vertically centred block, the footer sits at
 * the bottom. Content taller than the viewport scrolls instead of pushing the
 * footer off screen — that is why the outer element is a ScrollView whose content
 * container grows.
 * Review forms must accept submit taps while focused; iOS owns the keyboard scroll inset
 * so a product does not have to wrap this in another keyboard-avoiding view.
 * Safe areas follow ScreenLayout: the host owns the top edge and `safeAreaBottom` the bottom. iOS automatic content
 * inset adjustment is off because it added the home-indicator inset on iOS only, on top of paddingBlock, which made
 * every product add its own Android inset (spint) or wrap the layout (diairy, utilverse) — 2026-10-17.
 *
 * `arrangement="question"` (2026-12-22): the title starts at the top, `main` is the body under it, and `actions` stay at
 * the bottom outside the ScrollView. Its keyboard handling is ScreenLayout's (the root pads by the real overlap), since
 * the ScrollView's own inset would leave the pinned buttons under the keyboard.
 */
export function AuthScreenLayout({
  title,
  exit,
  backdrop,
  hero,
  main,
  actions,
  footer,
  notice,
  density,
  arrangement,
  hasFooter,
  pendingLabel,
  mainCard = false,
  safeAreaBottom = 0,
  layoutStyle,
  testID,
  initialFocus = initialFocusDefaults.auth,
}: AuthScreenLayoutProps) {
  if (title !== undefined && !title.trim()) throw new TypeError("AuthScreenLayout title must not be empty");
  if (exit) validateScreenExit(exit, false);
  const hasHeader = title !== undefined || exit !== undefined;
  const MainContainer = mainCard ? AuthActionCard : View;
  const resolved = resolveAuthScreenDescriptor({
    ...(density === undefined ? {} : { density }),
    ...(arrangement === undefined ? {} : { arrangement }),
    ...(hasFooter === undefined ? {} : { hasFooter }),
  });
  const question = resolved.arrangement === "question";
  // Either would silently disappear in the other arrangement.
  if (!question && actions !== undefined) throw new TypeError('AuthScreenLayout actions requires arrangement="question"');
  if (question && mainCard) throw new TypeError('AuthScreenLayout mainCard belongs to arrangement="centered"');
  const showFooter = resolved.hasFooter && footer !== undefined && footer !== null;
  const pending = pendingLabel !== undefined;
  if (pending && !pendingLabel.trim()) throw new TypeError("AuthScreen pendingLabel must not be empty");
  if (!Number.isFinite(safeAreaBottom) || safeAreaBottom < 0) throw new RangeError("AuthScreenLayout safeAreaBottom must be non-negative");
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // iOS pads the overlap itself (automaticallyAdjustKeyboardInsets), which clears the home indicator: only a flag there.
  // The ScrollView class exposes its host view (with measureInWindow) through getNativeScrollRef.
  const keyboardHost = useMemo(() => ({ get current() { return scrollRef.current?.getNativeScrollRef?.() ?? null; } }), []);
  const insideAvoidance = useInsideKeyboardAvoidance();
  const { overlap: centeredOverlap, onHostLayout: onCenteredLayout } = useKeyboardAvoidanceHost(keyboardHost, !question);
  // Android has no such inset, and an edge-to-edge window keeps its height under the keyboard: the content's end makes the
  // room here (2026-12-25 Diairy review login, its fields and button lay under the keyboard with nothing to scroll). A
  // window that shrinks by itself has no overlap.
  const android = Platform.OS === "android";
  const centeredRoom = android && !insideAvoidance ? centeredOverlap : 0;
  const [viewportHeight, setViewportHeight] = useState(0);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const avoidKeyboard = question && !insideAvoidance;
  const { overlap, glide, nestedOwners, onHostLayout } = useKeyboardAvoidanceHost(rootRef, avoidKeyboard);
  // As ScreenLayout: the actions go up with the keyboard and the body, read from the top, is cut once they have arrived.
  const outerGlide = useContext(KeyboardGlideContext);
  const glideScope = !question ? null : avoidKeyboard ? glide.scope : insideAvoidance ? outerGlide : null;
  const actionsRef = useRef<ComponentRef<typeof View>>(null);
  const actionsPaddingAt = (keyboardHeight: number) => resolveScreenBottomPadding(authScreenRecipe.question.paddingBlockEnd, safeAreaBottom, keyboardHeight > 0);
  const bodyRoomLost = (from: KeyboardLift, to: KeyboardLift) => (glideScope?.roomLost(from, to) ?? 0)
    - (avoidKeyboard ? actionsPaddingAt(from.inset) - actionsPaddingAt(to.inset) : 0);
  const actionsGlide = useGlidePart(glideScope, { measure: () => measurePlace(actionsRef, rootRef), predict: (from, to) => -bodyRoomLost(from, to) });
  const focusedInputReveal = useFocusedInputReveal(scrollRef, question
    ? { enabled: avoidKeyboard, mode: "keyboard", pendingCut: () => glide.pending(bodyRoomLost) }
    // iOS insets the centered scroller for the keyboard and shows the field itself, but only as the keyboard comes. The
    // viewport keeps its height under it.
    : { enabled: Platform.OS === "ios" || (android && !insideAvoidance), mode: "keyboard", covered: centeredOverlap, systemReveals: !android });
  useRevealWithGlide(focusedInputReveal, glide, overlap);
  const cutInset = useCutInset(glide.layout.inset);
  // Android reports the keyboard once it stands; the field can be scrolled to when the room for it is in the content.
  useLayoutEffect(() => { if (centeredRoom > 0) focusedInputReveal.onRise(); }, [centeredRoom, focusedInputReveal]);
  const { height: windowHeight } = useWindowDimensions();
  const { colors, designProfile } = useHjmNativeTheme();
  const ground = glideScope?.ground ?? (designProfile?.material.canvas ? undefined : colors.bg);
  const restingPadding = resolveScreenBottomPadding(resolved.paddingBlock, safeAreaBottom, false);
  // The keyboard covers the system bar, so its padding is not added to the room.
  const paddingBottom = centeredOverlap > 0 ? resolved.paddingBlock + centeredRoom : restingPadding;
  const focusScope = useInitialFocusScope({ mode: initialFocus });
  const hasNotice = notice !== undefined && notice !== null && notice !== false;
  const [noticeHeight, setNoticeHeight] = useState(0);
  // Once per mounted notice and before its first paint: from onLayout alone the centred block jumped up and came back.
  const noticeRef = useRef<ComponentRef<typeof View>>(null);
  const measuredNotice = useRef<unknown>(null);
  useMeasureBeforePaint(noticeRef, () => hasNotice && measuredNotice.current !== noticeRef.current, ({ height }) => {
    measuredNotice.current = noticeRef.current;
    setNoticeHeight(held => steadySize(held, height));
  });
  const scene = backdrop === undefined || backdrop === null ? null : (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
    >
      {backdrop}
    </View>
  );
  const heroContext = useMemo(() => ({ density: resolved.density, arrangement: resolved.arrangement }), [resolved.density, resolved.arrangement]);
  if (question) {
    const recipe = authScreenRecipe.question;
    const column = { width: "100%", maxWidth: resolved.maxWidth, alignSelf: "center" } as const;
    return (
      <InitialFocusProvider scope={focusScope}>
        <KeyboardGlideContext.Provider value={null}><KeyboardAvoidanceContext.Provider value={insideAvoidance || avoidKeyboard}>
          <NestedKeyboardOwnersContext.Provider value={nestedOwners}>
            <View ref={rootRef} testID={testID} onLayout={onHostLayout} onTouchStart={focusScope.onTouchStart} style={[{ flex: 1, paddingBottom: glide.layout.inset }, layoutStyle]}>
              {/* The body's own inset, so the exit stands on the same line as the start-aligned title. */}
              {hasHeader ? <AuthScreenHeader title={title} exit={exit} paddingInline={resolved.paddingInline} /> : null}
              <ScrollView
                ref={scrollRef}
                style={{ flex: 1 }}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                scrollEventThrottle={16}
                onFocus={focusedInputReveal.focusProps.onFocus}
                onScroll={focusedInputReveal.onScroll}
                onLayout={focusedInputReveal.onLayoutChange}
                onContentSizeChange={focusedInputReveal.onLayoutChange}
                {...cutInset}
                scrollToOverflowEnabled={glide.rising}
                contentContainerStyle={{ flexGrow: 1, paddingHorizontal: resolved.paddingInline, paddingTop: recipe.paddingBlockStart, paddingBottom: recipe.actionsGap }}
              >
                {scene}
                <View style={[column, { flexGrow: 1, flexShrink: 0, gap: resolved.mainGap }]}>
                  <AuthScreenHeroContext.Provider value={heroContext}><View style={{ width: "100%", alignItems: "flex-start", gap: resolved.heroGap }}>{hero}</View></AuthScreenHeroContext.Provider>
                  <View style={{ flexGrow: 1, width: "100%" }}>{main}</View>
                </View>
              </ScrollView>
              <Animated.View pointerEvents="box-none" collapsable={false} onLayout={actionsGlide.refresh} style={{ transform: [{ translateY: actionsGlide.shift }] }}><View ref={actionsRef} collapsable={false} style={{ paddingHorizontal: resolved.paddingInline, paddingBottom: actionsPaddingAt(glide.layout.inset), ...actionsGlide.fixedStyle }}>
                {actionsGlide.moving && scene === null && ground !== undefined ? <View testID="hjm-auth-actions-cover" pointerEvents="none" style={{ position: "absolute", top: 0, bottom: -windowHeight, left: 0, right: 0, backgroundColor: ground }} /> : null}
                <View style={[column, { gap: resolved.footerGap }]}>
                  {hasNotice ? notice : null}
                  {actions === undefined || actions === null ? null : <PendingContent pending={pending} label={pendingLabel ?? ""}>{actions}</PendingContent>}
                  {showFooter ? footer : null}
                </View>
              </View></Animated.View>
            </View>
          </NestedKeyboardOwnersContext.Provider>
        </KeyboardAvoidanceContext.Provider></KeyboardGlideContext.Provider>
      </InitialFocusProvider>
    );
  }
  const scroll = (
    <ScrollView
      ref={scrollRef}
      onTouchStart={focusScope.onTouchStart}
      // With a header the outer View takes the placement; the ScrollView only fills the rest.
      style={hasHeader ? { flex: 1 } : [{ flex: 1 }, layoutStyle]}
      testID={testID}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      automaticallyAdjustKeyboardInsets
      scrollEventThrottle={16}
      onLayout={android ? event => { setViewportHeight(event.nativeEvent.layout.height); onCenteredLayout(); } : undefined}
      onFocus={focusedInputReveal.focusProps.onFocus}
      onScroll={focusedInputReveal.onScroll}
      onContentSizeChange={focusedInputReveal.onLayoutChange}
      contentContainerStyle={{
        flexGrow: 1,
        // Longer by what the end's padding gained: the centred block stays where it was and only scrolls.
        ...(centeredRoom > 0 ? { minHeight: viewportHeight + paddingBottom - restingPadding } : {}),
        paddingHorizontal: resolved.paddingInline,
        paddingTop: resolved.paddingBlock,
        paddingBottom,
      }}
    >
      {/* First child so the in-flow blocks paint above it; an absolute box ignores the container padding. */}
      {scene}
      <View
        style={{
          flexGrow: 1,
          flexShrink: 0,
          width: "100%",
          maxWidth: resolved.maxWidth,
          alignSelf: "center",
          alignItems: "center",
          justifyContent: "center",
          gap: resolved.mainGap,
        }}
      >
        {/* Mirror of the notice below main: one gap and the notice's height on each side keep hero and main centered where they were. */}
        {hasNotice ? <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ height: noticeHeight }} /> : null}
        {/* Web centers hero copy with inherited text-align; Native needs the explicit context. */}
        <AuthScreenHeroContext.Provider value={heroContext}><InheritedTextAlignContext.Provider value="center"><View style={{ width: "100%", alignItems: "center", gap: resolved.heroGap }}>{hero}</View></InheritedTextAlignContext.Provider></AuthScreenHeroContext.Provider>
        {/* Centered in a scroller it fills, it can move without a change of the content's size. */}
        <MainContainer onLayout={focusedInputReveal.onLayoutChange} style={{ width: "100%" }}>
          <PendingContent pending={pending} label={pendingLabel ?? ""}>{main}</PendingContent>
        </MainContainer>
        {hasNotice ? <View ref={noticeRef} style={{ width: "100%" }} onLayout={event => { const { height } = event.nativeEvent.layout; setNoticeHeight(held => steadySize(held, height)); }}>{notice}</View> : null}
      </View>
      {showFooter ? (
        <View
          style={{
            width: "100%",
            maxWidth: resolved.maxWidth,
            alignSelf: "center",
            alignItems: "center",
            marginTop: resolved.footerGap,
          }}
        >
          {footer}
        </View>
      ) : null}
    </ScrollView>
  );
  return (
    <InitialFocusProvider scope={focusScope}>
      {hasHeader ? <View style={[{ flex: 1 }, layoutStyle]}><AuthScreenHeader title={title} exit={exit} />{scroll}</View> : scroll}
    </InitialFocusProvider>
  );
}

export type AuthScreenHeroProps = AuthScreenHeroDescriptor &
  Readonly<{
    /** Product mark asset. HJM never ships product marks. */
    mark?: ReactNode;
  }>;

/**
 * The `hero` slot content: mark, eyebrow, tagline and one description line. Type
 * steps, tones and gaps come from `authScreenRecipe.hero`, matching Web.
 */
export function AuthScreenHero({ mark, title, eyebrow, description, headingLevel = 1 }: AuthScreenHeroProps) {
  validateAuthScreenHeroDescriptor({ title, ...(eyebrow === undefined ? {} : { eyebrow }), ...(description === undefined ? {} : { description }), headingLevel });
  const theme = useHjmNativeTheme();
  const { titleVariant: variant, titleWeight, arrangement } = resolveAuthScreenDescriptor(useContext(AuthScreenHeroContext));
  const recipe = authScreenRecipe.hero;
  // Fragment: mark and copy are direct children of the hero so the recipe hero gap separates them.
  return (
    <Fragment>
      {mark ? <View>{mark}</View> : null}
      <View style={{ width: "100%", alignItems: arrangement === "question" ? "flex-start" : "center" }}>
        {eyebrow ? <Text variant={recipe.eyebrow.textVariant} tone={recipe.eyebrow.tone} style={{ marginBottom: recipe.eyebrow.gapBelow }}>{eyebrow}</Text> : null}
        {/* The arrangement's weight, else the title step's own (500), not Text's regular default outside a profile. */}
        <Text accessibilityRole="header" variant={variant} tone={recipe.title.tone}
          style={{ fontWeight: titleWeight ?? theme.tokens.typography[variant].fontWeight }}>{title}</Text>
        {description ? <Text variant={recipe.description.textVariant} tone={recipe.description.tone} style={{ marginTop: recipe.description.gapAbove }}>{description}</Text> : null}
      </View>
    </Fragment>
  );
}

export type AuthScreenPolicyLink = AuthScreenPolicyLinkDescriptor &
  Readonly<{ onPress: () => void }>;

export type AuthScreenFooterProps = Readonly<{
  /** Optional consent notice (LS-04). */
  notice?: ReactNode;
  /** Terms and privacy links; at least one is required (LS-04). */
  links: readonly AuthScreenPolicyLink[];
  /** Extra product content under the links. */
  children?: ReactNode;
}>;

/**
 * The `footer` slot content: consent notice plus dot-separated policy links. The
 * visible gap between links is `linkGap` + separator + `linkGap`; the 44pt touch
 * target comes from hitSlop, not visible padding (2026-10-17 user report: reduce the link gap).
 */
export function AuthScreenFooter({ notice, links, children }: AuthScreenFooterProps) {
  validateAuthScreenPolicyLinks(links);
  const recipe = authScreenRecipe.footer;
  // Height comes from a background-less minHeight (Android ignores hitSlop outside the parent row);
  // only the inline extension up to the separator uses hitSlop.
  const hitSlop = { left: recipe.linkGap, right: recipe.linkGap };
  return (
    <View style={{ width: "100%", alignItems: "center", gap: recipe.noticeGap }}>
      {notice ? <Text variant={recipe.notice.textVariant} tone={recipe.notice.tone}>{notice}</Text> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", columnGap: recipe.linkGap }}>
        {links.map((link, index) => (
          <Fragment key={`${index}:${link.label}`}>
            {index > 0 ? <Text variant={recipe.link.textVariant} tone={recipe.notice.tone} accessible={false} importantForAccessibility="no">{recipe.separator}</Text> : null}
            <Pressable accessibilityRole="link" accessibilityLabel={link.label} {...(link.accessibilityHint === undefined ? {} : { accessibilityHint: link.accessibilityHint })} hitSlop={hitSlop} onPress={link.onPress}
              style={{ minHeight: authScreenRecipe.footerMinTouchTarget, justifyContent: "center" }}>
              <Text variant={recipe.link.textVariant} tone={recipe.link.tone} style={{ textDecorationLine: recipe.link.underline ? "underline" : "none" }}>{link.label}</Text>
            </Pressable>
          </Fragment>
        ))}
      </View>
      {children}
    </View>
  );
}

export { authScreenRecipe };
