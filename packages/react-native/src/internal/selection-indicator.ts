import { spring } from "@hjmds/design-contracts/foundations";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, AppState, type LayoutChangeEvent } from "react-native";

import { useHjmNativeTheme } from "../provider.js";
import { isWebRenderer } from "./web-a11y.js";

export type SelectionRect = Readonly<{ x: number; y: number; width: number; height: number }>;
const edges = ["x", "y", "width", "height"] as const;

type SelectionIndicatorOptions = Readonly<{
  /** Selected item, or null when nothing is selected. */
  selected: string | null;
  /** Ids of the items on screen. The place of one that has been taken away is another item's now. */
  items: readonly string[];
  /** `none` keeps the selection paint on the item itself; `measured` is then false and no indicator is drawn. */
  motion: "none" | "slide";
  /** The mark's own box inside the measured item, for example an underline along its bottom edge. */
  resolveRect?: (item: SelectionRect) => SelectionRect;
}>;

type SelectionIndicator = Readonly<{
  /** Measured boxes by item id, relative to the element that holds both the items and the mark. */
  rects: Readonly<Record<string, SelectionRect>>;
  onItemLayout: (id: string) => (event: LayoutChangeEvent) => void;
  /**
   * Whether to draw the travelling mark. Until the selected item has been measured the item paints its own selection,
   * so the first frame is already right and the mark appears exactly on top of it.
   */
  measured: boolean;
  /** Whether the item's copy takes the selected colour: it follows the mark, not the tap, so ink never precedes its fill. */
  isPainted: (id: string) => boolean;
  /** Position and size of the mark; spread into an `Animated.View` inside a `PhysicalLayer`, together with its paint. */
  style: Readonly<{ position: "absolute"; left: Animated.Value; top: Animated.Value; width: Animated.Value; height: Animated.Value }>;
}>;

/** What is read of a web element. Written out because this package builds without the DOM types. */
type WebNode = Readonly<{
  isConnected: boolean; parentElement: WebNode | null; offsetParent: WebNode | null;
  offsetLeft: number; offsetTop: number; offsetWidth: number; offsetHeight: number;
  clientLeft: number; clientTop: number; scrollLeft: number; scrollTop: number;
}>;

/** The box `onLayout` gives on the web renderer, read at once. Null while the browser has no layout for it. */
function webRect(node: WebNode): SelectionRect | null {
  const parent = node.parentElement;
  if (!parent || node.offsetParent !== parent || node.offsetWidth <= 0 || node.offsetHeight <= 0) return null;
  return {
    x: node.offsetLeft + parent.clientLeft - parent.scrollLeft, y: node.offsetTop + parent.clientTop - parent.scrollTop,
    width: node.offsetWidth, height: node.offsetHeight,
  };
}

/** One selection mark that slides between measured items (SegmentedControl, Tabs). */
export function useSelectionIndicator({ selected, items, motion, resolveRect }: SelectionIndicatorOptions): SelectionIndicator {
  const { reducedMotion } = useHjmNativeTheme().environment;
  const slides = motion === "slide";
  const [rects, setRects] = useState<Record<string, SelectionRect>>({});
  const item = selected === null ? undefined : rects[selected];
  const target = item && (resolveRect ? resolveRect(item) : item);
  const [position] = useState(() => ({
    x: new Animated.Value(0), y: new Animated.Value(0), width: new Animated.Value(0), height: new Animated.Value(0),
  }));
  // Item under the mark's centre while it travels.
  const [covered, setCovered] = useState(selected);
  const layout = useRef({ rects, items, resolveRect });
  layout.current = { rects, items, resolveRect };
  const place = (id: string, next: SelectionRect) => setRects(previous => {
    const old = previous[id];
    return old && edges.every(edge => old[edge] === next[edge]) ? previous : { ...previous, [id]: next };
  });
  // Native reports an item that only moved. The web renderer watches sizes alone, so with an earlier item removed, or a
  // right-to-left row widened, the others kept their old places and the mark stood under none of them (2026-12-25). There
  // every item is read again whenever one reports and after every commit.
  const webNodes = useRef(new Map<string, WebNode>());
  const placeAll = () => {
    for (const [id, node] of webNodes.current) {
      if (!node.isConnected) { webNodes.current.delete(id); continue; }
      const rect = webRect(node);
      if (rect) place(id, rect);
    }
  };
  useLayoutEffect(() => { if (isWebRenderer) placeAll(); });
  const placed = useRef<string | null>(null);
  const travelling = useRef(false);

  useEffect(() => {
    const current = { x: 0, y: 0, width: 0, height: 0 };
    const listeners = edges.map(edge => position[edge].addListener(({ value }) => {
      current[edge] = value;
      if (!travelling.current) return;
      const x = current.x + current.width / 2, y = current.y + current.height / 2;
      const under = Object.entries(layout.current.rects).find(([id, rect]) => {
        if (!layout.current.items.includes(id)) return false;
        const box = layout.current.resolveRect ? layout.current.resolveRect(rect) : rect;
        return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
      });
      setCovered(under?.[0] ?? null);
    }));
    return () => edges.forEach((edge, index) => position[edge].removeListener(listeners[index]!));
  }, [position]);

  const { x, y, width, height } = target ?? {};
  useEffect(() => {
    if (!slides || selected === null || x === undefined || y === undefined || width === undefined || height === undefined) {
      placed.current = null; travelling.current = false; setCovered(selected);
      return;
    }
    const rect = { x, y, width, height };
    const settle = () => {
      travelling.current = false;
      for (const edge of edges) { position[edge].stopAnimation(); position[edge].setValue(rect[edge]); }
      setCovered(selected);
    };
    // The heavier selected label changes the item's width right after the tap. A mark already on its way takes the new
    // target; one at rest follows a relayout (rotation, new labels) at once.
    const moves = placed.current !== null && (placed.current !== selected || travelling.current);
    placed.current = selected;
    if (!moves || reducedMotion || AppState.currentState !== "active") { settle(); return; }
    travelling.current = true;
    // Width and height follow measured text and wrapping, so this stays on the layout driver instead of scaling.
    // Each value is redirected without stopping it first, so a second tap continues at the current speed.
    let remaining: number = edges.length;
    for (const edge of edges) {
      Animated.spring(position[edge], {
        toValue: rect[edge], ...spring.move, restDisplacementThreshold: 0.1, restSpeedThreshold: 0.1, useNativeDriver: false,
      }).start(({ finished }) => { if (finished && --remaining === 0) settle(); });
    }
    const subscription = AppState.addEventListener("change", state => { if (state !== "active") settle(); });
    return () => subscription.remove();
  }, [slides, selected, x, y, width, height, reducedMotion, position]);

  useEffect(() => () => { travelling.current = false; for (const edge of edges) position[edge].stopAnimation(); }, [position]);

  const measured = slides && target !== undefined;
  return {
    rects,
    onItemLayout: id => ({ nativeEvent }) => {
      const { x, y, width, height } = nativeEvent.layout;
      if (width <= 0 || height <= 0) return;
      place(id, { x, y, width, height });
      if (!isWebRenderer) return;
      webNodes.current.set(id, (nativeEvent as unknown as { target: WebNode }).target);
      placeAll();
    },
    measured,
    isPainted: id => (measured && !reducedMotion ? covered : selected) === id,
    style: { position: "absolute", left: position.x, top: position.y, width: position.width, height: position.height },
  };
}
