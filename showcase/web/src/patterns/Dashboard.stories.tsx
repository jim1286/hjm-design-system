import { SegmentedControl } from "@hjmds/react/selection";
import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Grid, Section, Stack } from "@hjmds/react/layout";
import { Button } from "@hjmds/react/actions";
import { EmptyState } from "@hjmds/react/feedback";
import { AnimatedStatistic } from "@hjmds/react/statistic-motion";
import { ActivityHeatmap } from "@hjmds/react/activity-heatmap";
import { List, ListRow } from "@hjmds/react/display";
import { VisuallyHidden } from "@hjmds/react/layout";
import { useExpanded } from "../runtime/use-expanded.js";
import { ScreenLayout } from "@hjmds/react/screens";
import { dashboardPeriods, summarizeDashboard, dashboardDay, dashboardCopy as copy, type DashboardPeriod } from "../../../shared/dashboard-pattern.js";

function Dashboard(){
 const expanded=useExpanded();
 const periodControl=useRef<HTMLFieldSetElement>(null);
 // Empty recovery removes its own button; return keyboard users to the selected period.
 const resetPeriod=()=>{setPeriod("month");periodControl.current?.querySelector<HTMLInputElement>('input[value="month"]')?.focus();};
 const[period,setPeriod]=useState<DashboardPeriod>("month");const[list,setList]=useState(false);const data=summarizeDashboard(period);
 // Period selection lives in `notice`, outside the replaceable body, so it survives ScreenLayout loading/empty/error states.
 return <ScreenLayout title={copy.title} {...(expanded?{layoutStyle:{maxInlineSize:"var(--hjm-layout-content-max-width)"}}:{})} notice={<SegmentedControl ref={periodControl} label="조회 기간" presentation="pills" items={dashboardPeriods.map(item => ({ value: item.id, label: item.label }))} value={period} onValueChange={value => { const item = dashboardPeriods.find(item => item.id === value); if (item) setPeriod(item.id); }}/>}>
 {/* One number answers the screen; the other two explain it. Desktop puts the records beside the summary. */}
 <VisuallyHidden role="status">{`${copy.count} ${data.count}${copy.unit}`}</VisuallyHidden>
 {data.count?<Grid columns={{compact:1,expanded:2}} gap={{compact:"xxl"}}><Stack gap="xxl"><Stack gap="lg"><AnimatedStatistic density="hero" descriptor={{id:"record-count",label:copy.count,suffix:copy.unit}} value={data.count} locale="ko-KR"/>
  <Grid columns={{compact:2}} gap={{compact:"lg"}}><AnimatedStatistic descriptor={{id:"active-days",label:copy.days,suffix:copy.dayUnit}} value={data.activeDays} locale="ko-KR"/><AnimatedStatistic descriptor={{id:"record-minutes",label:copy.minutes,suffix:copy.minuteUnit}} value={data.minutes} locale="ko-KR"/></Grid></Stack>
  <Section title={copy.activity} action={<Button tone="ghost" size="small" onClick={()=>setList(value=>!value)}>{list?copy.grid:copy.list}</Button>}><ActivityHeatmap descriptor={data.heatmap} label={copy.activity} formatDay={dashboardDay} view={list?"list":"grid"}/></Section></Stack><Section title={copy.records}><List label={copy.records}>{data.records.map(item=><ListRow key={item.id} title={item.title} description={item.date} trailing={`${item.minutes}분`}/>)}</List></Section></Grid>:<EmptyState title={copy.empty} description={copy.emptyBody} action={<Button onClick={resetPeriod}>{copy.reset}</Button>}/>}
</ScreenLayout>;
}
const meta={ includeStories: ["Default","Dark","LargeText"],id: "patterns-dashboard", title: "배포/화면/콘텐츠/대시보드",component:Dashboard} satisfies Meta<typeof Dashboard>;
export default meta;type Story=StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
export const Dark: Story = { name: "어두운 테마",globals:{theme:"dark"}};
export const LargeText: Story = { name: "큰 글자",globals:{textScale:"2"}};
