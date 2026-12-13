import { bottomNavigationRecipeDefaults, } from "./bottom-navigation-defaults.js";
import { formatCounterBadgeCount } from "./counter-badge.js";
import {} from "./icon.js";
/**
 * `maxItems` follows the platform bars rather than Material's five-destination
 * guidance: iOS tab bars and Android navigation bars both render six labelled
 * destinations without collapsing, and products that ship six need the shared
 * contract to describe them instead of routing around it.
 */
export const bottomNavigationBehaviorDefaults = {
    direction: "ltr",
    keyboardBehavior: "hide",
    labels: "visible",
    selection: "emphasis",
    surface: "flat",
    tone: "brand",
    iconSize: "standard",
    shape: "standard",
    iconEmphasis: "scale",
    primaryActionPlacement: "adjacent",
    minItems: 2,
    maxItems: 6,
};
function validateTrimmedCopy(value, field) {
    if (typeof value !== "string" || value.trim().length === 0) {
        throw new TypeError(`${field} must not be empty`);
    }
    if (value !== value.trim()) {
        throw new TypeError(`${field} must not start or end with whitespace`);
    }
}
function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
}
const configurationKeys = new Set([
    "presentation",
    "distribution",
    "density",
    "direction",
    "keyboardBehavior",
    "labels",
    "selection",
    "surface",
    "tone",
    "iconSize",
    "shape",
    "iconEmphasis",
    "primaryActionPlacement",
]);
const descriptorKeys = new Set(["accessibilityLabel", "items", "selectedKey"]);
const itemKeys = new Set([
    "id",
    "label",
    "accessibilityLabel",
    "icon",
    "badge",
    "disabled",
    "prominent",
]);
const iconKeys = new Set(["name", "decorative"]);
const badgeKeys = new Set(["count", "max", "accessibilityLabel", "dot"]);
function rejectUnknownKeys(value, allowed, field) {
    for (const key of Object.keys(value)) {
        if (!allowed.has(key)) {
            throw new TypeError(`Unsupported BottomNavigation ${field} field: ${key}`);
        }
    }
}
function normalizedCopy(value) {
    return value.normalize("NFKC").toLocaleLowerCase();
}
function validateBadge(badge) {
    if (!isObject(badge)) {
        throw new TypeError("BottomNavigation badge must be an object");
    }
    rejectUnknownKeys(badge, badgeKeys, "badge");
    if (!Number.isSafeInteger(badge.count) || badge.count < 0) {
        throw new TypeError("BottomNavigation badge count must be a non-negative safe integer");
    }
    if (badge.max !== undefined &&
        (!Number.isSafeInteger(badge.max) || badge.max < 1)) {
        throw new TypeError("BottomNavigation badge max must be a positive safe integer");
    }
    if (badge.dot !== undefined && typeof badge.dot !== "boolean") {
        throw new TypeError("BottomNavigation badge dot must be a boolean");
    }
    validateTrimmedCopy(badge.accessibilityLabel, "BottomNavigation badge accessibilityLabel");
}
function validateItem(item) {
    if (!isObject(item)) {
        throw new TypeError("BottomNavigation item must be an object");
    }
    rejectUnknownKeys(item, itemKeys, "item");
    validateTrimmedCopy(item.id, "BottomNavigation item id");
    validateTrimmedCopy(item.label, "BottomNavigation item label");
    if (item.accessibilityLabel !== undefined) {
        validateTrimmedCopy(item.accessibilityLabel, "BottomNavigation item accessibilityLabel");
        if (!normalizedCopy(item.accessibilityLabel).includes(normalizedCopy(item.label))) {
            throw new TypeError("BottomNavigation item accessibilityLabel must include the visible label");
        }
    }
    if (!isObject(item.icon)) {
        throw new TypeError("BottomNavigation item icon must be an object");
    }
    if (item.icon.decorative !== undefined && item.icon.decorative !== true) {
        throw new TypeError("BottomNavigation item icon must be decorative");
    }
    rejectUnknownKeys(item.icon, iconKeys, "item icon");
    validateTrimmedCopy(item.icon.name, "BottomNavigation item icon name");
    if (item.disabled !== undefined && typeof item.disabled !== "boolean") {
        throw new TypeError("BottomNavigation item disabled must be a boolean");
    }
    if (item.badge !== undefined)
        validateBadge(item.badge);
    if (item.prominent !== undefined && typeof item.prominent !== "boolean") {
        throw new TypeError("BottomNavigation item prominent must be a boolean");
    }
}
const presentations = new Set(["bar", "floating", "capsule"]);
const distributions = new Set(["equal", "center-gap"]);
const densities = new Set(["compact", "regular"]);
const directions = new Set(["ltr", "rtl"]);
const keyboardBehaviors = new Set([
    "hide",
    "remain",
]);
const labelModes = new Set(["visible", "hidden"]);
const iconSizes = new Set(["standard", "large", "xlarge"]);
const shapes = new Set(["standard", "rounded", "pill", "compact", "square"]);
const iconEmphases = new Set(["scale", "lift"]);
const primaryActionPlacements = new Set(["adjacent", "inline"]);
export function validateBottomNavigationConfiguration(configuration, itemCount) {
    if (!isObject(configuration)) {
        throw new TypeError("BottomNavigation configuration must be an object");
    }
    rejectUnknownKeys(configuration, configurationKeys, "configuration");
    if (!Number.isSafeInteger(itemCount) ||
        itemCount < bottomNavigationBehaviorDefaults.minItems ||
        itemCount > bottomNavigationBehaviorDefaults.maxItems) {
        throw new RangeError(`BottomNavigation configuration requires ${bottomNavigationBehaviorDefaults.minItems} to ${bottomNavigationBehaviorDefaults.maxItems} destinations`);
    }
    if (configuration.presentation !== undefined &&
        !presentations.has(configuration.presentation)) {
        throw new TypeError(`Unsupported BottomNavigation presentation: ${String(configuration.presentation)}`);
    }
    if (configuration.distribution !== undefined &&
        !distributions.has(configuration.distribution)) {
        throw new TypeError(`Unsupported BottomNavigation distribution: ${String(configuration.distribution)}`);
    }
    if (configuration.density !== undefined && !densities.has(configuration.density)) {
        throw new TypeError(`Unsupported BottomNavigation density: ${String(configuration.density)}`);
    }
    if (configuration.direction !== undefined &&
        !directions.has(configuration.direction)) {
        throw new TypeError(`Unsupported BottomNavigation direction: ${String(configuration.direction)}`);
    }
    if (configuration.keyboardBehavior !== undefined &&
        !keyboardBehaviors.has(configuration.keyboardBehavior)) {
        throw new TypeError(`Unsupported BottomNavigation keyboardBehavior: ${String(configuration.keyboardBehavior)}`);
    }
    if (configuration.labels !== undefined && !labelModes.has(configuration.labels)) {
        throw new TypeError(`Unsupported BottomNavigation labels: ${String(configuration.labels)}`);
    }
    if (configuration.selection !== undefined && !["emphasis", "tile"].includes(configuration.selection)) {
        throw new TypeError("Unsupported BottomNavigation selection");
    }
    // Spint's selected card must not inherit capsule's hidden names or unequal widths.
    if (configuration.selection === "tile" &&
        (configuration.presentation !== "floating" || configuration.distribution === "center-gap" || configuration.labels === "hidden")) {
        throw new TypeError("BottomNavigation tile selection requires floating, equal distribution and visible labels");
    }
    if (configuration.surface !== undefined && !["flat", "raised"].includes(configuration.surface)) {
        throw new TypeError("Unsupported BottomNavigation surface");
    }
    // The lower edges belong to the tile row; an emphasis bar has no selected card to lift.
    if (configuration.surface === "raised" && configuration.selection !== "tile") {
        throw new TypeError("BottomNavigation raised surface requires tile selection");
    }
    if (configuration.tone !== undefined) {
        if (!["brand", "neutral"].includes(configuration.tone)) {
            throw new TypeError("Unsupported BottomNavigation tone");
        }
        // Raised surfaces own their sunken fill; accepting tone there would silently ignore the requested background.
        if (configuration.selection !== "tile" || configuration.surface === "raised") {
            throw new TypeError("BottomNavigation tone requires flat tile selection");
        }
    }
    // Capsule actions sit beside the destination surface, so reserving a central gap would duplicate their space.
    if (configuration.presentation === "capsule" && configuration.distribution === "center-gap") {
        throw new TypeError("BottomNavigation capsule uses an adjacent action, not center-gap");
    }
    if (configuration.iconSize !== undefined && !iconSizes.has(configuration.iconSize)) {
        throw new TypeError(`Unsupported BottomNavigation iconSize: ${String(configuration.iconSize)}`);
    }
    if (configuration.shape !== undefined && !shapes.has(configuration.shape)) {
        throw new TypeError(`Unsupported BottomNavigation shape: ${String(configuration.shape)}`);
    }
    // A shape reframes the floating surface only: bar spans the viewport, capsule is already a pill, and the tile
    // row owns its own inner padding and card radius.
    if (configuration.shape !== undefined &&
        configuration.shape !== "standard" &&
        (configuration.presentation !== "floating" || configuration.selection === "tile")) {
        throw new TypeError("BottomNavigation shape requires floating presentation and emphasis selection");
    }
    if (configuration.iconEmphasis !== undefined && !iconEmphases.has(configuration.iconEmphasis)) {
        throw new TypeError(`Unsupported BottomNavigation iconEmphasis: ${String(configuration.iconEmphasis)}`);
    }
    if (configuration.primaryActionPlacement !== undefined &&
        !primaryActionPlacements.has(configuration.primaryActionPlacement)) {
        throw new TypeError(`Unsupported BottomNavigation primaryActionPlacement: ${String(configuration.primaryActionPlacement)}`);
    }
    // Only the capsule owns a destination row the action can join; bar/floating already centre it with center-gap.
    if (configuration.primaryActionPlacement === "inline" && configuration.presentation !== "capsule") {
        throw new TypeError("BottomNavigation inline primaryActionPlacement requires capsule presentation");
    }
    if (configuration.distribution === "center-gap" && itemCount % 2 !== 0) {
        throw new RangeError("BottomNavigation center-gap distribution requires an even destination count");
    }
}
export function resolveBottomNavigationConfiguration(configuration, itemCount) {
    validateBottomNavigationConfiguration(configuration, itemCount);
    return {
        presentation: configuration.presentation ?? bottomNavigationRecipeDefaults.presentation,
        distribution: configuration.distribution ?? bottomNavigationRecipeDefaults.distribution,
        density: configuration.density ?? bottomNavigationRecipeDefaults.density,
        direction: configuration.direction ?? bottomNavigationBehaviorDefaults.direction,
        keyboardBehavior: configuration.keyboardBehavior ??
            bottomNavigationBehaviorDefaults.keyboardBehavior,
        labels: configuration.labels ?? bottomNavigationBehaviorDefaults.labels,
        selection: configuration.selection ?? bottomNavigationBehaviorDefaults.selection,
        surface: configuration.surface ?? bottomNavigationBehaviorDefaults.surface,
        tone: configuration.tone ?? bottomNavigationBehaviorDefaults.tone,
        iconSize: configuration.iconSize ?? bottomNavigationBehaviorDefaults.iconSize,
        shape: configuration.shape ?? bottomNavigationBehaviorDefaults.shape,
        iconEmphasis: configuration.iconEmphasis ?? bottomNavigationBehaviorDefaults.iconEmphasis,
        primaryActionPlacement: configuration.primaryActionPlacement ?? bottomNavigationBehaviorDefaults.primaryActionPlacement,
    };
}
/** Index in the destination row before which an `inline` primaryAction is rendered. */
export function resolveBottomNavigationInlineActionIndex(itemCount) {
    return Math.floor(itemCount / 2);
}
/**
 * The leading action is a separate round control beside the capsule (Utilverse "back to home", 2026-12-07). Only the
 * capsule leaves room beside its surface: bar spans the viewport and floating already frames the whole row.
 */
