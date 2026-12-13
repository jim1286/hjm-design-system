import type { ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
/**
 * IdentityLink (beta): a small avatar and a member's name as ONE profile action, with an optional muted suffix outside
 * the target, as Native (absorbed from Utilverse MakerLink, 2026-12-07). The portfolio avatar rule (2026-10-25)
 * applies: the picture and the name open that member's profile, so `action` is required.
 */
export type IdentityLinkProps = Readonly<{
    name: string;
    /** Opens the member's profile. `label` is the localized action name. */
    action: Readonly<{
        label: string;
        onPress(): void;
        disabled?: boolean;
    }>;
    /** The product's avatar at `size` (identityLinkRecipe.avatarSize), decorative. */
    renderAvatar: (context: Readonly<{
        size: number;
    }>) => ReactNode;
    suffix?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
export declare function IdentityLink({ name, action, renderAvatar, suffix, layoutStyle }: IdentityLinkProps): import("react").JSX.Element;
//# sourceMappingURL=identity-link.d.ts.map