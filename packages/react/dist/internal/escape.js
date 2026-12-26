const layers = [];
let claimed = null;
let timer;
function topLayer(event) {
    const claimants = layers.filter((layer) => layer.claims(event));
    return claimants.filter((layer) => layer.kind === "popup").at(-1) ?? claimants.at(-1);
}
function settle(event, use = () => event.preventDefault()) {
    if (claimed?.event !== event)
        return;
    const { event: key, layer } = claimed;
    claimed = null;
    clearTimeout(timer);
    // Asked again: a handler that used the key may have closed this layer or opened one above it.
    if (key.defaultPrevented || topLayer(key) !== layer || !layer.dismiss)
        return;
    use();
    layer.dismiss();
}
const settleOnWindow = (event) => settle(event);
function claim(event) {
    if (event.key !== "Escape" || event.isComposing || event.keyCode === 229)
        return;
    const layer = topLayer(event);
    if (!layer)
        return;
    claimed = { event, layer };
    clearTimeout(timer);
    if (!(event.target instanceof Node) || !layer.contains(event.target)) {
        // Nothing inside will see this key; the page behind must not take it for an unused one.
        settle(event);
        return;
    }
    // stopPropagation() hides a key from listeners; it does not say the key was used. An input that keeps its keys from
    // page shortcuts must not lock the layer, so a stopped Escape is settled once its dispatch is over.
    timer = setTimeout(() => settle(event));
}
/**
 * The one way a layer gets its Escape: one key ends one layer, the innermost. Handlers inside the layer have their turn
 * first and say they used the key with `preventDefault()`. Then the layer's React boundary (`settleEscape`) decides, so
 * handlers of the page behind, React ancestors of the portal included, see a used key as `defaultPrevented`.
 */
export function listenForEscape(layer) {
    if (layers.length === 0) {
        window.addEventListener("keydown", claim, true);
        // For a key that passed no boundary, such as one from a popover's trigger on the page.
        window.addEventListener("keydown", settleOnWindow);
    }
    layers.push(layer);
    return () => {
        const index = layers.indexOf(layer);
        if (index < 0)
            return;
        layers.splice(index, 1);
        if (layers.length > 0)
            return;
        window.removeEventListener("keydown", claim, true);
        window.removeEventListener("keydown", settleOnWindow);
    };
}
/**
 * `onKeyDown` of the element that wraps a layer's content. Every portal's React handlers run in one native listener on
 * its container, so only a React handler stands between the content and what is behind it.
 */
export function settleEscape(event) {
    // Through React's event: its ancestors' handlers read `defaultPrevented` from there, not from the native one.
    settle(event.nativeEvent, () => event.preventDefault());
}
//# sourceMappingURL=escape.js.map