export function validateBottomNavigationLeadingAction(hasLeadingAction, configuration) {
    if (hasLeadingAction && configuration.presentation !== "capsule") {
        throw new TypeError("BottomNavigation leadingAction requires capsule presentation");
    }
}
export function validateBottomNavigationDescriptor(descriptor) {
    if (!isObject(descriptor)) {
        throw new TypeError("BottomNavigation descriptor must be an object");
    }
    rejectUnknownKeys(descriptor, descriptorKeys, "descriptor");
    validateTrimmedCopy(descriptor.accessibilityLabel, "BottomNavigation accessibilityLabel");
    if (!Array.isArray(descriptor.items)) {
        throw new TypeError("BottomNavigation items must be an array");
    }
    validateTrimmedCopy(descriptor.selectedKey, "BottomNavigation selectedKey");
    if (descriptor.items.length < bottomNavigationBehaviorDefaults.minItems ||
        descriptor.items.length > bottomNavigationBehaviorDefaults.maxItems) {
        throw new RangeError(`BottomNavigation must contain ${bottomNavigationBehaviorDefaults.minItems} to ${bottomNavigationBehaviorDefaults.maxItems} destinations`);
    }
    const ids = new Set();
    for (const item of descriptor.items) {
        validateItem(item);
        if (ids.has(item.id)) {
            throw new TypeError(`Duplicate BottomNavigation item id: ${item.id}`);
        }
        ids.add(item.id);
    }
    const selected = descriptor.items.find((item) => item.id === descriptor.selectedKey);
    if (!selected) {
        throw new RangeError(`BottomNavigation selectedKey must exist: ${descriptor.selectedKey}`);
    }
    if (selected.disabled) {
        throw new RangeError("BottomNavigation selected destination must be enabled");
    }
    const prominentIndex = descriptor.items.findIndex((item) => item.prominent === true);
    if (prominentIndex !== -1) {
        // The lifted circle is centered over the bar; any other slot would sit off-center and overlap a neighbour.
        if (descriptor.items.length % 2 === 0 ||
            prominentIndex !== (descriptor.items.length - 1) / 2 ||
            descriptor.items.filter((item) => item.prominent === true).length > 1) {
            throw new RangeError("BottomNavigation prominent destination must be the single middle item of an odd item count");
        }
    }
}
/**
 * A prominent destination needs the plain row: center-gap reserves the same slot for a primaryAction, capsule
 * places actions beside the surface, and a tile card would paint behind the lifted circle.
 */
