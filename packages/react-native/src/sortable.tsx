import { control, glyph } from "@hjmds/design-contracts/foundations";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, AppState, View } from "react-native";
import Sortable from "react-native-sortables";
import { reorderIntent, validateItems, type SortableItem, type SortableLabels, type ReorderIntent } from "@hjmds/design-contracts/components/interaction-adapters";
import { sortableRecipe } from "@hjmds/design-contracts/components/sortable";
import { IconButton } from "./actions.js";
import GripVertical from "lucide-react-native/icons/grip-vertical";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { useHaptics } from "./internal/haptics.js";
import { useHjmNativeTheme } from "./provider.js";

export type SortableCollectionProps = {
  items: readonly SortableItem[]; label: string; labels: SortableLabels;
  renderItem(item: SortableItem): ReactNode;
  onCommit(intent: ReorderIntent): void; onCancel?(): void; disabled?: boolean;
  /** Pass route focus when screens remain mounted across tabs; resets GH2 drag state. */
  active?: boolean;
  /**
   * `buttons` (default): grip at the start, the item, the move pair at the end. `handle`: the item, then a
   * quiet grip at the trailing edge, the iOS edit-mode list (2026-12-07 Utilverse home editing, where the move pair made
   * every row twice the height of a list row). One-step moves stay on the grip as adjustable actions for assistive
   * tech. Drag is off under reduced motion, so there `handle` shows the move pair too: it is then the only visible way
   * to reorder. Native only; Web keeps the move pair, which is its keyboard path.
   */
  presentation?: "buttons" | "handle";
};
export function SortableCollection(props: SortableCollectionProps) {
  validateItems(props.items);
  if (!props.label.trim()) throw new TypeError("SortableCollection needs a label");
  const { tokens, environment, colors } = useHjmNativeTheme();
  const haptics = useHaptics();
  const snapshot = useRef("");
  const dragging = useRef(false);
  const latest = useRef(props); latest.current = props;
  const [session, setSession] = useState(0);
  const handleOnly = props.presentation === "handle";
  const dragAvailable = !environment.reducedMotion;
  const showMoveButtons = !handleOnly || !dragAvailable;
  const signature = JSON.stringify(props.items);
  useEffect(() => {
    if (dragging.current) { dragging.current = false; latest.current.onCancel?.(); }
  }, [signature, props.active]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => {
      if (state !== "active") {
        if (dragging.current) { dragging.current = false; latest.current.onCancel?.(); }
        setSession(value => value + 1);
      }
    });
    return () => { sub.remove(); if (dragging.current) latest.current.onCancel?.(); };
  }, []);
  function commit(id: string, to: number, source: ReorderIntent["source"]) {
    if (props.disabled || props.active === false) return;
    const intent = reorderIntent(props.items, id, to, source);
    if (intent) {
      props.onCommit(intent);
      AccessibilityInfo.announceForAccessibility(props.labels.position(props.items[intent.fromIndex]!, to + 1, props.items.length));
    }
    // The engine keeps temporary order even when the controlled host rejects a move.
    setSession(value => value + 1);
  }
  return <View accessibilityLabel={props.label}>
    <Sortable.Grid key={`${signature}:${session}:${props.active !== false}`} columns={1} data={[...props.items]} keyExtractor={item => item.id}
      itemEntering={null} itemExiting={null} customHandle sortEnabled={!props.disabled && props.active !== false && dragAvailable} hapticsEnabled={false}
      activationAnimationDuration={environment.reducedMotion ? 0 : sortableRecipe.pickUp} dropAnimationDuration={environment.reducedMotion ? 0 : sortableRecipe.drop}
      // The library times the neighbours itself (1.11 has no option for it), so `sortableRecipe.shift` does not reach here.
      activeItemScale={sortableRecipe.liftedScale} inactiveItemOpacity={sortableRecipe.othersOpacity}
      onDragStart={() => { snapshot.current = signature; dragging.current = true; haptics("selection"); }}
      onOrderChange={() => haptics("selection")}
      onDragEnd={({ key, toIndex }) => {
        if (!dragging.current || snapshot.current !== signature) return;
        dragging.current = false; commit(key, toIndex, "drag");
      }}
      // Yoga `direction` mirrors the rows under HJM RTL even when the OS is LTR;
      // without it the grip and the move buttons stayed left-to-right (2026-09-30 audit).
      renderItem={({ item, index }) => {
        const handle = <Sortable.Handle mode={props.disabled || item.disabled ? "non-draggable" : "draggable"}>
          {/* Localized text avoids iOS treating ordinal positions as percentages. */}
          <View accessible accessibilityRole="adjustable" accessibilityLabel={props.labels.handle(item)}
            accessibilityValue={{ text: props.labels.position(item, index + 1, props.items.length) }}
            accessibilityActions={[{ name: "decrement", label: props.labels.previous(item) }, { name: "increment", label: props.labels.next(item) }]}
            onAccessibilityAction={({ nativeEvent }) => {
              if (nativeEvent.actionName === "increment" || nativeEvent.actionName === "decrement") {
                commit(item.id, index + (nativeEvent.actionName === "increment" ? 1 : -1), "accessibility-action");
              }
            }}
            // The handle names the item only to assistive tech; a visible label repeated the row's own title (2026-10-17).
            style={{ alignItems: "center", justifyContent: "center", minHeight: control.minTouchTarget, minWidth: control.minTouchTarget }}><LucideGlyph icon={GripVertical} size={glyph.sm} color={handleOnly ? colors.textWeak : colors.text} /></View>
        </Sortable.Handle>;
        return <View style={{ alignItems: "center", direction: environment.direction, flexDirection: "row", gap: tokens.spacing.sm, paddingVertical: tokens.spacing.xs }}>
          {handleOnly ? null : handle}
          <View style={{ flex: 1, minWidth: 0 }}>{props.renderItem(item)}</View>
          {/* Same as Web: one row, the move pair side by side as named icon buttons at the trailing edge. */}
          {showMoveButtons ? <View style={{ flexDirection: "row", gap: tokens.spacing.xs }}>
            <IconButton tone="ghost" label={props.labels.previous(item)} disabled={props.disabled || item.disabled || index === 0} onPress={() => commit(item.id, index - 1, "accessibility-action")}><ChevronGlyph direction="up" size={glyph.sm} color={colors.text} /></IconButton>
            <IconButton tone="ghost" edge="end" label={props.labels.next(item)} disabled={props.disabled || item.disabled || index === props.items.length - 1} onPress={() => commit(item.id, index + 1, "accessibility-action")}><ChevronGlyph direction="down" size={glyph.sm} color={colors.text} /></IconButton>
          </View> : null}
          {handleOnly ? handle : null}
        </View>;
      }} />
  </View>;
}
