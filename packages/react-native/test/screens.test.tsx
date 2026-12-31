import { Animated, View } from "react-native";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { describe, expect, it, vi } from "vitest";
import { Keyboard, Modal, Pressable, ScrollView, TextInput } from "react-native";
import { ConversationRow } from "../src/conversation-row.js";
import { HjmNativeProvider } from "../src/provider.js";
import { ConversationListScreen, NotificationRow, CompositionLayout, ChatScreen, MessageComposer, NotificationInboxScreen, NotificationItem, ScreenLayout, SettingsScreen } from "../src/screens.js";
import { TextArea } from "../src/inputs.js";
import { Button } from "../src/actions.js";
import { Text } from "../src/primitives.js";
import { TopBar } from "../src/navigation.js";
import { Spinner } from "../src/feedback.js";
import { ListRow } from "../src/data-display.js";
import type { ReactNode } from "react";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
function render(child: ReactNode) {
  let tree: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider theme="dark" textScale={1} direction="rtl">{child}</HjmNativeProvider>); });
  return tree!;
}
describe("native screen composition", () => {
  it("shares the populated conversation gutter and keeps virtualized scrolling with the host", () => {
    const tree = render(<ConversationListScreen title="Messages" search={<Text>Search</Text>} scroll="content"><View testID="virtual-list"><ConversationRow title="Peer" preview="Hello" metadata="Now" avatar={<Text>A</Text>} /></View></ConversationListScreen>);
    expect(tree.root.findByType(ScreenLayout).props.contentInset).toBe("body-edge");
    expect(tree.root.findAllByType(ScrollView)).toHaveLength(0);
    act(() => tree.update(<HjmNativeProvider><ConversationListScreen title="Messages" search={<Text>Search</Text>} state={{kind: "empty", title: "No conversations"}}><Text>Private row</Text></ConversationListScreen></HjmNativeProvider>));
    expect(JSON.stringify(tree.toJSON())).toContain("Search");
    expect(JSON.stringify(tree.toJSON())).not.toContain("Private row");
    act(() => tree.update(<HjmNativeProvider><NotificationInboxScreen title="Inbox" rowPresentation="preview"><NotificationRow preview="Reply" metadata="Now" avatar={<Text>A</Text>} /></NotificationInboxScreen></HjmNativeProvider>));
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle.paddingHorizontal).toBe(0);
    act(() => tree.unmount());
  });
  it("compacts icon-only headers without collapsing notice tabs into body filters", () => {
    const props = { title: "기록실", titleVisibility: "hidden" as const, exit: { kind: "back" as const, label: "뒤로", onPress: () => {} } };
    const tree = render(<ScreenLayout {...props}><Text>카테고리</Text></ScreenLayout>);
    const header = tree.root.findAllByType(View).find(node => node.props.style?.minHeight === 48)!;
    expect(header).toBeDefined();
    expect(header.props.style.paddingVertical).toBe(2);
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle).toMatchObject({ padding: 16, paddingTop: 4 });
    // 2026-12-16: dragging the body puts the keyboard away unless the screen asks for another mode.
    expect(tree.root.findByType(ScrollView).props.keyboardDismissMode).toBe("on-drag");
    act(() => tree.update(<HjmNativeProvider><ScreenLayout {...props} notice={<Text>타자 · 투수</Text>}><Text>타율 · 홈런</Text></ScreenLayout></HjmNativeProvider>));
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle.paddingTop).toBe(16);
    act(() => tree.update(<HjmNativeProvider><ScreenLayout {...props} titleVisibility="visible"><Text>본문</Text></ScreenLayout></HjmNativeProvider>));
    expect(tree.root.findAllByType(View).some(node => node.props.style?.minHeight === 52)).toBe(true);
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle.paddingTop).toBe(16);
    act(() => tree.update(<HjmNativeProvider><ScreenLayout {...props} contentInset="none"><Text>본문</Text></ScreenLayout></HjmNativeProvider>));
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle.paddingTop).toBe(0);
    act(() => tree.unmount());
  });
  it("body-edge drops only the body's inline padding while header, notice and footer keep the gutter", () => {
    // Review S5#9: list rows own their 16pt inset, so body padding stacked them 32pt from the edge.
    const tree = render(<ScreenLayout title="메시지" contentInset="body-edge" notice={<Text>검색</Text>} footer={<Text>하단</Text>}><Text>행</Text></ScreenLayout>);
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle).toMatchObject({ padding: 16, paddingTop: 16, paddingHorizontal: 0 });
    expect(tree.root.findAllByType(View).some(node => node.props.style?.paddingHorizontal === 16 && node.props.style?.padding === undefined)).toBe(true);
    expect(tree.root.findAllByType(View).some(node => node.props.style?.padding === 16 && node.props.style?.paddingHorizontal === 16)).toBe(true);
    act(() => tree.update(<HjmNativeProvider><ScreenLayout title="메시지" contentInset="body-edge" scroll="content"><Text>행</Text></ScreenLayout></HjmNativeProvider>));
    expect(tree.root.findAllByType(View).some(node => node.props.style?.flex === 1 && node.props.style?.padding === 16 && node.props.style?.paddingHorizontal === 0)).toBe(true);
    // ChatScreen's narrower timeline gutter replaces only the shared default gutter.
    act(() => tree.update(<HjmNativeProvider><ChatScreen title="채팅" scroll="screen" contentInset="body-edge" composer={<Text>작성창</Text>}><Text>메시지</Text></ChatScreen></HjmNativeProvider>));
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle.paddingHorizontal).toBe(0);
    act(() => tree.update(<HjmNativeProvider><ScreenLayout title="메시지"><Text>행</Text></ScreenLayout></HjmNativeProvider>));
    expect(tree.root.findByType(ScrollView).props.contentContainerStyle.paddingHorizontal).toBe(16);
    act(() => tree.unmount());
  });
  it("does not nest a virtualized timeline in ScrollView and hides private content and composer", () => {
    const tree = render(<ChatScreen title="채팅" composer={<Text>작성창</Text>}><Text>메시지</Text></ChatScreen>);
    expect(tree.root.findAllByType(ScrollView)).toHaveLength(0);
    act(() => tree.update(<HjmNativeProvider><ChatScreen title="채팅" state={{ kind: "restricted", title: "로그인 필요" }} composer={<Text>작성창</Text>}><Text>메시지</Text></ChatScreen></HjmNativeProvider>));
    expect(tree.root.findAllByType(ScrollView)).toHaveLength(1);
    expect(JSON.stringify(tree.toJSON())).not.toContain("작성창");
    expect(JSON.stringify(tree.toJSON())).not.toContain("메시지");
    act(() => tree.unmount());
  });
  it("retains filters beside a replacing state and exposes unread metadata without a write", () => {
    const read = vi.fn();
    const tree = render(<NotificationInboxScreen title="알림" filters={<Text>모두</Text>}><NotificationItem title="답글" read={false} statusLabel="읽지 않음" timestamp="방금" onPress={read} /></NotificationInboxScreen>);
    expect(read).not.toHaveBeenCalled();
    // Status·time renders as its own muted caption line (Web parity), not inside the description.
    expect(tree.root.findAllByType(Text).some(node => node.props.children === "읽지 않음 · 방금" && node.props.variant === "caption")).toBe(true);
    act(() => tree.root.findByType(ListRow).props.onPress());
    expect(read).toHaveBeenCalledTimes(1);
    act(() => tree.update(<HjmNativeProvider><NotificationInboxScreen title="알림" filters={<Text>모두</Text>} state={{ kind: "empty", title: "소식 없음" }}>{null}</NotificationInboxScreen></HjmNativeProvider>));
    expect(JSON.stringify(tree.toJSON())).toContain("모두");
    act(() => tree.unmount());
  });
  it("delivers the exact draft only when enabled and never clears it implicitly", () => {
    const send = vi.fn(), change = vi.fn();
    const props = { label: "메시지", sendLabel: "보내기", value: " 첫 줄\n둘째 줄 ", onSend: send, onValueChange: change };
    const tree = render(<MessageComposer {...props} />);
    act(() => tree.root.findByType(Button).props.onPress());
    expect(send).toHaveBeenCalledWith(props.value); expect(change).not.toHaveBeenCalled();
    expect(tree.root.findByType(TextArea).props.value).toBe(props.value);
    act(() => tree.update(<HjmNativeProvider><MessageComposer {...props} pending /></HjmNativeProvider>));
    expect(tree.root.findByType(Button).props.disabled).toBe(true);
    act(() => tree.root.findByType(Button).props.onPress());
    expect(send).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });
  it("supports grouped settings and all replacement announcements", () => {
    const tree = render(<SettingsScreen title="설정" sections={[{ id: "account", title: "계정", children: <Text>계정 내용</Text> }]} />);
    expect(JSON.stringify(tree.toJSON())).toContain("계정 내용");
    for (const kind of ["loading", "empty", "error", "restricted"] as const) {
      act(() => tree.update(<HjmNativeProvider><ScreenLayout title="설정" state={{ kind, title: "안내" }}><Text>숨겨진 내용</Text></ScreenLayout></HjmNativeProvider>));
      expect(JSON.stringify(tree.toJSON())).not.toContain("숨겨진 내용");
      expect(tree.root.findByType(ScrollView).props.accessibilityState.busy).toBe(kind === "loading");
      if (kind === "loading") {
        expect(tree.root.findByType(Spinner).props.label).toBe("안내");
        expect(tree.root.findAllByType(Text).some(node => node.props.children === "안내")).toBe(false);
      } else {
        expect(tree.root.findAllByType(Spinner)).toHaveLength(0);
        expect(tree.root.findAllByType(Text).some(node => node.props.children === "안내")).toBe(true);
        expect(tree.root.findAllByType(View).filter(node => node.props.accessibilityRole === "alert")).toHaveLength(kind === "error" ? 1 : 0);
      }
    }
    act(() => tree.unmount());
  });
});