export function validateBottomNavigationProminence(items, configuration) {
    if (!items.some((item) => item.prominent === true))
        return;
    if (configuration.distribution !== "equal" ||
        configuration.presentation === "capsule" ||
        configuration.selection === "tile") {
        throw new TypeError("BottomNavigation prominent destination requires equal distribution, bar or floating presentation and emphasis selection");
    }
}
export function resolveBottomNavigationItem(item) {
    validateItem(item);
    const baseAccessibilityLabel = item.accessibilityLabel ?? item.label;
    const visibleBadgeLabel = item.badge
        ? formatCounterBadgeCount(item.badge.count, item.badge.max)
        : null;
    const badge = visibleBadgeLabel
        ? {
            visibleLabel: visibleBadgeLabel,
            dot: item.badge?.dot === true,
            hiddenFromAccessibility: true,
        }
        : null;
    return {
        id: item.id,
        label: item.label,
        icon: { name: item.icon.name, decorative: true },
        disabled: item.disabled ?? false,
        prominent: item.prominent ?? false,
        badge,
        resolvedAccessibilityLabel: badge && item.badge
            ? `${baseAccessibilityLabel}, ${item.badge.accessibilityLabel}`
            : baseAccessibilityLabel,
    };
}
export function resolveBottomNavigationDescriptor(descriptor) {
    validateBottomNavigationDescriptor(descriptor);
    return {
        accessibilityLabel: descriptor.accessibilityLabel,
        items: descriptor.items.map(resolveBottomNavigationItem),
        selectedKey: descriptor.selectedKey,
    };
}
/**
 * Produces navigation intent without mutating selectedKey. A renderer forwards
 * the request to its router, which updates selectedKey only after navigation.
 */
export function resolveBottomNavigationActivation(descriptor, key) {
    validateBottomNavigationDescriptor(descriptor);
    const item = descriptor.items.find((candidate) => candidate.id === key);
    if (!item || item.disabled)
        return null;
    return {
        key,
        reason: key === descriptor.selectedKey ? "reselect" : "navigate",
    };
}
//# sourceMappingURL=bottom-navigation.js.map