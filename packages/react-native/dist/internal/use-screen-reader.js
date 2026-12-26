import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
/** Whether VoiceOver or TalkBack is on. False until the first answer, then follows the setting. */
export function useScreenReader() {
    const [screenReader, setScreenReader] = useState(false);
    useEffect(() => {
        let mounted = true;
        // The first question fails only when the native module is gone with its bridge: there is no setting left to follow.
        void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => { if (mounted)
            setScreenReader(enabled); }, () => { });
        const subscription = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReader);
        return () => { mounted = false; subscription.remove(); };
    }, []);
    return screenReader;
}
//# sourceMappingURL=use-screen-reader.js.map