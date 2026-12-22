import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Heart, RotateCcw, X } from "lucide-react-native";
import { SwipeDeck } from "@hjmds/react-native/swipe-deck";
import { Button } from "@hjmds/react-native/actions";
import { EmptyState } from "@hjmds/react-native/feedback";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";
import { ScreenLayout } from "@hjmds/react-native/screens";

const places = [
  { id: "forest", name: "숲길 산책", detail: "나무 그늘을 따라 한 바퀴 도는 40분 길" },
  { id: "river", name: "강변 자전거", detail: "해 질 무렵 바람이 좋은 평평한 길" },
  { id: "market", name: "주말 시장", detail: "골목 안쪽까지 이어지는 작은 가게들" },
  { id: "library", name: "언덕 도서관", detail: "창가 자리에서 동네가 내려다보이는 곳" },
];
type Place = (typeof places)[number];

/** The deck sits in a scrolling ScreenLayout body, where it must end inside the visible area with its button row. */
function SwipeDeckPreview({ undoPresentation = "icon" }: { undoPresentation?: "icon" | "text" }) {
  const [seen, setSeen] = useState<readonly Readonly<{ place: Place; saved: boolean }>[]>([]);
  const { colors, tokens } = useHjmNativeTheme();
  const items = places.filter(place => !seen.some(entry => entry.place.id === place.id));
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}><ScreenLayout title="가 볼 곳 고르기"><Stack gap="md">
    <SwipeDeck label="가 볼 곳 카드" items={items} keyExtractor={place => place.id} getCardLabel={place => place.name}
      renderCard={place => <View style={{ flex: 1, justifyContent: "flex-end", padding: tokens.spacing.md }}><Text variant="titleLarge">{place.name}</Text><Text tone="muted">{place.detail}</Text></View>}
      actions={{ left: { label: "넘기기", icon: <X /> }, right: { label: "담기", icon: <Heart />, tone: "brand" } }}
      onCommit={(id, direction) => { const place = places.find(item => item.id === id)!; setSeen(current => [...current, { place, saved: direction === "right" }]); }}
      onUndo={() => setSeen(current => current.slice(0, -1))} undoLabel="되돌리기" canUndo={seen.length > 0}
      {...(undoPresentation === "text" ? { undoPresentation } : { undoIcon: <RotateCcw /> })}
      empty={<EmptyState title="카드를 모두 봤어요" action={<Button tone="secondary" onPress={() => setSeen([])}>다시 고르기</Button>} />} />
    <Text align="center" tone="muted">{`${seen.filter(entry => entry.saved).length}곳을 담았어요.`}</Text>
  </Stack></ScreenLayout></GestureHandlerRootView>;
}

const meta = { title: "배포/컴포넌트/입력/카드 넘겨 고르기", component: SwipeDeckPreview, parameters: { layout: "fullscreen", hjm: { edgeToEdge: true } } } satisfies Meta<typeof SwipeDeckPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const TextUndo: Story = { name: "글자 되돌리기", args: { undoPresentation: "text" } };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
