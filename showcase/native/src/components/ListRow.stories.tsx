import type { Meta, StoryObj } from "@storybook/react-native";
import { NativeComponentPreview } from "../component-examples";
const meta = { title: "배포/컴포넌트/데이터 표시/목록 행", component: NativeComponentPreview, args: { componentId: "list-row", variant: "default" }, parameters: { hjm: { componentIds: ["list-row"] }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
// trailingAccessory="disclosure" (2026-10-23): HJM draws the chevron products used to put into `trailing`.
export const Disclosure: Story = { name: '이동 표시', render: () => <View style={{ paddingHorizontal: 16 }}>
  <ListRow title="알림 설정" trailingAccessory="disclosure" onPress={() => {}} />
  <ListRow title="앱 버전" description="최신 버전을 사용 중입니다" trailingText="1.2.0" trailingAccessory="disclosure" onPress={() => {}} />
</View> };
export const Parts: Story = { name: "설명 일부만 색", render: () => <View style={{ paddingHorizontal: 16 }}><List label={listRowPartsExample.label}>
  {listRowPartsExample.rows.map(row => <ListRow key={row.title} {...row} />)}
</List></View> };
export const Subtle: Story = { name: "흐리게 낮춘 줄", render: () => <View style={{ paddingHorizontal: 16 }}><List label={listRowSubtleExample.label}>
  {listRowSubtleExample.rows.map(({ trailing, ...row }) => <ListRow key={row.title} {...row} trailingText={trailing} />)}
</List></View> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

import { List, ListRow } from '@hjmds/react-native/data-display';
import { listRowPartsExample, listRowSubtleExample } from '../../../shared/component-examples';
import { View } from 'react-native';
