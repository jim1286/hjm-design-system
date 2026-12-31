import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, Image, Platform, View, useWindowDimensions, type ModalProps } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Gallery, type VerticalPullOptions } from "react-native-zoom-toolkit";
import { containerDefaults, containerRecipe } from "@hjmds/design-contracts/components/container";
import { Spinner } from "./internal/spinner.js";
import { OverlayPresenter, type OverlayPresenterProps } from "./internal/overlay-containment.js";
import { useParkedQuestions } from "./internal/overlay-nesting.js";
import { useOverlayGate } from "./internal/overlay-gate.js";
import { useViewerDismissal, type ImageViewerDismissDetail } from "./internal/viewer-dismissal.js";
import { useOverlayContainment } from "./internal/overlay-region-context.js";
import { WindowStatusBar } from "./internal/window-status-bar.js";
import { Button, IconButton } from "./actions.js";
import { SegmentedControl } from "./inputs.js";
import { ImageInspection, type ImageViewerInspection } from "./internal/image-inspection.js";
export type { ImageViewerInspection } from "./internal/image-inspection.js";
export { ImageViewerTrigger, type ImageViewerTriggerProps } from "./internal/image-viewer-trigger.js";
// Profile-photo framing shares this subpath: it needs the same optional gesture peers (2026-10-29).
export { CircularPhotoCropper, type CircularPhotoCropperProps } from "./internal/circular-photo-cropper.js";
import { createAttachedPhoto, createPhotoAttachmentField } from "./internal/photo-attachment.js";
import { Surface, Text } from "./primitives.js";
import X from "lucide-react-native/icons/x";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { glyph } from "@hjmds/design-contracts/foundations";
import { iconButtonRecipe } from "@hjmds/design-contracts/recipes";
import { HjmNativeProvider, useHjmNativeTheme } from "./provider.js";
import { useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";

export type ImageViewerItem = {
  id: string; uri: string;
  /** The photo's name: what a screen reader says, and the line under the photo unless `caption` says otherwise. */
  label: string;
  /** The line under the photo. Omitted, `label` is drawn; null draws none, for photos whose name says nothing to a sighted reader. */
  caption?: string | null;
  width?: number; height?: number;
};
export type ImageViewerImageStatus = "loading" | "ready" | "error";
export type ImageViewerImageRenderProps = Readonly<{
  item: ImageViewerItem;
  width: number;
  height: number;
  /** Product host readiness: Expo hosts can use onDisplay instead of onLoad. */
  onReady: () => void;
  onError: () => void;
}>;
export type ImageViewerImageStatusEvent = Readonly<{
  item: ImageViewerItem;
  status: ImageViewerImageStatus;
}>;
export type ImageViewerProps = {
  open: boolean;
  /** Product photo actions, such as reporting; modal framing stays shared. */
  actions?: ReactNode;
  items: readonly ImageViewerItem[];
  initialIndex?: number;
  /** Exact-size review requires positive intrinsic width/height on every item. */
  inspection?: ImageViewerInspection;
  /** The frame, feedback and retry remain HJM-owned; caching/display belong to the host. */
  renderImage?: (props: ImageViewerImageRenderProps) => ReactNode;
  /** Per mounted image, including offscreen pages. Not an export approval or visibility proof. */
  onImageStatusChange?: (event: ImageViewerImageStatusEvent) => void;
  onClose: () => void;
  /**
   * The viewer is gone from the screen; called once for each closing, as Sheet `onDismissComplete`. Focus a field or open
   * another overlay here, not in `onClose`: its window is still up then. Keep the viewer rendered with `open={false}`, or
   * there is nothing left to tell. `left`: another screen is in front by now, so clean up only.
   */
  onDismissComplete?: (detail: ImageViewerDismissDetail) => void;
  /** Called once as the viewer opens, or starts over with other photos, with the photo it starts at; then whenever the photo changes. */
  onIndexChange?: (index: number) => void;
  safeAreaInsets: { top: number; bottom: number; left?: number; right?: number };
  /** Default: every orientation the app allows. Allowed orientations still depend on the product manifest and OS rotation lock. */
  supportedOrientations?: ModalProps["supportedOrientations"];
  closeLabel: string;
  previousLabel: string;
  nextLabel: string;
  loadingLabel: string;
  errorLabel: string;
  retryLabel: string;
};

type ViewerImageProps = {
  item: ImageViewerItem; width: number; height: number;
  renderImage?: ImageViewerProps["renderImage"];
  onImageStatusChange?: ImageViewerProps["onImageStatusChange"];
};

function ViewerImage({ item, width, height, renderImage, onImageStatusChange }: ViewerImageProps) {
  const [status, setStatus] = useState<ImageViewerImageStatus>("loading");
  const currentStatus = useRef<ImageViewerImageStatus>("loading");
  const alive = useRef(false);
  const notify = useRef(onImageStatusChange);
  useLayoutEffect(() => { notify.current = onImageStatusChange; });
  useLayoutEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => { notify.current?.({ item, status }); }, [item.id, item.uri, status]);
  const report = (next: "ready" | "error") => {
    // Failure is terminal until explicit retry. Some native hosts can emit both
    // load/display and error callbacks for an old request; the last one must not win.
    if (!alive.current || currentStatus.current === "error" || currentStatus.current === next) return;
    currentStatus.current = next;
    setStatus(next);
  };
  const onReady = () => report("ready");
  const onError = () => report("error");
  return <View style={{ width, height, justifyContent: "center", alignItems: "center" }}>
    {renderImage ? renderImage({ item, width, height, onReady, onError }) :
      <Image source={{ uri: item.uri }} accessibilityLabel={item.label}
        resizeMode="contain" style={{ width, height }} onLoad={onReady} onError={onError} />}
  </View>;
}

