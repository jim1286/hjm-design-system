import { jsx as _jsx } from "react/jsx-runtime";
import { View } from "react-native";
import { listRowRecipe } from "@hjmds/design-contracts/recipes";
import { glyph } from "@hjmds/design-contracts/foundations";
import Camera from "lucide-react-native/icons/camera";
import Images from "lucide-react-native/icons/images";
import { useHjmNativeTheme } from "../provider.js";
import { LucideGlyph } from "./lucide-glyph.js";
/**
 * Built-in source marks are Lucide icons (the only icon source, 2026-11-05) on the brand tint. Device feedback
 * (2026-10-20) asked for a mark that stands out from its plate, and a grey plate is no content background (2026-12-08):
 * the pair keeps at least 3:1 in every HJM theme (design-contracts test/photo-source-contrast.test.ts).
 */
export function PhotoSourceIcon({ source }) {
    const { colors, tokens } = useHjmNativeTheme();
    return _jsx(View, { accessible: false, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants", style: { width: listRowRecipe.leadingSize, height: listRowRecipe.leadingSize, borderRadius: tokens.radius.md,
            backgroundColor: colors.surfaceAccent, alignItems: "center", justifyContent: "center" }, children: _jsx(PhotoSourceGlyph, { source: source, color: colors.contentBrand }) });
}
/**
 * The source mark without its plate, for a quiet inline action (PhotoAttachmentField's choose button, 2026-11-03):
 * Lucide Camera and Images.
 */
export function PhotoSourceGlyph({ source, color, size = glyph.md }) {
    return _jsx(LucideGlyph, { icon: source === "camera" ? Camera : Images, size: size, color: color });
}
//# sourceMappingURL=photo-source-icon.js.map