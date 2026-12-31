import type { Meta, StoryObj } from "@storybook/react-native";
import { ChatMessagePreview, MessageDialogPreview, PhotoMessagePreview, UnfilledPhotoPreview } from "./conversation-previews";
const meta = { title: "배포/구성/정보 표시/대화 메시지", component: ChatMessagePreview, parameters: { hjm: { edgeToEdge: true } } } satisfies Meta<typeof ChatMessagePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
// Nothing is painted behind a photo cell, so a transparent or uncropped picture stands on the page itself.
export const UnfilledPhotos: Story = { name: "칸을 덜 채우는 그림", render: () => <UnfilledPhotoPreview /> };
// Hold, double tap, press and, on several photos, a sideways drag.
export const Photos: Story = { name: "사진 묶음", render: () => <PhotoMessagePreview /> };
// An overlay opened from the filled bubble keeps its own ink, not the bubble's.
export const DialogInBubble: Story = { name: "말풍선에서 여는 대화상자", render: () => <MessageDialogPreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
