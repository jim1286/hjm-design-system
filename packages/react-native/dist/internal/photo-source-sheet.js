import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef } from "react";
import { validatePhotoSourceRemoval } from "@hjmds/design-contracts/screen-patterns";
// Lucide 1.x folded trash-2 into `trash` (same drawing, `trash-2` is its alias).
import Trash from "lucide-react-native/icons/trash";
import { List, ListRow } from "../data-display.js";
import { Sheet } from "../overlays.js";
import { Stack } from "../primitives.js";
import { LucideGlyph } from "./lucide-glyph.js";
import { PhotoSourceGlyph, PhotoSourceIcon } from "./photo-source-icon.js";
export function PhotoSourceSheet({ open, onOpenChange, onSelect, onRemove, labels, disabled = false, cameraAvailable = true, appearance = "plain", surface }) {
    validatePhotoSourceRemoval(onRemove !== undefined, labels);
    const queued = useRef(null);
    useEffect(() => () => { queued.current = null; }, []);
    // iOS cannot present a camera/picker over a dismissing Modal. Sheet owns the real
    // dismissal completion (including Android fallback), so a timer is not a safe substitute.
    const select = (choice) => { if (disabled || queued.current)
        return; queued.current = choice; onOpenChange(false); };
    // `left`: the screen that asked is covered, and a picker would open over the one in front.
    const complete = ({ left }) => {
        const choice = queued.current;
        queued.current = null;
        if (!choice || disabled || left)
            return;
        if (choice === "remove") {
            onRemove?.();
            return;
        }
        if (choice !== "camera" || cameraAvailable)
            onSelect(choice);
    };
    // A later close action is cancellation, even if the controlled owner previously
    // deferred closing after source selection. Do not launch that abandoned picker.
    const dismiss = (next) => { if (!next)
        queued.current = null; onOpenChange(next); };
    const filled = appearance === "filled";
    // `filled` marks rows with the bare glyph (ListRow leadingIcon `glyph`); `plain` keeps the neutral source plates.
    const sourceMark = (source) => filled
        ? { leadingIcon: { presentation: "glyph", render: ({ color, size }) => _jsx(PhotoSourceGlyph, { source: source, color: color, size: size }) } }
        : { leading: _jsx(PhotoSourceIcon, { source: source }) };
    const sources = [
        _jsx(ListRow, { title: labels.library, ...sourceMark("library"), disabled: disabled, onPress: () => select("library") }, "library"),
        ...(cameraAvailable ? [_jsx(ListRow, { title: labels.camera, ...sourceMark("camera"), disabled: disabled, onPress: () => select("camera") }, "camera")] : []),
    ];
    const removeRow = onRemove && labels.remove ? _jsx(ListRow, { title: labels.remove, tone: "danger", disabled: disabled, leadingIcon: { presentation: "glyph", render: ({ color, size }) => _jsx(LucideGlyph, { icon: Trash, size: size, color: color }) }, onPress: () => select("remove") }, "remove") : null;
    // Source choices are peer list actions; the shared row owns touch geometry and label alignment. The destructive row
    // stands apart (its own card when filled), as iOS action sheets separate a destructive choice.
    return _jsx(Sheet, { open: open, onOpenChange: dismiss, title: labels.title, closeLabel: labels.cancel, onDismissComplete: complete, scrollable: true, ...(surface === undefined ? {} : { surface }), children: filled ? _jsxs(Stack, { gap: "sm", children: [_jsx(List, { label: labels.title, appearance: "filled", children: sources }), removeRow ? _jsx(List, { label: labels.remove, appearance: "filled", children: removeRow }) : null] }) : _jsxs(Stack, { gap: "xxs", children: [sources, removeRow] }) });
}
//# sourceMappingURL=photo-source-sheet.js.map