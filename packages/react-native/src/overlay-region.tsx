// Contained overlays (docs/design/utilverse/CONTAINED_OVERLAY_DESIGN.md §2, 2026-12-08). A host that runs someone
// else's UI inside part of its window (Utilverse mini-apps) needs that UI's Sheet, Dialog, AlertDialog, Menu and
// ImageViewer to stay inside that part: as window-level Modals they covered the host's top bar and could paint a fake
// one. Everything below `OverlayRegion` presents in the region's own layer and is clipped to the region.
//
// This is the only HJM module that imports react-native-teleport (an optional peer), so it is its own subpath and is
// not re-exported from the root entry: an app without the peer would fail to bundle the root.
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentRef,
  type ReactNode,
} from "react";
import { BackHandler, StyleSheet, TextInput, View } from "react-native";
import { Portal as TeleportPortal, PortalHost, PortalProvider } from "react-native-teleport";

import type { HjmCompositionStyleProp } from "./composition-style.js";
import { KeyboardAvoidanceContext, NestedKeyboardOwnersContext } from "./keyboard.js";
import { createRegionKeyboardOwnership, RegionKeyboardOwnershipContext } from "./internal/region-keyboard-ownership.js";
import {
  OverlayContainmentContext,
  type OverlayContainment,
  type OverlayContainmentEntry,
} from "./internal/overlay-region-context.js";
import { isWebRenderer } from "./internal/web-a11y.js";

export type OverlayRegionProps = Readonly<{
  /** The region's content. HJM overlays opened anywhere below present in the region's layer. */
  children: ReactNode;
  /**
   * How far system UI covers each edge of the region. Pass the window inset only for edges that touch the window
   * (a region under the host's top bar passes top 0). Required: the region cannot know where it sits in the window,
   * and a default would either pad the status bar twice or leave the home indicator uncovered.
   */
  safeAreaInsets: Readonly<{ top: number; right: number; bottom: number; left: number }>;
  /** Whether the region is in front. A region that is not takes no Android back press. Default true. */
  active?: boolean;
  /**
   * Called when the region goes from nothing open to an overlay open, and back. A host whose own controls sit beside the
   * region (a docked panel under a preview) can step aside so the overlay gets the region's height: Utilverse's draft
   * screen left a mini-app's Sheet two or three lines (2026-12-18 QA round 15). Not called for the region's first
   * state while nothing is open.
   */
  onOpenChange?: (open: boolean) => void;
  /** Placement only (default `flex: 1`). */
  layoutStyle?: HjmCompositionStyleProp;
}>;

type OverlayStack = Readonly<{
  register(entry: OverlayContainmentEntry): () => void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): readonly OverlayContainmentEntry[];
  isTopmost(entry: OverlayContainmentEntry): boolean;
  isOpen(entry: OverlayContainmentEntry): boolean;
}>;

