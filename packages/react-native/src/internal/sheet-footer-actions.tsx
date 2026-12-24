import { Children, cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { View } from "react-native";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { Button, type ButtonProps } from "../actions.js";
import { BottomCTA, isBottomCTAAction, type BottomCTAAction, type BottomCTAProps } from "../bottom-cta.js";
import { Stack, Text } from "../primitives.js";
import { useHjmNativeTheme } from "../provider.js";

function flatten(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap(child =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? flatten(child.props.children) : [child]);
}

const adornments = ({ leading, trailing, loadingLabel }: Pick<ButtonProps, "leading" | "trailing" | "loadingLabel">): ReactNode => [leading, trailing, loadingLabel];
const inAction = (action: BottomCTAAction | ReactNode): ReactNode => isBottomCTAAction(action) ? adornments(action) : action;

/**
 * Whether a footer is made of actions and copy alone, as far as its elements say. Only such a footer may change its parent
 * (Sheet `footerScrolls`): that mounts it anew, which would close the keyboard of a field in it and empty a component that
 * keeps something of its own. So every slot is followed down: a countdown inside a Button started over each time the
 * keyboard came or went (2026-12-24 review). An icon in a slot is a component like any other from here.
 */
export function holdsOnlyActions(footer: ReactNode): boolean {
  return flatten(footer).every(item => {
    if (!isValidElement<{ children?: ReactNode }>(item)) return true;
    if (item.type === Text || item.type === Stack) return holdsOnlyActions(item.props.children);
    if (item.type === Button) return holdsOnlyActions([item.props.children, adornments(item.props as ButtonProps)]);
    if (item.type !== BottomCTA) return false;
    const { primaryAction, secondaryAction, topAccessory, bottomAccessory } = item.props as unknown as BottomCTAProps;
    return holdsOnlyActions([inAction(primaryAction), inAction(secondaryAction), topAccessory, bottomAccessory]);
  });
}

/**
 * A narrow sheet's footer of plain Buttons (`sheetRecipe.footer.narrow`): one fills the row, two share it equally, more
 * stack. Anything else (a
 * BottomCTA, copy beside an action, a product's own wrapper) keeps the arrangement it came with.
 */
export function SheetFooterActions({ narrow, children }: Readonly<{ narrow: boolean; children: ReactNode }>) {
  const { environment } = useHjmNativeTheme();
  const items = flatten(children);
  const buttons = items.filter((item): item is ReactElement<ButtonProps> => isValidElement(item) && item.type === Button);
  if (!narrow || buttons.length !== items.length || buttons.length === 0) return <>{children}</>;
  const filled = buttons.map(button => cloneElement(button, { fullWidth: true, size: button.props.size ?? sheetRecipe.footer.button.size }));
  if (filled.length !== 2 || environment.textScale >= 1.6) return <>{filled}</>;
  return (
    <View style={{ direction: environment.direction, flexDirection: "row", gap: sheetRecipe.footer.narrow.columnGap }}>
      {filled.map(button => <View key={button.key} style={{ flex: 1 }}>{button}</View>)}
    </View>
  );
}
