import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { control, glyph } from "@hjmds/design-contracts/foundations";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, AppState, View } from "react-native";
import Sortable from "react-native-sortables";
import { reorderIntent, validateItems } from "@hjmds/design-contracts/components/interaction-adapters";
import { sortableRecipe } from "@hjmds/design-contracts/components/sortable";
import { IconButton } from "./actions.js";
import GripVertical from "lucide-react-native/icons/grip-vertical";
import { ChevronGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { useHaptics } from "./internal/haptics.js";
import { useHjmNativeTheme } from "./provider.js";
export function SortableCollection(props) {
    validateItems(props.items);
    if (!props.label.trim())
        throw new TypeError("SortableCollection needs a label");
    const { tokens, environment, colors } = useHjmNativeTheme();
    const haptics = useHaptics();
    const snapshot = useRef("");
    const dragging = useRef(false);
    const latest = useRef(props);
    latest.current = props;
    const [session, setSession] = useState(0);
    const handleOnly = props.presentation === "handle";
    const dragAvailable = !environment.reducedMotion;
    const showMoveButtons = !handleOnly || !dragAvailable;
    const signature = JSON.stringify(props.items);
    useEffect(() => {
        if (dragging.current) {
            dragging.current = false;
            latest.current.onCancel?.();
        }
    }, [signature, props.active]);
    useEffect(() => {
        const sub = AppState.addEventListener("change", state => {
            if (state !== "active") {
                if (dragging.current) {
                    dragging.current = false;
                    latest.current.onCancel?.();
                }
                setSession(value => value + 1);
            }
        });
        return () => { sub.remove(); if (dragging.current)
            latest.current.onCancel?.(); };
    }, []);
    function commit(id, to, source) {
        if (props.disabled || props.active === false)
            return;
        const intent = reorderIntent(props.items, id, to, source);
        if (intent) {
            props.onCommit(intent);
            AccessibilityInfo.announceForAccessibility(props.labels.position(props.items[intent.fromIndex], to + 1, props.items.length));
        }
        // The engine keeps temporary order even when the controlled host rejects a move.
        setSession(value => value + 1);
    }
    return _jsx(View, { accessibilityLabel: props.label, children: _jsx(Sortable.Grid, { columns: 1, data: [...props.items], keyExtractor: item => item.id, itemEntering: null, itemExiting: null, customHandle: true, sortEnabled: !props.disabled && props.active !== false && dragAvailable, hapticsEnabled: false, activationAnimationDuration: environment.reducedMotion ? 0 : sortableRecipe.pickUp, dropAnimationDuration: environment.reducedMotion ? 0 : sortableRecipe.drop, 
            // The library times the neighbours itself (1.11 has no option for it), so `sortableRecipe.shift` does not reach here.
            activeItemScale: sortableRecipe.liftedScale, inactiveItemOpacity: sortableRecipe.othersOpacity, onDragStart: () => { snapshot.current = signature; dragging.current = true; haptics("selection"); }, onOrderChange: () => haptics("selection"), onDragEnd: ({ key, toIndex }) => {
                if (!dragging.current || snapshot.current !== signature)
                    return;
                dragging.current = false;
                commit(key, toIndex, "drag");
            }, 
            // Yoga `direction` mirrors the rows under HJM RTL even when the OS is LTR;
            // without it the grip and the move buttons stayed left-to-right (2026-09-30 audit).
            renderItem: ({ item, index }) => {
                const handle = _jsx(Sortable.Handle, { mode: props.disabled || item.disabled ? "non-draggable" : "draggable", children: _jsx(View, { accessible: true, accessibilityRole: "adjustable", accessibilityLabel: props.labels.handle(item), accessibilityValue: { text: props.labels.position(item, index + 1, props.items.length) }, accessibilityActions: [{ name: "decrement", label: props.labels.previous(item) }, { name: "increment", label: props.labels.next(item) }], onAccessibilityAction: ({ nativeEvent }) => {
                            if (nativeEvent.actionName === "increment" || nativeEvent.actionName === "decrement") {
                                commit(item.id, index + (nativeEvent.actionName === "increment" ? 1 : -1), "accessibility-action");
                            }
                        }, 
                        // The handle names the item only to assistive tech; a visible label repeated the row's own title (2026-10-17).
                        style: { alignItems: "center", justifyContent: "center", minHeight: control.minTouchTarget, minWidth: control.minTouchTarget }, children: _jsx(LucideGlyph, { icon: GripVertical, size: glyph.sm, color: handleOnly ? colors.textWeak : colors.text }) }) });
                return _jsxs(View, { style: { alignItems: "center", direction: environment.direction, flexDirection: "row", gap: tokens.spacing.sm, paddingVertical: tokens.spacing.xs }, children: [handleOnly ? null : handle, _jsx(View, { style: { flex: 1, minWidth: 0 }, children: props.renderItem(item) }), showMoveButtons ? _jsxs(View, { style: { flexDirection: "row", gap: tokens.spacing.xs }, children: [_jsx(IconButton, { tone: "ghost", label: props.labels.previous(item), disabled: props.disabled || item.disabled || index === 0, onPress: () => commit(item.id, index - 1, "accessibility-action"), children: _jsx(ChevronGlyph, { direction: "up", size: glyph.sm, color: colors.text }) }), _jsx(IconButton, { tone: "ghost", edge: "end", label: props.labels.next(item), disabled: props.disabled || item.disabled || index === props.items.length - 1, onPress: () => commit(item.id, index + 1, "accessibility-action"), children: _jsx(ChevronGlyph, { direction: "down", size: glyph.sm, color: colors.text }) })] }) : null, handleOnly ? handle : null] });
            } }, `${signature}:${session}:${props.active !== false}`) });
}
//# sourceMappingURL=sortable.js.map