it("native photo-only composer keeps attachments on send and locks removal while pending", async () => {
  const {IconButton} = await import("../src/actions.js");
  const send = vi.fn(), remove = vi.fn();
  const props = {label:"메시지",sendLabel:"전송",value:"",onValueChange:vi.fn(),onSend:send,sendIcon:<Text>↑</Text>,attachments:[{id:"one",removeLabel:"사진 삭제",preview:<Text>사진</Text>}],onRemoveAttachment:remove};
  const tree = render(<MessageComposer {...props}/>);
  act(() => tree.root.findAllByType(IconButton).find(node => node.props.label === "전송")!.props.onPress());
  expect(send).toHaveBeenCalledWith("");
  expect(remove).not.toHaveBeenCalled();
  expect(tree.root.findByType(TextArea).props.value).toBe("");
  act(() => tree.update(<HjmNativeProvider><MessageComposer {...props} pending/></HjmNativeProvider>));
  expect(tree.root.findAllByType(IconButton).every(node => node.props.disabled)).toBe(true);
  act(() => tree.unmount());
});

it("native composer keeps a persistent attachment button before send, once, and only in icon mode", async () => {
  const {IconButton} = await import("../src/actions.js");
  const props = {label:"댓글",sendLabel:"전송",value:"",onValueChange:vi.fn(),onSend:vi.fn(),sendIcon:<Text>↑</Text>,attachmentAction:{label:"사진 추가",icon:<Text>+</Text>,onPress:vi.fn(),persistent:true},onRemoveAttachment:vi.fn()};
  const attachments = [{id:"one",removeLabel:"사진 삭제",preview:<Text>사진</Text>}];
  const tree = render(<MessageComposer {...props}/>);
  const labels = (next: object) => {
    act(() => tree.update(<HjmNativeProvider><MessageComposer {...props} {...next}/></HjmNativeProvider>));
    return tree.root.findAllByType(IconButton).map(node => node.props.label);
  };
  expect(labels({})).toEqual(["사진 추가"]);
  expect(labels({value:"@서연 "})).toEqual(["사진 추가","전송"]);
  expect(labels({attachments})).toEqual(["사진 삭제","사진 추가","전송"]);
  expect(labels({attachments,sendIcon:undefined})).toEqual(["사진 삭제","사진 추가"]);
  expect(labels({value:"@서연 ",attachmentAction:{...props.attachmentAction,persistent:false}})).toEqual(["전송"]);
  labels({value:"@서연 ",pending:true});
  expect(tree.root.findAllByType(IconButton).every(node => node.props.disabled)).toBe(true);
  act(() => tree.unmount());
});

