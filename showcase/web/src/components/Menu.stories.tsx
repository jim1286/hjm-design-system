import type { Meta, StoryObj } from "@storybook/react-vite";
import { ContractStory } from "./preview-registry";
import { Button } from "@hjmds/react/actions";
import { Menu } from "@hjmds/react/overlays";
import { Bookmark } from "lucide-react";

// Individual Menu item (2026-10-06, docs/STORYBOOK_NAVIGATION.md §1.7). The registry preview is the interactive default;
// the role overview page components-navigation--menu keeps the same preview for old links.
const meta = { id: "components-navigation-menu", title: "배포/컴포넌트/탐색/메뉴", component: ContractStory, args: { name: "Menu" }, parameters: { controls: { disable: true } } } satisfies Meta<typeof ContractStory>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
const menuItems = [{ id: "recent", label: "최근 사용" }, { id: "settings", label: "설정" }];
export const Grouped: Story = { name: "그룹형", render: () => <Menu presentation="grouped" label="더보기" dismissLabel="닫기" trigger={<Button tone="secondary">더보기</Button>} items={menuItems} /> };
export const Anchored: Story = { name: "앵커형", render: () => <Menu presentation="anchored" label="댓글 더보기" trigger={<Button tone="secondary">댓글 더보기</Button>} items={[{ id: "report", label: "신고" }, { id: "block", label: "차단", tone: "danger" }]} /> };
export const Bottom: Story = { name: "하단형", render: () => <Menu presentation="bottom" title="문서 관리" description="여행 준비물 · v2" dismissPlacement="header" label="사진 작업" dismissLabel="닫기" trigger={<Button tone="secondary">사진 작업</Button>} items={[{ id: "save", label: "저장" }, { id: "share", label: "공유" }]} /> };
// The heading and the sections stand on one card, apart from the close button. One item has an icon: the
// heading starts on the icon's line. The second section has no visible label, so only the line marks it.
export const BottomFooter: Story = { name: "하단형, 아래 닫기", render: () => <Menu presentation="bottom" title="문서 관리" description="여행 준비물 · v2" label="문서 작업" dismissLabel="메뉴 닫기" trigger={<Button tone="secondary">문서 작업</Button>} sections={[{ id: "document", label: "문서", items: [{ id: "save", label: "저장", leading: <Bookmark size={20} /> }, { id: "share", label: "공유" }] }, { id: "tidy", accessibilityLabel: "정리", items: [{ id: "archive", label: "보관함으로 옮기기" }] }]} /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
