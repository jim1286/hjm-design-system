import { List, ListRow } from "@hjmds/react-native/data-display";
import { walkPlaces } from "../../../shared/screen-examples";
import { PreviewInset } from "../preview-inset";
import { useState } from "react";
import { SearchScreen } from "@hjmds/react-native/screen-flows";
import { Sheet } from "@hjmds/react-native/overlays";
import { Button } from "@hjmds/react-native/actions";
import { Text } from "@hjmds/react-native/primitives";
import type { Meta, StoryObj } from "@storybook/react-native";
import { NativeComponentPreview } from "../component-examples";
const meta = { title: "배포/컴포넌트/레이아웃/검색 화면", component: NativeComponentPreview, args: { componentId: "search-screen", variant: "default" }, parameters: { hjm: { componentIds: ["search-screen"], edgeToEdge: true }, controls: { exclude: ["componentId", "variant"] } } } satisfies Meta<typeof NativeComponentPreview>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = { name: "기본",};
export const Embedded: Story = { name: "시트 안 검색", render: () => <EmbeddedPreview /> };
export const Dark: Story = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: Story = { name: "큰 글자", globals: { textScale: "2" } };

function EmbeddedPreview() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const places = walkPlaces.filter((name) => name.includes(query.trim()));
  return <PreviewInset>
    <Button onPress={() => setOpen(true)}>산책길 고르기</Button>
    <Sheet open={open} onOpenChange={setOpen} title="산책길 고르기" closeLabel="닫기" size="full">
      <SearchScreen embedded title="산책길 고르기" query={query} queryLabel="산책길 이름" queryClearLabel="검색어 지우기"
        onQueryChange={setQuery} onSearch={() => {}}>
        {places.length ? <List label="산책길">{places.map((name) => <ListRow key={name} title={name} onPress={() => setOpen(false)} />)}</List> : <Text tone="muted">찾는 산책길이 없어요</Text>}
      </SearchScreen>
    </Sheet>
  </PreviewInset>;
}