it("native hold opens a controlled reaction, same choice removes it and disabling cannot reopen a stale modal", async () => {
  const {ChatMessage} = await import("../src/screens.js");
  const {Pressable,Modal} = await import("react-native");
  const change = vi.fn();
  const fixture = (disabled = false) => <ChatMessage direction="incoming" author="서연" timestamp="지금" reactions={{label:"메시지 반응",closeLabel:"닫기",options:[{id:"heart",emoji:"❤️",label:"좋아요"}],value:"heart",onValueChange:change,disabled}}><Text>안녕</Text></ChatMessage>;
  const tree = render(fixture());
  const hold = () => act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({nativeEvent:{pageY:250}}));
  hold();
  expect(tree.root.findByType(Modal).props.visible).toBe(true);
  // 2026-10-16: strip reactions are 44pt circles (Pressable), named by the reaction label.
  act(() => tree.root.findAll(node => node.props.accessibilityLabel === "좋아요" && typeof node.props.onPress === "function")[0]!.props.onPress());
  expect(change).toHaveBeenCalledWith(null);
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  hold();
  act(() => tree.update(<HjmNativeProvider>{fixture(true)}</HjmNativeProvider>));
  act(() => tree.update(<HjmNativeProvider>{fixture(false)}</HjmNativeProvider>));
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  act(() => tree.unmount());
});

