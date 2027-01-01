import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
import { isValidElement } from "react";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { Button } from "../actions.js";
import { BottomCTA, isBottomCTAAction } from "../bottom-cta.js";
import { Stack, Text } from "../primitives.js";
import { ActionRow, flattenActions } from "./action-row.js";
const adornments = ({ leading, trailing, loadingLabel }) => [leading, trailing, loadingLabel];
const inAction = (action) => isBottomCTAAction(action) ? adornments(action) : action;
/**
 * Whether a footer is made of actions and copy alone, as far as its elements say. Only such a footer may change its parent
 * (Sheet `footerScrolls`): that mounts it anew, which would close the keyboard of a field in it and empty a component that
 * keeps something of its own. So every slot is followed down: a countdown inside a Button started over each time the
 * keyboard came or went (2026-12-24 review). An icon in a slot is a component like any other from here.
 */
export function holdsOnlyActions(footer) {
    return flattenActions(footer).every(item => {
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
 * A sheet's footer of plain Buttons, on any width: one fills the row, two share it equally, more stack. Anything else (a
 * BottomCTA, copy beside an action, a product's own wrapper) keeps the arrangement it came with.
 */
export function SheetFooterActions({ children }) {
    const items = flattenActions(children);
    if (items.length === 0 || !items.every(item => isValidElement(item) && item.type === Button))
        return _jsx(_Fragment, { children: children });
    return _jsx(ActionRow, { size: sheetRecipe.footer.button.size, children: children });
}
//# sourceMappingURL=sheet-footer-actions.js.map