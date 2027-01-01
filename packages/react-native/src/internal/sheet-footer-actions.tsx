import { isValidElement, type ReactNode } from "react";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { Button, type ButtonProps } from "../actions.js";
import { BottomCTA, isBottomCTAAction, type BottomCTAAction, type BottomCTAProps } from "../bottom-cta.js";
import { Stack, Text } from "../primitives.js";
import { ActionRow, flattenActions } from "./action-row.js";

const adornments = ({ leading, trailing, loadingLabel }: Pick<ButtonProps, "leading" | "trailing" | "loadingLabel">): ReactNode => [leading, trailing, loadingLabel];
const inAction = (action: BottomCTAAction | ReactNode): ReactNode => isBottomCTAAction(action) ? adornments(action) : action;

/**
 * Whether a footer is made of actions and copy alone, as far as its elements say. Only such a footer may change its parent
 * (Sheet `footerScrolls`): that mounts it anew, which would close the keyboard of a field in it and empty a component that
 * keeps something of its own. So every slot is followed down: a countdown inside a Button started over each time the
 * keyboard came or went (2026-12-24 review). An icon in a slot is a component like any other from here.
 */
export function holdsOnlyActions(footer: ReactNode): boolean {
  return flattenActions(footer).every(item => {
    if (!isValidElement<{ children?: ReactNode }>(item)) return true;
    if (item.type === Text || item.type === Stack) return holdsOnlyActions(item.props.children);
    if (item.type === Button) return holdsOnlyActions([item.props.children, adornments(item.props as ButtonProps)]);
    if (item.type !== BottomCTA) return false;
    const { primaryAction, secondaryAction, topAccessory, bottomAccessory } = item.props as unknown as BottomCTAProps;
    return holdsOnlyActions([inAction(primaryAction), inAction(secondaryAction), topAccessory, bottomAccessory]);
  });
}

/**
 * A sheet's footer of plain Buttons, on any width: one fills the row, two share it equally, more stack. Anything else (a
 * BottomCTA, copy beside an action, a product's own wrapper) keeps the arrangement it came with.
 */
export function SheetFooterActions({ children }: Readonly<{ children: ReactNode }>) {
  const items = flattenActions(children);
  if (items.length === 0 || !items.every(item => isValidElement(item) && item.type === Button)) return <>{children}</>;
  return <ActionRow size={sheetRecipe.footer.button.size}>{children}</ActionRow>;
}
