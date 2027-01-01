import type { Meta, StoryObj } from "@storybook/react-native";
import { CollectionRail } from "@hjmds/react-native/collection-rail";
import { Card } from "@hjmds/react-native/data-display";
import { Surface, Text } from "@hjmds/react-native/primitives";
import { ScreenLayout } from "@hjmds/react-native/screens";
import { CollectionDetailPreview } from "./collection-detail-preview";
const meta = { title: "배포/구성/직접 조작과 모션/카드 상세 연결", component: CollectionDetailPreview } satisfies Meta<typeof CollectionDetailPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
// A bare rail keeps the padded canvas; a story that brings its own screen owns its gutter.
const screen = { hjm: { edgeToEdge: true } };
export const Default: Story = { name: "기본", parameters: screen };
export const Empty: Story = { name: "비어 있음", parameters: screen, args: { empty: true } };
// density="chip" (2026-10-23): a strip of small uniform chips (mini scoreboards) at the 144 step with the xs gap.
const games = ["LG 3:2 두산", "KT 0:1 NC", "SSG 5:5 롯데", "KIA 7:4 삼성", "키움 2:6 한화"].map((label, index) => ({ id: `g${index}`, label }));
export const Chips: Story = { name: "작은 칩 줄 · 미게시", parameters: screen, render: () => <ScreenLayout title="오늘 경기" titleVisibility="hidden"><CollectionRail bleed density="chip" showNavigation={false} label="오늘 경기" items={games}
  labels={{ previous: "이전 경기", next: "다음 경기", navigation: "경기 탐색" }}
  renderItem={item => <Surface tone="raised" padding="sm"><Text variant="label">{item.label}</Text></Surface>} /></ScreenLayout> };
// Neighbours end on one line whatever their copy needs (2026-12-23); `chip` density follows the same rule.
const notes = [{ id: "short", label: "산책", body: "짧은 기록" }, { id: "long", label: "여행", body: "처음 방문한 골목에서 오래된 책방을 만났고, 해가 질 때까지 창가에 앉아 있었어요." }, { id: "plain", label: "휴식", body: "" }];
export const MixedHeights: Story = { name: "내용 길이가 다른 카드", render: () => <CollectionRail density="compact" label="길이가 다른 기록" items={notes}
  labels={{ previous: "이전 기록", next: "다음 기록", navigation: "기록 탐색" }}
  renderItem={({ label, body }) => <Card title={label}>{body ? <Text>{body}</Text> : undefined}</Card>} /> };
export const Dark: Story = { name: "어두운 테마", parameters: screen, globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", parameters: screen, globals: { textScale: "2" } };
export const ReducedMotion: Story = { name: "동작 줄이기", parameters: screen, globals: { motion: "reduced" } };
export const Rtl: Story = { name: "오른쪽에서 왼쪽", parameters: screen, globals: { direction: "rtl" } };
