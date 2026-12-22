import { Children, cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { View } from "react-native";
import { sheetRecipe } from "@hjmds/design-contracts/recipes";
import { Button, type ButtonProps } from "../actions.js";
import { useHjmNativeTheme } from "../provider.js";

function flatten(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap(child =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? flatten(child.props.children) : [child]);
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
