type Listener = () => void;
/** Who answers when the selected destination is pressed again; the last one mounted for a key does. */
export type NavigationReselectRegistry = Readonly<{
    add(key: string, listener: Listener): () => void;
    reselect(key: string): void;
}>;
/** Set by BottomNavigationInsetProvider, the one region that already holds both the screens and their bar. */
export declare const NavigationReselectContext: import("react").Context<Readonly<{
    add(key: string, listener: Listener): () => void;
    reselect(key: string): void;
}> | null>;
export declare function createNavigationReselectRegistry(): NavigationReselectRegistry;
/**
 * Runs when the selected BottomNavigation destination `navigationKey` is pressed again. ScreenLayout scrolls its own body
 * with its `navigationKey` prop; a `scroll="content"` list calls this to move itself. The key is given, not guessed: several
 * tab screens stay mounted and only the product knows which destination each belongs to.
 */
export declare function useBottomNavigationReselect(navigationKey: string | undefined, onReselect: () => void): void;
export {};
//# sourceMappingURL=navigation-reselect.d.ts.map