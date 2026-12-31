import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { nodeDiagramRecipe, resolveNodeDiagram } from "@hjmds/design-contracts/components/node-diagram";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { diagramEngines } from "./internal/diagram-engines.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
/**
 * NodeDiagram (beta): names in boxes, joined by lines, placed by the component. Wider than the screen it scrolls sideways
 * by itself, beginning with the first node in the middle; its height is its own, so the page scrolls it up and down.
 */
export function NodeDiagram({ label, nodes, links, direction = "down", arrows = false, selectedId = null, onNodePress, describeNode, layoutStyle }) {
    if (!label.trim())
        throw new TypeError("NodeDiagram label must not be empty");
    const theme = useHjmNativeTheme();
    const diagram = useMemo(() => resolveNodeDiagram(nodes, links, direction, diagramEngines), [nodes, links, direction]);
    const { node: box, line } = nodeDiagramRecipe;
    const color = (reference) => resolveColorReference(reference, theme.palette);
    const height = nodes.some(node => node.detail) ? box.detailHeight : box.height;
    const [room, setRoom] = useState(0);
    const scroller = useRef(null);
    // Once: a node added later must not take the reader back to the top one.
    const centred = useRef(false);
    const first = diagram.nodes[0];
    // The picture is laid out before its scroll view reports a width, so the width alone decides when.
    useEffect(() => {
        if (centred.current || !first || room <= 0)
            return;
        centred.current = true;
        scroller.current?.scrollTo({ x: Math.max(0, Math.min(diagram.width - room, first.x + box.width / 2 - room / 2)), animated: false });
    }, [box.width, diagram.width, first, room]);
    const ink = color(line.color);
    return (_jsx(ScrollView, { ref: scroller, horizontal: true, showsHorizontalScrollIndicator: diagram.width > room, accessibilityLabel: label, style: [{ flexGrow: 0 }, layoutStyle], contentContainerStyle: { flexGrow: 1, justifyContent: "center" }, onLayout: event => setRoom(event.nativeEvent.layout.width), children: _jsxs(View, { style: { width: diagram.width, height: diagram.height, direction: "ltr" }, children: [_jsx(View, { pointerEvents: "none", style: { position: "absolute", left: 0, top: 0 }, children: _jsxs(Svg, { width: diagram.width, height: diagram.height, accessible: false, children: [diagram.links.map(link => _jsx(Path, { d: link.path, fill: "none", stroke: ink, strokeWidth: line.width, strokeLinecap: "round" }, `${link.from}\u0000${link.to}`)), arrows && diagram.links.map(({ from, to, end, back }) => {
                                const a = back ? -line.arrow : line.arrow;
                                const d = direction === "down" ? `M${end.x - a} ${end.y - a}L${end.x} ${end.y}L${end.x + a} ${end.y - a}` : `M${end.x - a} ${end.y - a}L${end.x} ${end.y}L${end.x - a} ${end.y + a}`;
                                return _jsx(Path, { d: d, fill: "none", stroke: ink, strokeWidth: line.width, strokeLinecap: "round", strokeLinejoin: "round" }, `${from}\u0000${to}`);
                            })] }) }), diagram.nodes.map(node => {
                    const selected = node.id === selectedId;
                    return (_jsxs(Pressable, { disabled: !onNodePress, onPress: () => onNodePress?.(node.id), accessibilityRole: onNodePress ? "button" : "text", accessibilityState: onNodePress ? { selected } : {}, accessibilityLabel: describeNode?.(node) ?? [node.label, node.detail].filter(Boolean).join(", "), style: ({ pressed }) => ({ position: "absolute", left: node.x, top: node.y, width: box.width, height, paddingHorizontal: box.paddingX, alignItems: "center", justifyContent: "center",
                            borderRadius: theme.tokens.radius[box.radius], borderWidth: selected ? box.selectedBorder : box.border, borderColor: color(selected ? nodeDiagramRecipe.selected : nodeDiagramRecipe.border),
                            backgroundColor: color(nodeDiagramRecipe.surface), opacity: pressed ? nodeDiagramRecipe.pressedOpacity : 1 }), children: [_jsx(Text, { variant: "label", align: "center", numberOfLines: node.detail && height === box.detailHeight ? 1 : 2, children: node.label }), node.detail ? _jsx(Text, { variant: "caption", tone: "muted", align: "center", numberOfLines: 1, children: node.detail }) : null] }, node.id));
                })] }) }));
}
//# sourceMappingURL=node-diagram.js.map