it("native plus expands additional reactions and selecting collapses the catalog", async () => {
  const {ReactionPicker} = await import("../src/reaction-picker.js");
  const change = vi.fn();
  const tree = render(<ReactionPicker label="반응" options={[{id:"heart",emoji:"❤️",label:"하트"}]} more={{label:"더 많은 이모지",options:[{id:"party",emoji:"🎉",label:"축하"}]}} value={null} onValueChange={change}/>);
  // Wrap reactions are chip-framed Pressables (2026-10-17); find each toggle by its localized name.
  const pressable = (label: string) => tree.root.findAll(node => node.props.accessibilityLabel === label && typeof node.props.onPress === "function");
  act(() => pressable("더 많은 이모지")[0]!.props.onPress());
  act(() => pressable("축하")[0]!.props.onPress());
  expect(change).toHaveBeenCalledWith("party");
  expect(pressable("축하")).toHaveLength(0);
  act(() => tree.unmount());
});

it("native reply gesture preserves timeline scrolling and routes quote taps separately", async () => {
  const {ChatMessage} = await import("../src/screens.js");
  const {View} = await import("react-native");
  const reply=vi.fn(),jump=vi.fn();
  const tree=render(<ChatMessage direction="incoming" author="서연" timestamp="지금" replyAction={{label:"답장",onPress:reply}} reply={<Text>원문</Text>} replyLink={{label:"원문으로 이동",onPress:jump}}><Text>메시지</Text></ChatMessage>);
  expect(tree.root.findAllByType(Button).some(node=>node.props.children === "답장")).toBe(false);
  const gesture=tree.root.findAllByType(View).find(node=>node.props.onMoveShouldSetResponder)!;
  expect(gesture.props.onMoveShouldSetResponder({}, {dx:5,dy:80})).toBe(false);
  expect(gesture.props.onMoveShouldSetResponder({}, {dx:80,dy:5})).toBe(true);
  act(()=>gesture.props.onResponderRelease({}, {dx:80,dy:5}));
  expect(reply).toHaveBeenCalledTimes(1);
  act(()=>gesture.props.onResponderRelease({}, {dx:-80,dy:5}));
  expect(reply).toHaveBeenCalledTimes(2);
  // 2026-10-16: the quote is a link inside the bubble instead of a ghost button outside it.
  act(()=>tree.root.findAll(node=>node.props.accessibilityLabel === "원문으로 이동" && typeof node.props.onPress === "function")[0]!.props.onPress());
  expect(jump).toHaveBeenCalledTimes(1);
  act(()=>tree.unmount());
});

it("retains host header, zero gutters and pull-to-refresh ownership", () => {
  const refresh = <Text>Refresh control</Text>;
  const tree = render(<ScreenLayout title="Shared header" header={<Text>Host header</Text>} contentInset="none" scrollProps={{refreshControl:refresh,keyboardDismissMode:"interactive"}}><Text>Body</Text></ScreenLayout>);
  const scroll = tree.root.findByType(ScrollView);
  expect(scroll.props.refreshControl).toBe(refresh);
  expect(scroll.props.keyboardDismissMode).toBe("interactive");
  expect(scroll.props.contentContainerStyle.padding).toBe(0);
  // The screen keeps its accessible name; only the visible shared heading is replaced by the host.
  expect(tree.root.findAllByType(Text).some(node => node.props.children === "Shared header")).toBe(false);
  expect(JSON.stringify(tree.toJSON())).toContain("Host header");
  act(()=>tree.unmount());
});

