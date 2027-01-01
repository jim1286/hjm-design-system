import { createContext } from "react";
/** The amount is a side note of its host (UploadItem's row, ScrollProgress), so it stays at the worded size. */
export const ProgressAuxiliaryValue = createContext(false);
/** Digits and what stands between them: "42%", "50 / 200", "1,234". "3 MB of 10 MB" is copy. Native keeps the same rule. */
export const isProgressNumber = (text) => /\d|[٠-٩۰-۹]/.test(text) && /^[\d٠-٩۰-۹\s.,:/%٪٫٬+()\u2013\u2212\u200e\u200f\u061c-]+$/.test(text);
//# sourceMappingURL=progress-value.js.map