// Open order is stack order: a presenter registers (and mounts its portal) only while visible, and teleport appends
// portals that arrive in later commits after earlier ones, so the last registered entry is also drawn on top. A
// presenter nested in another waits for that one to register, so nesting never depends on effect order.
function createOverlayStack(): OverlayStack {
  let entries: readonly OverlayContainmentEntry[] = [];
  const listeners = new Set<() => void>();
  const publish = (next: readonly OverlayContainmentEntry[]) => {
    entries = next;
    for (const listener of [...listeners]) listener();
  };
  return {
    register(entry) {
      publish([...entries.filter((item) => item !== entry), entry]);
      return () => {
        if (entries.includes(entry)) publish(entries.filter((item) => item !== entry));
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => entries,
    isTopmost: (entry) => entries[entries.length - 1] === entry,
    isOpen: (entry) => entries.includes(entry),
  };
}

type LayerFrame = Readonly<{ y: number; width: number; height: number }>;

/**
 * Keeps HJM overlays opened below it (Sheet, Dialog, AlertDialog, Menu, ImageViewer and what opens them: Select,
 * DatePicker, TimePicker) inside this view instead of the window. Outside a region they stay window-level Modals.
 *
 * While an overlay is open the region blocks touches to its content, hides the content from screen readers, sends
 * Android back to the topmost overlay, and gives overlays its own safe-area insets and keyboard viewport. What is
 * outside the region (a host top bar) stays visible, pressable and reachable by screen readers. ImmersiveOverlay,
 * ContextMenu, message reactions and the photo cropper are still window-level (overlay-stack.md).
 *
 * Grid and DescriptionList/StatisticGroup breakpoints, ToastRegion and FloatingActionButton read the region's measured
 * size instead of the window's. Which public exports present where is listed in `@hjmds/react-native/embeddability.json`.
 */
export function OverlayRegion({ children, safeAreaInsets, active = true, onOpenChange, layoutStyle }: OverlayRegionProps) {
  // The teleport host registry is process-wide by name, and two hosts sharing one name is undefined behaviour, so
  // every mounted region gets its own name.
  const hostName = `hjm-overlay-region${useId()}`;
  const [stack] = useState(createOverlayStack);
  const entries = useSyncExternalStore(stack.subscribe, stack.getSnapshot, stack.getSnapshot);
  const open = entries.length > 0;
  const openChange = useRef(onOpenChange);
  openChange.current = onOpenChange;
  const reported = useRef(false);
  useEffect(() => {
    if (reported.current === open) return;
    reported.current = open;
    openChange.current?.(open);
  }, [open]);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const [layerFrame, setLayerFrame] = useState<LayerFrame | null>(null);
  // A field in the region owns the keyboard while it has focus: a keyboard-avoiding layout around the region stays put
  // and the region's own overlays and screens meet the keyboard against the region (NestedKeyboardOwnersContext).
  const keyboardOwners = useContext(NestedKeyboardOwnersContext);
  const [claimKey] = useState(() => ({}));
  useEffect(() => () => keyboardOwners?.claim(claimKey, false), [claimKey, keyboardOwners]);
  // The field that took focus, and whether it still has it by React Native's own record. A focused field that unmounts
  // (a sheet closing on its save) is blurred by React Native from the unmount, and the native blur event then has no
  // component to reach, so onBlur never comes; the claim holds only while that record names the field. 2026-12-18
  // Utilverse QA round 19 다1: after a preview sheet was saved with its number field focused, the draft page's 고치기
  // field stayed under the keyboard and the preview's own footer rose over it instead.
  const focusedField = useRef<unknown>(null);
  const [holds] = useState(() => () => focusedField.current !== null && TextInput.State.currentlyFocusedInput() === focusedField.current);
  // The other side of that claim, for the layouts inside: with an avoiding layout around the region, a keyboard raised
  // outside it is that layout's, and the region's screens leave it alone (RegionKeyboardOwnershipContext).
  const [ownership] = useState(() => createRegionKeyboardOwnership(holds));
  const claimKeyboard = (field: unknown) => {
    focusedField.current = field;
    ownership.set(field !== null);
    keyboardOwners?.claim(claimKey, field !== null, holds);
  };

  // Keyboards report window coordinates; the layer (an absolute fill of this root) is compared with them. Its size is
  // also the viewport layout below reads instead of the window (useRegionViewport).
  const measure = useCallback(() => {
    rootRef.current?.measureInWindow((_x, y, width, height) => {
      setLayerFrame((previous) => (previous?.y === y && previous.width === width && previous.height === height
        ? previous
        : { y, width, height }));
    });
  }, []);
  // The root may have moved without resizing since its last layout (a bar above it changed); re-read on open.
  useEffect(() => {
    if (open) measure();
  }, [open, measure]);

  useEffect(() => {
    const topmost = entries[entries.length - 1];
    if (!active || !topmost) return;
    // Re-registered whenever the stack changes, so it is the newest listener and runs before a host navigator's
    // (BackHandler calls the newest first). The press is consumed even when the overlay refuses to close (busy, not
    // dismissible): a Modal's onRequestClose swallowed it the same way.
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      topmost.requestClose();
      return true;
    });
    return () => subscription.remove();
  }, [active, entries]);

  const Portal = useMemo(() => {
    function RegionPortal({ children: content }: Readonly<{ children: ReactNode }>) {
      return <TeleportPortal hostName={hostName}>{content}</TeleportPortal>;
    }
    return RegionPortal;
  }, [hostName]);
  const { top, right, bottom, left } = safeAreaInsets;
  const containment = useMemo<OverlayContainment>(
    () => ({
      Portal,
      safeAreaInsets: { top, right, bottom, left },
      layerFrame,
      register: stack.register,
      subscribe: stack.subscribe,
      isTopmost: stack.isTopmost,
      isOpen: stack.isOpen,
    }),
    [Portal, top, right, bottom, left, layerFrame, stack],
  );

  return (
    // Clips everything below it, overlays and negative offsets included: a failed teleport also renders in place,
    // so it fails inward. Not collapsable, so the clip is a real native view.
    <View ref={rootRef} collapsable={false} onLayout={measure} style={[styles.root, layoutStyle, styles.clip]}>
      {/* Inside the region rather than the app root, so the product adds one component. The provider also mounts
          teleport's default `root` host; HJM never targets it, so the copies of several regions are inert. An app that
          portals to `root` itself would reach whichever copy registered last (overlay-stack.md). */}
      <PortalProvider>
        {/* Not collapsable: if Fabric flattened this wrapper, a content view with elevation or zIndex would become a
            sibling of the layer and could rise above it on Android. */}
        <View
          collapsable={false}
          style={styles.content}
          // accessibilityViewIsModal is iOS-only and hides only siblings of the view that has it; hide the content
          // explicitly so both platforms read only the overlay.
          accessibilityElementsHidden={open}
          importantForAccessibility={open ? "no-hide-descendants" : "auto"}
          // Focus and blur bubble through the React tree, so a field in a portalled overlay reports here as well. In the
          // bubble phase, after the field's own handler has recorded the focus with React Native (TextInput.State),
          // which `holds` reads; in the capture phase that record still named the field focused before.
          onFocus={keyboardOwners ? (event: { target: unknown }) => claimKeyboard(event.target) : undefined}
          onBlur={keyboardOwners ? () => claimKeyboard(null) : undefined}
        >
          {/* The region is a viewport of its own, as at the window: its screens avoid the keyboard themselves instead of
              deferring to a layout around the region, and its fields do not report to that layout's other regions. */}
          <KeyboardAvoidanceContext.Provider value={false}><NestedKeyboardOwnersContext.Provider value={null}>
            <RegionKeyboardOwnershipContext.Provider value={keyboardOwners ? ownership : null}>
              <OverlayContainmentContext.Provider value={containment}>{children}</OverlayContainmentContext.Provider>
            </RegionKeyboardOwnershipContext.Provider>
          </NestedKeyboardOwnersContext.Provider></KeyboardAvoidanceContext.Provider>
        </View>
        {/* After the content, so it draws above it. teleport's host is box-none: empty, it lets touches through. */}
        <PortalHost name={hostName} style={StyleSheet.absoluteFill} />
      </PortalProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // On the Web `hidden` is still a scroller: focus going to an option of a sheet that has not risen yet scrolled the whole
  // region up and left it there (2026-12-25, Select in a Utilverse preview). `clip` cuts the same and cannot scroll.
  // React Native has no such value or type.
  clip: { overflow: isWebRenderer ? ("clip" as string as "hidden") : "hidden" },
  content: { flex: 1 },
});