it("allows a tool-only send while preserving host validation and input maximum", async () => {
  const {IconButton}=await import("../src/actions.js");
  const send=vi.fn();
  const props={label:"메시지",sendLabel:"공유",value:"",onValueChange:vi.fn(),onSend:send,additionalContent:true,maxLength:1000,leadingAction:<Text>도구 선택</Text>,sendIcon:<Text>↑</Text>};
  const tree=render(<MessageComposer {...props}/>);
  expect(tree.root.findByType(TextArea).props.maxLength).toBe(1000);
  act(()=>tree.root.findAllByType(IconButton).find(node=>node.props.label==="공유")!.props.onPress());
  expect(send).toHaveBeenCalledWith("");
  act(()=>tree.update(<HjmNativeProvider><MessageComposer {...props} sendDisabled/></HjmNativeProvider>));
  expect(tree.root.findAllByType(IconButton).find(node=>node.props.label==="공유")!.props.disabled).toBe(true);
  act(()=>tree.unmount());
});

it("opens the host menu only after the iOS reaction modal dismisses", async()=>{
 const {ChatMessage}=await import("../src/screens.js");
 const {Pressable,Modal,Platform}=await import("react-native");
 const previousOS=Platform.OS; Platform.OS="ios";
 const menu=vi.fn();
 const tree=render(<ChatMessage direction="incoming" author="서연" timestamp="지금" reactions={{label:"반응",closeLabel:"닫기",options:[{id:"heart",emoji:"❤️",label:"하트"}],value:null,onValueChange:()=>{},menuAction:{label:"메뉴",onPress:menu}}}><Text>내용</Text></ChatMessage>);
 act(()=>tree.root.findAllByType(Pressable).find(node=>node.props.onLongPress)!.props.onLongPress({nativeEvent:{pageY:250}}));
 // 2026-10-16: menu actions are rows in the hold menu card.
 act(()=>tree.root.findAll(node=>node.props.accessibilityLabel==="메뉴"&&typeof node.props.onPress==="function")[0]!.props.onPress());
 expect(menu).not.toHaveBeenCalled();
 expect(tree.root.findByType(Modal).props.visible).toBe(false);
 act(()=>tree.root.findByType(Modal).props.onDismiss());
 expect(menu).toHaveBeenCalledOnce();
 act(()=>tree.root.findByType(Modal).props.onDismiss());
 expect(menu).toHaveBeenCalledOnce();
 act(()=>tree.unmount());
 Platform.OS=previousOS;
});

// 2026-10-06 review: a labelled ancestor (author on the row, picker.label on the reaction target)
// replaced the message body for screen readers. A text is spoken when no accessible ancestor
// overrides its name; RN Pressable is accessible by default, View is not.
type HostNode = { type: unknown; props: Record<string, unknown>; parent: HostNode | null };
function hostText(tree: ReturnType<typeof render>, text: string) {
  return tree.root.findAll(node => (node.type as unknown) === "Text" && node.props.children === text)[0] as unknown as HostNode;
}
function isSpoken(tree: ReturnType<typeof render>, text: string) {
  for (let node = hostText(tree, text).parent; node; node = node.parent) {
    if (typeof node.type !== "string") continue;
    if (node.props.accessible ?? node.type === "Pressable") {
      const label = node.props.accessibilityLabel;
      return label === undefined || String(label).includes(text);
    }
  }
  return true;
}
function replyCarrier(tree: ReturnType<typeof render>) {
  return tree.root.findAll(node => typeof node.type === "string" && Array.isArray(node.props.accessibilityActions)
    && node.props.accessibilityActions.some((action: {name:string}) => action.name === "reply"));
}

