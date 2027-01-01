import { useEffect } from "react";
import { ToastProvider, useToast } from "@hjmds/react/toast";
import { Button } from "@hjmds/react/actions";
import type { Meta, StoryObj } from "@storybook/react-vite";

const messages = ["사진을 저장했어요", "링크를 복사했어요", "이 대화의 알림을 켰어요. 새 메시지가 오면 이 휴대폰으로 바로 알려 드릴게요", "닉네임을 바꿨어요"];

function Publisher() {
  const { publish } = useToast();
  const send = (index: number) => publish({ id: `t${index}`, description: messages[index % messages.length]!, tone: "success", closeLabel: "닫기", durationMs: null });
  useEffect(() => { [0, 1, 2].forEach(send); }, []);
  return <Button onClick={() => send(Date.now())}>알림 하나 더</Button>;
}

const meta = { title: "배포/컴포넌트/상태와 알림/토스트 겹침", component: Publisher, parameters: { hjm: { componentIds: ["toast"] } },
  render: () => <ToastProvider label="알림"><div style={{ paddingBlockStart: 280 }}><Publisher /></div></ToastProvider> } satisfies Meta<typeof Publisher>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "여러 개" };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
