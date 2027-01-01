# SwipeActions

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-08
- 근거: 별도 보조 기능(supplemental), 계약 `components/swipe-actions`(`swipeActionsBehavior`·`swipeActionsRecipe`·`resolveSwipeActionsOffset`·`resolveSwipeActionsRelease`·`swipeActionsReveal`·`resolveSwipeActionsTileWidths`·`resolveSwipeActionsTileTone`, `validateActions`·`RowAction` 다시 내보냄), [optional adapters](../../optional-adapters.md)
- 스토리북: `배포/구성/직접 조작과 모션/끌기·밀기·화면 전환`

## 언제 쓰나

목록 행 하나에 붙은 **삭제·보관 같은 행 단위 행동**을 행 뒤에 숨겨 둘 때 쓴다. Native는 행을 시작 쪽으로 밀거나 행 끝 더보기 버튼(⋯)을 눌러
행 뒤의 평면 타일을 드러낸다. Web은 `actionsLabel`을 주면 같은 더보기 버튼으로 접히고, 주지 않으면 지금처럼 행 아래 버튼 줄이 항상 보인다.
스와이프 전용 기능은 없다. 밀기는 드러내기만 하고, 행동은 타일·더보기·접근성 행동 어느 길로도 같은 것을 고른다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 행을 눌러 상세로 이동, 설정 행 | [ListRow](list-row.md), [List](list.md) |
| 행 행동이 많거나 메뉴로 묶어야 함 | [Menu](menu.md), [ContextMenu](context-menu.md) |
| 순서 바꾸기·SortableCollection의 항목 | [SortableCollection](sortable-collection.md) |
| SwipeDeck·Carousel 카드 안 | 카드의 버튼 |
| 되돌릴 수 없는 삭제의 최종 확인 | 행동 처리 안에서 [AlertDialog](alert-dialog.md) |
| 시트·화면 닫기 스와이프 | [Sheet](sheet.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SwipeActions` | 보조(supplemental) | `@hjmds/react/swipe-actions` | `@hjmds/react-native/swipe-actions` |
| `SwipeActionsCore` | 워클릿을 실을 수 없는 호스트용 `SwipeActions` | — | `@hjmds/react-native/swipe-actions-core` |
| `SwipeActionsProps`·`SwipeActionsRowSurface` | 타입 | 같은 경로 | 같은 경로 |
| `swipeActionsBehavior`·`swipeActionsRecipe`·판정 함수 | 문턱·타일·색 | `@hjmds/design-contracts/components/swipe-actions` | 같음 |

granular subpath로만 import 된다. Native는 Gesture Handler의 `Gesture.Pan()`과 Reanimated로 행을 끌므로 optional peer
`react-native-gesture-handler`·`react-native-reanimated`·`react-native-worklets`를 앱에 설치하고 앱 루트의 GestureHandlerRootView·Reanimated 설정을 갖춰야 한다
([optional adapters](../../optional-adapters.md)의 설치 절). 2026-12-08까지는 `react-native-gesture-handler/ReanimatedSwipeable`을 썼다. Web은 추가 peer가 없다.

`SwipeActionsCore`는 prop·모양·판정이 같고 Reanimated·Worklets 없이 React Native `Animated`와 Gesture Handler만 쓴다. 남의 코드를 돌리는 런타임처럼
`react-native-worklets`를 실으면 안 되는 호스트만 고른다(2026-12-25 유틸버스 미니앱 분리 런타임: 워클릿은 그 코드가 앱의 메인 스레드에서 제한 없이 돌게 한다).
끌기가 JS 스레드를 거치므로 JS가 바쁘면 그동안 행이 멈췄다가 손가락을 따라잡는다. 여닫기·놓은 뒤의 움직임은 시작한 뒤에는 네이티브로 돈다. 일반 앱은 `SwipeActions`를 쓴다.
기기에서는 아직 확인하지 않았다.

## 최소 사용 예

```tsx
// Native — 목록 전체가 openRowId 하나를 공유한다
import { SwipeActions } from "@hjmds/react-native/swipe-actions";

const [openRow, setOpenRow] = useState<string | null>(null);
<SwipeActions
  rowId={item.id}
  openRowId={openRow}
  onOpenRowChange={setOpenRow}
  label={t("inbox.rowActions", { title: item.title })}
  actionsLabel={t("inbox.more")}
  actions={[{ id: "archive", label: t("inbox.archive") }, { id: "delete", label: t("inbox.delete"), intent: "danger" }]}
  onAction={(id) => handleRowAction(item.id, id)}
  onError={showErrorToast}
  rowSurface="default" // List appearance="filled"·Surface tone="filled" 안의 행
  active={isFocused}
>
  <ListRow title={item.title} />
</SwipeActions>
```

```tsx
// Web — actionsLabel을 주면 앱과 같은 더보기로 접힌다(모바일 웹은 앱과 같은 화면)
import { SwipeActions } from "@hjmds/react/swipe-actions";

<SwipeActions
  rowId={item.id} openRowId={openRow} onOpenRowChange={setOpenRow}
  label={t("inbox.rowActions", { title: item.title })}
  actionsLabel={t("inbox.more")}
  actions={rowActions}
  onAction={(id) => handleRowAction(item.id, id)}
  onError={showErrorToast}
>
  <InboxRow item={item} />
</SwipeActions>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `actions` | `{ id, label, intent?: "default" \| "danger", disabled? }[]` | — (필수) | `id`는 고유, `label`이 비면 `TypeError`. `danger`는 위험 타일(`dangerFill`/`onDanger`), 나머지는 브랜드 옅은 톤(`surface.brand`) 타일(회색 채움 금지, 2026-12-10). 두 개까지 권장, 위험 행동은 마지막 |
| `busy` | `boolean` | — | 모든 행동과 끌기를 막는다. 처리 중에는 두 번째 행동을 받지 않는다(`onAction`이 끝날 때까지) |
| `onAction` | `(id: string) => void \| Promise<void>` | — (필수) | 누른 행동의 `id`. 끝나면 이 행만 닫힌다 |
| `onError` | `(error: unknown) => void` | — (필수) | `onAction`이 던지거나 reject 하면 받는다. 그 사이 행이 사라졌어도 누른 시점의 콜백이 받는다 |
| `rowId` | `string` | Native 필수, Web 선택 | 데이터의 안정된 행 id |
| `openRowId` + `onOpenRowChange` | `string \| null`, `(id: string \| null) => void` | Native 필수, Web 선택(`rowId`와 셋 함께) | 목록 전체가 공유하는 열린 행. 닫히면 `null` |
| `actionsLabel` | `string` | Native 필수, Web 선택 | 행 끝 더보기 버튼의 이름. Web은 주면 접힌 모습이 된다 |
| `moreButton`(Native) | `"always"` · `"assistive"` | `"always"` | `"assistive"`는 행 끝 더보기를 화면 읽기·동작 줄이기가 켜졌을 때만 그린다. 같은 일을 하는 다른 보이는 길(행의 상세, 모두 지우기)이 있는 목록에서만 쓴다 |
| `rowSurface` | `"canvas"` · `"default"` · `"sunken"` | `"canvas"` | 행이 놓인 면. 행을 같은 색으로 칠해 뒤의 타일이 비치지 않게 한다. Web은 접힌 모습에서만 |
| `onArmedChange`(Native) | `(armed: boolean) => void` | — | 끄는 중 열림 문턱(40%)을 넘을 때 `true`, 되돌아올 때 `false`를 한 번씩. 진동은 Provider `haptics`가 맡으므로 여기서 울리지 않는다 |
| `active`(Native) | `boolean` | `true` | 화면이 초점 밖이면 `false`: 끌 수 없고 열린 행은 닫힌다 |
| `layoutStyle`(Web) | `HjmCompositionStyleProp` | — | 루트 배치. Native에는 없다 |

## 동작

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 끌기 시작 | 가로 12 넘게(`activeOffsetPx`) 움직여야 끌린다. 그 전에 세로로 12 넘게 움직이면 바깥 스크롤에 양보한다. 손가락 하나 | `swipeActionsBehavior.activeOffsetPx`, `Gesture.Pan().activeOffsetX`·`failOffsetY` |
| 끄는 동안 | 닫힌 행은 여는 쪽(LTR 왼쪽)으로만 움직인다. 열린 위치 너머는 0.25배(`edgeResistance`) | `resolveSwipeActionsOffset` |
| 놓을 때 | **위치만** 본다: 행동 폭의 40%(`openRatio`)를 넘으면 열림. 속도는 자리로 가는 `spring.responsive`(넘침 없음)의 초기 속도로만 쓴다 | `resolveSwipeActionsRelease` |
| 드러남 | 진행도 = 끈 거리 ÷ (행동 폭 × 0.4). 타일 투명도 0→1, 크기 0.85→1 | `swipeActionsReveal` |
| 더보기 | 누르면 `motion.normal` 200 · `easing.standard`로 열고, 다시 누르면 `motion.fast` 120 · `easing.exit`로 닫는다. `accessibilityState.expanded` | `swipeActionsBehavior.open`·`close` |
| 한 번에 한 행 | 다른 행이 열리면 닫힌다(`openRowId`) | — |
| 닫히는 계기 | 행동이 끝날 때, 다른 행이 열릴 때, 앱이 뒤로 갈 때, `active={false}`, `rowId`가 바뀔 때(재활용 행). 행동이 끝나기 전에 그 행이 빠지면(행동이 행을 지움·재활용) 그때 `onOpenRowChange(null)`로 닫는다. 열린 행이 아직 그 행일 때만이고, 늦게 끝난 행동은 그사이 연 다른 행을 닫지 않는다(2026-12-13 기기 QA: 되돌리기로 같은 id가 돌아오면 열린 채 그려졌다). Web 접힌 모습도 같다 | `react-native/src/swipe-actions.tsx`, `react/src/swipe-actions.tsx` |
| 시트 안 | 끌기가 시작되면 시트 본문 끌기를 막는다(`SheetScrollOwnershipContext.keepScroll`). 제품이 시트의 닫기 스와이프를 끄지 않는다 | `internal/sheet-body-scroll.ts` |
| 동작 줄이기 | 끌기를 끈다. 더보기가 움직임 없이 바로 여닫고, 타일은 투명도·크기 변화 없이 나타난다 | — |
| 끝까지 밀기 | 아무것도 실행하지 않는다(손 미끄러짐 삭제 방지) | — |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 행 높이·여백은 `children`(보통 [ListRow](list-row.md))이 정한다. 타일은 행 높이를 채우고, 폭은 글자 + `spacing.md` 16 × 2, 최소 76(`control.minTouchTarget` 44 + 32). 합이 행 폭의 60%(`maxPanelRatio`)를 넘으면 모두 같은 비율로 줄고 글자는 한 줄 말줄임 | `swipeActionsRecipe.tile`, `resolveSwipeActionsTileWidths` |
| 간격 | 타일 사이 간격 없음, 모서리 없음(행 뒤에서 드러나는 면이다) | `swipeActionsRecipe` |
| 순서·정렬 | 행(`children`) → 행 끝 더보기(`IconButton` ghost medium 44, Lucide `Ellipsis`, 세로 가운데). 타일은 행 뒤 끝 가장자리에 `actions` 순서로, 위험 행동이 맨 끝. RTL은 왼쪽에서 드러나고 더보기도 왼쪽 끝 | `react-native/src/swipe-actions.tsx` |
| 열린 행(Native) | 행 전체가 밀려 나가지 않고 **행 끝 가장자리만** 안으로 들어온다. 행의 시작(제목 등)은 제자리에 남고, `children`은 닫힌 때의 폭을 유지한 채 끝부분이 타일 밑으로 가려진다(줄바꿈·높이 변화 없음). 2026-12-18 유틸버스 QA 19회차: 행 전체를 패널 폭(행의 60%까지)만큼 밀어 열린 행에 끝 값과 더보기만 남아 어느 기록인지 읽을 수 없었다 | `react-native/src/swipe-actions.tsx` `rowStyle` |
| 색 | 평면. 기본 타일 `surface.brand`(브랜드 옅은 톤)/`content.primary`, 위험 타일 `dangerFill`/`onDanger`. 누르면 `interaction.pressed` 층이 바로 켜지고 `motion.fast`로 사라진다 | `swipeActionsRecipe.tones`·`pressed` |
| 행 바탕 | `rowSurface`: `canvas` → `bg`, `default` → `surface`, `sunken` → `surfaceAlt` | `swipeActionsRecipe.rowSurfaces` |
| 고정·스크롤 | 목록과 함께 스크롤된다. 가로 끌기는 12pt를 넘어야 시작하고 세로 12pt를 먼저 넘으면 목록 스크롤에 양보한다. 시트 안에서는 끌기가 시작되면 시트 당겨 닫기를 막는다 | `swipeActionsBehavior.activeOffsetPx`, `SheetScrollOwnershipContext` |
| 좁은 폭·큰 글자 | 타일 합이 행 폭의 60%를 넘으면 같은 비율로 줄고 글자는 한 줄 말줄임. 더보기 버튼(44)은 줄지 않는다 | `resolveSwipeActionsTileWidths` |

```text
Native(LTR), 연 상태
┌──────────────────────────────┬────┐┌───────┬───────┐
│ children (행, 제품 소유)      │ ⋯  ││ 보관  │ 삭제  │  ← 행 뒤에 있다가 밀면 드러난다
└──────────────────────────────┴────┘└───────┴───────┘
  rowSurface 색으로 칠한 층       더보기   행 높이를 채우는 타일

Web(actionsLabel 있음, 연 상태)          Web(actionsLabel 없음)
┌──────────────────────┬────┬──────┬──────┐   ┌──────────────────────────┐
│ 행(children)         │ ⋯  │ 보관 │ 삭제 │   │ 행(children)             │
└──────────────────────┴────┴──────┴──────┘   │ [보관] [삭제]  항상 표시 │
                                              └──────────────────────────┘
```

## 꼭 지킬 것

- Native는 끄는 중 열림 문턱을 넘거나 돌아올 때 [Provider `haptics`](design-system-provider.md#진동-연결-native)로 `selection`을 울린다. 열린 행을 잡거나 손을 놓을 때는 울리지 않는다.
- 행동 label·행 label·`actionsLabel`은 i18n 키로 넣는다. 어떤 행동을 두는지는 제품이 정한다.
- `openRowId`/`onOpenRowChange`를 목록 단위 상태 하나로 두어 한 번에 한 행만 열리게 한다.
- 더보기 버튼은 끌지 못하는 사용자의 경로(WCAG 2.5.7)라 기본으로 늘 보인다. 행 끝을 비우려면 `moreButton="assistive"`를 쓰되 같은 일을 하는 다른 보이는 길을 화면에 둔다(2026-12-30 유틸버스 사용자: 결과 목록에서 행 끝 표시 없이 밀어서 지우기).
- 지운 뒤에는 되돌리기([Toast](toast.md) 행동)로 살릴 길을 주고, 되돌릴 수 없는 삭제의 확인은 `onAction` 안에서 한다.
- 채운 목록(`List appearance="filled"`, `Surface tone="filled"`) 안의 행은 `rowSurface="default"`를 준다. 아니면 행 뒤 색이 바뀌어 보인다.
- 행 모양은 `children`이 소유한다. Web은 `layoutStyle`로 바깥 배치만 하고, Native는 스타일·`layoutStyle` prop이 없다.

## 접근성

| 항목 | Native | Web |
| --- | --- | --- |
| 행 행동 | 더보기 버튼의 `accessibilityActions`(이름 = 행동 `id`, 표시 = 행동 `label`). 타일과 같은 실행 경로(중복 방지 포함) | 접힌 모습: 더보기 `<button aria-expanded aria-controls>` |
| 더보기 | 이름 `actionsLabel`, `expanded` 상태 | 같음. Esc가 닫고 초점을 더보기로 돌린다 |
| 닫힌 타일 | 초점·터치에서 뺀다(`accessibilityElementsHidden`, `no-hide-descendants`, `pointerEvents="none"`) | 행동 묶음 `role="group"` + `aria-label={label}`이 `hidden` |
| 열린 타일 | `button` 역할, 이름은 행동 `label`, `disabled` 상태 | `<button>`, `disabled` |

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 표시 방식 | `actionsLabel` 없음: 행 아래 버튼 줄 항상 표시(`role="group"`). 있음: 행 끝 더보기로 접힘 | 밀기 + 행 끝 더보기 |
| 밀기 제스처 | 없다(글자 선택·가로 스크롤과 겹치고 더보기가 같은 일을 한다) | 있다 |
| 타일 폭 | CSS: 최소 76, 묶음 최대 행 폭 60%, 넘치면 글자 말줄임 | 계약 `resolveSwipeActionsTileWidths`(같은 비율 축소) |
| 열고 닫는 움직임 | 없음 | 위 동작 표 |
| `onArmedChange`·`active` | 없음 | 있음 |
| `layoutStyle` | 있음 | 없음 |

## 함정

- FlashList처럼 행 뷰를 재활용하는 목록에서도 `rowId`가 바뀌면 진행 중 표시와 열린 위치가 초기화된다. `rowId`는 데이터의 안정된 id로 넘긴다.
- 타일 폭은 행동 글자를 한 번 잰 뒤 정해진다. 재기 전에는 끌기가 꺼져 있다.
- 바깥 목록이 스크롤될 때 열린 행을 자동으로 닫지 않는다(SwipeActions는 바깥 스크롤을 보지 못한다). 필요하면 제품이 스크롤 시작에 `onOpenRowChange(null)`을 부른다.
- 시트 안에서 행을 밀다 손가락이 아래로 흐를 때 시트가 같이 움직이지 않는지는 기기에서 확인되지 않았다(아래 근거).

## 근거

- 2026-12-08 HJM 확장 설계 2 §2: Native 내부를 `ReanimatedSwipeable`에서 `Gesture.Pan()` + Reanimated로 바꿨다. 설치된 3.3.0의 판정이 `(끈 거리 + 속도 × 상수) / 마찰`이라 짧게 튕겨도 열리거나 닫혔고, 세로 실패 조건이 없어 비스듬한 스크롤과 다툴 수 있었다. 행 아래 상시 버튼(행마다 44pt를 늘리고 동작 줄이기에서는 버튼 줄이 늘 펼쳐졌다)을 행 끝 더보기로 바꾸고, 행동은 행 높이를 채우는 평면 타일로 바꿨다. 행 바탕이 캔버스 색으로 고정이라 채운 목록에서 행 뒤가 다른 색이 되던 것은 `rowSurface`로 고쳤다.
- Web `actionsLabel`이 선택인 이유: 지금 공개 타입에 없는 prop을 필수로 만들면 메이저 변경이다. 사용자가 다음 메이저를 지시할 때 필수로 하고 항상 보이는 줄을 없앤다.
- 미확인(기기): 세로 스크롤 중 행이 열리지 않는지, 시트 안 행 밀기에서 시트가 따라오지 않는지(`keepScroll`이 가로 끌기에 충분한지), VoiceOver 행동 목록, 채운 목록에서 뒤가 비치지 않는지.
