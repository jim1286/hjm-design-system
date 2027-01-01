import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
/** ScreenHost's ear: each screen that starts right under the status bar says what colour it goes on with there. */
export const HostTopTintContext = createContext(null);
/** The newest screen decides, tinted or not, so a plain screen pushed over a tinted one clears the strip and its going back restores it. */
export function useHostTopTint() {
    const [screens, setScreens] = useState([]);
    const calls = useMemo(() => ({
        report: (key, tint) => setScreens(now => now.some(screen => screen.key === key)
            ? now.map(screen => screen.key === key && screen.tint !== tint ? { key, tint } : screen) : [...now, { key, tint }]),
        forget: (key) => setScreens(now => now.filter(screen => screen.key !== key)),
    }), []);
    return { tint: screens.at(-1)?.tint ?? null, ...calls };
}
export const HostTopForgetContext = createContext(null);
/** `under`: this screen was measured to start at the status bar's lower edge. A pane or a screen in a sheet never reports. */
export function useReportTopTint(under, tint) {
    const report = useContext(HostTopTintContext), forget = useContext(HostTopForgetContext);
    const [key] = useState(() => ({}));
    useLayoutEffect(() => { if (under)
        report?.(key, tint); }, [key, report, tint, under]);
    useEffect(() => () => forget?.(key), [forget, key]);
}
//# sourceMappingURL=host-top-tint.js.map