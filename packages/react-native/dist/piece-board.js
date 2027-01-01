import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from "react-native";
import ArrowDown from "lucide-react-native/icons/arrow-down";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import { isCellGridCategoryTone, resolveCellGridCategoryColors, resolveCellGridGlyphSize } from "@hjmds/design-contracts/components/cell-grid";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveInnerRadius, spring, stroke } from "@hjmds/design-contracts/foundations";
import { iconRecipe } from "@hjmds/design-contracts/recipes";
import { choosePieceBoardPlace, emptyPieceBoardTray, findPieceBoardPiece, firstPieceBoardPlace, grabPieceBoardPiece, pieceBoardCandidates, pieceBoardCells, pieceBoardPlaceTexts, pieceBoardRecipe, pieceBoardTapPlace, resolvePieceBoard, resolvePieceBoardDrag, resolvePieceBoardLayout, resolvePieceBoardRest, resolvePieceBoardTray, samePieceBoardPlace, stepPieceBoardPlace, } from "@hjmds/design-contracts/components/piece-board";
import { Button, IconButton } from "./actions.js";
import { warnOnce } from "./internal/diagnostics.js";
import { SlotGlyph } from "./internal/lucide-glyph.js";
import { OwnedTouch } from "./internal/owned-touch.js";
import { settleValue } from "./internal/settle-value.js";
import { resolveNativeElevationStyle } from "./internal/styles.js";
import { useMeasureSlotBeforePaint } from "./internal/use-measure-before-paint.js";
import { useScreenReader } from "./internal/use-screen-reader.js";
import { Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
export { pieceBoardCells };
const steps = [["left", ArrowLeft], ["up", ArrowUp], ["down", ArrowDown], ["right", ArrowRight]];
const layoutKey = ({ cell, board, height }) => `${cell} ${board.x} ${board.width} ${board.height} ${height}`;
const heldKey = (piece, layout) => `${piece.at ? `${piece.at.column},${piece.at.row}` : "tray"} ${layoutKey(layout)}`;
/**
 * PieceBoard (beta): pieces moved with a finger over a board of square cells, from the board or from the tray under it. It
 * owns the touch (internal/owned-touch.tsx), so the page around it stays still. A tap picks a piece and a second tap says
 * where it goes, for whoever cannot drag; for a screen reader or a switch, arrow buttons do the second half.
 */
export function PieceBoard({ label, columns, rows, pieces, filled, marked, surface = "cells", allowOverlap, canPlace, onMove, onRemove, traySlots = 0, pieceAction, labels, renderPiece, disabled = false, children, layoutStyle, }) {
    const { environment } = useHjmNativeTheme();
    const screenReader = useScreenReader();
    const board = useMemo(() => resolvePieceBoard({ columns, rows, pieces, filled, marked, allowOverlap }), [columns, rows, pieces, filled, marked, allowOverlap]);
    for (const problem of board.problems)
        warnOnce(`PieceBoard ${problem}`, `PieceBoard: ${problem}`);
    const trayRef = useRef(emptyPieceBoardTray);
    // The reducer answers the same object when nothing changed, so writing it while rendering is repeatable.
    const tray = trayRef.current = resolvePieceBoardTray(trayRef.current, board, traySlots);
    const areaRef = useRef(null);
    const [slot, setSlot] = useState(null);
    const measure = ({ width, height }) => {
        if (width <= 0)
            return;
        // As in CellGrid: only the first, empty measurement says whether the parent bounds the height.
        setSlot((previous) => {
            const next = { width, height: (previous ? previous.height !== undefined : height > 0) ? height : undefined };
            return previous && previous.width === next.width && previous.height === next.height ? previous : next;
        });
    };
    const markLaidOut = useMeasureSlotBeforePaint(areaRef, true, measure);
    const layout = slot && resolvePieceBoardLayout({ board, tray, showTray: tray.slots.length > 0 || onRemove !== undefined, surface, ...slot });
    // `turn` counts releases. A flick can pick up and let go before React renders once; without it that piece, whose held
    // state never changed, would stay where the finger left it.
    const [drag, setDrag] = useState({ id: null, dropped: null, turn: 0 });
    const [picked, setPicked] = useState(null);
    const showLanding = useRef(() => { });
    const touch = useRef(null);
    const motions = useRef(new Map());
    const now = { board, tray, layout, disabled, canPlace, onMove, onRemove, pieceAction, picked };
    // A touch outlives renders: it always reads the newest board, rule and callbacks.
    const latest = useRef(now);
    latest.current = now;
    const pieceOf = (id) => latest.current.board.pieces.find((piece) => piece.id === id);
    const land = (dragging, landing) => {
        const was = dragging.landing;
        if (was === landing || (was && landing && was !== "tray" && landing !== "tray" && was.piece === landing.piece && samePieceBoardPlace(was.at, landing.at)))
            return;
        dragging.landing = landing;
        showLanding.current(landing);
    };
    /** Ends the drag; the piece springs from where it is to wherever the product says it stands after this commit. */
    const release = () => {
        const id = touch.current?.hit?.id ?? null;
        touch.current = null;
        showLanding.current(null);
        setPicked(null);
        setDrag((before) => ({ id: null, dropped: id, turn: before.turn + 1 }));
    };
    const pick = (piece, assisted) => {
        const at = firstPieceBoardPlace(latest.current.board, piece, latest.current.canPlace);
        setPicked({ id: piece.id, at, assisted });
        // From the tray the arrows start at a place the piece's own name has not said.
        if (assisted && !piece.at)
            announce(piece, at);
    };
    const commit = (piece, at) => {
        setPicked(null);
        if (!samePieceBoardPlace(piece.at, at))
            latest.current.onMove(piece.id, at);
    };
    const landingOf = (piece, origin, finger) => {
        const { board, layout, canPlace, onRemove } = latest.current;
        if (!layout)
            return null;
        const candidates = pieceBoardCandidates(board, layout, piece, origin);
        if (candidates.length === 0)
            return piece.at && onRemove && layout.tray && finger.y >= layout.tray.y ? "tray" : null;
        const at = choosePieceBoardPlace(board, piece, candidates, canPlace);
        return at && !samePieceBoardPlace(at, piece.at) ? { piece, at } : null;
    };
    const down = (at) => {
        const { board, layout, tray } = latest.current;
        if (layout)
            touch.current = { start: at, travel: 0, hit: findPieceBoardPiece(board, layout, tray, at, "near"), dragging: null };
    };
    const move = (at) => {
        const active = touch.current, { board, layout, tray } = latest.current;
        if (!active || !layout)
            return;
        active.travel = Math.max(active.travel, Math.hypot(at.x - active.start.x, at.y - active.start.y));
        const piece = active.hit && pieceOf(active.hit.id);
        if (active.travel < pieceBoardRecipe.slop || !piece || piece.locked)
            return;
        if (!active.dragging) {
            const rest = resolvePieceBoardRest(layout, tray, piece);
            active.dragging = { rest, grab: grabPieceBoardPiece(piece, rest, active.start), key: heldKey(piece, layout), landing: null };
            setDrag((before) => ({ ...before, id: piece.id }));
        }
        const { rest, grab } = active.dragging;
        const drawn = resolvePieceBoardDrag({ board, layout, piece, rest, grab, start: active.start, finger: at, travel: active.travel });
        // Straight to the host: React only hears about the pick-up, a new landing place and the release.
        const motion = motions.current.get(piece.id);
        motion?.x.setValue(drawn.x);
        motion?.y.setValue(drawn.y);
        motion?.scale.setValue(drawn.scale);
        land(active.dragging, landingOf(piece, drawn.origin, at));
    };
    const tap = (at) => {
        const { board, layout, tray, picked, pieceAction, canPlace, onRemove } = latest.current;
        if (!layout)
            return;
        const chosen = picked ? pieceOf(picked.id) : undefined;
        const hit = findPieceBoardPiece(board, layout, tray, at, chosen ? "exact" : "near");
        if (chosen && hit?.id === chosen.id) {
            if (pieceAction)
                pieceAction.onPress(chosen.id);
            else
                setPicked(null);
            return;
        }
        if (hit && !hit.locked) {
            pick(hit, false);
            return;
        }
        if (!chosen)
            return;
        if (layout.tray && at.y >= layout.tray.y) {
            setPicked(null);
            if (chosen.at)
                onRemove?.(chosen.id);
            return;
        }
        const to = pieceBoardTapPlace(board, layout, chosen, at, canPlace);
        if (to)
            commit(chosen, to);
        else
            setPicked(null);
    };
    const end = ({ lifted }) => {
        const active = touch.current;
        if (!active)
            return;
        if (!active.dragging) {
            touch.current = null;
            // iOS can report the touch it drops on a board disabled meanwhile as a lift.
            if (lifted && !latest.current.disabled && active.travel < pieceBoardRecipe.slop)
                tap(active.start);
            return;
        }
        const piece = active.hit && pieceOf(active.hit.id), { landing } = active.dragging;
        if (lifted && piece && landing === "tray")
            latest.current.onRemove?.(piece.id);
        else if (lifted && piece && landing && landing !== "tray") {
            // Asked again: the board or the rule may have changed since the finger last moved.
            const at = choosePieceBoardPlace(latest.current.board, piece, [landing.at], latest.current.canPlace);
            if (at)
                commit(piece, at);
        }
        release();
    };
    // The product (or another person) moved, locked or removed the held piece, or the board was laid out anew: let go of it.
    useLayoutEffect(() => {
        const active = touch.current;
        if (!active?.dragging || !active.hit)
            return;
        const { id } = active.hit, piece = board.pieces.find((entry) => entry.id === id);
        if (!piece || piece.locked || disabled || !layout || active.dragging.key !== heldKey(piece, layout))
            release();
    });
    const pickedPiece = picked && !disabled ? board.pieces.find((piece) => piece.id === picked.id && !piece.locked) : undefined;
    // `pieceAction` may have turned the piece since its place was chosen; a longer one would hang over the edge.
    const cursorAt = picked && pickedPiece ? { column: Math.max(0, Math.min(picked.at.column, columns - pickedPiece.width)), row: Math.max(0, Math.min(picked.at.row, rows - pickedPiece.height)) } : null;
    useEffect(() => {
        for (const id of motions.current.keys())
            if (!board.pieces.some((piece) => piece.id === id))
                motions.current.delete(id);
        if (picked && !pickedPiece)
            setPicked(null);
    }, [board, picked, pickedPiece]);
    const isOpen = (piece, at) => choosePieceBoardPlace(latest.current.board, piece, [at], latest.current.canPlace) !== null;
    const announce = (piece, at) => AccessibilityInfo.announceForAccessibility([labels.position(at), ...pieceBoardPlaceTexts(latest.current.board, piece, at), ...(isOpen(piece, at) ? [] : [labels.blocked])].join(", "));
    const step = (piece, from, direction) => {
        const at = stepPieceBoardPlace(board, piece, from.at, direction);
        setPicked({ ...from, at });
        announce(piece, at);
    };
    const motionOf = (id, rest) => {
        const known = motions.current.get(id);
        if (known)
            return known;
        const motion = { x: new Animated.Value(rest.x), y: new Animated.Value(rest.y), scale: new Animated.Value(rest.scale) };
        motions.current.set(id, motion);
        return motion;
    };
    // The buttons stay through a drag: taking them away would resize a bounded board under the finger.
    const assisted = picked && pickedPiece && cursorAt && (screenReader || picked.assisted) ? { picked: { ...picked, at: cursorAt }, piece: pickedPiece, open: isOpen(pickedPiece, cursorAt) } : null;
    return (_jsxs(View, { style: [{ alignSelf: "stretch", gap: pieceBoardRecipe.controlsGap }, layoutStyle], children: [_jsx(View, { ref: areaRef, onLayout: ({ nativeEvent }) => { if (nativeEvent.layout.width > 0)
                    markLaidOut(); measure(nativeEvent.layout); }, style: { flexGrow: 1, flexShrink: 1, justifyContent: "center" }, children: _jsx(OwnedTouch, { disabled: disabled, onDown: down, onMove: move, onEnd: end, children: _jsx(View, { collapsable: false, needsOffscreenAlphaCompositing: disabled, style: { width: "100%", direction: "ltr", opacity: disabled ? pieceBoardRecipe.disabled.opacity : 1, ...(layout ? { height: layout.height } : {}) }, children: layout ? _jsxs(_Fragment, { children: [_jsx(Ground, { label: label, board: board, layout: layout, surface: surface, children: children }), board.pieces.map((piece) => {
                                    const rest = resolvePieceBoardRest(layout, tray, piece);
                                    return _jsx(PieceView, { piece: piece, rest: rest, layout: layout, motion: motionOf(piece.id, rest), held: drag.id === piece.id, turn: drag.dropped === piece.id ? drag.turn : 0, picked: drag.id === null && pickedPiece?.id === piece.id, name: [piece.accessibilityLabel, piece.at ? labels.position(piece.at) : labels.tray].filter(Boolean).join(", "), disabled: disabled, reducedMotion: environment.reducedMotion, renderPiece: renderPiece, actionLabel: pieceAction?.label, onActivate: () => { if (pickedPiece?.id === piece.id)
                                            setPicked(null);
                                        else
                                            pick(piece, true); }, onAction: () => pieceAction?.onPress(piece.id) }, piece.id);
                                }), _jsx(LandingView, { layout: layout, bind: showLanding, cursor: drag.id === null ? assisted && { piece: assisted.piece, at: assisted.picked.at } : null, cursorOpen: assisted?.open ?? false })] }) : null }) }) }), assisted ? (_jsxs(View, { style: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: pieceBoardRecipe.controlsGap }, children: [_jsx(View, { style: { direction: "ltr", flexDirection: "row", gap: pieceBoardRecipe.controlsGap }, children: steps.map(([direction, icon]) => _jsx(IconButton, { label: labels[direction], tone: "secondary", onPress: () => step(assisted.piece, assisted.picked, direction), children: _jsx(SlotGlyph, { icon: icon }) }, direction)) }), _jsx(Button, { disabled: !assisted.open || samePieceBoardPlace(assisted.piece.at, assisted.picked.at), onPress: () => commit(assisted.piece, assisted.picked.at), children: labels.place }), assisted.piece.at && onRemove ? _jsx(Button, { tone: "secondary", onPress: () => { setPicked(null); onRemove(assisted.piece.id); }, children: labels.tray }) : null, _jsx(Button, { tone: "secondary", onPress: () => setPicked(null), children: labels.cancel })] })) : null] }));
}
function toneColors(tone, theme, palette) {
    if (tone !== "neutral" && tone !== "brand") {
        if (!isCellGridCategoryTone(tone))
            throw new TypeError(`Unsupported PieceBoard tone: ${String(tone)}`);
        return { ...resolveCellGridCategoryColors(tone, theme, palette.theme), border: null };
    }
    const { neutral, brand } = pieceBoardRecipe, roles = tone === "neutral" ? neutral : brand;
    return { background: resolveColorReference(roles.background, palette), content: resolveColorReference(roles.content, palette),
        border: tone === "neutral" ? resolveColorReference(neutral.border, palette) : null };
}
const textVariantOf = (side) => (side >= pieceBoardRecipe.text.compactBelow ? pieceBoardRecipe.text.regular : pieceBoardRecipe.text.compact);
/** Corner of a tile (`shape`, `filled`) or of a piece drawn whole, so a placed block keeps the corner it was dragged with. */
function useCorner(cell, part) {
    const { tokens } = useHjmNativeTheme();
    return Math.min(tokens.radius[resolveInnerRadius(pieceBoardRecipe.frame.radius, pieceBoardRecipe.frame.gap)], cell * pieceBoardRecipe.corner[part]);
}
/**
 * The frame, the cells, what the product draws on the floor, the marks and what already fills cells. A screen reader hears
 * it as one picture with the board's name, beside the pieces and not around them: an accessible parent would hide them.
 */
