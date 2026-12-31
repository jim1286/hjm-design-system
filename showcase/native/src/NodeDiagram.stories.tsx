import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { ScrollView } from "react-native";
import { NodeDiagram, type DiagramLink, type DiagramNode } from "@hjmds/react-native/node-diagram";

const link = (text: string): readonly DiagramLink[] => text.split(" ").map((pair) => { const [from, to] = pair.split(">"); return { from: from!, to: to! }; });
const examples: Readonly<Record<"club" | "family" | "steps", Readonly<{ label: string; nodes: readonly DiagramNode[]; links: readonly DiagramLink[]; arrows?: boolean }>>> = {
  club: {
    label: "동호회 조직도",
    nodes: [{ id: "a", label: "김영감", detail: "회장" }, { id: "b", label: "이총무", detail: "총무" }, { id: "c", label: "박운영", detail: "운영" }, { id: "d", label: "최홍보", detail: "홍보" }, { id: "e", label: "정회계", detail: "회계" }],
    links: link("a>b a>c a>d b>e"),
  },
  family: {
    label: "우리 집 가계도",
    nodes: [{ id: "p", label: "할아버지" }, { id: "q", label: "할머니" }, { id: "r", label: "새할머니" }, { id: "d", label: "아빠" }, { id: "s", label: "삼촌" }, { id: "c", label: "엄마" }, { id: "m", label: "나" }, { id: "n", label: "동생" }],
    links: link("p>d q>d p>s r>s c>m d>m c>n d>n"),
  },
  steps: {
    label: "주문 처리 순서", arrows: true,
    nodes: [{ id: "1", label: "주문 받기" }, { id: "2", label: "재고 확인" }, { id: "3", label: "포장" }, { id: "4", label: "발주" }, { id: "5", label: "배송" }],
    links: link("1>2 2>3 2>4 4>2 3>5"),
  },
};

function Preview({ example }: Readonly<{ example: keyof typeof examples }>) {
  const [selected, setSelected] = useState<string | null>(null);
  return <ScrollView><NodeDiagram {...examples[example]} selectedId={selected} onNodePress={setSelected} /></ScrollView>;
}

const meta = { title: "배포/컴포넌트/데이터 표시/관계도", component: Preview, args: { example: "club" } } satisfies Meta<typeof Preview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "조직도" };
export const Family: Story = { name: "가계도", args: { example: "family" } };
export const Steps: Story = { name: "순서도", args: { example: "steps" } };
export const Dark: Story = { name: "어두운 테마", args: { example: "family" }, globals: { theme: "dark" } };