it("reads author, body and time while reply stays an action on the bubble", async () => {
  const {ChatMessage} = await import("../src/screens.js");
  const reply = vi.fn();
  const tree = render(<ChatMessage direction="incoming" author="서연" timestamp="지금" replyAction={{label:"답장",onPress:reply}}><Text>본문 메시지</Text></ChatMessage>);
  for (const text of ["서연", "본문 메시지", "지금"]) expect(isSpoken(tree, text)).toBe(true);
  const carriers = replyCarrier(tree);
  expect(carriers).toHaveLength(1);
  expect(carriers[0]!.props.accessibilityLabel).toBeUndefined();
  act(() => (carriers[0]!.props.onAccessibilityAction as (event: unknown) => void)({nativeEvent:{actionName:"reply"}}));
  expect(reply).toHaveBeenCalledOnce();
  act(() => tree.unmount());
});

it("names the reaction target by its message and keeps reaction and reply as actions", async () => {
  const {ChatMessage} = await import("../src/screens.js");
  const {Modal} = await import("react-native");
  const reply = vi.fn();
  const tree = render(<ChatMessage direction="incoming" author="서연" timestamp="지금" replyAction={{label:"답장",onPress:reply}} reactions={{label:"메시지 반응",closeLabel:"닫기",options:[{id:"heart",emoji:"❤️",label:"좋아요"}],value:null,onValueChange:()=>{}}}><Text>본문 메시지</Text></ChatMessage>);
  for (const text of ["서연", "본문 메시지", "지금"]) expect(isSpoken(tree, text)).toBe(true);
  const [target] = replyCarrier(tree);
  expect(target!.props.accessibilityHint).toBe("메시지 반응");
  act(() => (target!.props.onAccessibilityAction as (event: unknown) => void)({nativeEvent:{actionName:"reply"}}));
  expect(reply).toHaveBeenCalledOnce();
  act(() => (target!.props.onAccessibilityAction as (event: unknown) => void)({nativeEvent:{actionName:"activate"}}));
  expect(tree.root.findByType(Modal).props.visible).toBe(true);
  // TalkBack has no onAccessibilityTap; the close focus target must answer the standard activate action.
  const close = tree.root.findAll(node => (node.type as unknown) === "View" && node.props.accessibilityLabel === "닫기")[0]!;
  act(() => (close.props.onAccessibilityAction as (event: unknown) => void)({nativeEvent:{actionName:"activate"}}));
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  act(() => tree.unmount());
});

it("keeps interactive content controls and moves reply to the time caption", async () => {
  const {ChatMessage} = await import("../src/screens.js");
  const reply = vi.fn(), open = vi.fn();
  const tree = render(<ChatMessage direction="incoming" author="서연" timestamp="지금" interactiveContent replyAction={{label:"답장",onPress:reply}}><Button onPress={open}>사진 열기</Button></ChatMessage>);
  expect(isSpoken(tree, "사진 열기")).toBe(true);
  const [carrier] = replyCarrier(tree);
  expect(carrier!.type).toBe("Text");
  expect(carrier!.props.children).toBe("지금");
  act(() => (carrier!.props.onAccessibilityAction as (event: unknown) => void)({nativeEvent:{actionName:"reply"}}));
  expect(reply).toHaveBeenCalledOnce();
  act(() => tree.unmount());
});

it("marks unread notifications through semantic selection without visual overrides", async () => {
  const {resetDiagnosticsForTest} = await import("../src/internal/diagnostics.js");
  resetDiagnosticsForTest();
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const weight = (read: boolean) => {
    const tree = render(<NotificationItem title="답글" read={read} statusLabel="상태" timestamp="방금" />);
    const title = tree.root.findAll(node => (node.type as unknown) === "Text" && node.props.children === "답글")[0]!;
    const flattened = Object.assign({}, ...[title.props.style].flat(4).filter(Boolean)) as { fontWeight?: string };
    expect(tree.root.findByType(ListRow).props).not.toHaveProperty("titleStyle");
    act(() => tree.unmount());
    return flattened.fontWeight;
  };
  // Unread uses the strong emphasis step, which equals the title weight (500) on the 2026-10-17 lighter scale.
  expect(weight(false)).toBe("500");
  expect(weight(true)).toBe("400");
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});