const Ground = memo(function Ground({ label, board, layout, surface, children }) {
    const { environment, palette, tokens } = useHjmNativeTheme();
    const { frame, cell, marked } = pieceBoardRecipe;
    const sunken = surface === "cells" && layout.drawsCells;
    const corner = useCorner(layout.cell, "tile"), borderRadius = layout.drawsCells ? corner : 0;
    const hasFloor = children !== undefined && children !== null && children !== false;
    const plate = (at) => ({ position: "absolute", left: layout.padding + at.column * layout.pitch, top: layout.padding + at.row * layout.pitch,
        width: layout.cell, height: layout.cell, borderRadius, borderCurve: "continuous", alignItems: "center", justifyContent: "center" });
    const cells = (list, faint) => list.map((entry, index) => {
        const colors = toneColors(entry.tone, environment.theme, palette);
        return (_jsxs(View, { style: plate(entry), children: [_jsx(View, { style: [StyleSheet.absoluteFill, { borderRadius, borderCurve: "continuous", backgroundColor: colors.background, opacity: faint ? marked.opacity : 1 },
                        colors.border ? { borderWidth: stroke.default, borderColor: colors.border } : null] }), entry.text === undefined ? null
                    : _jsx(Text, { variant: textVariantOf(layout.cell), numeric: "tabular", numberOfLines: 1, color: faint ? resolveColorReference(marked.content, palette) : colors.content, children: entry.text })] }, `${index}-${entry.column}-${entry.row}`));
    });
    const outline = { borderWidth: stroke.default, borderColor: resolveColorReference(frame.border, palette) };
    return (_jsxs(_Fragment, { children: [_jsx(View, { accessible: true, accessibilityRole: "image", accessibilityLabel: label, ...(Platform.OS === "ios" ? { onAccessibilityTap: () => { } } : {}), style: { position: "absolute", left: layout.board.x, top: layout.board.y, width: layout.board.width, height: layout.board.height,
                    overflow: "hidden", borderRadius: tokens.radius[frame.radius], borderCurve: "continuous",
                    backgroundColor: resolveColorReference(sunken ? frame.background : frame.plain, palette) }, children: _jsxs(View, { pointerEvents: "none", accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: StyleSheet.absoluteFill, children: [hasFloor ? _jsx(View, { style: StyleSheet.absoluteFill, children: children }) : null, sunken && !hasFloor ? Array.from({ length: board.columns * board.rows }, (_, index) => (_jsx(View, { style: [plate({ column: index % board.columns, row: Math.floor(index / board.columns) }), { backgroundColor: resolveColorReference(cell.background, palette) }] }, index))) : null, cells(board.marked, true), cells(board.filled, false), sunken ? null : _jsx(View, { style: [StyleSheet.absoluteFill, outline, { borderRadius: tokens.radius[frame.radius], borderCurve: "continuous" }] })] }) }), layout.tray ? _jsx(View, { pointerEvents: "none", style: { position: "absolute", left: layout.tray.x, top: layout.tray.y, width: layout.tray.width, height: layout.tray.height,
                    borderRadius: tokens.radius[frame.radius], borderCurve: "continuous", ...outline } }) : null] }));
});
/** A continuous curve at half the side is not a circle, so a disc keeps the plain one. */
const outlineOf = (round, corner, full) => (round ? { borderRadius: full } : { borderRadius: corner, borderCurve: "continuous" });
/** Above resting pieces, so taking a piece shows the outline on it; under the held one. */
const layer = { rest: 0, picked: 1, landing: 2, held: 3 };
/**
 * Where the piece would land. Its own state, so a new place redraws this and not the pieces. Nothing here during a drag
 * means "goes back"; the arrow buttons' cursor always shows, dashed where the piece may not go.
 */
