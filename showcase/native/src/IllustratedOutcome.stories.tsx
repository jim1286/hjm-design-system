import type { Meta, StoryObj } from "@storybook/react-native";
import { IllustratedOutcomePreview } from "./illustrated-outcome-preview";
// Native Storybook 10.4.4 filters default metadata through includeStories; omit it.
const meta = { title: "배포/구성/피드백과 복구/그림과 시작 안내", component: IllustratedOutcomePreview, parameters: { hjm: { edgeToEdge: true } } } satisfies Meta<typeof IllustratedOutcomePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
