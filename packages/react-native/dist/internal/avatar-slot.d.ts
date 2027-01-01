/**
 * Diameter of a round frame drawn around the picture by its host (a share recipient). An Avatar inside fills that frame
 * and leaves the outline to it, so a product may pass an Avatar, an emoji or a photo and get one circle, not two.
 */
export declare const AvatarSlotContext: import("react").Context<number | null>;
/**
 * Diameter a notification row gives its member picture. An Avatar inside is drawn at it whatever size the product passed
 * (2027-01-01: small portraits left their initials under the kind badge). Unlike AvatarSlotContext it keeps its plate.
 */
export declare const PortraitSizeContext: import("react").Context<number | null>;
/**
 * Largest diameter the frame around an Avatar can show whole (ListRow leading), null where it stands on its own. The
 * avatar keeps its own edge: a 48 portrait in the default 40 frame was cut into an octagon once it had a plate (2027-01-01).
 */
export declare const AvatarMaxSizeContext: import("react").Context<number | null>;
//# sourceMappingURL=avatar-slot.d.ts.map