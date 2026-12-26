# SwipeDeck

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-23
- 근거: `src/swipe-deck.ts`(`swipeDeckBehavior`·`swipeDeckRecipe`·판정 worklet 함수), Native `src/swipe-deck.tsx`
- 스토리북: `배포/컴포넌트/입력/카드 넘겨 고르기`

## 언제 쓰나

카드 더미의 맨 위 카드를 **좌우(선택적으로 위)로 밀어 고르는** 화면에 쓴다(찜 ↔ 넘기기, 맞음 ↔ 모름).
같은 일을 하는 버튼 줄이 항상 아래에 있고 숨길 수 없다(밀기를 못 쓰는 사람의 경로).

베타(개발 소스·미게시) API다. 독립 하위 경로로만 내보내며 root에는 없다. Web renderer는 아직 없다(D4).
`react-native-gesture-handler`·`react-native-reanimated`·`react-native-worklets`가 설치된 앱에서만 쓴다(선택 peer).

`SwipeDeckCore`는 prop·모양·판정이 같고 Reanimated·Worklets 없이 React Native `Animated`와 Gesture Handler만 쓴다. 남의 코드를 돌리는 런타임처럼 `react-native-worklets`를 실으면
안 되는 호스트만 고르고, 이유는 [SwipeActionsCore](swipe-actions.md)와 같다. 일반 앱은 `SwipeDeck`을 쓴다.
끌기가 JS 스레드를 거치므로 JS가 바쁘면 그동안 카드가 멈췄다가 손가락을 따라잡는다. 기기에서는 아직 확인하지 않았다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 쪽 넘기기(고르지 않음) | [Carousel](carousel.md) |
| 목록 행의 행동 노출 | [SwipeActions](swipe-actions.md) |
| 세로로 다음 카드를 넘기는 피드 | 제품의 피드 구현 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SwipeDeck` | 카드 더미. 베타 | 없음 | `@hjmds/react-native/swipe-deck` |
| `SwipeDeckCore` | 워클릿을 실을 수 없는 호스트용 `SwipeDeck` | 없음 | `@hjmds/react-native/swipe-deck-core` |
| `SwipeDeckProps`·`SwipeDeckAction`·`SwipeDeckCommitSource`·`SwipeDeckDirection`·`SwipeDeckActionTone` | 타입 | 없음 | 같은 경로 |
| `swipeDeckBehavior`·`swipeDeckRecipe` | 문턱·기울기·날아감 시간, 배치·색 | 없음 | `@hjmds/design-contracts/components/swipe-deck` |
| `lockSwipeDeckAxis`·`resolveSwipeDeckOffset`·`resolveSwipeDeckRelease`·`swipeDeckTilt`·`swipeDeckHint`·`swipeDeckNextScale`·`swipeDeckFlyTarget` | 끄는 동안·놓을 때의 판정(worklet) | 없음 | 같은 경로 |
| `swipeDeckDirectionForKey`·`validateSwipeDeck` | 화살표 키, 검증 | 없음 | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { SwipeDeck } from "@hjmds/react-native/swipe-deck";
import { Heart, RotateCcw, X } from "lucide-react-native";
<SwipeDeck
  label={t("flyers.deck")}
  items={flyers}
  keyExtractor={(flyer) => flyer.id}
  getCardLabel={(flyer) => flyer.storeName}
  renderCard={(flyer) => <FlyerCard flyer={flyer} />}
  actions={{ left: { label: t("flyers.pass"), icon: X }, right: { label: t("flyers.save"), icon: Heart, tone: "brand" } }}
  onCommit={(id, direction) => { setFlyers((list) => list.filter((f) => f.id !== id)); save(id, direction); }}
  onUndo={undo} undoLabel={t("flyers.undo")} undoIcon={RotateCcw} canUndo={history.length > 0}
  empty={<EmptyState title={t("flyers.empty")} />}
  active={screenFocused}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | 필수 | 남은 카드. `items[0]`이 맨 위 |
| `keyExtractor`·`getCardLabel`·`renderCard` | 함수 | 필수 | 키, 화면 읽기 이름, 카드 내용(`{ top }`) |
| `actions` | `{ left; right; up? }` | 필수 | 방향마다 `label`·`icon`·`tone`(`neutral`·`brand`·`danger`, 기본 `neutral`). `icon`은 Lucide 컴포넌트(`Heart`)를 그대로 준다. 버튼에서는 버튼 글자색·크기로, 방향 표시 알약에서는 알약 글자색·16으로 HJM이 그린다. element(`<Heart />`)도 받지만 자기 색을 두 자리에 똑같이 쓰고, 색이 없으면 Lucide 기본 검정이다(개발 소스·미게시 2026-12-23) |
| `onCommit` | `(key, direction, source)` | 필수 | `source`는 `"swipe"`·`"button"`·`"accessibility-action"`. 제품이 그 항목을 `items`에서 뺀다 |
| `onArmedChange` | `(direction \| null)` | 없음 | 끄는 중 확정 거리를 넘거나 돌아올 때 한 번씩. 햅틱은 제품이 건다 |
| `onUndo`·`undoLabel`·`undoIcon` | 함수·문자열·Lucide 컴포넌트 또는 노드 | 없음 | 셋을 함께 주거나 모두 뺀다(`undoPresentation="text"`면 `undoIcon` 없이 둘). `canUndo={false}`면 비활성 |
| `undoPresentation` | `icon` · `text` | `icon` | `text`면 되돌리기를 `undoLabel` 글자의 작은 ghost Button(`swipeDeckRecipe.buttons.undo.text`)으로 그린다. 이때 `undoIcon`을 주면 오류다(개발 소스·미게시 2026-12-13) |
| `empty` | ReactNode | 필수 | 카드가 없을 때 카드 자리 |
| `cardAspectRatio` | `AspectRatioValue` | `"portrait"`(3:4) | 카드 자리 = 자리 폭 × 비율(높이가 모자라면 같은 비율로 줄어든다, 배치 참고) |
| `disabled`·`active` | boolean | `false`·`true` | `active={false}`면 끌 수 없고 날아가는 카드는 바로 내려앉는다 |

### 되돌리기를 글자로(`undoPresentation="text"`)

되돌리기 아이콘만으로 무엇을 하는지 읽히지 않는 덱에 쓴다. 2026-12-13 Utilverse 퀴즈에서 큰 방향 버튼 옆의 작은 되돌리기
그림이 "앞 카드로"로 읽히지 않았다. 크기 단계(`small`)와 톤(`ghost`)은 아이콘과 같아 버튼 줄의 무게는 그대로다.

```tsx
<SwipeDeck ... onUndo={undo} undoLabel={t("quiz.undo")} undoPresentation="text" canUndo={history.length > 0} />
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자리 폭을 채운다. 카드 자리 높이는 폭 ÷ 비율. 높이가 모자라면 비율을 지킨 채 줄어 가운데에 선다: 높이가 정해진 세로 배치에서는 받은 높이만큼, 화면 스크롤 `ScreenLayout` 본문에서는 덱이 보이는 영역 안에서 끝나게(카드 최소 `swipeDeckRecipe.card.minHeight` 160). 버튼 줄은 줄지 않는다. 첫 측정 전에는 카드를 그리지 않는다(2026-12-17 Utilverse 초안 미리보기: 본문 약 430pt에서 폭만큼 큰 정사각 카드가 버튼 줄을 탭 막대 아래로 밀었다) | `swipe-deck.tsx` |
| 간격 | 카드 자리와 버튼 줄 사이 `spacing.md` 16, 버튼 사이 `spacing.lg` 24 | `swipeDeckRecipe` |
| 순서·정렬 | 되돌리기(작은 ghost) · 왼쪽 · (위) · 오른쪽 행동(`IconButton size="large"`). 방향 버튼 묶음이 덱 가운데에 온다: 되돌리기가 있으면(아이콘·글자 모두) 반대쪽에 같은 폭을 비우고, 줄이 좁으면 그 빈 폭부터 줄어든다(2026-12-23). 줄은 `direction: "ltr"` 고정 | 물리 방향 |
| 고정·스크롤 | 본문과 함께. `up` 행동이 있으면 세로 스크롤 안에 두지 않는다 | 제스처 경합 |
| 좁은 폭 | 카드가 폭에 맞춰 줄고 버튼 줄은 그대로 | 없음 |

