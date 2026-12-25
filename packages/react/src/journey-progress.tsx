"use client";

import { journeyProgressRecipe, resolveJourneyProgress, validateJourneyWaypoints, type JourneyEnd, type JourneyMarkerSize, type JourneyProgressDescriptor } from "@hjmds/design-contracts/components/journey-progress";
import { easing } from "@hjmds/design-contracts/foundations";
import type { CSSProperties, ReactNode } from "react";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { classNames } from "./internal.js";
import { colorReferenceCss } from "./internal/color-reference-css.js";
import { Text } from "./layout.js";
import { useHjmTheme } from "./provider.js";

export type { JourneyCertainty, JourneyEnd, JourneyMarkerSize } from "@hjmds/design-contracts/components/journey-progress";
export type JourneyProgressProps = JourneyProgressDescriptor & Readonly<{
  /** Decorative traveller (an animal, a plane), centred on the position. */
  marker: ReactNode;
  markerSize?: JourneyMarkerSize;
  /** Visible position under the marker ("60%", "about 60%"); omitted, the position is only spoken. */
  valueLabel?: string;
  start?: JourneyEnd;
  end?: JourneyEnd;
  /** Dots at both ends of the line. */
  showEndpoints?: boolean;
  /** Decorative stops on the line; `content` replaces the dot. Their meaning belongs in `label` or `valueText`. */
  waypoints?: readonly Readonly<{ id: string; progress: number; content?: ReactNode }>[];
  className?: string;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** Something travelling from one place to another. A guessed position is dashed, spoken as one and never "arrived". */
export function JourneyProgress({ label, progress, certainty, valueText, stopped = false, marker, markerSize = journeyProgressRecipe.defaults.markerSize, valueLabel, start, end, showEndpoints = true, waypoints = [], className, layoutStyle }: JourneyProgressProps) {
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
  } as CSSProperties;
  const dot = (at: number, reached: boolean, kind: "endpoint" | "waypoint") => ({ className: "hjm-journey__dot", "data-kind": kind, "data-reached": reached || undefined, style: { insetInlineStart: `${at * 100}%` } });
  const known = progress !== null;
  const stops = (reached: boolean) => waypoints.map((waypoint) => waypoint.content === undefined ? <span key={waypoint.id} {...dot(waypoint.progress, reached, "waypoint")} /> : null);
  // The road is open where the marker stands (2026-12-23): an outline glyph showed the line running through it, and a
  // patch behind it would need to know whether it lies on the canvas or a card. Each side is a window as wide as the rail
  // whose edge meets the marker's box; its content moves back by the same amount, so the road stays still and only
  // transforms move. `shift` is the window's way along the line, in its own width and the marker's box.
  const side = (part: "travelled" | "ahead", content: ReactNode) => {
    const shift = part === "travelled"
      ? { width: journey.position - 1, box: -journey.position }
      : { width: journey.position, box: 1 - journey.position };
    const along = (direction: number) => `translateX(calc(${direction * shift.width * 100}% + ${direction * shift.box} * var(--hjm-journey-marker)))`;
    return <span className="hjm-journey__side" data-part={part} style={{ transform: along(sign), "--hjm-journey-share": part === "travelled" ? journey.position : 1 - journey.position } as CSSProperties}><span className="hjm-journey__road" style={{ transform: along(-sign) }}><span className="hjm-journey__road-track">{content}</span></span></span>;
  };
  return (
    <div className={classNames("hjm-journey", className)} style={style}>
      <div role="progressbar" aria-label={label} aria-valuetext={journey.valueText} className="hjm-journey__rail"
        {...(journey.valueNow === null ? {} : { "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": journey.valueNow })}>
        {/* The track runs between the marker's two extreme centres, so percentages on it are positions. */}
        <div className="hjm-journey__track" aria-hidden="true">
          {side("travelled", <>
            <span className="hjm-journey__line" />
            {journey.line === "none" ? null : <span className="hjm-journey__travelled" data-line={journey.line} />}
            {showEndpoints ? <span {...dot(0, known, "endpoint")} /> : null}
            {stops(known)}
          </>)}
          {side("ahead", <>
            <span className="hjm-journey__line" />
            {stops(false)}
            {/* Always open: on arrival the marker stands over it, so a fill could only show before the marker gets there. */}
            {showEndpoints ? <span {...dot(1, false, "endpoint")} data-destination="" /> : null}
          </>)}
          {waypoints.map((waypoint) => waypoint.content === undefined ? null
            : <span key={waypoint.id} className="hjm-journey__stop" style={{ insetInlineStart: `${waypoint.progress * 100}%` }}>{waypoint.content}</span>)}
          <span className="hjm-journey__carrier" style={{ transform: `translateX(${sign * journey.position * 100}%)` }}><span className="hjm-journey__marker">{marker}</span></span>
        </div>
      </div>
      {valueLabel === undefined ? null : (
        // Forward by the row's width and back by the text's own, each times the position: the text travels with the
        // marker, on the same transition, and never leaves either edge.
        <div className="hjm-journey__value" aria-hidden="true">
          <div className="hjm-journey__value-carrier" style={{ transform: `translateX(${sign * journey.position * 100}%)` }}>
            <div className="hjm-journey__value-text" style={{ transform: `translateX(${-sign * journey.position * 100}%)` }}>
              <Text variant={recipe.value.textVariant} color={colorReferenceCss(recipe.value.color)} numeric="tabular">{valueLabel}</Text>
            </div>
          </div>
        </div>
      )}
      {start || end ? (
        <div className="hjm-journey__ends" style={{ gap: recipe.ends.gap }}>
          {[start, end].map((place, index) => (
            <div key={index} className="hjm-journey__end">
              {place ? <Text variant={recipe.ends.textVariant} color={colorReferenceCss(recipe.ends.label)}>{place.label}</Text> : null}
              {place?.caption ? <Text variant={recipe.ends.captionVariant} color={colorReferenceCss(recipe.ends.caption)}>{place.caption}</Text> : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
