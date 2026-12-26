import { jsx as _jsx } from "react/jsx-runtime";
import { useRef } from "react";
import { resolveMasonryColumns, resolveMasonryLayout } from "@hjmds/design-contracts/components/masonry";
import { validateListKeys } from "@hjmds/design-contracts/components/virtual-list";
import { View } from "react-native";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth } from "./internal/use-measure-before-paint.js";
export function Masonry(props) {
    const slotRef = useRef(null);
    const { width: measured, onWidthLayout } = useContainerWidth(slotRef, props.width);
    if (props.width !== undefined)
        return _jsx(MasonryFrame, { ...props, width: props.width });
    const { layoutStyle, ...frame } = props;
    return _jsx(View, { ref: slotRef, style: [{ alignSelf: "stretch" }, layoutStyle], onLayout: event => onWidthLayout(event.nativeEvent.layout.width), children: measured !== null ? _jsx(MasonryFrame, { ...frame, width: measured }) : null });
}
function MasonryFrame({ items, keyExtractor, renderItem, getItemHeight, width, columns: suppliedColumns, gap = 12, label, empty, layoutStyle }) {
    const keys = items.map(keyExtractor);
    validateListKeys(keys, label);
    const columns = suppliedColumns ?? resolveMasonryColumns(width, gap);
    const itemWidth = resolveMasonryLayout([], width, columns, gap).itemWidth;
    const layout = resolveMasonryLayout(items.map(item => getItemHeight(item, itemWidth)), width, columns, gap);
    const { environment } = useHjmNativeTheme();
    // The empty collection keeps its measured width and centers within host-allocated space.
    if (!items.length)
        return _jsx(View, { accessibilityLabel: label, style: [layoutStyle, { width, alignItems: "center", justifyContent: "center" }], children: empty });
    return _jsx(View, { accessibilityLabel: label, style: [layoutStyle, { direction: environment.direction, width, height: layout.height }], children: items.map((item, index) => { const frame = layout.items[index]; return _jsx(View, { style: { position: "absolute", top: frame.top, width: frame.width, height: frame.height, start: frame.left }, children: renderItem(item, index) }, keys[index]); }) });
}
//# sourceMappingURL=masonry.js.map