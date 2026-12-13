import type { ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
/**
 * IdentityLink (beta): a small avatar and a member's name as ONE profile action, with an optional muted suffix
 * ("· 2 days ago") outside the target. It is the maker/owner line above an item title (a feed card's maker, a repository's
 * owner), absorbed from Utilverse MakerLink on 2026-12-07. One target instead of an Avatar beside a link Button: the
 * Button's inline padding left an uneven gap between picture and name. The portfolio avatar rule (2026-10-25) applies:
 * the picture and the name open that member's profile, so `action` is required.
 */
export type IdentityLinkProps = Readonly<{
    /** The visible name; one line, truncated at the end. */
    name: string;
    /** Opens the member's profile. `label` is the localized action name ("Open Jimin's profile"). */
    action: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    /**
     * The product's avatar at `size` (identityLinkRecipe.avatarSize), drawn decorative: the link already names the member.
     * Usually HJM `Avatar` with `decorative` and the product's photo/fallback renderers.
     */
    renderAvatar: (context: Readonly<{
        size: number;
    }>) => ReactNode;
    /** Muted trailing context ("2 days ago", "remix"), not part of the target. The separator comes from the recipe. */
    suffix?: string;
    /** Canonical layout-only placement. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function IdentityLink({ name, action, renderAvatar, suffix, layoutStyle }: IdentityLinkProps): import("react").JSX.Element;
//# sourceMappingURL=identity-link.d.ts.map