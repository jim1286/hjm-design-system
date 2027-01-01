// PaperPiece (beta, 2027-01-01): the outline of a ticket, a stamp or a receipt. The same notched ticket was drawn four
// times (Unairplane JourneyTicket, BoardingPass and AddJourneyTicket; Utilverse runtime/paper/paths.ts) and the perforated
// stamp twice. Pure geometry: the product owns the colours and whatever is printed on the paper.
import { radius, spacing, stroke } from "./foundations.js";
export const paperPieceRecipe = {
    line: stroke.default,
    ticket: {
        corner: radius.lg,
        /** Radius of the two notches the tear line runs between. */
        notch: 10,
        /** Dash and gap of the tear line, and how far it stays off the notches. */
        dash: [spacing.xxs, spacing.xxs],
        dashGap: spacing.xs,
    },
    /** Spacing and radius of the holes, as on Unairplane's 120-wide stamp. */
    stamp: { pitch: 8, bite: 2.6 },
    receipt: { tooth: 12, depth: 6 },
    /** Below this neither corners nor holes fit. */
    minSize: 32,
    /**
     * The stub coming off: 30 away from the body, turned -2.5deg, a tenth past its place and back. PassPrinter's 190/13 had
     * no mass, so Reanimated ran it four times as heavy; with a mass of 1 that damping would bounce for twice as far.
     */
    torn: { distance: 30, rotate: -2.5, spring: { stiffness: 190, damping: 16, mass: 1 } },
};
/** Room the content keeps so that it never touches a cut edge. The renderers add the notch beside a tear line. */
export const PAPER_INSETS = {
    ticket: { top: 16, right: 16, bottom: 16, left: 16 },
    stamp: { top: 10, right: 10, bottom: 10, left: 10 },
    receipt: { top: 18, right: 16, bottom: 18, left: 16 },
};
const r2 = (value) => Math.round(value * 100) / 100;
/**
 * Outline of a `width` × `height` piece. Null while the box is too small to hold one. A split that leaves no room for its
 * notches (a layout still settling) is drawn as a ticket without them rather than as a broken path.
 */
export function resolvePaperOutline(shape, width, height, options = {}) {
    if (!Object.prototype.hasOwnProperty.call(PAPER_INSETS, shape))
        throw new TypeError(`Unsupported paper shape: ${String(shape)}`);
    const { minSize } = paperPieceRecipe;
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < minSize || height < minSize)
        return null;
    const inset = options.inset ?? paperPieceRecipe.line / 2;
    if (shape === "stamp")
        return { outline: stampPath(width, height, inset), tear: null };
    if (shape === "receipt")
        return { outline: receiptPath(width, height, inset), tear: null };
    return ticketPaths(width, height, inset, options);
}
function ticketPaths(width, height, inset, options) {
    const upright = options.tear === "vertical";
    // A vertical tear is the same ticket with x and y exchanged, which also turns every arc the other way.
    const w = upright ? height : width, h = upright ? width : height;
    const at = (x, y) => (upright ? `${r2(y)} ${r2(x)}` : `${r2(x)} ${r2(y)}`);
    const to = (x, y) => `L${at(x, y)}`;
    const arc = (size, inward, x, y) => `A${r2(size)} ${r2(size)} 0 0 ${inward === upright ? 1 : 0} ${at(x, y)}`;
    const r = Math.max(0, Math.min(options.corner ?? paperPieceRecipe.ticket.corner, w / 2, h / 2) - inset);
    const n = options.notch ?? paperPieceRecipe.ticket.notch;
    const left = inset, right = w - inset, top = inset, bottom = h - inset;
    const split = options.splitAt;
    const torn = typeof split === "number" && Number.isFinite(split) && split - n >= top + r && split + n <= bottom - r && w > 4 * n;
    const head = [`M${at(left + r, top)}`, to(right - r, top), arc(r, false, right, top + r)];
    const foot = [to(right, bottom - r), arc(r, false, right - r, bottom), to(left + r, bottom), arc(r, false, left, bottom - r)];
    const close = [to(left, top + r), arc(r, false, left + r, top), "Z"];
    if (!torn)
        return { outline: [...head, ...foot, ...close].join(" "), tear: null };
    const gap = n + paperPieceRecipe.ticket.dashGap;
    return {
        outline: [...head, to(right, split - n), arc(n, true, right, split + n), ...foot, to(left, split + n), arc(n, true, left, split - n), ...close].join(" "),
        tear: {
            line: `M${at(left + gap, split)} ${to(right - gap, split)}`,
            first: [...head, to(right, split - n), arc(n, true, right - n, split), to(left + n, split), arc(n, true, left, split - n), ...close].join(" "),
            second: [`M${at(left + n, split)}`, to(right - n, split), arc(n, true, right, split + n), ...foot, to(left, split + n), arc(n, true, left + n, split), "Z"].join(" "),
        },
    };
}
function stampPath(width, height, inset) {
    const { pitch, bite } = paperPieceRecipe.stamp;
    const left = inset, right = width - inset, top = inset, bottom = height - inset;
    // Whole paper is left at the four corners; the holes share the rest evenly.
    const holes = (length) => {
        const count = Math.max(1, Math.floor(length / pitch));
        return Array.from({ length: count }, (_, index) => ((index + 0.5) * length) / count);
    };
    const across = holes(right - left), down = holes(bottom - top);
    const hole = (fromX, fromY, toX, toY) => `L${r2(fromX)} ${r2(fromY)} A${bite} ${bite} 0 0 0 ${r2(toX)} ${r2(toY)}`;
    return [
        `M${r2(left)} ${r2(top)}`, ...across.map((x) => hole(left + x - bite, top, left + x + bite, top)),
        `L${r2(right)} ${r2(top)}`, ...down.map((y) => hole(right, top + y - bite, right, top + y + bite)),
        `L${r2(right)} ${r2(bottom)}`, ...across.map((x) => hole(right - x + bite, bottom, right - x - bite, bottom)),
        `L${r2(left)} ${r2(bottom)}`, ...down.map((y) => hole(left, bottom - y + bite, left, bottom - y - bite)), "Z",
    ].join(" ");
}
function receiptPath(width, height, inset) {
    const { tooth, depth } = paperPieceRecipe.receipt;
    const left = inset, right = width - inset, top = inset, bottom = height - inset;
    const count = Math.max(1, Math.round((right - left) / tooth)), step = (right - left) / count;
    const teeth = Array.from({ length: count }, (_, index) => index);
    return [
        `M${r2(left)} ${r2(top + depth)}`, ...teeth.map((index) => `L${r2(left + (index + 0.5) * step)} ${r2(top)} L${r2(left + (index + 1) * step)} ${r2(top + depth)}`),
        `L${r2(right)} ${r2(bottom - depth)}`, ...teeth.map((index) => `L${r2(right - (index + 0.5) * step)} ${r2(bottom)} L${r2(right - (index + 1) * step)} ${r2(bottom - depth)}`), "Z",
    ].join(" ");
}
//# sourceMappingURL=paper-piece.js.map