function LandingView({ layout, bind, cursor, cursorOpen }) {
    const { palette, tokens } = useHjmNativeTheme();
    const [dragged, setDragged] = useState(null);
    useLayoutEffect(() => { bind.current = setDragged; return () => { bind.current = () => { }; }; }, [bind]);
    const landing = dragged ?? cursor;
    const corner = useCorner(layout.cell, landing && landing !== "tray" && landing.piece.tiled ? "tile" : "whole");
    if (!landing)
        return null;
    const { landing: lines, blocked, frame } = pieceBoardRecipe;
    const refused = dragged === null && !cursorOpen;
    const line = { position: "absolute", zIndex: layer.landing, borderWidth: lines.width,
        borderColor: resolveColorReference(lines.border, palette), ...(refused ? { borderStyle: blocked.line } : {}) };
    const inner = (round, radius) => (_jsx(View, { style: [StyleSheet.absoluteFill, { borderWidth: lines.innerWidth, borderColor: resolveColorReference(lines.inner, palette), ...outlineOf(round, Math.max(0, radius - lines.width), tokens.radius.full) }] }));
    if (landing === "tray") {
        return layout.tray ? _jsx(View, { pointerEvents: "none", style: [line, { left: layout.tray.x, top: layout.tray.y, width: layout.tray.width, height: layout.tray.height, ...outlineOf(false, tokens.radius[frame.radius], tokens.radius.full) }], children: inner(false, tokens.radius[frame.radius]) }) : null;
    }
    const { piece, at } = landing;
    const parts = piece.tiled ? piece.tiles.map((tile) => ({ ...tile, width: 1, height: 1 })) : [{ column: 0, row: 0, width: piece.width, height: piece.height }];
    return _jsx(_Fragment, { children: parts.map((part) => (_jsx(View, { pointerEvents: "none", style: [line, {
                    left: layout.board.x + layout.padding + (at.column + part.column) * layout.pitch, top: layout.board.y + layout.padding + (at.row + part.row) * layout.pitch,
                    width: part.width * layout.pitch - layout.gap, height: part.height * layout.pitch - layout.gap, ...outlineOf(piece.round, corner, tokens.radius.full),
                }], children: inner(piece.round, corner) }, `${part.column}-${part.row}`))) });
}
function PieceView({ piece, rest, layout, motion, held, turn, picked, name, disabled, reducedMotion, renderPiece, actionLabel, onActivate, onAction }) {
    const { designProfile, environment, palette, tokens } = useHjmNativeTheme();
    const drawnLayout = useRef(null), drawn = layoutKey(layout);
    useLayoutEffect(() => {
        if (held)
            return;
        const before = drawnLayout.current;
        drawnLayout.current = drawn;
        // Values are created at rest. A resized board is laid out, not travelled across.
        if (before === null)
            return;
        for (const [value, to] of [[motion.x, rest.x], [motion.y, rest.y], [motion.scale, rest.scale]]) {
            if (reducedMotion || before !== drawn)
                settleValue(value, to);
            else
                Animated.spring(value, { toValue: to, ...spring[pieceBoardRecipe.settle], useNativeDriver: true }).start();
        }
    }, [held, turn, rest.x, rest.y, rest.scale, drawn, motion, reducedMotion]);
    const colors = toneColors(piece.tone, environment.theme, palette);
    const corner = useCorner(layout.cell, piece.tiled ? "tile" : "whole");
    // A tiled piece carries its content on one tile, so that tile is the room it has.
    const side = piece.tiled ? layout.cell : Math.min(rest.width, rest.height);
    const appearance = { color: colors.content, size: resolveCellGridGlyphSize(side), strokeWidth: iconRecipe.weights.regular };
    const custom = renderPiece?.(piece.source, appearance)
        ?? (piece.text === undefined ? null : _jsx(Text, { variant: textVariantOf(side), numberOfLines: 1, numeric: "tabular", color: colors.content, children: piece.text }));
    const content = custom === null ? null : _jsx(View, { pointerEvents: "none", accessible: false, style: { maxWidth: "100%" }, children: custom });
    const face = { backgroundColor: colors.background, ...outlineOf(piece.round, corner, tokens.radius.full),
        alignItems: "center", justifyContent: "center", ...(colors.border ? { borderWidth: stroke.default, borderColor: colors.border } : {}) };
    // The tile nearest the middle carries the content of a shape: its middle can be an empty cell.
    const away = (tile) => Math.hypot(tile.column + 0.5 - piece.width / 2, tile.row + 0.5 - piece.height / 2);
    const centre = piece.tiled ? piece.tiles.reduce((best, tile) => (away(tile) < away(best) ? tile : best)) : null;
    const movable = !disabled && !piece.locked;
    // A waiting piece is drawn small; its ring keeps the stroke it has on the board.
    const ring = pieceBoardRecipe.picked.width / rest.scale;
    return (_jsxs(Animated.View, { accessible: true, accessibilityRole: movable ? "button" : "text", accessibilityLabel: name, accessibilityState: { selected: picked, disabled }, 
        // iOS answers a double tap through onAccessibilityTap; Android through "activate", which iOS would list as an action.
        accessibilityActions: movable ? [...(Platform.OS === "ios" ? [] : [{ name: "activate" }]), ...(actionLabel ? [{ name: "act", label: actionLabel }] : [])] : [], onAccessibilityAction: ({ nativeEvent }) => { if (nativeEvent.actionName === "activate")
            onActivate();
        else if (nativeEvent.actionName === "act")
            onAction(); }, ...(Platform.OS === "ios" ? { onAccessibilityTap: movable ? onActivate : () => { } } : {}), style: [
            { position: "absolute", left: 0, top: 0, width: rest.width, height: rest.height, zIndex: held ? layer.held : picked ? layer.picked : layer.rest, transformOrigin: [0, 0, 0],
                transform: [{ translateX: motion.x }, { translateY: motion.y }, { scale: motion.scale }] },
            piece.tiled ? null : face,
            held && !piece.tiled ? resolveNativeElevationStyle(pieceBoardRecipe.dragged.elevation, tokens.shadow, designProfile !== undefined) : null,
        ], children: [piece.tiled ? piece.tiles.map((tile) => (_jsx(View, { pointerEvents: "none", style: [face, { position: "absolute", left: tile.column * layout.pitch, top: tile.row * layout.pitch, width: layout.cell, height: layout.cell }], children: tile === centre ? content : null }, `${tile.column}-${tile.row}`))) : content, picked ? _jsx(View, { pointerEvents: "none", style: { position: "absolute", top: -ring, right: -ring, bottom: -ring, left: -ring, ...outlineOf(piece.round, corner + ring, tokens.radius.full),
                    borderWidth: ring, borderColor: resolveColorReference(pieceBoardRecipe.picked.border, palette) } }) : null] }));
}
//# sourceMappingURL=piece-board.js.map