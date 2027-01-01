import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef, useState } from "react";
import { IconButton } from "./actions.js";
import { BurstGlyph } from "./internal/burst-glyph.js";
import { useHaptics } from "./internal/haptics.js";
/** An icon-only heart. It bursts only when this person turns it on, never on mount or for a value from elsewhere. */
export const LikeButton = forwardRef(function LikeButton({ liked, onLikedChange, label, disabled = false, ...placement }, ref) {
    const [plays, setPlays] = useState(0);
    const haptics = useHaptics();
    return _jsx(IconButton, { ...placement, ref: ref, tone: "ghost", label: label, selected: liked, disabled: disabled, onPress: () => {
            if (!liked)
                haptics("selection");
            setPlays(liked ? 0 : count => count + 1);
            onLikedChange(!liked);
        }, children: _jsx(BurstGlyph, { selected: liked, plays: plays }) });
});
//# sourceMappingURL=like-button.js.map