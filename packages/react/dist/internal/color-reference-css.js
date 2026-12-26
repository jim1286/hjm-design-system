function kebab(value) {
    return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
/**
 * A recipe colour as the provider's CSS variable, so a theme switch repaints without re-rendering. Same mapping as
 * Chart's and the table family's local copies (`--hjm-color-*`, `--hjm-accent-*`, `--hjm-accent-fill-*`).
 */
export function colorReferenceCss(reference) {
    if (reference.source === "fixed") {
        return reference.alpha === undefined || reference.alpha === 1
            ? reference.key
            : `color-mix(in srgb, ${reference.key} ${Math.round(reference.alpha * 100)}%, transparent)`;
    }
    const name = reference.source === "theme"
        ? `--hjm-color-${kebab(reference.key)}`
        : reference.source === "accent" ? `--hjm-accent-${kebab(reference.key)}` : `--hjm-accent-fill-${kebab(reference.key)}`;
    return reference.alpha === undefined || reference.alpha === 1
        ? `var(${name})`
        : `color-mix(in srgb, var(${name}) ${Math.round(reference.alpha * 100)}%, transparent)`;
}
//# sourceMappingURL=color-reference-css.js.map