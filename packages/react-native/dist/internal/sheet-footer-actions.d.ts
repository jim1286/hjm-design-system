import { type ReactNode } from "react";
/**
 * Whether a footer is made of actions and copy alone, as far as its elements say. Only such a footer may change its parent
 * (Sheet `footerScrolls`): that mounts it anew, which would close the keyboard of a field in it and empty a component that
 * keeps something of its own. So every slot is followed down: a countdown inside a Button started over each time the
 * keyboard came or went (2026-12-24 review). An icon in a slot is a component like any other from here.
 */
export declare function holdsOnlyActions(footer: ReactNode): boolean;
/**
 * A narrow sheet's footer of plain Buttons (`sheetRecipe.footer.narrow`): one fills the row, two share it equally, more
 * stack. Anything else (a
 * BottomCTA, copy beside an action, a product's own wrapper) keeps the arrangement it came with.
 */
export declare function SheetFooterActions({ narrow, children }: Readonly<{
    narrow: boolean;
    children: ReactNode;
}>): import("react").JSX.Element;
//# sourceMappingURL=sheet-footer-actions.d.ts.map