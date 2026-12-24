import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { expect, it, vi } from "vitest";
import { Platform, TextInput } from "react-native";
import { HjmNativeProvider } from "../src/provider.js";
import { BottomCTA, Button, IconButton } from "../src/actions.js";
import { View } from "react-native";
import { bottomCtaRecipe } from "@hjmds/design-contracts/recipes";
import { ChatScreen, ScreenLayout } from "../src/screens.js";
import { CommentThreadScreen, ListDetailScreen, OnboardingScreen, type CommentThreadItem } from "../src/screen-flows.js";
import type { ReactNode } from "react";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(child: ReactNode) { let tree: ReactTestRenderer; act(() => {tree=create(<HjmNativeProvider>{child}</HjmNativeProvider>);}); return tree!; }
// The footer owns the bar border and padding; a BottomCTA there drew a second border, inset and shadowed surface (2026-10-17).
it("draws BottomCTA bare inside ScreenLayout footer", () => {
  const tree=render(<ScreenLayout title="설정" footer={<BottomCTA testID="footer-cta" primaryAction={{label:"저장",onPress:vi.fn()}}/>}>본문</ScreenLayout>);
  const style=Object.assign({},...[tree.root.findAllByType(View).find(node=>node.props.testID==="footer-cta")!.props.style].flat(3).filter(Boolean));
  expect(style).toMatchObject({gap:bottomCtaRecipe.gap,paddingBottom:0});
  for (const key of ["borderTopWidth","backgroundColor","paddingHorizontal","shadowOpacity","minHeight"]) expect(style[key]).toBeUndefined();
  act(()=>tree.unmount());
});
// The bottom inset is max(footer padding 16, safe area), never 16 + inset (2026-10-17 "버튼 아래 여백이 많아").
it("pads footers with max(16, safeAreaBottom) and a scrolled body end with 16 + safeAreaBottom", () => {
  const flat=(node:{props:{style?:unknown}})=>Object.assign({},...[node.props.style].flat(3).filter(Boolean));
  const footerOf=(tree:ReactTestRenderer)=>tree.root.findAllByProps({testID:"hjm-screen-footer-fade"})[0]!.parent!;
  const ctaOf=(tree:ReactTestRenderer)=>flat(tree.root.findAllByType(View).find(node=>node.props.testID==="footer-cta")!);
  // No home indicator: 16 under the button, same as the footer's top padding.
  let tree=render(<ScreenLayout title="설정" footer={<BottomCTA testID="footer-cta" primaryAction={{label:"저장",onPress:vi.fn()}}/>}>본문</ScreenLayout>);
  expect(flat(footerOf(tree))).toMatchObject({padding:16,paddingBottom:16}); act(()=>tree.unmount());
  // Home indicator 34: the footer pads 34, not 16 + 34, and BottomCTA's own safeAreaBottom adds nothing on top.
  tree=render(<ScreenLayout title="설정" safeAreaBottom={34} footer={<BottomCTA testID="footer-cta" safeAreaBottom={34} primaryAction={{label:"저장",onPress:vi.fn()}}/>}>본문</ScreenLayout>);
  expect(flat(footerOf(tree)).paddingBottom).toBe(34); expect(ctaOf(tree).paddingBottom).toBe(0); act(()=>tree.unmount());
  // A BottomCTA-only inset still totals max(16, 34) = 34.
  tree=render(<ScreenLayout title="설정" footer={<BottomCTA testID="footer-cta" safeAreaBottom={34} primaryAction={{label:"저장",onPress:vi.fn()}}/>}>본문</ScreenLayout>);
  expect(flat(footerOf(tree)).paddingBottom+ctaOf(tree).paddingBottom).toBe(34); act(()=>tree.unmount());
  // Without a footer the body is the last region and owns the same inset.
  tree=render(<ScreenLayout title="설정" scroll="content" safeAreaBottom={34}><View testID="content"/></ScreenLayout>);
  expect(flat(tree.root.findByProps({testID:"content"}).parent!)).toMatchObject({paddingTop:16,paddingBottom:34}); act(()=>tree.unmount());
  // A screen-scrolled body ends with its gutter above the home indicator: 16 + 34, not flush on the safe-area edge.
  tree=render(<ScreenLayout title="설정" safeAreaBottom={34}><View testID="content"/></ScreenLayout>);
  let scroller=tree.root.findByProps({testID:"content"}).parent; while(scroller&&scroller.props.contentContainerStyle===undefined) scroller=scroller.parent;
  expect(scroller!.props.contentContainerStyle.paddingBottom).toBe(50); act(()=>tree.unmount());
  expect(()=>render(<ScreenLayout title="설정" safeAreaBottom={-1}>본문</ScreenLayout>)).toThrow(/safeAreaBottom must be non-negative/u);
});
// contentInset="none" hands every inset to the host, so the footer draws no bar and BottomCTA keeps its own.
it("keeps BottomCTA's own bar when contentInset is none", () => {
  const tree=render(<ScreenLayout title="도구" contentInset="none" footer={<BottomCTA testID="footer-cta" primaryAction={{label:"저장",onPress:vi.fn()}}/>}>본문</ScreenLayout>);
  const style=Object.assign({},...[tree.root.findAllByType(View).find(node=>node.props.testID==="footer-cta")!.props.style].flat(3).filter(Boolean));
  expect(style.paddingHorizontal).toBe(bottomCtaRecipe.paddingHorizontal);
  expect(tree.root.findAllByProps({testID:"hjm-bottom-cta-fade"}).length).toBeGreaterThan(0);
  expect(style.backgroundColor).toBeDefined();
  act(()=>tree.unmount());
});
it("allows a first message in empty state but hides input in unavailable states", () => {
  for (const kind of ["empty","ready","loading","error","restricted"] as const) {
    const tree=render(<ChatScreen title="Conversation" state={kind==="ready"?{kind}:{kind,title:kind}} composer={<TextInput accessibilityLabel="Message"/>}>Messages</ChatScreen>);
    expect(tree.root.findAllByType(TextInput)).toHaveLength(kind==="empty"||kind==="ready"?1:0); act(()=>tree.unmount());
  }
});
it("keeps the list mounted through detail failure and recovery", () => {
  const retry=vi.fn();
  const props={title:"List",list:<TextInput value="kept"/>,back:{label:"Back",onAction:vi.fn()}};
  const tree=render(<ListDetailScreen {...props} detail={{title:"Detail",content:"Private content",state:{kind:"error",title:"Failed"},stateAction:<Button onPress={retry}>Retry</Button>}}/>);
  const input=tree.root.findByType(TextInput); expect(JSON.stringify(tree.toJSON())).not.toContain("Private content");
  act(()=>tree.root.findAllByType(Button).find(button=>button.props.children==="Retry")!.props.onPress()); expect(retry).toHaveBeenCalledOnce();
  act(()=>tree.update(<HjmNativeProvider><ListDetailScreen {...props} detail={{title:"Detail",content:"Recovered",notice:"Updated"}}/></HjmNativeProvider>));
  expect(tree.root.findByType(TextInput)).toBe(input); expect(tree.root.findAllByType(ScreenLayout)[1]!.props.notice).toBe("Updated");
  act(()=>tree.update(<HjmNativeProvider><ListDetailScreen {...props}/></HjmNativeProvider>)); expect(tree.root.findByType(TextInput)).toBe(input); act(()=>tree.unmount());
});
it("locks all onboarding navigation during completion or skip and unlocks afterward", () => {
  for (const saving of ["complete","skip","none"] as const) {
    const tree=render(<OnboardingScreen steps={[{id:"one",title:"One",description:"",content:null},{id:"two",title:"Two",description:"",content:null}]} index={1} onIndexChange={()=>{}} nextLabel="Next" backLabel="Back" complete={{label:"Finish",onAction:()=>{},pending:saving==="complete"}} skip={{label:"Skip",onAction:()=>{},pending:saving==="skip"}} progressLabel={()=>"2 / 2"}/>);
    expect(tree.root.findAllByType(Button).every(button=>button.props.disabled)).toBe(saving!=="none"); act(()=>tree.unmount());
  }
});
it("preserves root and reply order independently of the source interleaving", () => {
  const item=(id:string,parentId:string|null):CommentThreadItem=>({id,parentId,author:id,body:null,timeLabel:"",likeCountLabel:"",likeIcon:"♥",likeLabel:`Like ${id}`,canReply:false});
  const tree=render(<CommentThreadScreen title="Comments" items={[item("rb","b"),item("a",null),item("ra2","a"),item("b",null),item("ra1","a")]} expandedIds={["a","b"]} onExpandedChange={()=>{}} onLike={()=>{}} onReply={()=>{}} replyLabel="Reply" repliesLabel={n=>`${n} replies`}/>);
  expect(tree.root.findAllByType(IconButton).map(button=>button.props.label)).toEqual(["Like a","Like ra2","Like ra1","Like b","Like rb"]); act(()=>tree.unmount());
});
it("uses the shared centered state for empty saved items without replacing an explicit error", async () => {
  const {SavedItemsScreen}=await import("../src/saved-items.js");
  const props={title:"Saved",items:[],collections:[],labels:{allItems:"All",back:"Back",createCollection:"Create",privateNotice:"Private",empty:"No saved items"},onOpenCollection:()=>{},onOpenItem:()=>{},onBack:()=>{},onCreateCollection:()=>{},createCollectionIcon:"+",renderThumbnail:()=>null,renderDetail:()=>null};
  const tree=render(<SavedItemsScreen {...props} collectionId={null}/>);
  expect(tree.root.findByType(ScreenLayout).props.state).toEqual({kind:"empty",title:"No saved items"});
  act(()=>tree.update(<HjmNativeProvider><SavedItemsScreen {...props} collectionId={null} state={{kind:"error",title:"Failed"}}/></HjmNativeProvider>));
  expect(tree.root.findByType(ScreenLayout).props.state).toEqual({kind:"error",title:"Failed"});
  act(()=>tree.update(<HjmNativeProvider><SavedItemsScreen {...props}/></HjmNativeProvider>));
  expect(tree.root.findByType(ScreenLayout).props.state).toEqual({kind:"ready"}); act(()=>tree.unmount());
});
// 2026-10-17 1.28 adoption: every composition that renders ScreenLayout forwards safeAreaBottom to each bottom it owns.
it("forwards safeAreaBottom through onboarding, both list-detail panes and the search footer", async () => {
  const { SearchScreen } = await import("../src/screen-flows.js");
  const flat=(node:{props:{style?:unknown}})=>Object.assign({},...[node.props.style].flat(3).filter(Boolean));
  const footerPad=(tree:ReactTestRenderer)=>flat(tree.root.findAllByProps({testID:"hjm-screen-footer-fade"})[0]!.parent!).paddingBottom;
  let tree=render(<OnboardingScreen safeAreaBottom={34} steps={[{id:"a",title:"하나",description:"설명",content:null}]} index={0} onIndexChange={vi.fn()} nextLabel="다음" backLabel="이전" complete={{label:"시작",onAction:vi.fn()}} progressLabel={(i,n)=>`${i}/${n}`}/>);
  expect(footerPad(tree)).toBe(34); act(()=>tree.unmount());
  tree=render(<ListDetailScreen title="목록" safeAreaBottom={34} scroll="content" list={<View testID="list"/>} back={{label:"뒤로",onAction:vi.fn()}} detail={{title:"상세",content:<View testID="detail"/>}}/>);
  // The detail pane scrolls the screen body: its content container owns the last-region inset, gutter included.
  let host=tree.root.findByProps({testID:"detail"}).parent; while(host&&host.props.contentContainerStyle===undefined) host=host.parent;
  expect(host!.props.contentContainerStyle.paddingBottom).toBe(50); act(()=>tree.unmount());
  tree=render(<SearchScreen title="검색" safeAreaBottom={34} queryClearLabel="지우기" query="" queryLabel="검색어" onQueryChange={vi.fn()} onSearch={vi.fn()} footer={<View testID="ad"/>}>{null}</SearchScreen>);
  expect(tree.root.findByProps({testID:"ad"})).toBeTruthy(); expect(footerPad(tree)).toBe(34); act(()=>tree.unmount());
});

