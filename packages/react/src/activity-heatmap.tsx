import{resolveActivityHeatmap,type ActivityHeatmapDescriptor}from'@hjmds/design-contracts/activity-heatmap';
import type { HjmCompositionStyleProp } from "./composition-style.js";
export type ActivityHeatmapProps=Readonly<{descriptor:ActivityHeatmapDescriptor;label:string;formatDay:(date:string,value:number|null)=>string;view?:'grid'|'list';
  /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
  layoutStyle?: HjmCompositionStyleProp;
}>;
// Columns share the width between 1rem and 2rem (square cells), so weeks fill their card instead of a fixed 1rem
// strip at its start (2026-12-09 Utilverse habit check); below 1rem the region scrolls as before.
// Compact data cells use a quarter of the control radius so the grid reads as dates, not round controls.
/** The product formats both missing data and measured zero; color never owns meaning. */
export function ActivityHeatmap({descriptor,label,formatDay,view='grid',layoutStyle}:ActivityHeatmapProps){const {days,columns}=resolveActivityHeatmap(descriptor);return <div className="hjm-activity-heatmap" role="region" aria-label={label} tabIndex={view==='grid'?0:undefined} style={{...layoutStyle,overflowX:'auto'}}><ul aria-label={label} style={view==='grid'?{display:'grid',gridTemplateColumns:`repeat(${columns}, minmax(1rem, 2rem))`,gap:'var(--hjm-space-xxs)',listStyle:'none',padding:0,margin:0}:undefined}>{days.map(day=><li key={day.date} aria-label={view==='grid'?formatDay(day.date,day.value):undefined} title={formatDay(day.date,day.value)} style={view==='grid'?{gridRow:day.row+1,gridColumn:day.column+1,aspectRatio:'1',borderRadius:'calc(var(--hjm-radius-sm) / 4)',background:day.level===0?'var(--hjm-color-surface-accent)':`color-mix(in srgb, var(--hjm-color-content-brand) ${25*day.level}%, var(--hjm-color-surface-accent))`,outline:day.value===null?'1px dashed var(--hjm-color-border)':undefined}:undefined}>{view==='list'?formatDay(day.date,day.value):null}</li>)}</ul></div>;}
