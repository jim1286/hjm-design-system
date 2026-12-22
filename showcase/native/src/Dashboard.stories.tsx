import { SegmentedControl } from "@hjmds/react-native/inputs";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Grid, Section, Stack } from "@hjmds/react-native/primitives";
import { Button } from "@hjmds/react-native/actions";
import { EmptyState } from "@hjmds/react-native/feedback";
import { AnimatedStatistic } from "@hjmds/react-native/statistic-motion";
import { ActivityHeatmap } from "@hjmds/react-native/activity-heatmap";
import { List, ListRow } from "@hjmds/react-native/data-display";
import { ScreenLayout } from "@hjmds/react-native/screens";
import { dashboardPeriods, summarizeDashboard, dashboardDay, dashboardCopy as copy, type DashboardPeriod } from "../../shared/dashboard-pattern";
function Dashboard(){
 const[period,setPeriod]=useState<DashboardPeriod>("month");const[list,setList]=useState(false);const data=summarizeDashboard(period);
 // Period selection lives in `notice`, outside the replaceable body, so it survives ScreenLayout loading/empty/error states.
 return <ScreenLayout title={copy.title} notice={<SegmentedControl label="조회 기간" presentation="pills" items={dashboardPeriods.map(item => ({ value: item.id, label: item.label }))} value={period} onValueChange={value => { const item = dashboardPeriods.find(item => item.id === value); if (item) setPeriod(item.id); }}/>}>
 {/* One number answers the screen; the other two explain it. */}
 {data.count?<Stack gap="xxl"><Stack gap="lg"><AnimatedStatistic density="hero" descriptor={{id:"record-count",label:copy.count,suffix:copy.unit}} value={data.count} locale="ko-KR"/>
  <Grid columns={{compact:2}} gap={{compact:"lg"}}><AnimatedStatistic descriptor={{id:"active-days",label:copy.days,suffix:copy.dayUnit}} value={data.activeDays} locale="ko-KR"/><AnimatedStatistic descriptor={{id:"record-minutes",label:copy.minutes,suffix:copy.minuteUnit}} value={data.minutes} locale="ko-KR"/></Grid></Stack>
  <Section title={copy.activity} action={<Button tone="ghost" size="small" onPress={()=>setList(value=>!value)}>{list?copy.grid:copy.list}</Button>}><ActivityHeatmap descriptor={data.heatmap} label={copy.activity} formatDay={dashboardDay} view={list?"list":"grid"}/></Section><Section title={copy.records}><List label={copy.records}>{data.records.map(item=><ListRow key={item.id} title={item.title} description={item.date} trailingText={`${item.minutes}분`}/>)}</List></Section></Stack>:<EmptyState title={copy.empty} description={copy.emptyBody} action={<Button onPress={()=>setPeriod("month")}>{copy.reset}</Button>}/>}
</ScreenLayout>;
}
const meta={title: "배포/화면/콘텐츠/대시보드",component:Dashboard} satisfies Meta<typeof Dashboard>;
export default meta;type Story=StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
export const Dark: Story = { name: "어두운 테마",globals:{theme:"dark"}};
export const LargeText: Story = { name: "큰 글자",globals:{textScale:"2"}};
