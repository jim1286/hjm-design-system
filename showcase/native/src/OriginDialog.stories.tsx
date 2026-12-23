import type { Meta, StoryObj } from "@storybook/react-native";
import { Container } from "@hjmds/react-native/primitives";
import { OriginDialogPreview } from "./origin-dialog-preview";
const meta = { title: "배포/구성/입력과 작성/버튼에서 이어지는 편집", component: OriginDialogPreview, decorators: [(Story) => <Container size="reading" gutter="none"><Story /></Container>] } satisfies Meta<typeof OriginDialogPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
