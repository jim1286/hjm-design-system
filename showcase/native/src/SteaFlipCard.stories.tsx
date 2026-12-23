import type { Meta, StoryObj } from "@storybook/react-native";
import { FlipInfoCard } from "./stea-expression-previews";
// STEA Code 후보 검토(docs/plans/stea-code-adoption-2026-10-02.md). 2026-10-02 사용자 승인으로 실험에서 배포로 옮겼다(Web id 보존).
const meta = { title: "배포/구성/정보 표시/앞면과 상세 정보 전환", component: FlipInfoCard, parameters: { hjm: { edgeToEdge: true } } } satisfies Meta<typeof FlipInfoCard>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };
