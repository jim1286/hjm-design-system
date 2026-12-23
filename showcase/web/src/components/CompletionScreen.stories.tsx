import type { Meta, StoryObj } from "@storybook/react-vite";
import { CompletionScreen } from "@hjmds/react/completion-screen";
import { completionScreenExample as copy } from "../../../shared/redesign-parts";

const nothing = () => undefined;
function CompletionPreview({ failed = false }: Readonly<{ failed?: boolean }>) {
  return <div style={{ blockSize: 640 }}>{failed
    ? <CompletionScreen screenTitle={copy.screenTitle} status="failure" title={copy.failure.title} description={copy.failure.description}
      primaryAction={{ label: copy.failure.primaryLabel, onClick: nothing }} secondaryAction={{ label: copy.secondaryLabel, onClick: nothing }} />
    : <CompletionScreen screenTitle={copy.screenTitle} title={copy.title} description={copy.description}
      primaryAction={{ label: copy.primaryLabel, onClick: nothing }} secondaryAction={{ label: copy.secondaryLabel, onClick: nothing }} />}</div>;
}

const meta = { id: "components-status-completion-screen", title: "배포/컴포넌트/상태와 알림/완료 화면", component: CompletionPreview } satisfies Meta<typeof CompletionPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Error: Story = { name: "오류", args: { failed: true } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
