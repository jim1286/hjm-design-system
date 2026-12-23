import type { Meta, StoryObj } from "@storybook/react-native";
import { NativeComponentPreview } from "../component-examples";
import { Menu } from "@hjmds/react-native/navigation";
import { Bookmark } from "lucide-react-native";
const meta = { title: "배포/컴포넌트/탐색/메뉴", component: NativeComponentPreview, args: { componentId: "menu", variant: "default" }, parameters: { hjm: { componentIds: ["menu"] }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
const menuItems = [{ id: "recent", label: "최근 사용" }, { id: "settings", label: "설정" }];
export const Grouped: Story = { name: "그룹형", render: () => <Menu presentation="grouped" triggerLabel="더보기" dismissLabel="닫기" items={menuItems} /> };
export const Anchored: Story = { name: "앵커형", render: () => <Menu presentation="anchored" triggerLabel="댓글 더보기" dismissLabel="닫기" items={[{ id: "report", label: "신고" }, { id: "block", label: "차단", tone: "danger" }]} /> };
export const Bottom: Story = { name: "하단형", render: () => <Menu presentation="bottom" title="문서 관리" description="여행 준비물 · v2" dismissPlacement="header" triggerLabel="사진 작업" dismissLabel="닫기" items={[{ id: "save", label: "저장" }, { id: "share", label: "공유" }]} /> };
// The heading and the sections stand on one card, apart from the close button. One item has an icon: the
// heading starts on the icon's line. The second section has no visible label, so only the line marks it.
export const BottomFooter: Story = { name: "하단형, 아래 닫기", render: () => <Menu presentation="bottom" title="문서 관리" description="여행 준비물 · v2" triggerLabel="문서 작업" dismissLabel="메뉴 닫기" sections={[{ id: "document", label: "문서", items: [{ id: "save", label: "저장" }, { id: "share", label: "공유" }] }, { id: "tidy", accessibilityLabel: "정리", items: [{ id: "archive", label: "보관함으로 옮기기" }] }]} renderLeading={(item, { color, size }) => item.id === "save" ? <Bookmark size={size} color={color} /> : null} /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
