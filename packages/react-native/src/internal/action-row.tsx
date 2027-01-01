import { Children, cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { View } from "react-native";
import { actionGroupRecipe } from "@hjmds/design-contracts/recipes";
import type { ButtonProps } from "../actions.js";
import { useHjmNativeTheme } from "../provider.js";

/** Children with Fragments opened. Each keeps a key that is unique in the whole list, not only in its own Fragment. */
export function flattenActions(children: ReactNode, path = ""): ReactNode[] {
  return Children.toArray(children).flatMap(child => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [child];
    const key = `${path}${child.key}`;
    if (child.type === Fragment) return flattenActions(child.props.children, key);
    return [path ? cloneElement(child, { key }) : child];
  });
}

/** What a button of the row takes: Buttons, and wrappers that hand these on to one. */
type RowButtonProps = Pick<ButtonProps, "size" | "fullWidth" | "layoutStyle">;

const shared = actionGroupRecipe.sideBySide;
// A base of 0 makes the widths equal whatever the labels are; where two minimums do not fit, the row wraps.
const shareStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: shared.minWidth } as const;

/**
 * Buttons listed side by side (`actionGroupRecipe.sideBySide`), as Web's `.hjm-action-row`: two share the row in equal
 * widths, three or more and large text stack.
 */
export function ActionRow({ size, capped = false, lone = "fill", confirmFirst = false, children }: Readonly<{
  /** For the buttons that state none. */
  size?: ButtonProps["size"];
  /** Outside an overlay: no wider than a small dialog, so a pair does not span a wide page. */
  capped?: boolean;
  /** A button on its own: across the row, at its own width, or in its half while the other one is away. */
  lone?: "fill" | "own" | "half";
  /** Stacked, the last button comes first, to the eye and to a screen reader alike. */
  confirmFirst?: boolean;
  children: ReactNode;
}>) {
  const { environment } = useHjmNativeTheme();
  const buttons = flattenActions(children).filter((item): item is ReactElement<RowButtonProps> => isValidElement(item));
  if (buttons.length === 0) return null;
  const stacked = environment.textScale >= shared.stackAtFontScale || buttons.length > 2;
  const ordered = stacked && confirmFirst ? [...buttons].reverse() : buttons;
  const alone = buttons.length === 1;
  return (
    <View
      style={{
        direction: environment.direction,
        flexDirection: stacked ? "column" : "row",
        flexWrap: stacked ? "nowrap" : "wrap",
        gap: stacked ? actionGroupRecipe.stackedGap : actionGroupRecipe.inlineGap,
        ...(alone && lone === "own" ? { justifyContent: "center" as const } : {}),
        ...(capped ? { width: "100%" as const, maxWidth: shared.maxWidth } : {}),
      }}
    >
      {ordered.map(button => {
        const own = button.props.size ?? size;
        const fullWidth = stacked || (alone && lone === "fill");
        const placed = fullWidth || (alone && lone === "own") ? button.props.layoutStyle : [button.props.layoutStyle, shareStyle];
        return cloneElement(button, {
          fullWidth,
          ...(own === undefined ? {} : { size: own }),
          ...(placed === undefined ? {} : { layoutStyle: placed }),
        });
      })}
      {alone && !stacked && lone === "half" ? <View style={shareStyle} /> : null}
    </View>
  );
}
