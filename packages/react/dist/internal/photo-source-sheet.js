"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { validatePhotoSourceRemoval } from "@hjmds/design-contracts/screen-patterns";
import { Trash } from "lucide";
import { List } from "../advanced-display.js";
import { ListRow } from "../display.js";
import { Stack } from "../layout.js";
import { Sheet } from "../overlays.js";
import { LucideGlyph } from "./lucide-glyph.js";
import { PhotoSourceGlyph, PhotoSourceIcon } from "./photo-source-icon.js";
export function PhotoSourceSheet({ open, onOpenChange, onSelect, onRemove, labels, disabled = false, cameraAvailable = true, appearance = "plain", surface }) {
    validatePhotoSourceRemoval(onRemove !== undefined, labels);
    // File-input click must stay in the user's activation stack. Deferring until the
    // sheet animation ends can cause browsers to reject camera/album selection.
    const select = (source) => { if (disabled)
        return; onOpenChange(false); onSelect(source); };
    const remove = () => { if (disabled)
        return; onOpenChange(false); onRemove?.(); };
    const filled = appearance === "filled";
    // `filled` marks rows with the bare glyph (ListRow leadingIcon `glyph`); `plain` keeps the neutral source plates.
    const sourceMark = (source) => filled
        ? { leadingIcon: { presentation: "glyph", render: ({ size, strokeWidth }) => _jsx(PhotoSourceGlyph, { source: source, size: size, strokeWidth: strokeWidth }) } }
        : { leading: _jsx(PhotoSourceIcon, { source: source }) };
    const sources = [
        _jsx(ListRow, { title: labels.library, ...sourceMark("library"), disabled: disabled, onClick: () => select("library") }, "library"),
        ...(cameraAvailable ? [_jsx(ListRow, { title: labels.camera, ...sourceMark("camera"), disabled: disabled, onClick: () => select("camera") }, "camera")] : []),
    ];
    const removeRow = onRemove && labels.remove ? _jsx(ListRow, { title: labels.remove, tone: "danger", disabled: disabled, leadingIcon: { presentation: "glyph", render: ({ size, strokeWidth }) => _jsx(LucideGlyph, { node: Trash, size: size, strokeWidth: strokeWidth }) }, onClick: remove }, "remove") : null;
    // Same peer list actions as Native, without changing the browser activation stack. The destructive row stands apart
    // (its own card when filled), as action sheets separate a destructive choice.
    return _jsx(Sheet, { open: open, onOpenChange: onOpenChange, title: labels.title, closeLabel: labels.cancel, ...(surface === undefined ? {} : { surface }), children: filled ? _jsxs(Stack, { gap: "sm", children: [_jsx(List, { label: labels.title, appearance: "filled", children: sources }), removeRow ? _jsx(List, { label: labels.remove, appearance: "filled", children: removeRow }) : null] }) : _jsxs(Stack, { gap: "xxs", children: [sources, removeRow] }) });
}
//# sourceMappingURL=photo-source-sheet.js.map