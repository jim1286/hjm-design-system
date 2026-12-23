import { act, create } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { listRowRecipe } from "@hjmds/design-contracts/recipes";
import { HjmNativeProvider } from "../src/provider.js";
import { VirtualList } from "../src/virtual-list.js";
import { Masonry } from "../src/masonry.js";
import { QRCode } from "../src/qr-code.js";
vi.mock("react-native-svg", async (importOriginal) => { const { View } = await import("react-native"); return { ...(await importOriginal<Record<string, unknown>>()), default: View, Rect: View, Path: View }; });
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("passes fixed-row geometry and keys to native virtualization", async () => {
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree=create(<VirtualList items={["a","b"]} keyExtractor={item=>item} rowHeight={60} height={240} label="Results" renderItem={item=><Text>{item}</Text>} />); });
  const list=tree.root.findByType(FlatList);
  expect(list.props.getItemLayout(null,1)).toEqual({length:60,offset:60,index:1});
  // The viewport keeps the ListRow surface bleed as padding and bleeds itself by the same amount (2026-10-17).
  expect(list.props.style).toEqual({ height: 240, flexGrow: 0, flexShrink: 0, marginHorizontal: -listRowRecipe.surfaceBleed });
  expect(StyleSheet.flatten(list.props.contentContainerStyle)).toEqual({ paddingHorizontal: listRowRecipe.surfaceBleed });
  expect(list.props.accessibilityLabel).toBe("Results");
  act(()=>tree.unmount());
});
it("mirrors masonry placement under RTL while preserving source order", async () => {
  let tree!: ReturnType<typeof create>;
  await act(async()=>{ tree=create(<HjmNativeProvider direction="rtl"><Masonry items={[100,50,80]} keyExtractor={String} label="Cards" width={210} columns={2} gap={10} getItemHeight={item=>item} renderItem={item=><Text>{item}</Text>} /></HjmNativeProvider>); });
  const cells=tree.root.findAllByType(View).filter(node=>node.props.style?.position==="absolute");
  // Placed from the start of a container that carries the product's direction, so a right-to-left device agrees.
  expect(cells.map(node=>node.props.style.start)).toEqual([0,110,110]);
  expect(StyleSheet.flatten(tree.root.findAllByType(View).find(node=>node.props.accessibilityLabel==="Cards")!.props.style).direction).toBe("rtl");
  expect(cells.map(node=>node.props.style.top)).toEqual([0,0,60]);
  act(()=>tree.unmount());
});
it("gives empty guidance the entire native list viewport", async () => {
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree = create(<VirtualList items={[]} keyExtractor={String} rowHeight={60} height={240} label="Results" renderItem={String} empty={<Text>No results</Text>} />); });
  const list = tree.root.findByType(FlatList);
  expect(StyleSheet.flatten(list.props.contentContainerStyle)).toMatchObject({ flexGrow: 1, justifyContent: "center", alignItems: "center" });
  await act(async () => tree.update(<VirtualList items={["a"]} keyExtractor={String} rowHeight={60} height={240} label="Results" renderItem={item => <Text>{item}</Text>} />));
  expect(StyleSheet.flatten(tree.root.findByType(FlatList).props.contentContainerStyle)).toEqual({ paddingHorizontal: listRowRecipe.surfaceBleed });
  act(() => tree.unmount());
});
it("keeps the measured width and centers an empty native masonry region", async () => {
  let tree!: ReturnType<typeof create>;
  await act(async () => { tree = create(<HjmNativeProvider><Masonry items={[]} keyExtractor={String} label="Cards" width={320} getItemHeight={() => 40} renderItem={String} layoutStyle={{ flex: 1 }} empty={<Text>No cards</Text>} /></HjmNativeProvider>); });
  const region = tree.root.findAllByType(View).find(node => node.props.accessibilityLabel === "Cards")!;
  expect(region.props.style).toEqual([{ flex: 1 }, { width: 320, alignItems: "center", justifyContent: "center" }]);
  act(() => tree.unmount());
});
it("exposes a named QR host and keeps the alternative content", async()=>{
  let tree!: ReturnType<typeof create>;
  await act(async()=>{tree=create(<QRCode value="https://example.com" label="Share code" fallback={<Text>Open directly</Text>} />);});
  expect(tree.root.findAllByType(View).some(node=>node.props.accessibilityRole==="image" && node.props.accessibilityLabel==="Share code")).toBe(true);
  expect(tree.root.findByType(Text).props.children).toBe("Open directly");
  act(()=>tree.unmount());
});
