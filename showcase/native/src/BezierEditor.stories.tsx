import type { Meta, StoryObj } from "@storybook/react-native";
import { BezierEditorPreview } from "./authoring-tools-preview";
import { Container } from "@hjmds/react-native/primitives";
const meta = { title: "배포/구성/직접 조작과 모션/베지어 이징 편집", component: BezierEditorPreview, decorators: [(Story) => <Container size="reading" gutter="none"><Story /></Container>] } satisfies Meta<typeof BezierEditorPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
