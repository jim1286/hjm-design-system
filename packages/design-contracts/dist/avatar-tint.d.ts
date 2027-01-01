import type { ResolvedTheme } from "./colors.js";
export type AvatarTint = Readonly<{
    background: string;
    content: string;
}>;
/**
 * Plates for a member without a photo (2027-01-01 user decision: a list of white circles with grey letters had no
 * faces). Every ink reads 4.5:1 or better on its plate. Status hues keep their meaning, so none of these is one.
 */
export declare const avatarTints: {
    readonly light: readonly [{
        readonly background: "#dceafe";
        readonly content: "#1d4f91";
    }, {
        readonly background: "#fde4d8";
        readonly content: "#9a3d14";
    }, {
        readonly background: "#dcf3e4";
        readonly content: "#14653a";
    }, {
        readonly background: "#efe3fb";
        readonly content: "#6a35a0";
    }, {
        readonly background: "#fdeebf";
        readonly content: "#7a5200";
    }, {
        readonly background: "#fbdfe9";
        readonly content: "#9d2456";
    }];
    readonly dark: readonly [{
        readonly background: "#1d3557";
        readonly content: "#b9d6fb";
    }, {
        readonly background: "#50291a";
        readonly content: "#fbc9b2";
    }, {
        readonly background: "#1b4230";
        readonly content: "#b2e6c8";
    }, {
        readonly background: "#3e2a58";
        readonly content: "#dcc5f6";
    }, {
        readonly background: "#463610";
        readonly content: "#f3dc98";
    }, {
        readonly background: "#4f2236";
        readonly content: "#f7c0d5";
    }];
};
/** The same member gets the same plate on every screen and platform; pass a stable public id, else the name decides. */
export declare function resolveAvatarTint(theme: ResolvedTheme, seed: string): AvatarTint;
//# sourceMappingURL=avatar-tint.d.ts.map