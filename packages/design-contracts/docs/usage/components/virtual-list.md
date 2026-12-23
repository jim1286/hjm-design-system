# VirtualList

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-23
- 근거: [VirtualList](../../virtual-list.md), 계산 `resolveVirtualWindow`(`src/virtual-list.ts`)
- 스토리북: `배포/컴포넌트/데이터 표시/가상 목록`

## 언제 쓰나

행 높이가 **모두 같은** 긴 목록(수백~수천 행)을 정해진 높이 안에서, 또는 자리를 채워 스크롤할 때 쓴다.
Web은 보이는 범위와 앞뒤 overscan만 마운트하고, Native는 `FlatList`에 위임한다.
화면 하나가 긴 목록인 경우 `height`를 생략하고 `ScreenLayout scroll="content"`의 본문에 하나만 둔다(아래 "자리 채움").

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 행 높이가 내용·글자 크기에 따라 달라짐, 짧은 목록 | [List](list.md) |
| 다음 페이지를 네트워크에서 가져옴 | [LoadMore](load-more.md)를 목록 아래에 조합 |
| 높이가 다른 카드 격자 | [Masonry](masonry.md) |
| 열·정렬이 있는 표 | [DataTable](data-table.md) |
| 비어 있을 때의 안내 화면 | `empty` 슬롯에 [EmptyState](empty-state.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `VirtualList` | 기본 | `/virtual-list`만(root 없음) | `/virtual-list`만(root 없음) |
| `VirtualListHandle` | `scrollRef`가 받는 손잡이 타입 | `/virtual-list` | `/virtual-list` |
| `VirtualListRowHeight` | `rowHeight` 타입(숫자 또는 `"singleLine"`·`"twoLine"`) | `/virtual-list` | `/virtual-list` |
| `resolveVirtualListRowHeight` | 행 높이 이름 → 숫자 | 계약 `@hjmds/design-contracts/components/virtual-list` | 같음 |

## 최소 사용 예

```tsx
// Web
import { VirtualList } from "@hjmds/react/virtual-list";

<VirtualList
  items={contacts}
  keyExtractor={(contact) => contact.id}
  renderItem={(contact) => <ContactRow contact={contact} />}
  rowHeight={56}
  height={480}
  label={t("contacts.listLabel")}
  empty={<EmptyContacts />}
/>
```

```tsx
// Native: 화면 하나가 긴 목록이면 자리를 채운다
import { ScreenLayout } from "@hjmds/react-native/screens";
import { VirtualList, type VirtualListHandle } from "@hjmds/react-native/virtual-list";

const list = useRef<VirtualListHandle>(null);

<ScreenLayout title={t("contacts.title")} scroll="content">
  <VirtualList
    items={contacts}
    keyExtractor={(contact) => contact.id}
    renderItem={(contact) => <ListRow title={contact.name} description={contact.team} onPress={() => open(contact)} />}
    rowHeight="twoLine"
    label={t("contacts.listLabel")}
    scrollRef={list}
    empty={<EmptyContacts />}
  />
</ScreenLayout>

// 맨 위로
list.current?.scrollToOffset({ offset: 0 });
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | — | 필수 |
| `keyExtractor` | `(item: T) => string` | — | 필수. 데이터의 stable id |
| `renderItem` | `(item: T, index: number) => ReactNode` | — | 필수. 행 하나를 그린다 |
| `rowHeight` | 0보다 큰 유한수, `"singleLine"`(56), `"twoLine"`(68) | — | 필수. 모든 행의 높이. 이름은 `layout.rowHeight`의 값 |
| `height` | 0보다 큰 유한수 | 생략 = 자리 채움 | 선택. 목록 창 높이. 생략하면 부모가 묶은 높이를 채운다 |
| `scrollRef` | `Ref<VirtualListHandle>` | — | 선택. `scrollToOffset({ offset, animated? })`·`scrollToIndex({ index, animated? })`·`scrollToEnd({ animated? })` |
| `label` | 문자열 | — | 필수 |
| `empty` | `ReactNode` | — | 선택. `items`가 비었을 때 |
| `overscan` | 0 이상 정수 | 3 | 선택 |
| `onRefresh`(Native) | 함수 | — | 당겨서 새로고침. `refreshLabel`이 함께 필요하다 |
| `refreshing`(Native) | boolean | `false` | 사용자가 당겨 시작한 새로고침 동안만 `true` |
| `refreshLabel`(Native) | 문자열 | — | `onRefresh`가 있으면 필수. 새로고침 조작의 접근성 이름 |
| `layoutStyle`(Web) | `HjmCompositionStyleProp` | — | 목록 창 바깥 배치. Native에는 없다 |

두 renderer의 Props는 Web의 `layoutStyle`과 Native의 새로고침 세 개만 다르다. `style`·`className`은 없다.

## 자리 채움(`height` 생략)

2026-12-08 HJM 확장 설계 2 §3에서 더했다. 유틸버스 미니앱이 숫자 `height` 없이 긴 목록을 쓰게 하려는 것으로,
기존 숫자 `height` 호출은 그대로 동작한다.

| 놓인 곳 | 동작 |
| --- | --- |
| `ScreenLayout scroll="content"` 본문 | 본문의 남은 높이를 채운다. 화면 본문 여백만큼 바깥으로 뻗고 같은 만큼 안쪽을 비워(`useScreenBodyScrollRoom`과 같은 규칙) 행은 본문 여백 위에 서고 잘리는 선은 화면 끝이 된다 |
| `ScreenLayout scroll="screen"` 본문 | 그리지 않고 `TypeError("VirtualList needs ScreenLayout scroll=\"content\"")`. 바깥 ScrollView 안에서는 높이가 묶이지 않아 가상화가 되지 않는다 |
| 높이가 묶인 다른 자리(flex 자식, 높이를 준 상자) | 그 높이를 채운다 |
| 높이가 묶이지 않은 자리(잰 높이 0) | `TypeError("VirtualList without height needs a bounded slot")` |

- Native는 첫 화면을 그리기 전에 자리 높이를 재서 `FlatList`(`flex: 1`, `minHeight: 0`)를 그린다. 첫 화면 줄 수는 `ceil(잰 높이 / 행 높이) + overscan`.
- Web은 목록 창을 `height: 100%`로 두고 `ResizeObserver`로 잰 높이를 창 계산에 넣는다. 크기가 바뀌면 다시 계산한다.
  조상이 `hidden`이어서 상자가 없을 때(예: 상세가 열린 ListDetailScreen의 목록)는 마지막 높이를 유지하고 다시 보일 때 잰다.
- 숫자 `height`를 준 목록은 `scroll="screen"` 안에서도 지금처럼 그린다(묶인 높이의 중첩 스크롤).

## 시트 안(Native)

시트 안의 `VirtualList`는 스크롤 컴포넌트로 `SheetScrollView`를 스스로 쓴다. 스크롤되지 않는 시트 본문에서는 목록의 스크롤 위치가
당겨 닫기에 이어지고(목록 중간에서 아래로 당기면 목록이 스크롤된다), 스크롤되는 시트 본문 안에서는 목록이 자기 제스처를 지킨다.
제품이 `renderScrollComponent`로 잇지 않는다(2026-11-06 시트 스크롤 감사의 후속 연결을 HJM이 가진다).

## 당겨서 새로고침(Native)

이름은 `ScreenLayout`과 같고 색도 같은 값(`screenPatternRecipe.refresh`)이다. 목록이 스크롤을 가진 화면에서 목록에 준다.

| 놓인 곳 | 동작 |
| --- | --- |
| `ScreenLayout scroll="content"` 본문(화면에 `onRefresh` 없음), 다른 묶인 자리 | 목록이 당김을 받는다 |
| `ScreenLayout scroll="screen"` 안의 고정 높이 목록 | `TypeError`. 화면의 `onRefresh`를 쓴다 |
| `Sheet` 안 | `TypeError`. 아래로 당기면 시트가 닫힌다 |

화면과 목록에 `onRefresh`를 함께 주지 않는다. 화면 footer가 목록 끝에서 흐려지는 처리는 자리를 채운 목록이 스스로 화면에 알린다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 높이는 `height`로 고정(Native는 늘거나 줄지 않음), 폭은 담는 영역 전체. 행 높이는 모두 `rowHeight`. 한 줄 행이면 `layout.rowHeight.singleLine` 56, 두 줄이면 `twoLine` 68이 기준 | `react/src/virtual-list.tsx`, `react-native/src/virtual-list.tsx`, `foundations.ts` `layout.rowHeight` |
| 간격 | 행 안 여백·구분선·터치 영역(최소 `control.minTouchTarget` 44)은 `renderItem`이 그리는 행 컴포넌트가 정한다 | — |
| 순서·정렬 | `items` 순서대로 위→아래 | `virtualListRecipe.readingOrder` |
| 고정·스크롤 | 그 자체가 **세로 스크롤 영역**이다. 다른 세로 스크롤 영역(ScrollView, 스크롤되는 페이지 본문) 안에 넣지 않는다. 고정 머리·하단 바 사이를 쓰려면 `height`를 생략해 자리를 채운다(목록 위의 내용은 스크롤되지 않는다) | Web `overflowY: auto`, Native `FlatList` |
| 좁은 폭·큰 글자 | 큰 글자에서 행 내용이 늘어나지 않으므로 글자 배율에 맞춰 `rowHeight`를 다시 계산해 넘긴다 | — |

## 꼭 지킬 것

- `label`이 비어 있거나 key가 비었거나 중복이면 `TypeError`를 던진다. key는 데이터의 stable id로 만든다.
- `rowHeight`는 0보다 큰 유한수나 `"singleLine"`·`"twoLine"`, `height`는 생략하거나 0보다 큰 유한수, `overscan`은 0 이상 정수다. 아니면 `TypeError`.
- 행 높이가 고정이므로 `ListRow`를 쓰면 제목만이면 `"singleLine"`, 제목 + 설명 한 줄이면 `"twoLine"`이다. 행 안 글자는 말줄임되고 전체 내용은 행을 눌러 여는 상세에서 본다.
- Web `scrollToIndex`는 범위 밖 index에 `RangeError`를 던진다(Native는 `FlatList`의 같은 메서드 그대로).
- `rowHeight`는 현재 글자 배율에서 행 내용이 들어가는 값으로 제품이 정한다. 행 내용이 넘쳐도 잘리거나 겹칠 뿐
  늘어나지 않는다. 높이를 확정할 수 없으면 List를 쓴다.
- 행 내용·데이터 가져오기는 제품 소유, 창 계산·키보드 탐색은 HJM 소유다.
- `empty` 안내는 `height`로 정한 목록 내부 영역의 가로·세로 중앙에 놓인다. Web에서 포인터나 프로그램으로 행에 초점을 옮긴 뒤에도 방향키는 그 행부터 이어진다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 구현 | 직접 창 계산, `role="list"`/`listitem`, `aria-setsize`·`aria-posinset` | `FlatList`(`getItemLayout` 고정) |
| 키보드 | ArrowUp/Down·Home/End로 행 focus 이동, focus된 행은 창 밖에서도 유지 | 없음(보조기술 스크롤은 FlatList 소유) |
| `overscan` | 창 앞뒤 마운트 행 수 | 첫 렌더 행 수(`initialNumToRender`)에만 더함 |
| `label` | 목록의 `aria-label` | `FlatList`의 `accessibilityLabel` |
| `layoutStyle` | 있음 | 없음 |
| 자리 채움 측정 | `ResizeObserver`, 크기가 바뀌면 다시 계산 | 첫 화면을 그리기 전에 재서 `FlatList`를 그리고(숨은 자리면 보일 때) `FlatList`가 이후 크기를 따른다 |
| `scrollRef` | 목록 창의 `scrollTo`. `animated`(기본 true)는 `behavior: "smooth"`, 동작 줄이기면 즉시 | `FlatList`의 `scrollToOffset`·`scrollToIndex`·`scrollToEnd` |
| 시트 안 | 해당 없음 | `SheetScrollView`로 스크롤 |