## 꼭 지킬 것

- 그리는 카드는 맨 위, 그 뒤 한 장, 떠나는 한 장뿐이다. 카드 틀은 `Surface`(반경 `lg`, 테두리, 그림자 없음).
- 끄는 동안 손가락을 1:1로 따르고 8px 뒤 축을 잠근다. 행동이 없는 방향(아래, `up`이 없을 때 위)은 0.25배로 저항한다. `up`이 없으면 세로로 ±12 넘게 끌면 화면 스크롤에 양보한다.
- 카드는 뒤 → 맨 위 → 떠남으로 자리가 바뀌는 동안 다시 마운트되지 않는다. 그래서 이미 읽은 사진이 넘기는 순간 비지 않는다. 카드 안에 둔 상태(펼침, 재생 등)도 함께 남으므로, 맨 위가 아닐 때 되돌려야 하는 것은 `renderCard`의 `top`에 맞춰 제품이 바꾼다.
- 확정: 폭의 28% 또는 0.5 px/ms(위는 120px 또는 0.6 px/ms). 빠르게 튕겨도 확정된다(카드 하나가 화면의 대상이고 되돌리기가 있다).
- 확정된 카드는 맨 앞에서(터치·낭독 없음) 가장자리 밖까지 날아가고, 다음 카드는 바로 잡을 수 있다. 아니면 놓은 속도를 이어받은 `spring.responsive`(넘침 없음)로 제자리.

