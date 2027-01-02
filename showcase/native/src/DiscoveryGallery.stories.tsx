import type { ComponentRef } from "react";
import { Chip, SegmentedControl } from "@hjmds/react-native/inputs";
import { Heading } from "@hjmds/react-native/heading";
import { useRef, useState } from "react";
import { PatternStatus } from "./pattern-status";
import type { Meta, StoryObj } from "@storybook/react-native";
import { Container, Grid, Stack, Text } from "@hjmds/react-native/primitives";
import { Button, IconButton } from "@hjmds/react-native/actions";
import { Bookmark, ChevronDown, SearchX } from "lucide-react-native";
import { SearchField } from "@hjmds/react-native/inputs";
import { Sheet } from "@hjmds/react-native/overlays";
import { Menu } from "@hjmds/react-native/navigation";
import { EmptyState } from "@hjmds/react-native/feedback";
import { galleryArtworkCopy as art, galleryCategories, selectGalleryEntries, gallerySaveName, type GalleryCategory, type GalleryEntry } from "../../shared/discovery-gallery";
import { ScrollView, View, Text as ArtText } from "react-native";
import { spacing, radius, typography } from "@hjmds/design-contracts/foundations";
import { useHjmNativeTheme } from "@hjmds/react-native/provider";
function Artwork({ entry }: { entry: GalleryEntry }) {
 const { colors }=useHjmNativeTheme();const editorial=entry.layout==="editorial";const mobile=entry.layout==="mobile";
 // Decorative specimen text is fixed-size artwork; full readable names remain outside the preview.
 return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{aspectRatio:1.6,borderRadius:radius.lg,backgroundColor:editorial?colors.primary:colors.surfaceAccent,padding:spacing.lg,flexDirection:"row",gap:spacing.md,overflow:"hidden"}}>
 {editorial?<View style={{flexDirection:"row",alignItems:"center",gap:spacing.lg,flex:1}}><View style={{flex:1,gap:spacing.md}}><ArtText allowFontScaling={false} style={{...typography.caption,color:colors.onPrimary}}>{art.editorialEyebrow}</ArtText><ArtText allowFontScaling={false} style={{...typography.heading,color:colors.onPrimary}}>{art.editorialHeadline.join("\n")}</ArtText><ArtText allowFontScaling={false} style={{...typography.caption,color:colors.onPrimary}}>{art.editorialLink}</ArtText></View><View style={{width:"40%",aspectRatio:1,borderRadius:radius.full,borderBottomRightRadius:0,backgroundColor:colors.onPrimary,opacity:.85,transform:[{rotate:"-15deg"}]}}/></View>:
 [0,1,2].slice(0,mobile?3:1).map(index=><View key={index} style={{flex:1,minWidth:0,backgroundColor:colors.bg,borderRadius:mobile?radius.xl:radius.md,padding:spacing.sm,gap:spacing.xs,transform:[{translateY:mobile&&index===1?spacing.sm:0}]}}>
 <ArtText allowFontScaling={false} style={{...typography.caption,fontWeight:"700",color:colors.text}}>{mobile?art.mobileTabs[index]:art.dashboardTitle}</ArtText>
 {mobile?<><View style={{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:index===1?colors.surfaceAccent:colors.surfaceSelected,borderRadius:radius.md}}><ArtText allowFontScaling={false} style={{...typography.heading,color:colors.contentBrand}}>{["✺","◒","✦"][index]}</ArtText></View><ArtText allowFontScaling={false} style={{...typography.caption,color:colors.text}}>{art.mobileCaptions[index]}</ArtText></>:
 <><View style={{flexDirection:"row",gap:spacing.sm}}>{["128","+24%","8.4k"].map(value=><View key={value} style={{flex:1,padding:spacing.sm,backgroundColor:colors.surfaceSelected,borderRadius:radius.sm}}><ArtText allowFontScaling={false} style={{...typography.label,color:colors.text}}>{value}</ArtText></View>)}</View><View style={{flexDirection:"row",alignItems:"flex-end",gap:spacing.xs,flex:1}}>{[35,55,42,80,65,95,73,100].map((height,i)=><View key={i} style={{flex:1,height:`${height}%`,backgroundColor:i===5?colors.primary:colors.surfaceAccent,borderRadius:radius.sm}}/>)}</View></>}
 </View>)}
 </View>;
}
const sortItems = [{ value: "popular", label: "인기순" }, { value: "latest", label: "최신순" }] as const;
// Reuse the status bridge: iOS does not announce Android accessibilityLiveRegion updates.
function DiscoveryGallery() {
 const { colors }=useHjmNativeTheme();
 const [query,setQuery] = useState(""); const [category,setCategory] = useState<GalleryCategory>("전체");
 const [sort,setSort] = useState<"popular" | "latest">("popular"); const [saved,setSaved] = useState<string[]>([]); const [savedOnly,setSavedOnly] = useState(false); const [selected,setSelected] = useState<GalleryEntry | null>(null);
 const savedFilterRef=useRef<ComponentRef<typeof View>>(null), returnFocusRef=useRef<ComponentRef<typeof View>>(null);
 const detailRefs=useRef(new Map<string, ComponentRef<typeof View>>());
 const closeDetail=()=>{
  // Saving in the detail can remove its original card from the saved-only results.
  returnFocusRef.current=(selected?detailRefs.current.get(selected.id):null)??savedFilterRef.current;
  setSelected(null);
 };
 const results=selectGalleryEntries(query,category,sort,savedOnly,saved);
 const toggle=(id:string)=>setSaved(current=>current.includes(id)?current.filter(value=>value!==id):[...current,id]);
 const reset=()=>{setQuery("");setCategory("전체");setSavedOnly(false);};
 return <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingVertical: spacing.lg }}><Container gutter="compact"><Stack gap="xl"><Stack gap="md"><Text tone="brand">작은 아이디어가 시작되는 곳</Text><Heading level="level3" semanticLevel={1}>다음 화면의 영감을 찾아보세요</Heading><Text>마음에 드는 화면을 살펴보고 나만의 컬렉션에 담아보세요.</Text><SearchField label="작품 검색" placeholder="모바일, 작업 공간, 서연" clearLabel="검색어 지우기" busyLabel="검색 중" value={query} onValueChange={setQuery}/></Stack>
 <SegmentedControl label="작품 카테고리" presentation="pills" items={galleryCategories.map(item => ({ value: item, label: item }))} value={category} onValueChange={value => { const item = galleryCategories.find(item => item === value); if (item) setCategory(item); }}/>
 <Stack axis="inline" wrap gap="sm" align="center"><Menu presentation="anchored" triggerLabel={`정렬: ${sortItems.find(item=>item.value===sort)!.label}`} title="정렬" dismissLabel="닫기" items={sortItems.map(item=>({id:item.value,label:item.label}))} selection={{mode:"single",selectedKey:sort,onSelectionChange:next=>{if(next==="popular"||next==="latest")setSort(next);}}} renderTrigger={trigger=><Button size="small" tone="ghost" edge="start" accessibilityState={trigger.accessibilityState} onPress={trigger.onPress} trailing={<ChevronDown size={16} color={colors.text}/>}>{`정렬: ${sortItems.find(item=>item.value===sort)!.label}`}</Button>}/>{/* The saved-only filter is the Sheet's focus fallback; Chip forwards its View ref since 2026-10-16. */}<Chip ref={savedFilterRef} label={`저장한 작품만 ${saved.length}`} selectionMode="multiple" selected={savedOnly} onPress={()=>setSavedOnly(current=>!current)}/></Stack>
 <PatternStatus>{`${results.length}개의 작품`}</PatternStatus>
 {results.length ? <Grid columns={{ compact: 1, medium: 2, expanded: 3 }} gap={{ compact: "xl" }} minColumnWidth={{ compact: 320 }}>{results.map(item=><View key={item.id}><Stack gap="sm"><Artwork entry={item}/><Text variant="label">{item.title}</Text><Text tone="muted">{item.author} · {item.category} · 좋아요 {item.likes}</Text><Stack axis="inline" wrap gap="xs" align="center"><Button ref={node=>{if(node)detailRefs.current.set(item.id,node);else detailRefs.current.delete(item.id);}} tone="secondary" onPress={()=>{returnFocusRef.current=detailRefs.current.get(item.id)??savedFilterRef.current;setSelected(item);}} accessibilityLabel={`${item.title} 보기`}>자세히 보기</Button><IconButton label={gallerySaveName(item.title)} tone="secondary" selected={saved.includes(item.id)} onPress={()=>toggle(item.id)}><Bookmark size={20} color={saved.includes(item.id)?colors.contentBrand:colors.text} fill={saved.includes(item.id)?colors.contentBrand:"none"}/></IconButton></Stack></Stack></View>)}</Grid> : <EmptyState icon={mark=><SearchX {...mark}/>} title="찾는 작품이 없어요" description="다른 검색어나 카테고리로 다시 찾아보세요." action={<Button onPress={reset}>필터 초기화</Button>}/>}
 <Text tone="muted">직접 만든 예제 작품입니다. 저장은 이 미리보기에서만 유지됩니다.</Text>
 <Sheet scrollable returnFocusRef={returnFocusRef} open={selected!==null} onOpenChange={open=>{if(!open)closeDetail();}} title={selected?.title??"작품 상세"} closeLabel="닫기" footer={selected ? <Button accessibilityLabel={`${selected.title} ${saved.includes(selected.id)?"저장 취소":"저장"}`} selected={saved.includes(selected.id)} onPress={()=>toggle(selected.id)}>{saved.includes(selected.id)?"저장 취소":"컬렉션에 저장"}</Button> : null}><Stack gap="lg">{selected && <><Artwork entry={selected}/><Text variant="title">{selected.title}</Text><Text>{selected.author} · {selected.category}</Text><Text>큰 제목과 명확한 행동, 여유 있는 간격으로 구성한 화면입니다.</Text></>}</Stack></Sheet>
 </Stack></Container></ScrollView>;
}
const meta = { title: "배포/화면/검색/작품 탐색", component: DiscoveryGallery } satisfies Meta<typeof DiscoveryGallery>;
export default meta;
export const Default: StoryObj<typeof meta> = { name: "기본",};
export const Dark: StoryObj<typeof meta> = { name: "어두운 테마", globals: { theme: "dark" } };
export const LargeText: StoryObj<typeof meta> = { name: "큰 글자", globals: { textScale: "2" } };