it("starts the message composer at one control row through the private compact floor", async () => {
  const {TextInput} = await import("react-native");
  const {fieldRecipe} = await import("@hjmds/design-contracts/recipes/base");
  const tree = render(<MessageComposer label="메시지" sendLabel="보내기" value="" onValueChange={() => {}} onSend={() => {}} />);
  const style = Object.assign({}, ...[tree.root.findByType(TextInput).props.style].flat(4).filter(Boolean)) as { minHeight: number };
  expect(style.minHeight).toBeLessThan(fieldRecipe.multilineMinHeight - fieldRecipe.borderWidth * 2);
  expect(tree.root.findByType(TextInput).props).not.toHaveProperty("hjmCompactMultiline");
  act(() => tree.unmount());
});

it.each(["incoming", "outgoing"] as const)("reveals time only during an inward drag and leaves vertical motion to the timeline", async (direction) => {
  const {ChatMessage} = await import("../src/screens.js");
  const reply = vi.fn();
  const tree = render(<ChatMessage direction={direction} author="" timestamp="23:45" timestampPresentation="swipe" replyAction={{label:"답장",onPress:reply}}><Text>본문</Text></ChatMessage>);
  const dx = direction === "outgoing" ? -60 : 60;
  const host = tree.root.findAllByType(View).find(view=>view.props.onMoveShouldSetResponder)!;
  expect(host.props.onMoveShouldSetResponder({}, {dx:40,dy:60})).toBe(false);
  expect(host.props.onMoveShouldSetResponder({}, {dx,dy:4})).toBe(true);
  act(()=>host.props.onResponderMove({}, {dx,dy:4}));
  expect(tree.root.findAllByType(Animated.View).some(view=>view.props.style?.transform?.[0]?.translateX?.current===dx)).toBe(true);
  act(()=>host.props.onResponderRelease({}, {dx,dy:4}));
  expect(reply).not.toHaveBeenCalled();
  expect(tree.root.findAllByType(Animated.View).some(view=>view.props.style?.transform?.[0]?.translateX?.current===0)).toBe(true);
});

it.each(["incoming", "outgoing"] as const)("shares the swipe: right answers, left only shows the time", async (direction) => {
  const {ChatMessage} = await import("../src/screens.js");
  const reply = vi.fn();
  const tree = render(<ChatMessage direction={direction} author="" timestamp="23:45" timestampPresentation="swipe" replyAction={{label:"답장",onPress:reply,swipeWithTimestamp:true}}><Text>본문</Text></ChatMessage>);
  const host = tree.root.findAllByType(View).find(view=>view.props.onMoveShouldSetResponder)!;
  for (const dx of [-80, 80]) {
    expect(host.props.onMoveShouldSetResponder({}, {dx,dy:4})).toBe(true);
    act(()=>host.props.onResponderMove({}, {dx,dy:4}));
    act(()=>host.props.onResponderRelease({}, {dx,dy:4}));
    expect(reply).toHaveBeenCalledTimes(dx > 0 ? 1 : 0);
  }
  act(() => tree.unmount());
});

it("attaches the reactions to the bubble and opens the product's own picker from +", async () => {
  const {ChatMessage} = await import("../src/screens.js");
  const more = vi.fn(), who = vi.fn();
  const tree = render(<ChatMessage direction="incoming" author="" timestamp="23:45" reactions={{label:"반응",closeLabel:"닫기",options:[{id:"❤️",emoji:"❤️",label:"하트"}],more:{label:"다른 반응",onPress:more},value:"🍡",onValueChange:vi.fn(),summary:{label:"반응 보기",placement:"attached",items:[{id:"🍡",emoji:"🍡",count:2},{id:"❤️",emoji:"❤️",count:1}],onPress:who}}}><Text>본문</Text></ChatMessage>);
  const pressable = (label: string) => tree.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === label)!;
  act(() => pressable("반응 보기").props.onPress());
  expect(who).toHaveBeenCalledTimes(1);
  act(() => tree.root.findAllByType(Pressable).find(node => node.props.onLongPress)!.props.onLongPress({ nativeEvent: { pageY: 250 } }));
  act(() => pressable("다른 반응").props.onPress());
  expect(more).not.toHaveBeenCalled();
  act(() => tree.root.findByType(Modal).props.onDismiss());
  expect(more).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});