// Android's navigation buttons fill their 48dp; max(16, inset) stood the footer button flush on them (2026-12-25 Spint).
it("stands footers a gutter above Android's navigation buttons, not above a gesture strip", () => {
  const platform=Platform as unknown as {OS:string}, os=platform.OS;
  const flat=(node:{props:{style?:unknown}})=>Object.assign({},...[node.props.style].flat(3).filter(Boolean));
  const cta=(safeAreaBottom:number)=><BottomCTA testID="cta" safeAreaBottom={safeAreaBottom} primaryAction={{label:"저장",onPress:vi.fn()}}/>;
  const ctaPadding=(tree:ReactTestRenderer)=>flat(tree.root.findAllByType(View).find(node=>node.props.testID==="cta")!).paddingBottom;
  const measure=(inset:number)=>{
    const screen=render(<ScreenLayout title="설정" safeAreaBottom={inset} footer={cta(inset)}>본문</ScreenLayout>);
    const footer=flat(screen.root.findAllByProps({testID:"hjm-screen-footer-fade"})[0]!.parent!).paddingBottom+ctaPadding(screen); act(()=>screen.unmount());
    // The host left the inset to the BottomCTA alone.
    const inner=render(<ScreenLayout title="설정" footer={cta(inset)}>본문</ScreenLayout>); const passed=16+ctaPadding(inner); act(()=>inner.unmount());
    const bar=render(cta(inset)); const alone=ctaPadding(bar); act(()=>bar.unmount());
    return [footer,passed,alone];
  };
  try {
    platform.OS="android";
    expect(measure(48)).toEqual([64,64,48+bottomCtaRecipe.paddingBottom]);
    expect(measure(24)).toEqual([24,24,24]);
    platform.OS="ios";
    expect(measure(48)).toEqual([48,48,48]);
  } finally { platform.OS=os; }
});
