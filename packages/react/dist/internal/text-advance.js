/**
 * Generous width of a text in em, for a layout that must be right in the server's markup, before any browser has
 * measured it. Hangul is drawn narrower than its em square; other East Asian text, emoji and symbols fill it.
 */
export function estimateTextAdvance(text) {
    let sum = 0;
    for (const char of text) {
        const code = char.codePointAt(0);
        sum += code < 0x1100 ? 0.6 : code >= 0xac00 && code <= 0xd7a3 ? 0.92 : 1;
    }
    return sum;
}
//# sourceMappingURL=text-advance.js.map