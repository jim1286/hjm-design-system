import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo, Image, Platform, View, useWindowDimensions } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Gallery } from "react-native-zoom-toolkit";
import { containerDefaults, containerRecipe } from "@hjmds/design-contracts/components/container";
import { Spinner } from "./internal/spinner.js";
import { OverlayPresenter } from "./internal/overlay-containment.js";
import { useParkedQuestions } from "./internal/overlay-nesting.js";
import { useOverlayGate } from "./internal/overlay-gate.js";
import { useViewerDismissal } from "./internal/viewer-dismissal.js";
import { useOverlayContainment } from "./internal/overlay-region-context.js";
import { WindowStatusBar } from "./internal/window-status-bar.js";
import { Button, IconButton } from "./actions.js";
import { SegmentedControl } from "./inputs.js";
import { ImageInspection } from "./internal/image-inspection.js";
export { ImageViewerTrigger } from "./internal/image-viewer-trigger.js";
// Profile-photo framing shares this subpath: it needs the same optional gesture peers (2026-10-29).
export { CircularPhotoCropper } from "./internal/circular-photo-cropper.js";
import { createAttachedPhoto, createPhotoAttachmentField } from "./internal/photo-attachment.js";
import { Surface, Text } from "./primitives.js";
import X from "lucide-react-native/icons/x";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { glyph } from "@hjmds/design-contracts/foundations";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { HjmNativeProvider, useHjmNativeTheme } from "./provider.js";
import { useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
function ViewerImage({ item, width, height, renderImage, onImageStatusChange }) {
    const [status, setStatus] = useState("loading");
    const currentStatus = useRef("loading");
    const alive = useRef(false);
    const notify = useRef(onImageStatusChange);
    useLayoutEffect(() => { notify.current = onImageStatusChange; });
    useLayoutEffect(() => {
        alive.current = true;
        return () => { alive.current = false; };
    }, []);
    useEffect(() => { notify.current?.({ item, status }); }, [item.id, item.uri, status]);
    const report = (next) => {
        // Failure is terminal until explicit retry. Some native hosts can emit both
        // load/display and error callbacks for an old request; the last one must not win.
        if (!alive.current || currentStatus.current === "error" || currentStatus.current === next)
            return;
        currentStatus.current = next;
        setStatus(next);
    };
    const onReady = () => report("ready");
    const onError = () => report("error");
    return _jsx(View, { style: { width, height, justifyContent: "center", alignItems: "center" }, children: renderImage ? renderImage({ item, width, height, onReady, onError }) :
            _jsx(Image, { source: { uri: item.uri }, accessibilityLabel: item.label, resizeMode: "contain", style: { width, height }, onLoad: onReady, onError: onError }) });
}
function validateImageViewer(props) {
    if (!props.items.length || new Set(props.items.map(item => item.id)).size !== props.items.length ||
        props.items.some(item => !item.id.trim() || !item.uri.trim() || !item.label.trim()) ||
        [props.closeLabel, props.previousLabel, props.nextLabel, props.loadingLabel, props.errorLabel, props.retryLabel].some(label => !label.trim()) ||
        !Number.isInteger(props.initialIndex ?? 0) || (props.initialIndex ?? 0) < 0 || (props.initialIndex ?? 0) >= props.items.length) {
        throw new TypeError("ImageViewer needs named images, localized controls and a valid index");
    }
    if (props.inspection) {
        if (!["fit", "double", "pixels"].includes(props.inspection.mode) ||
            Object.values(props.inspection.labels).some(label => !label.trim()) ||
            props.items.some(item => !Number.isFinite(item.width) || !Number.isFinite(item.height) || (item.width ?? 0) <= 0 || (item.height ?? 0) <= 0)) {
            throw new TypeError("Image inspection requires a valid mode, labels and intrinsic image sizes");
        }
    }
}
/**
 * Every open is a new session, so it starts at the requested image. Closing lowers `visible` and unmounts once the
 * window is gone: unmounted at once, the window skipped its turn after a menu or question opened from `actions`
 * (useOverlayWindow), and could stay over the next screen with nothing in it.
 */
export function ImageViewer(props) {
    const { shown, capture } = useOverlayGate({ open: props.open, notifyLeave: () => props.onClose() });
    if (shown)
        validateImageViewer(props);
    const [view, setView] = useState({ up: shown, mounted: shown, visit: 0 });
    // Opened again on its way down, it waits for the old window.
    const current = shown && !view.up && !view.mounted ? { up: true, mounted: true, visit: view.visit + 1 }
        : !shown && view.up ? { ...view, up: false } : view;
    if (current !== view)
        setView(current);
    // Owners often empty `items` as they close; the closing window keeps the photos it showed. `actions` stays live: a
    // question opened from it is closed by the same owner, and frozen it would never hear of it.
    const last = useRef(props);
    if (current.up)
        last.current = props;
    const down = useViewerDismissal({ open: props.open, shown, up: current.up, mounted: current.mounted, capture, onDismissComplete: props.onDismissComplete,
        unmount: () => setView(previous => previous.up ? previous : { ...previous, mounted: false }) });
    const closing = current.mounted && !current.up;
    // Kept here, not by the window: that one goes with the viewer, and a question opened from `actions` may outlive it.
    const parked = useParkedQuestions(current.up);
    if (!current.mounted)
        return null;
    const { onImageStatusChange, onIndexChange, ...photos } = last.current;
    // A closed viewer reports nothing more to its product.
    const session = closing ? { ...photos, actions: props.actions, onClose: () => undefined } : last.current;
    // Structured identity avoids delimiter collisions in product IDs/URIs. A replaced
    // collection must retire image callbacks as well as reset the gesture engine.
    // Photo presentation stays black in every product and system theme (2026-10-23 shared photo viewer request). Only
    // `bg` is HJM's: `extend` keeps the product's dark roles for its controls and `actions` slot, which `replace` reset
    // to HJM defaults (2026-12-07, same cause as CircularPhotoCropper).
    return _jsx(HjmNativeProvider, { theme: "dark", brandPalette: { dark: { bg: "#000000" } }, brandPaletteMode: "extend", children: _jsx(ImageViewerWindow, { parked: parked, visible: !closing, onDismiss: down, onRequestClose: session.onClose, supportedOrientations: session.supportedOrientations, children: _jsx(ImageViewerSession, { ...session, closing: closing }, JSON.stringify([current.visit, session.items.map(item => [item.id, item.uri, item.width, item.height])])) }) });
}
/**
 * Inside an OverlayRegion the viewer fills the region (the caller passes the region's safeAreaInsets); outside it is a
 * full-screen Modal. Apart from the session, so replacing the photos does not take the window down and up again.
 */
function ImageViewerWindow({ children, ...props }) {
    const { environment } = useHjmNativeTheme();
    return _jsx(OverlayPresenter, { ...props, presentationStyle: "fullScreen", animationType: environment.reducedMotion ? "none" : "fade", children: children });
}
/**
 * 2026-10-30 user request: pulling an unzoomed photo down closes the viewer, like photo viewers elsewhere. The photo
 * follows the finger and the chrome fades; a short pull springs back. Zoomed photos pan instead (Zoom Toolkit only
 * reports a vertical pull at the resting scale). The close button stays the accessible way out.
 */
const PULL_CLOSE_DISTANCE = 120;
const PULL_CLOSE_VELOCITY = 900;
function ImageViewerSession(props) {
    const theme = useHjmNativeTheme();
    const containment = useOverlayContainment();
    const gutter = containerRecipe.gutters[containerDefaults.gutter];
    // Landscape cutouts are physical edges, independent of text direction. Keep
    // controls inside them while the photograph can use the full gallery width.
    const controlInsets = {
        paddingLeft: gutter + (props.safeAreaInsets.left ?? 0),
        paddingRight: gutter + (props.safeAreaInsets.right ?? 0),
    };
    const { width, height } = useWindowDimensions();
    // Measure remaining space after controls and safe areas; a screen-height ratio clips large text.
    const [viewport, setViewport] = useState({ width, height: height * 0.6 });
    // Before the first paint: from onLayout alone the photo was drawn for 60% of the window and then changed size (2026-12-23).
    const stageRef = useRef(null), stageMeasured = useRef(false);
    const fitStage = (stage) => {
        if (stage.width <= 0 || stage.height <= 0)
            return;
        stageMeasured.current = true;
        setViewport(previous => previous.width === stage.width && previous.height === stage.height ? previous : { width: stage.width, height: stage.height });
    };
    useMeasureBeforePaint(stageRef, () => !stageMeasured.current, fitStage);
    const [index, setIndex] = useState(props.initialIndex ?? 0);
    const [galleryKey, setGalleryKey] = useState(0);
    const [statuses, setStatuses] = useState(new Map());
    const currentIndex = Math.min(index, props.items.length - 1);
    // Gallery tells its index again whenever it is handed a new callback, which is every render (Zoom Toolkit 5.1.1).
    // The product hears of a change only, and of the photo each session starts at: opened again or given other photos, the
    // viewer is back at `initialIndex` while the product still held the number of the photo last seen (2026-12-26).
    const reported = useRef(null);
    const report = (next) => {
        if (reported.current === next)
            return;
        reported.current = next;
        props.onIndexChange?.(next);
    };
    useEffect(() => { report(index); }, []);
    const change = (next) => { setIndex(next); report(next); };
    // Accessible buttons remount at the selected index; paging must not require a swipe.
    // Gallery uses a short paging transition; reduced motion removes it entirely.
    const resetImages = () => { setStatuses(new Map()); setGalleryKey(value => value + 1); };
    const navigate = (next) => { change(next); resetImages(); };
    const currentItem = props.items[currentIndex];
    const caption = currentItem.caption === undefined ? currentItem.label : currentItem.caption?.trim();
    const currentStatus = statuses.get(props.items[currentIndex].id) ?? "loading";
    useEffect(() => {
        if (currentStatus === "error" && Platform.OS === "ios")
            AccessibilityInfo.announceForAccessibility(props.errorLabel);
    }, [currentStatus, currentIndex, props.errorLabel]);
    const pull = useSharedValue(0);
    const reducedMotion = theme.environment.reducedMotion;
    const onClose = props.onClose;
    const onVerticalPull = ({ translateY, released, velocityY }) => {
        "worklet";
        // Only a downward pull closes; an upward pull just springs back.
        const down = Math.max(0, translateY);
        if (!released) {
            pull.value = down;
            return;
        }
        if (down > PULL_CLOSE_DISTANCE || velocityY > PULL_CLOSE_VELOCITY)
            scheduleOnRN(onClose);
        else
            pull.value = reducedMotion ? 0 : withTiming(0, { duration: 200 });
    };
    const photoStyle = useAnimatedStyle(() => ({ transform: [{ translateY: pull.value },
            { scale: interpolate(pull.value, [0, PULL_CLOSE_DISTANCE * 3], [1, 0.85], "clamp") }] }));
    const chromeStyle = useAnimatedStyle(() => ({ opacity: interpolate(pull.value, [0, PULL_CLOSE_DISTANCE], [1, 0.2], "clamp") }));
    const reportImageStatus = (event) => {
        setStatuses(previous => new Map(previous).set(event.item.id, event.status));
        props.onImageStatusChange?.(event);
    };
    return _jsxs(GestureHandlerRootView, { style: { flex: 1, backgroundColor: theme.colors.bg }, children: [containment === null || props.safeAreaInsets.top > 0 ? _jsx(WindowStatusBar, { barStyle: "light-content" }) : null, _jsxs(View, { accessibilityViewIsModal: true, ...(props.closing ? { pointerEvents: "none" } : {}), style: { flex: 1, paddingTop: props.safeAreaInsets.top, paddingBottom: props.safeAreaInsets.bottom }, children: [_jsxs(Animated.View, { style: [{ ...controlInsets, flexDirection: "row", justifyContent: "flex-start" }, chromeStyle], children: [_jsx(IconButton, { label: props.closeLabel, tone: "ghost", onPress: props.onClose, children: _jsx(LucideGlyph, { icon: X, size: glyph[iconButtonRecipe.sizes.medium.glyph], color: theme.colors.text }) }), props.actions ? _jsx(View, { style: { flex: 1, alignItems: "flex-end" }, children: props.actions }) : null] }), props.inspection ? _jsx(View, { style: controlInsets, children: _jsx(SegmentedControl, { label: props.inspection.labels.mode, value: props.inspection.mode, onValueChange: props.inspection.onModeChange, items: [{ value: "fit", label: props.inspection.labels.fit }, { value: "double", label: props.inspection.labels.double }, { value: "pixels", label: props.inspection.labels.pixels }] }) }) : null, props.inspection ? _jsx(ImageInspection, { config: props.inspection, imageSize: { width: props.items[currentIndex].width, height: props.items[currentIndex].height }, controlsInset: controlInsets, feedbackLabels: { loading: props.loadingLabel, error: props.errorLabel, retry: props.retryLabel }, renderImage: (width, height, report) => _jsx(ViewerImage, { item: props.items[currentIndex], width: width, height: height, renderImage: props.renderImage, onImageStatusChange: event => { report(event.status); reportImageStatus(event); } }) }, `${currentIndex}:${props.inspection.mode}`) : _jsxs(View, { ref: stageRef, style: { flex: 1 }, onLayout: event => fitStage(event.nativeEvent.layout), children: [_jsx(Animated.View, { style: [{ flex: 1 }, photoStyle], children: _jsx(Gallery, { data: [...props.items], initialIndex: currentIndex, keyExtractor: item => item.id, rtl: theme.environment.direction === "rtl", onIndexChange: change, onVerticalPull: onVerticalPull, snapTimingConfig: { duration: theme.environment.reducedMotion ? 0 : 250 }, renderItem: item => _jsx(ViewerImage, { item: item, width: viewport.width, height: viewport.height, renderImage: props.renderImage, onImageStatusChange: reportImageStatus }, item.uri) }, galleryKey) }), currentStatus !== "ready" ? _jsx(View, { pointerEvents: "box-none", style: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "center", alignItems: "center", ...controlInsets }, children: _jsx(Surface, { padding: "md", children: currentStatus === "error" ? _jsxs(View, { children: [_jsx(Text, { accessibilityLiveRegion: "assertive", children: props.errorLabel }), _jsx(Button, { growWithContent: true, onPress: resetImages, children: props.retryLabel })] })
                                        : _jsx(Spinner, { label: props.loadingLabel }) }) }) : null] }), _jsxs(Animated.View, { style: [{ flexDirection: "row", alignItems: "center", gap: theme.tokens.spacing.sm, ...controlInsets, paddingTop: theme.tokens.spacing.sm }, chromeStyle], children: [props.items.length > 1 ? _jsx(IconButton, { label: props.previousLabel, tone: "ghost", disabled: currentIndex === 0, onPress: () => navigate(currentIndex - 1), children: _jsx(ChevronGlyph, { direction: "start", size: glyph[iconButtonRecipe.sizes.medium.glyph], color: theme.colors.text }) }) : null, _jsxs(View, { style: { flex: 1, minWidth: 0 }, children: [caption ? _jsx(Text, { variant: "caption", align: "center", numberOfLines: 2, accessibilityLiveRegion: "polite", children: caption })
                                        // Paging still says which photo came.
                                        : _jsx(View, { accessible: true, accessibilityLabel: currentItem.label, accessibilityLiveRegion: "polite", style: { position: "absolute", width: 1, height: 1, overflow: "hidden" } }), props.items.length > 1 ? _jsx(Text, { variant: "caption", tone: "muted", numeric: "tabular", align: "center", children: `${currentIndex + 1}/${props.items.length}` }) : null] }), props.items.length > 1 ? _jsx(IconButton, { label: props.nextLabel, tone: "ghost", disabled: currentIndex >= props.items.length - 1, onPress: () => navigate(currentIndex + 1), children: _jsx(ChevronGlyph, { direction: "end", size: glyph[iconButtonRecipe.sizes.medium.glyph], color: theme.colors.text }) }) : null] })] })] });
}
export const PhotoAttachmentField = createPhotoAttachmentField(ImageViewer);
export const AttachedPhoto = createAttachedPhoto(ImageViewer);
//# sourceMappingURL=image-viewer.js.map