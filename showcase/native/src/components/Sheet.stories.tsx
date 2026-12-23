import { useState } from "react";
import { SheetPanel } from "@hjmds/react-native/sheet-panel";
import { View } from "react-native";
import { Sheet } from "@hjmds/react-native/overlays";
import { Button } from "@hjmds/react-native/actions";
import { TextField } from "@hjmds/react-native/inputs";
import { Stack, Text } from "@hjmds/react-native/primitives";
import type { Meta, StoryObj } from "@storybook/react-native";
import { SheetActionsPreview } from "../component-context-previews";
import { NativeComponentPreview } from "../component-examples";
const meta = { title: "배포/컴포넌트/오버레이/시트", component: NativeComponentPreview, args: { componentId: "sheet", variant: "default" }, parameters: { hjm: { componentIds: ["sheet"] }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
export const Actions: Story = { name: "버튼 하나와 둘", render: () => <SheetActionsPreview /> };
export const ReadingPanel: Story = { name: "아래로 닫는 옆 읽기 패널 · 미게시", render: () => <ReadingPanelExample /> };
export const SideForm: Story = { name: "옆에서 나오는 입력 시트", render: () => <SideFormExample /> };
export const LongScrollable: Story = { name: "긴 본문 스크롤 · 미게시", render: () => <LongScrollableExample /> };
// A panel folds past the bottom edge it stands on. In an app that edge is the screen's; this box has to clip like one.
export const PersistentPanel: Story = { name: "지도와 함께 쓰는 하단 패널 · 미게시", render: () => <View style={{ height: 420, justifyContent: "flex-end", overflow: "hidden" }}>
  <Text>뒤의 지도 영역은 계속 조작할 수 있습니다.</Text>
  <SheetPanel handleLabel="여정 패널" maximumHeight={260} height={260}>
    <Stack gap="md">
      <Text>손잡이를 누르거나 아래로 끌어 접으세요. 위로 끌면 다시 펼쳐집니다.</Text>
      <Button onPress={() => {}}>편지 열기</Button>
    </Stack>
  </SheetPanel>
</View> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

function ReadingPanelExample() {
  const [open, setOpen] = useState(false);
  return <>
    <Button onPress={() => setOpen(true)}>편지 읽기</Button>
    <Sheet open={open} onOpenChange={setOpen} placement="end" swipeDirection="down" showClose={false} title="편지" closeLabel="편지 닫기" scrollable>
      <Text>본문은 스크롤하고, 위 손잡이를 아래로 끌거나 눌러 닫으세요.</Text>
    </Sheet>
  </>;
}

const visitFields = [{ id: "place", label: "장소" }, { id: "day", label: "날짜" }, { id: "companion", label: "함께 가는 사람" }, { id: "bring", label: "챙길 것" }, { id: "note", label: "메모" }] as const;
type Visit = Readonly<Record<(typeof visitFields)[number]["id"], string>>;

// Both edges share one form. The lower fields sit under the keyboard, and the save button goes up with it.
function SideFormExample() {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"start" | "end">("end");
  const [draft, setDraft] = useState<Visit>({ place: "강변 산책길", day: "토요일 오전", companion: "", bring: "", note: "" });
  const [saved, setSaved] = useState(draft);
  const show = (edge: "start" | "end") => { setPlacement(edge); setDraft(saved); setOpen(true); };
  return <Stack gap="md">
    <Stack gap="xxs"><Text emphasis="strong">{saved.place}</Text>
      <Text tone="muted">{[saved.day, saved.companion, saved.bring, saved.note].filter(Boolean).join(" · ")}</Text></Stack>
    <Button onPress={() => show("end")}>오른쪽에서 열기</Button>
    <Button tone="secondary" onPress={() => show("start")}>왼쪽에서 열기</Button>
    <Sheet open={open} onOpenChange={setOpen} placement={placement} title="나들이 계획" titleVisibility="visible" closeLabel="나들이 계획 닫기" scrollable
      footer={<Button disabled={!draft.place.trim()} onPress={() => { setSaved(draft); setOpen(false); }}>저장</Button>}>
      <Stack gap="md">{visitFields.map(field => <TextField key={field.id} label={field.label} value={draft[field.id]}
        onValueChange={value => setDraft(current => ({ ...current, [field.id]: value }))} />)}</Stack>
    </Sheet>
  </Stack>;
}

// Body drag-to-dismiss check (2026-10-27): pull down at the top closes; after scrolling, the same pull scrolls back first.
function LongScrollableExample() {
  const [open, setOpen] = useState(false);
  return <>
    <Button onPress={() => setOpen(true)}>긴 목록 열기</Button>
    <Sheet open={open} onOpenChange={setOpen} title="긴 목록" closeLabel="목록 닫기" scrollable>
      {Array.from({ length: 30 }, (_, index) => <Text key={index}>{`항목 ${index + 1}`}</Text>)}
    </Sheet>
  </>;
}