it("moves the swipe layer without rendering message content for every drag frame", async () => {
  const { ChatMessage } = await import("../src/screens.js");
  const renders = vi.fn();
  function Content() { renders(); return <Text>사진 없는 본문</Text>; }
  let tree!: ReactTestRenderer;
  await act(async () => { tree = create(<HjmNativeProvider><ChatMessage direction="incoming" author="" timestamp="23:45" timestampPresentation="swipe"><Content /></ChatMessage></HjmNativeProvider>); });
  const initial = renders.mock.calls.length;
  const host = tree.root.findAllByType(View).find(view => view.props.onMoveShouldSetResponder)!;
  act(() => { for (let dx = 20; dx <= 70; dx += 5) host.props.onResponderMove({}, {dx,dy:2}); });
  expect(renders).toHaveBeenCalledTimes(initial);
  act(() => host.props.onResponderRelease({}, {dx:70,dy:2}));
  expect(renders).toHaveBeenCalledTimes(initial);
  act(() => tree.unmount());
});

describe("ScreenLayout exit", () => {
  it("renders the exit as a labelled leading icon button", async () => {
    const { IconButton } = await import("../src/actions.js");
    const back = vi.fn();
    const tree = render(<ScreenLayout title="설정" exit={{ kind: "back", label: "설정 나가기", onPress: back }}><Text>본문</Text></ScreenLayout>);
    const exit = tree.root.findByType(IconButton);
    expect(exit.props.label).toBe("설정 나가기");
    expect(tree.root.findAllByType(Button)).toHaveLength(0);
    act(() => exit.props.onPress());
    expect(back).toHaveBeenCalledOnce();
    act(() => tree.unmount());
  });
});


it("keeps native empty states at body size without header supporting copy", () => {
  for (const Component of [ScreenLayout, CompositionLayout]) {
    const tree = render(<Component title="주변" state={{ kind: "empty", title: "새 꽃이 없어요" }} />);
    expect(tree.root.findAllByType(Text).find(node => node.props.children === "새 꽃이 없어요")?.props.variant).toBe("body");
    act(() => tree.unmount());
  }
  for (const headerAlignment of ["start", "center"] as const) {
    const tree = render(<ScreenLayout title="들판" description="상단 보조 문구" headerAlignment={headerAlignment}><Text>본문 안내</Text></ScreenLayout>);
    expect(JSON.stringify(tree.toJSON())).not.toContain("상단 보조 문구");
    expect(JSON.stringify(tree.toJSON())).toContain("본문 안내");
    act(() => tree.unmount());
  }
});

it("omits supporting copy from the native top bar", () => {
  const tree = render(<TopBar title="들판" subtitle="상단 보조 문구" />);
  expect(JSON.stringify(tree.toJSON())).toContain("들판");
  expect(JSON.stringify(tree.toJSON())).not.toContain("상단 보조 문구");
  act(() => tree.unmount());
});

describe("native scroll=\"content\" body and the keyboard", () => {
  // 2026-12-20 Utilverse QA round 35·36: a body with no ScrollView of the screen's (a 3D draft under its 고치기 field)
  // kept the keyboard whatever was tapped, where a scroll="screen" body ends typing on a tap that no control takes.
  it("ends typing on a tap no control took, and only while a field holds the keyboard", () => {
    const tree = render(<ScreenLayout title="주사위" scroll="content"><Text>장면</Text></ScreenLayout>);
    const body = tree.root.findAllByType(View).find(node => node.props.onStartShouldSetResponder !== undefined)!;
    expect(body).toBeDefined();
    const keyboard = Keyboard as unknown as { __emit(event: string, height?: number): void };
    const dismiss = vi.spyOn(Keyboard, "dismiss");
    const field = {};
    Object.defineProperty(TextInput, "State", { configurable: true, value: { currentlyFocusedInput: () => null } });
    try {
      expect(body.props.onStartShouldSetResponder()).toBe(false);
      act(() => keyboard.__emit("keyboardDidShow", 300));
      expect(body.props.onStartShouldSetResponder()).toBe(false);
      Object.defineProperty(TextInput, "State", { configurable: true, value: { currentlyFocusedInput: () => field } });
      expect(body.props.onStartShouldSetResponder()).toBe(true);
      body.props.onResponderRelease();
      expect(dismiss).toHaveBeenCalledTimes(1);
    } finally {
      Reflect.deleteProperty(TextInput, "State");
      dismiss.mockRestore();
      act(() => keyboard.__emit("keyboardDidHide"));
      act(() => tree.unmount());
    }
  });
});
