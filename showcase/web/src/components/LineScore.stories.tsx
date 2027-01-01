import { LineScore } from "@hjmds/react/data-table";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { LineScorePreview } from "./table-family-previews";

// DataTable family companion (2026-10-14). Shared KBO sample data lives in showcase/shared/table-examples.ts.
const meta = { id: "components-data-display-line-score", title: "배포/컴포넌트/데이터 표시/라인스코어", component: LineScorePreview, parameters: { controls: { disable: true } } } satisfies Meta<typeof LineScorePreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
const extraGame = [
  { id: "hh", name: "한화", periods: [1, 0, 2, 0, 0, 0, 0, 1, 0, 0, 0, 3], totals: { R: 7, H: 12, E: 1, B: 5 } },
  { id: "kt", name: "KT", periods: [0, 1, 0, 0, 2, 0, 1, 0, 0, 0, 0, 0], totals: { R: 4, H: 9, E: 0, B: 6 } },
];
export const ExtraInnings: Story = { name: "연장 12회", render: () => <LineScore teams={extraGame} totals={["R", "H", "E", "B"]} accessibilityLabel="연장 경기 점수" /> };
