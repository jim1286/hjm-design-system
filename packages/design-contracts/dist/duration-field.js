/** A value past `min`/`max` keeps its own parts (as NumberField, 2026-12-24); the next edit brings the total into range. */
export function resolveDuration(value, range) {
    const min = range.min ?? 0;
    if (![min, range.max, value].every(Number.isSafeInteger) || min < 0 || range.max < min || value < 0)
        throw new RangeError("Duration requires nonnegative integer seconds and min no greater than max");
    return { min, max: range.max, hours: Math.floor(value / 3600), minutes: Math.floor(value / 60) % 60, seconds: value % 60 };
}
export function changeDurationUnit(value, unit, next, range) {
    if (!["hours", "minutes", "seconds"].includes(unit))
        throw new TypeError("Unsupported duration unit");
    const current = resolveDuration(value, range);
    const amount = next ?? 0;
    const limit = unit === "hours" ? Math.floor(range.max / 3600) : 59;
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > limit)
        throw new RangeError("Invalid duration unit value");
    const multiplier = unit === "hours" ? 3600 : unit === "minutes" ? 60 : 1;
    // Clamp the combined value, rather than each displayed unit independently;
    // otherwise editing minutes can silently violate a product's total limit.
    return Math.max(current.min, Math.min(current.max, value + (amount - current[unit]) * multiplier));
}
//# sourceMappingURL=duration-field.js.map