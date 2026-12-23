import type { Meta, StoryObj } from "@storybook/react-native";
import { PricingChoicePreview } from "./task-controls-preview";
import { Container } from "@hjmds/react-native/primitives";
const meta = { title: "배포/구성/선택과 필터/요금 주기 선택", component: PricingChoicePreview, decorators: [(Story) => <Container size="reading" gutter="none"><Story /></Container>] } satisfies Meta<typeof PricingChoicePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
