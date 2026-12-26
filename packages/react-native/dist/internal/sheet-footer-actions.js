import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
import { Children, cloneElement, Fragment, isValidElement } from "react";
import { View } from "react-native";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { Button } from "../actions.js";
import { BottomCTA, isBottomCTAAction } from "../bottom-cta.js";
import { Stack, Text } from "../primitives.js";
import { useHjmNativeTheme } from "../provider.js";
function flatten(children) {
    return Children.toArray(children).flatMap(child => isValidElement(child) && child.type === Fragment ? flatten(child.props.children) : [child]);
}
const adornments = ({ leading, trailing, loadingLabel }) => [leading, trailing, loadingLabel];
const inAction = (action) => isBottomCTAAction(action) ? adornments(action) : action;
/**
 * Whether a footer is made of actions and copy alone, as far as its elements say. Only such a footer may change its parent
 * (Sheet `footerScrolls`): that mounts it anew, which would close the keyboard of a field in it and empty a component that
 * keeps something of its own. So every slot is followed down: a countdown inside a Button started over each time the
 * keyboard came or went (2026-12-24 review). An icon in a slot is a component like any other from here.
 */
export function holdsOnlyActions(footer) {
    return flatten(footer).every(item => {
        if (!isValidElement(item))
            return true;
        if (item.type === Text || item.type === Stack)
            return holdsOnlyActions(item.props.children);
        if (item.type === Button)
            return holdsOnlyActions([item.props.children, adornments(item.props)]);
        if (item.type !== BottomCTA)
            return false;
        const { primaryAction, secondaryAction, topAccessory, bottomAccessory } = item.props;
        return holdsOnlyActions([inAction(primaryAction), inAction(secondaryAction), topAccessory, bottomAccessory]);
    });
}
/**
 * A narrow sheet's footer of plain Buttons (`sheetRecipe.footer.narrow`): one fills the row, two share it equally, more
 * stack. Anything else (a
 * BottomCTA, copy beside an action, a product's own wrapper) keeps the arrangement it came with.
 */
export function SheetFooterActions({ narrow, children }) {
    const { environment } = useHjmNativeTheme();
    const items = flatten(children);
    const buttons = items.filter((item) => isValidElement(item) && item.type === Button);
    if (!narrow || buttons.length !== items.length || buttons.length === 0)
        return _jsx(_Fragment, { children: children });
    const filled = buttons.map(button => cloneElement(button, { fullWidth: true, size: button.props.size ?? sheetRecipe.footer.button.size }));
    if (filled.length !== 2 || environment.textScale >= 1.6)
        return _jsx(_Fragment, { children: filled });
    return (_jsx(View, { style: { direction: environment.direction, flexDirection: "row", gap: sheetRecipe.footer.narrow.columnGap }, children: filled.map(button => _jsx(View, { style: { flex: 1 }, children: button }, button.key)) }));
}
//# sourceMappingURL=sheet-footer-actions.js.map