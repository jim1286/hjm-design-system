import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@hjmds/react/actions";
import { List, ListRow } from "@hjmds/react/display";
import { RefreshingContent } from "@hjmds/react/refreshing-content";
import { Stack } from "@hjmds/react/layout";
import { refreshingContentExample as copy } from "../../../shared/redesign-parts";

function RefreshingPreview({ initial = false }: Readonly<{ initial?: boolean }>) {
  const [refreshing, setRefreshing] = useState(initial);
  return <Stack gap="md">
    <RefreshingContent refreshing={refreshing} refreshingLabel={copy.refreshingLabel} asOf={copy.asOf}>
      <List label={copy.listLabel}>{copy.rows.map(row => <ListRow key={row} title={row} />)}</List>
    </RefreshingContent>
    <Button tone="secondary" onClick={() => setRefreshing(current => !current)}>{refreshing ? copy.doneLabel : copy.refreshLabel}</Button>
  </Stack>;
}

const meta = { id: "components-status-refreshing-content", title: "배포/컴포넌트/상태와 알림/새로 받는 내용", component: RefreshingPreview } satisfies Meta<typeof RefreshingPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const Pending: Story = { name: "처리 중", args: { initial: true } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