| 넘긴 방법 | 날아감 | 뒤 카드 | 날아가는 카드의 방향 표시 |
| --- | --- | --- | --- |
| 손가락 넘김(`source: "swipe"`) | `fly`: `motion.normal` 200 · `easing.exit` | 끌린 거리만큼 이미 커져 있다. 짧게 튕겨 덜 컸으면 그 크기에서 `promote`로 1까지 | 끌던 진하기에서 이어진다 |
| 버튼·접근성 행동(정지 출발) | `flyFromRest`: `motion.slow` 320 · `easing.exit`, 기울기도 같은 320ms에 걸친다 | `promote`: `motion.normal` 200 · `easing.enter`로 0.94 → 1 | `flyHintIn`: `motion.fast` 120 · `easing.standard`로 0 → 1 |

  날아가는 320ms는 입력을 막지 않는다. 250ms보다 빨리 이어 누르면 앞 카드는 날던 자리에서 사라진다(날아가는 층은 하나).
- 끄는 도중에 취소되면(다른 손가락이 버튼을 눌러 카드가 떠남, `disabled`·`active` 변경) 확정 거리를 넘었어도 확정하지 않는다. 확정은 손을 뗐을 때만 한다. 화면이 바뀌기 전에 같은 카드를 다시 튕기거나 버튼을 눌러도 `onCommit`은 한 번만 부른다.
- 날아간 뒤에도 `items[0]`이 같은 키면(제품이 거절) 그 카드가 날아간 자리에서 돌아온다.
- 방향 표시: 끄는 반대쪽 위 모서리(위로 끌면 아래 가운데)에 아이콘 + 문구의 평면 알약(Tag 크기). 진하기는 끈 거리, 확정 거리를 넘으면 해당 버튼이 `selected`.
- 동작 줄이기: 밀기가 꺼지고 버튼만 남는다. 떠나는 카드는 제자리에서 `motion.fast`로 사라진다.
- 접근성: 맨 위 카드가 한 요소(`getCardLabel`)이고 방향마다 접근성 행동(`swipe-left`·`swipe-right`·`swipe-up`, 문구는 행동 `label`)을 가진다. 뒤 카드와 떠나는 카드는 숨긴다. 확정 뒤 다음 카드 이름을 알린다.
- 방향은 물리 방향이다. RTL에서도 뒤집지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음(D4). 키 대응 `swipeDeckDirectionForKey`만 계약에 있다 | `@hjmds/react-native/swipe-deck` |
| 판정 실행 위치 | — | 팬 콜백과 계약 함수가 `"worklet"`으로 UI 스레드에서 돈다. 콜백은 `Gesture.Pan()`에서 바로 이어 붙여야 worklets 플러그인이 변환한다(2026-12-13 전까지 변수에 다시 담아 붙여 JS 스레드에서 돌았다. `test/swipe-deck.test.tsx`가 실제 플러그인으로 막는다) |

## 함정

- `up` 행동이 있는 덱을 세로 `ScrollView` 안에 두면 위로 끌기와 스크롤이 다툰다. 덱이 조상 스크롤을 찾아 경고하지는 않는다(공개 API로 알 수 없다).
- 계약 dist의 `"worklet"` 지시문이 소비 앱의 Babel(worklets 플러그인)에서 처리되는지는 기기에서 아직 확인하지 않았다. 같은 방식의 선례는 `toast-liquid`의 `buildLiquidToastGeometry`다.
- 감속 모션(`environment.reducedMotion`)이 켜져 있으면 끌기는 꺼지고 버튼만 남는다. 기기에서 카드가 손가락을 따라오지 않으면 먼저 그 기기의 동작 줄이기 설정과 provider 값을 확인한다.
- 뒤에 처음 나타나는 카드와 착지한 뒤 되돌린 카드는 새로 마운트되므로 사진을 그때 읽는다. 오래 걸리는 원격 사진은 제품이 미리 읽어 둔다.
- `onCommit`에서 항목을 빼지 않으면 카드가 날아갔다 돌아온다(거절로 본다).

## 근거

- 카드마다 자기 움직임 값과 한 자리를 갖는 구조: 2026-12-23. 뒤·맨 위·떠나는 카드를 서로 다른 자리에 그려, 넘기는 순간 두 카드가 새로 마운트되고 사진이 함께 비었다(녹화에서 0.5초 이상).
- 버튼 넘김의 날아감·뒤 카드 올라옴·방향 표시: 2026-12-08 HJM 확장 설계 2 §4. 버튼 넘김이 손가락 넘김과 같은 200ms 가속 곡선을 정지 상태에서 써서 카드가 화면 안에 약 156ms만 머물렀고(앞 70ms는 폭의 3분의 1도 못 움직인다), 뒤 카드가 한 프레임에 0.94 → 1로 뛰어 "갑자기 사라진다"는 보고가 있었다. 곡선을 앞이 빠른 `standard`로 바꾸면 보이는 구간이 80ms쯤으로 더 줄어서 `exit`를 유지했다.
- SwipeDeck 추가: 2026-12-08 HJM 확장 설계 §1-2. 오늘갈게 `packages/app-core/src/swipe.ts`의 판정을 계약으로 옮겼다. 수치는 그곳에서 손으로 맞춘 값이고 날아가는 시간만 토큰으로 바꿨다(260ms는 토큰 밖).
- 행동 색에 `success`가 없는 이유: 버튼이 `IconButton`이고 IconButton에 success tone이 없다.