function validateImageViewer(props: ImageViewerProps) {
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
export function ImageViewer(props: ImageViewerProps) {
  const { shown, capture } = useOverlayGate({ open: props.open, notifyLeave: () => props.onClose() });
  if (shown) validateImageViewer(props);
  const [view, setView] = useState({ up: shown, mounted: shown, visit: 0 });
  // Opened again on its way down, it waits for the old window.
  const current = shown && !view.up && !view.mounted ? { up: true, mounted: true, visit: view.visit + 1 }
    : !shown && view.up ? { ...view, up: false } : view;
  if (current !== view) setView(current);
  // Owners often empty `items` as they close; the closing window keeps the photos it showed. `actions` stays live: a
  // question opened from it is closed by the same owner, and frozen it would never hear of it.
  const last = useRef(props);
  if (current.up) last.current = props;
  const down = useViewerDismissal({ open: props.open, shown, up: current.up, mounted: current.mounted, capture, onDismissComplete: props.onDismissComplete,
    unmount: () => setView(previous => previous.up ? previous : { ...previous, mounted: false }) });
  const closing = current.mounted && !current.up;
  // Kept here, not by the window: that one goes with the viewer, and a question opened from `actions` may outlive it.
  const parked = useParkedQuestions(current.up);
  if (!current.mounted) return null;
  const { onImageStatusChange, onIndexChange, ...photos } = last.current;
  // A closed viewer reports nothing more to its product.
  const session: ImageViewerProps = closing ? { ...photos, actions: props.actions, onClose: () => undefined } : last.current;
  // Structured identity avoids delimiter collisions in product IDs/URIs. A replaced
  // collection must retire image callbacks as well as reset the gesture engine.
  // Photo presentation stays black in every product and system theme (2026-10-23 shared photo viewer request). Only
  // `bg` is HJM's: `extend` keeps the product's dark roles for its controls and `actions` slot, which `replace` reset
  // to HJM defaults (2026-12-07, same cause as CircularPhotoCropper).
  return <HjmNativeProvider theme="dark" brandPalette={{ dark: { bg: "#000000" } }} brandPaletteMode="extend">
    <ImageViewerWindow parked={parked} visible={!closing} onDismiss={down}
      onRequestClose={session.onClose} supportedOrientations={session.supportedOrientations}>
      <ImageViewerSession key={JSON.stringify([current.visit, session.items.map(item => [item.id, item.uri, item.width, item.height])])} {...session} closing={closing} />
    </ImageViewerWindow>
  </HjmNativeProvider>;
}

/**
 * Inside an OverlayRegion the viewer fills the region (the caller passes the region's safeAreaInsets); outside it is a
 * full-screen Modal. Apart from the session, so replacing the photos does not take the window down and up again.
 */
function ImageViewerWindow({ children, ...props }: Pick<OverlayPresenterProps, "parked" | "visible" | "onDismiss" | "onRequestClose" | "supportedOrientations"> & Readonly<{ children: ReactNode }>) {
  const { environment } = useHjmNativeTheme();
  return <OverlayPresenter {...props} presentationStyle="fullScreen" animationType={environment.reducedMotion ? "none" : "fade"}>{children}</OverlayPresenter>;
}

/**
 * 2026-10-30 user request: pulling an unzoomed photo down closes the viewer, like photo viewers elsewhere. The photo
 * follows the finger and the chrome fades; a short pull springs back. Zoomed photos pan instead (Zoom Toolkit only
 * reports a vertical pull at the resting scale). The close button stays the accessible way out.
 */
const PULL_CLOSE_DISTANCE = 120;
const PULL_CLOSE_VELOCITY = 900;

function ImageViewerSession(props: ImageViewerProps & Readonly<{ closing: boolean }>) {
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
  const stageRef = useRef<ComponentRef<typeof View>>(null), stageMeasured = useRef(false);
  const fitStage = (stage: Readonly<{ width: number; height: number }>) => {
    if (stage.width <= 0 || stage.height <= 0) return;
    stageMeasured.current = true;
    setViewport(previous => previous.width === stage.width && previous.height === stage.height ? previous : { width: stage.width, height: stage.height });
  };
  useMeasureBeforePaint(stageRef, () => !stageMeasured.current, fitStage);
  const [index, setIndex] = useState(props.initialIndex ?? 0);
  const [galleryKey, setGalleryKey] = useState(0);
  const [statuses, setStatuses] = useState<ReadonlyMap<string, ImageViewerImageStatus>>(new Map());
  const currentIndex = Math.min(index, props.items.length - 1);
  // Gallery tells its index again whenever it is handed a new callback, which is every render (Zoom Toolkit 5.1.1).
  // The product hears of a change only, and of the photo each session starts at: opened again or given other photos, the
  // viewer is back at `initialIndex` while the product still held the number of the photo last seen (2026-12-26).
  const reported = useRef<number | null>(null);
  const report = (next: number) => {
    if (reported.current === next) return;
    reported.current = next;
    props.onIndexChange?.(next);
  };
  useEffect(() => { report(index); }, []);
  const change = (next: number) => { setIndex(next); report(next); };
  // Accessible buttons remount at the selected index; paging must not require a swipe.
  // Gallery uses a short paging transition; reduced motion removes it entirely.
  const resetImages = () => { setStatuses(new Map()); setGalleryKey(value => value + 1); };
  const navigate = (next: number) => { change(next); resetImages(); };
  const currentItem = props.items[currentIndex]!;
  const caption = currentItem.caption === undefined ? currentItem.label : currentItem.caption?.trim();
  const currentStatus = statuses.get(props.items[currentIndex]!.id) ?? "loading";
  useEffect(() => {
    if (currentStatus === "error" && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(props.errorLabel);
  }, [currentStatus, currentIndex, props.errorLabel]);
  const pull = useSharedValue(0);
  const reducedMotion = theme.environment.reducedMotion;
  const onClose = props.onClose;
  const onVerticalPull = ({ translateY, released, velocityY }: VerticalPullOptions) => {
    "worklet";
    // Only a downward pull closes; an upward pull just springs back.
    const down = Math.max(0, translateY);
    if (!released) { pull.value = down; return; }
    if (down > PULL_CLOSE_DISTANCE || velocityY > PULL_CLOSE_VELOCITY) scheduleOnRN(onClose);
    else pull.value = reducedMotion ? 0 : withTiming(0, { duration: 200 });
  };
  const photoStyle = useAnimatedStyle(() => ({ transform: [{ translateY: pull.value },
    { scale: interpolate(pull.value, [0, PULL_CLOSE_DISTANCE * 3], [1, 0.85], "clamp") }] }));
  const chromeStyle = useAnimatedStyle(() => ({ opacity: interpolate(pull.value, [0, PULL_CLOSE_DISTANCE], [1, 0.2], "clamp") }));
  const reportImageStatus = (event: ImageViewerImageStatusEvent) => {
    setStatuses(previous => new Map(previous).set(event.item.id, event.status));
    props.onImageStatusChange?.(event);
  };
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
    {/* The black runs under the status bar in every theme, and a window keeps the app's dark glyphs (2026-12-25 Spint,
        Android). In a region the bar is the host's unless the region itself reaches it. */}
    {containment === null || props.safeAreaInsets.top > 0 ? <WindowStatusBar barStyle="light-content" /> : null}
    <View accessibilityViewIsModal {...(props.closing ? { pointerEvents: "none" as const } : {})} style={{ flex: 1, paddingTop: props.safeAreaInsets.top, paddingBottom: props.safeAreaInsets.bottom }}>
      {/* Controls and caption share the page gutter (Container's default); they
          ran edge to edge and the caption touched the screen edge (2026-09-30
          audit). The image area stays full-bleed so zoom keeps the whole width. */}
      <Animated.View style={[{ ...controlInsets, flexDirection: "row", justifyContent: "flex-start" }, chromeStyle]}>
        <IconButton label={props.closeLabel} tone="ghost" onPress={props.onClose}><LucideGlyph icon={X} size={glyph[iconButtonRecipe.sizes.medium.glyph]} color={theme.colors.text} /></IconButton>
        {props.actions ? <View style={{ flex: 1, alignItems: "flex-end" }}>{props.actions}</View> : null}
      </Animated.View>
      {props.inspection ? <View style={controlInsets}><SegmentedControl label={props.inspection.labels.mode}
        value={props.inspection.mode} onValueChange={props.inspection.onModeChange}
        items={[{ value: "fit", label: props.inspection.labels.fit }, { value: "double", label: props.inspection.labels.double }, { value: "pixels", label: props.inspection.labels.pixels }]} /></View> : null}
      {props.inspection ? <ImageInspection key={`${currentIndex}:${props.inspection.mode}`} config={props.inspection}
        imageSize={{ width: props.items[currentIndex]!.width!, height: props.items[currentIndex]!.height! }} controlsInset={controlInsets}
        feedbackLabels={{ loading: props.loadingLabel, error: props.errorLabel, retry: props.retryLabel }}
        renderImage={(width, height, report) => <ViewerImage item={props.items[currentIndex]!} width={width} height={height}
          renderImage={props.renderImage} onImageStatusChange={event => { report(event.status); reportImageStatus(event); }} />} /> : <View ref={stageRef} style={{ flex: 1 }} onLayout={event => fitStage(event.nativeEvent.layout)}>
        <Animated.View style={[{ flex: 1 }, photoStyle]}><Gallery key={galleryKey} data={[...props.items]} initialIndex={currentIndex} keyExtractor={item => item.id}
          rtl={theme.environment.direction === "rtl"} onIndexChange={change} onVerticalPull={onVerticalPull}
          snapTimingConfig={{ duration: theme.environment.reducedMotion ? 0 : 250 }}
          renderItem={item => <ViewerImage key={item.uri} item={item} width={viewport.width} height={viewport.height}
            renderImage={props.renderImage} onImageStatusChange={reportImageStatus} />} /></Animated.View>
        {/* Zoom Toolkit places a gesture layer above its rendered images. Keep feedback
            beside Gallery, not inside renderItem, so retry receives actual native touches.
            An opaque semantic surface keeps the copy legible over decoded photo pixels. */}
        {currentStatus !== "ready" ? <View pointerEvents="box-none" style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "center", alignItems: "center", ...controlInsets }}>
          <Surface padding="md">
            {currentStatus === "error" ? <View><Text accessibilityLiveRegion="assertive">{props.errorLabel}</Text><Button growWithContent onPress={resetImages}>{props.retryLabel}</Button></View>
              : <Spinner label={props.loadingLabel} />}
          </Surface>
        </View> : null}
      </View>}
      {/* Gallery navigation is neutral chrome, not three stacked primary actions (BurnTok image QA, 2026-10-20). */}
      <Animated.View style={[{ flexDirection: "row", alignItems: "center", gap: theme.tokens.spacing.sm, ...controlInsets, paddingTop: theme.tokens.spacing.sm }, chromeStyle]}>
        {props.items.length > 1 ? <IconButton label={props.previousLabel} tone="ghost" disabled={currentIndex === 0} onPress={() => navigate(currentIndex - 1)}><ChevronGlyph direction="start" size={glyph[iconButtonRecipe.sizes.medium.glyph]} color={theme.colors.text} /></IconButton> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          {caption ? <Text variant="caption" align="center" numberOfLines={2} accessibilityLiveRegion="polite">{caption}</Text>
            // Paging still says which photo came.
            : <View accessible accessibilityLabel={currentItem.label} accessibilityLiveRegion="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }} />}
          {props.items.length > 1 ? <Text variant="caption" tone="muted" numeric="tabular" align="center">{`${currentIndex + 1}/${props.items.length}`}</Text> : null}
        </View>
        {props.items.length > 1 ? <IconButton label={props.nextLabel} tone="ghost" disabled={currentIndex >= props.items.length - 1} onPress={() => navigate(currentIndex + 1)}><ChevronGlyph direction="end" size={glyph[iconButtonRecipe.sizes.medium.glyph]} color={theme.colors.text} /></IconButton> : null}
      </Animated.View>
    </View>
  </GestureHandlerRootView>;
}

// One optional photo under written content (2026-11-03, Spint marks and Diairy letters). It opens this viewer, so it
// shares the subpath and its optional peers; the factory hands ImageViewer over without an import cycle.
export type { AttachedPhotoProps, PhotoAttachmentFieldProps, PhotoAttachmentImageHost, PhotoAttachmentLabels, PhotoAttachmentPhoto, PhotoAttachmentViewerLabels } from "./internal/photo-attachment.js";
export const PhotoAttachmentField = createPhotoAttachmentField(ImageViewer);
export const AttachedPhoto = createAttachedPhoto(ImageViewer);
