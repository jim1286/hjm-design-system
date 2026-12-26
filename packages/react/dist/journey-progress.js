"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { journeyProgressRecipe, resolveJourneyProgress, validateJourneyWaypoints } from "@hjmds/design-contracts/components/journey-progress";
import { easing } from "@hjmds/design-contracts/foundations";
import { classNames } from "./internal.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Text } from "./layout.js";
import { useHjmTheme } from "./provider.js";
/** Something travelling from one place to another. A guessed position is dashed, spoken as one and never "arrived". */
export function JourneyProgress({ label, progress, certainty, valueText, stopped = false, marker, markerSize = journeyProgressRecipe.defaults.markerSize, valueLabel, start, end, showEndpoints = true, waypoints = [], className, layoutStyle }) {
    const recipe = journeyProgressRecipe;
    const { environment } = useHjmTheme();
    const journey = resolveJourneyProgress({ label, progress, certainty, ...(valueText === undefined ? {} : { valueText }) });
    validateJourneyWaypoints(waypoints);
    const sign = environment.direction === "rtl" ? -1 : 1;
    const style = {
        gap: recipe.gap,
        "--hjm-journey-marker": `${recipe.marker[markerSize]}px`,
        "--hjm-journey-line": `${recipe.line.width}px`,
        "--hjm-journey-rest": colorReferenceCss(recipe.line.rest),
        "--hjm-journey-ink": colorReferenceCss(stopped ? recipe.line.stopped : recipe.line.travelled),
        "--hjm-journey-ground": colorReferenceCss(recipe.endpoint.ground),
        "--hjm-journey-least": `${recipe.leastRoad}px`,
        "--hjm-journey-dash": `${recipe.dash.length}px`,
        "--hjm-journey-dash-step": `${recipe.dash.length + recipe.dash.gap}px`,
        "--hjm-journey-endpoint": `${recipe.endpoint.size}px`,
        "--hjm-journey-waypoint": `${recipe.waypoint.size}px`,
        "--hjm-journey-dot-border": `${recipe.endpoint.border}px`,
        "--hjm-journey-easing": `cubic-bezier(${easing[recipe.move.easing].join(", ")})`,
        ...layoutStyle,
    };
    const dot = (at, reached, kind) => ({ className: "hjm-journey__dot", "data-kind": kind, "data-reached": reached || undefined, style: { insetInlineStart: `${at * 100}%` } });
    const known = progress !== null;
    const stops = (reached) => waypoints.map((waypoint) => waypoint.content === undefined ? _jsx("span", { ...dot(waypoint.progress, reached, "waypoint") }, waypoint.id) : null);
    // The road is open where the marker stands (2026-12-23): an outline glyph showed the line running through it, and a
    // patch behind it would need to know whether it lies on the canvas or a card. Each side is a window as wide as the rail
    // whose edge meets the marker's box; its content moves back by the same amount, so the road stays still and only
    // transforms move. `shift` is the window's way along the line, in its own width and the marker's box.
    const side = (part, content) => {
        const shift = part === "travelled"
            ? { width: journey.position - 1, box: -journey.position }
            : { width: journey.position, box: 1 - journey.position };
        const along = (direction) => `translateX(calc(${direction * shift.width * 100}% + ${direction * shift.box} * var(--hjm-journey-marker)))`;
        return _jsx("span", { className: "hjm-journey__side", "data-part": part, style: { transform: along(sign), "--hjm-journey-share": part === "travelled" ? journey.position : 1 - journey.position }, children: _jsx("span", { className: "hjm-journey__road", style: { transform: along(-sign) }, children: _jsx("span", { className: "hjm-journey__road-track", children: content }) }) });
    };
    return (_jsxs("div", { className: classNames("hjm-journey", className), style: style, children: [_jsx("div", { role: "progressbar", "aria-label": label, "aria-valuetext": journey.valueText, className: "hjm-journey__rail", ...(journey.valueNow === null ? {} : { "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": journey.valueNow }), children: _jsxs("div", { className: "hjm-journey__track", "aria-hidden": "true", children: [side("travelled", _jsxs(_Fragment, { children: [_jsx("span", { className: "hjm-journey__line" }), journey.line === "none" ? null : _jsx("span", { className: "hjm-journey__travelled", "data-line": journey.line }), showEndpoints ? _jsx("span", { ...dot(0, known, "endpoint") }) : null, stops(known)] })), side("ahead", _jsxs(_Fragment, { children: [_jsx("span", { className: "hjm-journey__line" }), stops(false), showEndpoints ? _jsx("span", { ...dot(1, false, "endpoint"), "data-destination": "" }) : null] })), waypoints.map((waypoint) => waypoint.content === undefined ? null
                            : _jsx("span", { className: "hjm-journey__stop", style: { insetInlineStart: `${waypoint.progress * 100}%` }, children: waypoint.content }, waypoint.id)), _jsx("span", { className: "hjm-journey__carrier", style: { transform: `translateX(${sign * journey.position * 100}%)` }, children: _jsx("span", { className: "hjm-journey__marker", children: marker }) })] }) }), valueLabel === undefined ? null : (
            // Forward by the row's width and back by the text's own, each times the position: the text travels with the
            // marker, on the same transition, and never leaves either edge.
            _jsx("div", { className: "hjm-journey__value", "aria-hidden": "true", children: _jsx("div", { className: "hjm-journey__value-carrier", style: { transform: `translateX(${sign * journey.position * 100}%)` }, children: _jsx("div", { className: "hjm-journey__value-text", style: { transform: `translateX(${-sign * journey.position * 100}%)` }, children: _jsx(Text, { variant: recipe.value.textVariant, color: colorReferenceCss(recipe.value.color), numeric: "tabular", children: valueLabel }) }) }) })), start || end ? (_jsx("div", { className: "hjm-journey__ends", style: { gap: recipe.ends.gap }, children: [start, end].map((place, index) => (_jsxs("div", { className: "hjm-journey__end", children: [place ? _jsx(Text, { variant: recipe.ends.textVariant, color: colorReferenceCss(recipe.ends.label), children: place.label }) : null, place?.caption ? _jsx(Text, { variant: recipe.ends.captionVariant, color: colorReferenceCss(recipe.ends.caption), children: place.caption }) : null] }, index))) })) : null] }));
}
//# sourceMappingURL=journey-progress.js.map