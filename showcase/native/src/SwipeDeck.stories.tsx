import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Image, View, type ImageSourcePropType } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Heart, RotateCcw, Star, X } from "lucide-react-native";
import { SwipeDeck, type SwipeDeckDirection } from "@hjmds/react-native/swipe-deck";
import { Button } from "@hjmds/react-native/actions";
import { EmptyState } from "@hjmds/react-native/feedback";
import { Stack, Text } from "@hjmds/react-native/primitives";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";
import { ScreenLayout } from "@hjmds/react-native/screens";

const places = [
  { id: "forest", name: "숲길 산책", detail: "나무 그늘을 따라 한 바퀴 도는 40분 길", photo: require("../../shared/photos/photo-1043.jpg") as ImageSourcePropType },
  { id: "river", name: "강 절벽 전망대", detail: "강줄기가 한눈에 내려다보이는 곳", photo: require("../../shared/photos/river.jpg") as ImageSourcePropType },
  { id: "castle", name: "언덕 위의 성", detail: "숲 너머로 마을이 보이는 오르막길", photo: require("../../shared/photos/photo-1040.jpg") as ImageSourcePropType },
  { id: "waterfall", name: "무지개 폭포", detail: "맑은 날이면 물안개에 무지개가 떠요", photo: require("../../shared/photos/photo-1035.jpg") as ImageSourcePropType },
];
type Place = (typeof places)[number];

function PlaceCard({ place }: { place: Place }) {
  const { tokens } = useHjmNativeTheme();
  return <View style={{ flex: 1, gap: tokens.spacing.md, padding: tokens.spacing.md }}>
    <View style={{ flex: 1, minHeight: 0, overflow: "hidden", borderRadius: tokens.radius.sm }}><Image accessible={false} source={place.photo} resizeMode="cover" style={{ width: "100%", height: "100%" }} /></View>
    <View><Text variant="titleLarge">{place.name}</Text><Text tone="muted">{place.detail}</Text></View>
  </View>;
}

/** The deck sits in a scrolling ScreenLayout body, where it must end inside the visible area with its button row. */
function SwipeDeckPreview({ undoPresentation = "icon" }: { undoPresentation?: "icon" | "text" }) {
  const [seen, setSeen] = useState<readonly Readonly<{ place: Place; saved: boolean }>[]>([]);
  const { colors } = useHjmNativeTheme();
  const items = places.filter(place => !seen.some(entry => entry.place.id === place.id));
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}><ScreenLayout title="가 볼 곳 고르기"><Stack gap="md">
    <SwipeDeck label="가 볼 곳 카드" items={items} keyExtractor={place => place.id} getCardLabel={place => place.name}
      renderCard={place => <PlaceCard place={place} />}
      actions={{ left: { label: "넘기기", icon: X }, right: { label: "담기", icon: Heart, tone: "brand" } }}
      onCommit={(id, direction) => { const place = places.find(item => item.id === id)!; setSeen(current => [...current, { place, saved: direction === "right" }]); }}
      onUndo={() => setSeen(current => current.slice(0, -1))} undoLabel="되돌리기" canUndo={seen.length > 0}
      {...(undoPresentation === "text" ? { undoPresentation } : { undoIcon: RotateCcw })}
      empty={<EmptyState title="카드를 모두 봤어요" action={<Button tone="secondary" onPress={() => setSeen([])}>다시 고르기</Button>} />} />
    <Text align="center" tone="muted">{`${seen.filter(entry => entry.saved).length}곳을 담았어요.`}</Text>
  </Stack></ScreenLayout></GestureHandlerRootView>;
}

/**
 * Three directions with one refusal: only one place can come first, so a second card sent up stays in the list and
 * springs back. The body does not scroll, because a deck with an `up` action would compete with it (swipe-deck.md).
 */
function FirstPlacePreview() {
  const [seen, setSeen] = useState<readonly Readonly<{ id: string; direction: SwipeDeckDirection }>[]>([]);
  const [refused, setRefused] = useState(false);
  const { colors, tokens } = useHjmNativeTheme();
  const first = places.find(place => seen.some(entry => entry.id === place.id && entry.direction === "up"));
  const items = places.filter(place => !seen.some(entry => entry.id === place.id));
  const commit = (id: string, direction: SwipeDeckDirection) => {
    const full = direction === "up" && first !== undefined;
    setRefused(full);
    if (!full) setSeen(current => [...current, { id, direction }]);
  };
  const guide = refused ? "가장 먼저 갈 곳은 한 곳만 고를 수 있어요." : first ? `가장 먼저 갈 곳은 ${first.name}이에요.` : "가장 먼저 갈 곳은 위로 넘겨 주세요.";
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}><ScreenLayout title="여행 순서 정하기" scroll="content">
    <View style={{ flex: 1, minHeight: 0, gap: tokens.spacing.md }}>
      <Text align="center" tone={refused ? "danger" : "muted"} accessibilityLiveRegion="polite">{guide}</Text>
      <SwipeDeck label="여행지 카드" items={items} keyExtractor={place => place.id} getCardLabel={place => place.name}
        renderCard={place => <PlaceCard place={place} />}
        actions={{ left: { label: "넘기기", icon: X }, up: { label: "가장 먼저", icon: Star }, right: { label: "담기", icon: Heart, tone: "brand" } }}
        onCommit={commit}
        onUndo={() => { setRefused(false); setSeen(current => current.slice(0, -1)); }} undoLabel="되돌리기" undoIcon={RotateCcw} canUndo={seen.length > 0}
        empty={<EmptyState title="카드를 모두 봤어요" action={<Button tone="secondary" onPress={() => { setRefused(false); setSeen([]); }}>다시 고르기</Button>} />} />
    </View>
  </ScreenLayout></GestureHandlerRootView>;
}

const meta = { title: "배포/컴포넌트/입력/카드 넘겨 고르기", component: SwipeDeckPreview, parameters: { layout: "fullscreen", hjm: { edgeToEdge: true } } } satisfies Meta<typeof SwipeDeckPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본" };
export const TextUndo: Story = { name: "글자 되돌리기", args: { undoPresentation: "text" } };
export const UpAction: Story = { name: "위로 넘기기와 되돌아오는 카드", render: () => <FirstPlacePreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
