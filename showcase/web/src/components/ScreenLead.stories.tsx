import type { Meta, StoryObj } from "@storybook/react-vite";
import { Inbox } from "lucide-react";
import { Avatar, ListRow } from "@hjmds/react/display";
import { EmptyState } from "@hjmds/react/feedback";
import { ScreenLayout } from "@hjmds/react/screens";

const names = ["김하늘", "이도윤", "박서연", "최지우", "정민재", "한유나", "오세훈", "윤아름", "강태오", "서지안"];
const exit = { kind: "back", label: "뒤로", onClick: () => undefined } as const;
const rows = names.map(name => <ListRow key={name} leading={<Avatar decorative name={name} />} title={name} description="방금 기록을 남겼어요" />);

function LeadPreview({ tone }: Readonly<{ tone: "plain" | "brand" }>) {
  const lead = tone === "brand"
    ? <div style={{ display: "grid", gap: 4 }}><span>이번 달 직관</span><strong style={{ fontSize: 44, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>12번</strong></div>
    : <div style={{ aspectRatio: "16 / 10", background: "var(--hjm-color-surface-selected)" }} />;
  return <div style={{ blockSize: 760, maxInlineSize: 390 }}><ScreenLayout title="내 기록" exit={exit} lead={lead} leadTone={tone}>{rows}</ScreenLayout></div>;
}

function EmptyPreview() {
  return <div style={{ blockSize: 760, maxInlineSize: 390 }}><ScreenLayout title="받은 편지" exit={exit}>
    <EmptyState preview={rows.slice(0, 2)} title="아직 받은 편지가 없어요" description="편지가 오면 이렇게 쌓여요" />
    <EmptyState density="compact" icon={<Inbox />} title="보관한 편지가 없어요" />
  </ScreenLayout></div>;
}

const meta = { id: "components-layout-screen-lead", title: "배포/컴포넌트/레이아웃/화면의 대표 영역 · 미게시", component: LeadPreview, args: { tone: "brand" }, parameters: { layout: "fullscreen", controls: { disable: true } } } satisfies Meta<typeof LeadPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Brand: Story = { name: "큰 숫자" };
export const Plain: Story = { name: "사진", args: { tone: "plain" } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const TitleOnScroll: Story = { name: "이름은 내리면 사라짐", render: () => <div style={{ blockSize: 560, maxInlineSize: 390 }}><ScreenLayout title="차단한 사용자" exit={exit}>{rows}</ScreenLayout></div> };
export const Empty: Story = { name: "비어 있는 화면", render: () => <EmptyPreview /> };
