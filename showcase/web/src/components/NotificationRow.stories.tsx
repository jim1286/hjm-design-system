import { NotificationInboxPreview } from "../patterns/notification-inbox-preview.js";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ContractStory } from "./preview-registry.js";

// Individual NotificationRow item (2026-10-17 screen compositions registered, docs/STORYBOOK_NAVIGATION.md §1.7). The registry preview is the interactive default;
// the role overview page components-data-display--notification-row keeps the same preview for old links.
const meta = { id: "components-data-display-notification-row", title: "배포/컴포넌트/데이터 표시/알림 미리보기 행", component: ContractStory, args: { name: "NotificationRow" }, parameters: { controls: { disable: true } } } satisfies Meta<typeof ContractStory>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본", render: () => <NotificationInboxPreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" }, render: () => <NotificationInboxPreview /> };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
