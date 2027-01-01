# Sheet

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-16
- 근거: [Sheet 입력 화면과 가용 영역](../../sheet.md), [optional adapters](../../optional-adapters.md)(Native 제스처 확장), `src/component-recipes.ts`(`sheetRecipe`), `src/sheet.ts`(`sheetBehaviorDefaults`)
- 스토리북: `배포/컴포넌트/오버레이/시트`

## 언제 쓰나

현재 화면 위에 모달로 띄우는 보조 작업 패널에 쓴다. 설정 한 항목 편집,
짧은 입력 폼, 공유·사진 출처 선택처럼 끝나면 원래 화면으로 돌아오는 작업이다. 기본은 하단에서 올라온다.

제목은 화면에 그리지 않고 대화상자의 접근성 이름으로만 쓴다(2026-10-17). 키보드 높이, top inset, 본문 maxHeight 보정은 Sheet가 소유한다. 제품 wrapper에서 Modal·키보드 listener·강제 maxHeight를
다시 만들지 않는다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 짧은 확인·되돌리기 어려운 결정 | [AlertDialog](alert-dialog.md) |
| 화면 중앙의 집중 작업 | [Dialog](dialog.md) |
| Web 가장자리 서랍, 비모달 보조 패널 | [SidePanel](side-panel.md) |
| 트리거 옆에 붙는 작은 내용 | [Popover](popover.md) |
| 행동 목록 | [Menu](menu.md) |
| 폼 한 칸의 선택 | [Select](select.md)(Native는 자체 sheet를 연다) |
| 설정 화면에서 언어·화면 테마 같은 한 값 고르기 | [ChoiceRow](choice-row.md)(행과 선택 시트를 함께 소유) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Sheet` | 기본(모달) | `@hjmds/react`, `/overlays` | `@hjmds/react-native`, `/overlays` |
| `SheetScrollView` | 동반(Native 세로 스크롤·가상 목록 host, 미게시) | — | `@hjmds/react-native`, `/overlays` |
| `GestureSheet` | 확장(optional: 끌어서 snap·닫기) | — | `/sheet-gesture` |
| `GestureSheetProvider` | 동반(optional: GestureSheet host) | — | `/sheet-gesture` |
| `SheetPanel` | 확장(optional: 지도를 계속 조작하는 비모달 하단 패널, 미게시) | — | `/sheet-panel` |
| `GestureSheetInput` | 동반(GestureSheet 안 입력, 계약은 [Field](field.md)) | — | `/sheet-gesture` |

`/sheet-gesture`는 granular subpath로만 가져오며 optional peer `@gorhom/bottom-sheet` 5.2.14,
`react-native-reanimated` 4.x, `react-native-gesture-handler` 2.32.0이 필요하다. 없으면 기기 Metro 번들에서 죽는다.
기본 `Sheet`는 추가 peer가 없다.

## 최소 사용 예

```tsx
// Web
import { Button } from "@hjmds/react/actions";
import { TextField } from "@hjmds/react/forms";
import { Sheet } from "@hjmds/react/overlays";

<Sheet open={open} onOpenChange={(next) => setOpen(next)}
  returnFocusRef={openButtonRef}
  title={t("profile.edit.title")} closeLabel={t("common.close")}
  footer={<Button onClick={save} loading={saving}>{t("common.save")}</Button>}>
  <TextField label={t("profile.name")} value={name} onValueChange={setName} />
</Sheet>
```

Web의 외부 열기 버튼과 `returnFocusRef`에 같은 `useRef<HTMLButtonElement>(null)`을 연결한다.
버튼 클릭 시 초점을 주지 않는 macOS WebKit에서도 닫은 뒤 호출 위치로 돌아오기 위해서다.
`trigger` 슬롯을 쓰면 내부에서 연결한다([Dialog 초점 복귀](dialog.md#최소-사용-예)).

```tsx
// Native — 입력 폼은 keyboardAvoidance + scrollable
import { Button } from "@hjmds/react-native/actions";
import { TextField } from "@hjmds/react-native/inputs";
import { Sheet } from "@hjmds/react-native/overlays";

<Sheet open={open} onOpenChange={(next) => setOpen(next)}
  title={t("profile.edit.title")} closeLabel={t("common.close")}
  keyboardAvoidance scrollable busy={saving}
  footer={<Button onPress={save} loading={saving}>{t("common.save")}</Button>}>
  <TextField label={t("profile.name")} value={name} onValueChange={setName} />
</Sheet>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `initialFocus` | `single-input` · `first-input` · `none` | 하단: 자동 포커스 없음 / 측면: `single-input` | 1.33.0 정책 변경. 하단 시트는 이 prop·`initialFocusRef`·중첩 화면·`initialFocusTarget`으로 입력 자동 포커스를 켤 수 없다. Web은 모달 컨테이너로 초점을 옮겨 focus trap을 유지하고 Native는 키보드를 열지 않는다. 측면 시트는 기존 Dialog 계약을 따른다. 사용자가 직접 입력칸을 누르는 동작은 유지한다 |
| `placement` | `bottom` · `start` · `end` | `bottom` | 나오는 가장자리 |
| `size` | `auto` · `small`(40%, 1.37.0) · `medium`(60%) · `large`(85%) · `full`(100%) | `auto` | `auto`는 내용 높이. 비율은 화면 높이 기준(Web `dvh`), 두 플랫폼 모두 위 safe area(Native는 키보드도)를 뺀 남은 높이를 넘지 않는다. `maxHeightRatio` 0.9 상한은 `auto`에만 걸린다 |
| `minSize` | `small` · `medium` · `large` | — | 미게시. `size="auto"`인 하단 시트의 최소 높이(`sheetRecipe.minSizes`). 검색 결과처럼 열린 채 내용이 바뀌어 높이가 출렁이는 시트에만 준다 |
| `open` · `defaultOpen` | `boolean` | 비제어 `false` | Web은 제어하면 `onOpenChange` 필수, 비제어면 `trigger` 필수 |
| `onOpenChange` | `(open: boolean, detail: { reason, moved? }) => void` | — | reason: `trigger` · `close-action` · `escape` · `back` · `outside` · `swipe` · `programmatic`. Android 하드웨어 back은 Native에서만 `back` |
| `onDismissComplete` | `(detail: { reason, left? }) => void` | — | 표면이 실제로 사라진 뒤 한 번. 다음 modal·화면 이동은 여기서. Native `left: true`(미게시)는 다른 화면이 앞에 있다는 뜻이라 그때는 하지 않는다 |
| `dismissPolicy` | `{ dismissible?, dismissWhileBusy?, outsideDismiss?, escapeOrBackDismiss?, swipeDismiss? }` | `dismissible` true · `dismissWhileBusy` false · `outsideDismiss` true(모든 위치, 미게시 변경, 이전 하단 false) · `escapeOrBackDismiss` true · `swipeDismiss` true(미게시 변경, 이전 false) | 닫기 허용 범위. `resolveSheetDismissPolicy(placement, override)` |
| `keyboardAvoidance` (Native) | `boolean` | `true`(미게시 변경, 이전 `false`) | 모달이 키보드 높이만큼 비킨다. `scrollable`과 함께면 본문이 포커스된 입력칸 전체(라벨·도움말/오류 줄 포함, TextField·TextArea·SearchField·NumberField)를 `footer`와 키보드 위로 스크롤한다. 키보드가 떠 있는 채 다른 칸으로 옮긴 초점, 여러 줄 입력이 한 줄씩 늘어날 때도 따라간다(개발 소스·미게시, 2026-12-13). 내용이 바뀌기 직전에 보이고 있던 칸만 따라가며, 다른 곳으로 스크롤해 둔 본문은 끌어오지 않는다(개발 소스·미게시, 2026-12-23). 자리가 있으면 포커스 칸 다음 칸(포커스 칸 높이 하나만큼)까지 보이게 더 올린다. 포커스 칸 윗부분이 본문 위로 넘어가지 않고 내용 끝을 넘지 않는 만큼이다(개발 소스·미게시, 2026-12-20). 안쪽 `ScreenLayout`은 중복 처리하지 않는다. Web은 브라우저 기본 초점 스크롤을 쓴다 |
| `swipeDirection` | `"down"` | 하단은 항상 아래 방향, 옆은 생략 시 드래그 없음 | 미게시. 옆 읽기 패널도 아래로 내려 닫아야 할 때 설정한다. 같은 손잡이·거리/속도 기준·busy/닫기 정책·`swipe` 사유를 쓰며 `placement`의 크기/위치는 바꾸지 않는다. `showClose={false}`이면 손잡이가 유일한 화면 내 닫기 버튼이다 |
| `showClose` | `boolean` | 하단 `false` · 옆 `true`(미게시) | 머리의 × 표시. 하단 시트는 드래그로 닫는 것이 기본이라 끈다 |
| `busy` | `boolean` | `false` | 사용자 닫기를 막는다 |
| `title` · `closeLabel` | 문구 | 필수 | `title`은 화면에 보이지 않는다. Web은 `aria-labelledby`가 가리키는 시각 숨김 `h2`, Native는 대화상자 `accessibilityLabel`과 배치 밖 1pt 머리글이다(미게시). Native `title`이 element면 `accessibilityTitle`(string) 필수이며 element 자체는 그려지지 않는다. 문자열 `title`에 `accessibilityTitle`을 함께 주면 화면에는 `title`이 보이고(`titleVisibility="visible"`) 화면 읽기는 `accessibilityTitle`을 말한다. `closeLabel`은 손잡이·×·가림막 닫기의 이름 |
| `titleVisibility` | `hidden` · `visible` | `hidden` | 개발 소스·미게시(2026-12-07, Web·Native). `visible`이면 손잡이 아래에 `title`을 작은 시작 정렬 줄(`sheetRecipe.visibleTitle`: `body`·중간 굵기·보조 글자색, 아래 `spacing.xs`)로 그리고 그 줄이 머리글이 된다. 행만 보고는 무엇을 고르는지 알 수 없는 선택·행동 시트와, 같은 칸으로 추가와 고치기를 함께 받는 입력 시트(2026-12-13)에 쓴다. 행이나 칸이 스스로 설명되면 기본값으로 둔다. Web은 같은 자리의 `h2.hjm-sheet__title`이다 |
| `surface` | `canvas` · `elevated` | `canvas` | `elevated`는 시트를 `surface` 색으로 칠한다. 그 안의 `List appearance="filled"` 카드는 한 단계 위 `surfaceAlt`가 된다(개발 소스·미게시, Web은 `data-surface="elevated"`. Dialog·AlertDialog `elevated`도 같다). `canvas` 시트 안 카드는 `surface`다 |
| `renderSurface` | `() => ReactNode` | 없음 | Native 전용·미게시(2027-01-01 비행중). 불투명한 면·선·그림자 대신 제품이 준 재질(시스템 글라스 등)을 깐다. 위쪽 모서리는 시트가 자르고 글자 대비는 제품이 책임진다. 녹일 바탕색이 없어 하단 액션의 스크롤 흐림은 그리지 않는다 |
| `description` · `footer` | 노드(Native `description`은 `string`) | — | `footer`는 스크롤 밖 고정(Native의 낮은 자리는 아래 「고정·스크롤」). 저장 행동은 여기 |
| `detents`(Web) · `activeDetent` · `onDetentChange` | `readonly ("medium" \| "large" \| "full")[]` · `(detent) => void` | — | 사용자가 높이를 바꿀 단계. `detentLabels: { expand, collapse }` 필수 |
| `scrollable`(Native) | `boolean` | `false` | 본문이 최대 높이를 넘을 수 있으면 켠다. 끄면 넘친 부분이 잘린다. 본문이 자기 세로 스크롤(FlatList·`SheetScrollView`)을 가지면 끈다. 기본값을 켜지 않는 이유는 [Sheet 설계](../../sheet.md) |
| `safeAreaInsets`(Native) | `Partial<Insets>` | provider inset | — |
| `contentStyle`(Native) | 배치 key만 | — | `HjmCompositionStyleProp` 배치 전용 타입. 색·padding·높이 등 시각 key는 받지 않는다 |

### 디자인 프로필 상속

모서리의 recipe 역할은 유지하고 값은 가장 가까운 Provider의 `designProfile.tokens.radius`를
읽는다. Dialog/AlertDialog/Sheet/일반 Toast의 그림자는 `tokens.shadow.floating`을 읽으며
프로필 없는 소비자의 기본값은 유지한다. 상태·초안·선택·Modal teardown은 이 축의 소유가 아니다.
플랫폼 근사와 미검증 범위는 [프로필 계약](../../design-profile.md#오버레이선택-입력의-프로필-연결-보완)을 따른다.


## 배치

2026-10-20 선택의창 위치 안내 사용자 지적: 버튼은 홈 인디케이터·하단 제스처 안전 영역 **위쪽**에 둔다. Native 앱은 `SafeAreaProvider` 아래에서 읽은 `useSafeAreaInsets()`를 `HjmNativeProvider safeAreaInsets`에 전달해야 한다. Provider 기본값은 실제 기기 inset의 자동 조회가 아니므로 누락 시 0이 된다. 시트는 이 값을 사용해 하단 여백을 확보하고 footer의 BottomCTA와 중복 적용하지 않는다. 시트 높이 축소로 안전 여백을 없애지 않는다.

개발 소스·미게시: `size="small"`은 가용 높이의 40%로, `medium`(60%) 높이의 2/3이다. 짧은 안내에 내용 높이만 쓰면 지나치게 작고 medium은 빈 공간이 큰 경우 선택한다. Web·Native 공통 recipe가 크기를 소유한다.

### 크기 고르기 (2026-10-27)

2026-10-27 포트폴리오 전 앱 하단 시트 조사에서 고정 크기 16곳 중 6곳의 높이가 내용보다 과했다.
연도 선택기 하나뿐인 필터가 85%로 열렸고, 문단 하나짜리 안내가 60%였다. 사유 6개짜리 신고·몇 줄짜리 알림 설정·몇 개 안 되는 기록 목록도 85%로 열렸다.
그래서 크기는 아래 순서로 고른다.

- **기본은 `auto`다.** 내용이 정해진 보조 작업은 내용 높이로 연다. 신고, 행 몇 개짜리 설정, 확인, 조건 몇 개짜리 필터, 길이가 바뀌는 선택 목록이 여기에 든다. 길어지면 90%에서 멈추고 Web 본문은 스크롤한다. **Native는 `scrollable`을 켜야 스크롤하고, 끄면 넘친 만큼 잘린다.** 가로 화면·작은 화면·긴 번역에서 넘칠 수 있는 본문은 켠다.
- **고정 크기(`medium`·`large`·`full`)는 본문이 남은 높이를 채워야 할 때만 쓴다.** 자기 스크롤과 상태 영역을 가진 검색·목록 화면(SearchScreen 등), 그리기처럼 화면을 쓰는 작업이 여기에 든다. 고르는 조건에 따라 구획이 나타나고 사라져 편집 중 높이가 흔들리는 폼도 고정 크기를 쓴다.
- **짧은 안내 문단에는 `medium` 대신 `small`(또는 `auto`)을 쓴다.**
- **화면 틀을 시트에 넣고 고정 크기로 채우지 않는다.** 시트 안 신고는 `ModerationScreen` 대신 [ModerationForm](moderation-screen.md)을 쓰고 `auto`로 연다. 화면 틀은 높이를 채워야 해서 시트를 large로 키우게 된다.
- **제품의 공통 시트 wrapper는 모든 사용처에 같은 고정 크기를 강제하지 않는다.** 기본은 `auto`로 두고, 위 고정 크기 조건에 맞는 사용처만 크기를 넘긴다.

Native 스크롤 본문은 viewport 높이만큼 content를 채운다(미게시). 고정 크기 시트의 빈/오류/로딩 상태는 `CompositionLayout layoutStyle={{ flex: 1 }}`로 연결해 손잡이·머리·footer를 제외한 본문 중앙에 둔다. 목록이 길면 같은 본문에서 스크롤한다.

선택형 Native `GestureSheetInput`의 실제 keyboard-tracking host에도 제품 `tokens.fontFamily.ui`가 이어진다. optional library·폰트 설치와 실제 기기 검증은 제품이 맡는다.

선택형 GestureSheetInput은 Provider typography와 field recipe radius 역할을 읽고 textScale을 한 번 적용한다. optional keyboard-tracking host는 그대로다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 하단 시트 높이: `auto` 내용 높이(최대 화면 높이 × `maxHeightRatio` 0.9), `medium` 60%, `large` 85%, `full` 위 safe area 안 전체 높이(0.9 상한 없음). Web 하단 시트 최대 폭 640. 위 두 모서리만 `radius.xl` 24, 테두리는 어두운 테마에서만(`content.darkBorderWidth`). 옆 시트(`start`·`end`): Web 폭 `min(28rem, 100%)`·높이 화면 − 32, Native 폭 88%(최대 420)·화면 높이 | `sheetRecipe.sizes`·`content`·`web`, `.hjm-sheet`, Native `Sheet` |
| 간격 | 두 플랫폼 같은 값: 좌우 `content.paddingHorizontal`(`spacing.lg` 20), 위·아래 `content.paddingTop/Bottom`(`spacing.sm` 12, 하단 시트는 아래 safe area를 더함), 머리·본문·footer 사이 `body.gap`(`spacing.md` 16), footer 위 `footer.paddingTop`(`spacing.sm` 12), 제목–닫기 `header.gap`(`spacing.sm` 12), footer 버튼 사이 `footer.gap`(`spacing.xs` 8) | `.hjm-sheet__*`, `sheetRecipe.content`·`body`·`footer` |
| 순서·정렬 | 손잡이(하단) → 머리(설명 + 닫기, 둘 다 없으면 그리지 않음) → 본문 → `footer`. 보이는 제목 줄은 없다(미게시). `titleVisibility="visible"`이면 손잡이와 머리 사이에 작은 시작 정렬 제목이 온다(개발 소스·미게시, 2026-12-07, Web·Native). 머리 최소 높이 44(`control.minTouchTarget`), ×는 설명이 없어도 끝 쪽 같은 자리다. 기본 하단 시트는 머리가 없어 본문이 손잡이 영역(`handle.areaHeight`) 아래 `handle.contentGap`에서 시작한다. footer 버튼은 `large`이고, 시트 폭이 `footer.fillBelow` 480보다 좁으면 두 플랫폼 모두 하나는 꽉 찬 폭, 둘은 같은 폭의 두 칸 [보조][주], 셋 이상은 세로로 쌓는다. 480 이상인 하단 시트는 Web이 내용 폭으로 끝 정렬하고 Native가 꽉 찬 폭으로 세로로 쌓는다. 옆 시트는 두 플랫폼 모두 항상 좁은 배치다. Sheet는 넘긴 순서를 바꾸지 않으므로 **두 플랫폼 모두 보조를 먼저, 주 행동을 마지막에 넘긴다.** `Stack`으로 감싸지 않고 Button을 바로 넘겨야 이 배치가 적용된다. 순서를 직접 정하고 싶지 않으면 [BottomCTA](bottom-cta.md)의 `primaryAction`·`secondaryAction`을 쓴다. 하단 시트는 항상 위 가운데 36×4 손잡이(터치 최소 폭·높이44)를 둔다. `detents`가 있으면 높이 전환 버튼, 없고 ×가 없으면 `closeLabel` 이름의 닫기 버튼이다. `showClose: true`로 ×를 표시하면 손잡이는 장식으로 남겨 같은 닫기 버튼이 중복되지 않는다(미게시). 손잡이·머리 영역을 아래로 끌어 `sheetDragRecipe.dismissDistanceRatio`(시트 높이의 25%) 또는 `dismissVelocity` 0.5px/ms를 넘기면 `swipe`로 닫고, 아니면 제자리로 돌아간다(미게시, Web·Native 동일). 본문도 같은 끌기로 닫는다(2026-10-27 사용자 결정, 미게시). 스크롤 본문은 이미 맨 위일 때 시작한 아래 끌기만 시트가 가져가고, 스크롤된 상태에서는 같은 동작이 먼저 내용을 위로 되돌린다. 스크롤하지 않는 본문 안에 들어간 목록 스크롤(시트 안 `SearchScreen embedded`)도 같은 규칙을 따른다. Native는 그 목록이 시트의 끌기 연결을 넘겨받아 목록 위치로 판단한다(2026-10-30 Spint 도시 시트에서 스크롤된 목록을 되돌리면 시트도 함께 내려가던 결함, 미게시). iOS는 UIScrollView가 JS 응답자 아래서도 스스로 끌기를 가져가므로 본문 맨 위의 당김(overscroll)으로 시트를 움직이고 UIKit 탄성 거리로 환산한 같은 임계값을 쓴다. Web 본문 끌기는 터치만 받고 마우스는 글자 선택을 위해 손잡이를 쓴다. 입력칸에서 시작한 끌기와 가로 끌기는 본문 안의 행동으로 남긴다 | `sheetRecipe.header`·`handle`, `.hjm-sheet__footer`, `.hjm-sheet__handle` |
| 고정·스크롤 | 본문만 스크롤, 머리·`footer` 고정(Native는 `scrollable`일 때 ScrollView). Native에서 키보드가 올라와 있고 본문에 조작 하나의 높이(`control.minTouchTarget` 44)도 남지 않으면 그동안만 `footer`가 본문 끝으로 들어가 함께 스크롤한다(개발 소스·미게시, 2026-12-24). 키보드가 없으면 시트가 낮아도 고정이다. `footer`가 `Button`·`BottomCTA`·`Text`와 이것들을 담은 `Stack`·Fragment로만 되어 있을 때다. 자리를 옮기면 새로 마운트되므로 입력칸이나 제품 컴포넌트가 든 `footer`는 고정된 채 둔다. 버튼의 `leading`·`trailing`이나 글 안에 넣은 아이콘·컴포넌트도 여기에 든다. 스크롤 영역은 시트 좌우 여백(`sheetRecipe.content.paddingHorizontal` 20) 끝까지 넓고 여백은 스크롤 내용 안쪽에 둔다(Web `.hjm-sheet__body` padding, Native ScrollView `marginHorizontal: -20` + 내용 `paddingHorizontal: 20`). 그래서 본문 ListRow의 8 표면이 잘리지 않고 내용 위치는 그대로다. Native 스크롤 영역은 위아래로도 입력칸 포커스 후광 폭(`fieldRecipe.focusHalo.width` 3)만큼 바깥 간격 안으로 넓고 같은 만큼을 내용 안쪽에 둔다(`marginVertical: -3` + 내용 `paddingVertical: 3`). 그래서 본문 맨 위·맨 아래 입력칸, 특히 키보드가 떠 본문이 끝까지 스크롤된 마지막 칸의 후광이 잘리지 않고 배치는 그대로다(개발 소스·미게시, 2026-12-17). 고정 높이(`medium`·`large`·`full`, 옆 시트)에서는 본문이 머리·footer를 뺀 남은 높이를 차지하고 `footer`는 시트 아래에 붙는다. 그래서 본문의 `flex: 1` 자식(SearchScreen, 목록 화면)이 그 높이를 채운다(Web `.hjm-sheet__body` `flex: 1 1 auto`, Native 본문 `flexGrow: 1`·`minHeight: 0`, 1.13.1 변경). `auto`는 내용 높이 그대로다. 저장·확인은 `footer`에. 아래 안전 영역은 시트가 자기 여백에 더한다(`spacing.sm` 12 + 아래 inset, Web은 `env(safe-area-inset-bottom)`). `footer`가 없는 하단 시트의 스크롤 본문은 이 여백을 스크롤 내용의 끝에 둔다. 그래서 줄은 화면 아래 끝까지 이어지고, 끝까지 내리면 마지막 줄이 안전 영역 위에 멈춘다(Native는 `scrollable`일 때, 개발 소스·미게시, 2026-12-23). `footer`가 있거나 옆 시트이거나 제품이 본문에 직접 넣은 목록은 해당하지 않는다. 위 inset은 시트가 올라갈 높이를 줄인다. 제품이 inset을 다시 더하지 않는다 | `.hjm-sheet__body`, `sheetRecipe.safeArea`, Native `Sheet` |
| 좁은 폭·큰 글자 | 폭 < 640이면 하단 시트가 화면 폭을 채운다. footer는 `sheetRecipe.footer.narrow`를 따른다. 내용이 길어지면 `auto`는 최대 90%에서 멈추고 본문이 스크롤된다(Native는 `scrollable`일 때. `full`은 위 safe area까지) | `.hjm-sheet[data-placement="bottom"]`, `maxHeightRatio` |

```text
폭 < 640(모바일)                        Web 넓은 폭: 가운데, 최대 640
┌──────────────────────────────┐       ┌────────────────────────────────────┐
│ (뒤 화면 + scrim, 누르면 닫힘) │       │   (scrim, 누르면 닫힘)             │
│ ╭──────────────────────────╮ │       │      ╭────────────────────╮        │
│ │          ▬▬ 손잡이        │ │       │      │      ▬▬ 손잡이      │        │
│ │ (설명)  (showClose일 때 ×)│ │ ← 고정 │      │ 본문(스크롤)        │        │
│ │──────────────────────────│ │       │      │      [취소] [저장] │        │
│ │ 본문 ↕ 스크롤             │ │       └──────┴────────────────────┴────────┘
│ │──────────────────────────│ │
│ │ [   취소   ][   저장   ] │ │ ← footer 고정, 같은 폭
│ │ ░ 안전 영역(inset 더함) ░ │ │
└─┴──────────────────────────┴─┘
```

### 행동·선택 시트 구성 (2026-12-07, 개발 소스·미게시)

사진 바꾸기·더보기·화면 모드처럼 몇 개 중 하나를 누르는 시트는 iOS 행동 시트·GitHub Mobile 구성을 따른다.

- 손잡이 → (필요할 때만) `titleVisibility="visible"` 작은 제목 → 선택지를 담은 `List appearance="filled"` 카드 하나. 본문에 제품이 `Text variant="title"` 같은 가운데 큰 제목을 그리지 않는다.
- 각 행은 `ListRow`다. `leadingIcon`(`presentation: "glyph"`, `glyph.sm` 20, 위험 행은 위험 색을 HJM이 칠한다)에 Lucide 아이콘, 제목 한 줄, 필요하면 끝에 값이나 체크를 둔다. 행 사이 구분선은 List 기본(`indented`)이 글자 시작점까지 들여 긋는다.
- 삭제·신고처럼 되돌리기 어려운 행동은 `tone="danger"` 행을 **맨 아래 별도 `List`** 에 둔다. 빨간 글자만으로 구분하지 않는다. 아이콘 색도 위험 색으로 맞춘다.
- 시트 높이는 `size="auto"`로 내용에 맞춘다. 아래 여백은 시트가 safe area + `spacing.sm`으로 더한다. 제품이 빈 공간이나 하단 여백을 따로 넣지 않는다.
- 선택 시트(언어·화면 모드)는 [ChoiceRow](choice-row.md)가 같은 구성을 소유한다. 선택된 행 끝에 체크가 붙는다.

```tsx
<Sheet open={open} onOpenChange={setOpen} title={t("photo.title")} closeLabel={t("common.close")} surface="elevated">
  <Stack gap="sm">
    <List label={t("photo.title")} appearance="filled">
      <ListRow leadingIcon={{ presentation: "glyph", render: (glyph) => <ImagePlus {...glyph} /> }} title={t("photo.pick")} onPress={pick} />
    </List>
    <List label={t("photo.remove")} appearance="filled">
      <ListRow leadingIcon={{ presentation: "glyph", render: (glyph) => <Trash {...glyph} /> }} title={t("photo.remove")} tone="danger" onPress={remove} />
    </List>
  </Stack>
</Sheet>
```

## 꼭 지킬 것

- 화면이 초점을 잃으면(다른 경로로 이동, 탭 전환) 그 화면이 연 시트는 닫는다. 열린 상태를 화면 상태로 들고 있으면 이동한 화면 위에 시트가 남는다(2026-12-07 Utilverse 내 정보의 화면 모드·언어 시트). 닫기는 제품 라우터의 초점 이벤트(Expo Router `useFocusEffect`의 정리 함수 등)에서 `open`을 false로 내린다. Sheet는 라우터를 모르므로 이 판단을 소유하지 않는다. 시트를 내부에 가진 컴포넌트([ChoiceRow](choice-row.md))는 `open`·`onOpenChange`로 열림을 화면에 넘긴 뒤 같은 방법으로 닫는다.
- 하단 시트는 드래그로 내려 닫을 수 있어야 한다(필수). 시트 밖(가림막)을 누르거나 클릭해도 닫힌다(모든 위치, 미게시). ×는 하단 시트에서 기본으로 끈다. 드래그를 쓸 수 없는 사용자를 위해 손잡이 닫기 버튼, 가림막 닫기(Native는 `closeLabel` 이름의 버튼), Escape·Android back, VoiceOver 닫기 제스처는 유지한다. Web은 누름이 가림막에서 시작할 때만 닫아 시트 안에서 시작한 드래그 선택은 닫지 않는다. `outsideDismiss: false`·`swipeDismiss: false`는 결제 확인처럼 실수로 닫히면 안 되는 흐름에만 쓰고 이유를 제품 코드에 남긴다.
- 저장하지 않은 입력을 버릴지 묻는 흐름은 제어형 `onOpenChange`에서 처리한다. 가림막(`outside`)·드래그(`swipe`)·Escape·back·손잡이 모두 같은 경로로 들어오므로 확인을 건너뛰지 않는다. 저장 중 `busy`는 모든 사용자 닫기를 막는다. 닫기를 거절하면(`open`을 그대로 두면) 끌던 시트는 제자리로 돌아온다(2026-12-07).
- 열린 시트 위에서 묻는 `AlertDialog`는 Native에서 시트의 `children` 안에 둔다. iOS의 RN `Modal`은 React 트리에서 가장 가까운 조상 view controller가 띄우므로, 시트 옆(형제)에 둔 대화상자는 이미 시트를 띄우고 있는 화면 controller에 다시 표시를 요청하고 UIKit이 오류 없이 거절한다(2026-12-07 Utilverse: 나가기 확인이 보이지 않고 시트만 남음). 시트 안에 두면 시트의 controller가 띄우고, 시트 내용과 함께 사라진다.

- 입력 폼 Native Sheet는 `keyboardAvoidance`와 `scrollable`을 함께 켜고, 제품의 키보드 listener·maxHeight·
  중첩 ScrollView를 지운다. 본문이 FlatList 등 가상화 목록이면 `scrollable={false}`로 둔다.
- 저장 버튼은 `footer`에 둔다. 저장 중에는 `busy`로 닫기를 막는다.
- `scrollable` 본문은 저장을 눌러 새로 생긴 오류 가운데 맨 위 것이 가려져 있으면 그 문구까지 스크롤한다(Native, 개발 소스·미게시). 키보드가 뜬 채 저장하면 고르지 않은 칸과 이유가 버튼 아래에 가려 아무 일도 없는 것처럼 보였다(2026-12-30 Utilverse QA). 다른 칸으로 옮겨 쓰는 중에 앞 칸의 오류가 생기면 움직이지 않는다. 제품은 칸의 `error`만 주고 따로 스크롤하지 않는다.
- 키보드가 시트에 붙어 있는 동안 본문을 아래로 끌면 시트가 아니라 키보드가 내려간다. 키보드가 내려간 뒤의 다음 끌기가 지금처럼 시트를 닫는다. 손잡이·머리 줄을 끌면 키보드가 있어도 시트가 움직인다(시트의 손잡이). 사용자는 키보드를 내리려고 끌었는데 시트가 닫히기 시작했다(2026-12-16 Utilverse QA). 제품이 본문에 따로 키보드 닫기 제스처를 붙이지 않는다(개발 소스·미게시).
- 입력 시트에는 키보드를 닫는 길이 있어야 한다. iOS 숫자 패드는 return 키가 없어 숫자를 친 뒤 키보드를 내릴 수 없었다(2026-12-16 Utilverse QA). 앱 루트 Provider에 `keyboardDoneLabel`을 주면 HJM 숫자 입력 위에 완료 키가 붙는다([DesignSystemProvider](design-system-provider.md)). 제품이 시트 안에 따로 "완료" 버튼이나 키보드 listener를 만들지 않는다.
- 닫힌 뒤 다른 modal을 열거나 화면 이동은 `onDismissComplete`에서 한다. 두 modal을 동시에 띄우지 않는다.
- Native 앱은 루트에 [OverlayScopeProvider](overlay-scope-provider.md)를 둔다. 없으면 시트를 연 채 화면이 바뀔 때 시트가 새 화면 위에 남는다. 쓰던 입력이 있는 시트는 `programmatic` 닫기를 거절할 수 있고, 돌아오면 다시 보인다. `moved: true`가 함께 오면 대상이 바뀐 것이므로 거절하지 않는다.
- 문구(`title`, `closeLabel`, 본문)는 i18n 키로 넣는다. 보이지 않는 `title`도 스크린 리더가 읽으므로 번역한다. `as unknown as string` 캐스트나
  `.hjm-sheet__header` CSS 덮어쓰기를 하지 않는다.
- Native `contentStyle`은 배치 key만 쓴다. 높이는 `size`로 정한다(`contentStyle={{ height }}` 금지, 배치 밖 key는 지원하지 않음).
- Web Sheet는 `layoutStyle`을 받지 않는다(Web `layoutStyle` 제외 15개 중 하나). 표면 위치·크기는 `placement`·`size`가 정한다.

## 플랫폼 차이


| 항목 | Web | Native |
| --- | --- | --- |
| uncontrolled 트리거 | `trigger`(uncontrolled면 필수) | 없음 |
| 사용자 높이 조절 | `detents`·`activeDetent`·`onDetentChange`·`detentLabels` | 없음(GestureSheet `snapPoints`) |
| 키보드·스크롤 | CSS scroll body | `keyboardAvoidance`, `scrollable` |
| 고정 높이 본문 채우기 | 항상 `flex: 1 1 auto` | `size`가 `auto`가 아니거나 옆 시트일 때 `flexGrow: 1`(1.13.1부터). `scrollable`이면 ScrollView 자체만 늘고 그 안 내용은 내용 높이다 |
| 초점 | `initialFocusRef`, `returnFocusRef`, focus trap | `returnFocusRef` |
| 겹침 순서 | `modalPriority`, `portalContainer` | RN `Modal` props(`testID` 등) |
| 창 대신 영역 안에 표시 | 없음 | `OverlayRegion`(`/overlay-region`, 미게시) 아래에서 열면 그 영역 안에 그려지고 높이는 영역 기준이다. [담긴 표시](../../overlay-stack.md#담긴-표시--overlayregion-2026-12-08-native-개발-소스미게시) |
| `title` 타입(보이지 않음) | `ReactNode`(시각 숨김 `h2` 안) | `string` 또는 element + `accessibilityTitle`(element는 그리지 않음) |
| 보이는 작은 제목·올린 카드 | `titleVisibility="visible"`(`h2.hjm-sheet__title`), `surface="elevated"`(`data-surface`) 안 filled List `surfaceAlt` | `titleVisibility="visible"`, `surface="elevated"` 안 filled List `surfaceAlt` |

### GestureSheet(Native optional)

- controlled `open`/`onOpenChange(open)`만 있다. `title`·`closeLabel`·`children` 필수, `snapPoints` 기본 `["50%", "90%"]`,
  `initialIndex` 기본 `0`, backdrop을 누르면 닫히고 `busy`면 끌어 닫기·backdrop 닫기를 막는다. `title`은 보이지 않는 머리글·접근성 이름이다(미게시). 닫기 버튼이 본문 끝에 자동으로 들어간다.
- 화면을 `GestureHandlerRootView` 안의 `GestureSheetProvider`로 감싼다. 입력은 `GestureSheetInput`을 쓴다.
- RN `Modal` 안에 GestureSheet를 두면 Android back이 `onRequestClose`로만 간다. 그 host는
  `dismissTopGestureSheet()`를 먼저 부르고 `false`일 때만 자기 자신을 닫는다.
- 동적 높이·footer·dismissPolicy·reason은 없다. 이것들이 필요하면 기본 Sheet를 쓴다.

## 함정

- `size="full"`(Web `detents`의 `full` 포함)은 위 안전 영역을 뺀 전체 높이를 사용한다. 0.9 상한은 `auto`에만 적용된다(1.13.0 변경).
- 1.13.0 이하 Native 고정 높이 Sheet는 본문이 내용 높이라서 `flex: 1` 자식이 0pt가 됐다. 시트 안 SearchScreen이 검색 입력만 그리고
  필터 줄·목록이 사라졌다. 제품은 창 높이 `flexBasis`로 우회했다.
  1.13.1부터는 그 우회 없이 채워진다. 1.13.0 이하에서도 footer는 본문 바로 아래에 있었고, 1.13.1부터 고정 높이 시트에서는 시트 아래에 붙는다.
- `scrollable` 본문 안에서는 자식이 `flex: 1`로 높이를 채울 수 없다(ScrollView 내용은 내용 높이다). 자기 스크롤을 가진 화면(SearchScreen 등)은
  `scrollable` 없이 넣는다.

## 근거

- 하단 시트의 아래 테두리 없음(개발 소스, 미게시): 2026-10-23 Utilverse 달력 화면에서 화면 끝의 가로선이 잘린 테두리처럼 보인다는 사용자 지적. 하단은 화면에 이어지는 면이므로 Web·Native 모두 아래 선을 그리지 않고, 위·좌우 테두리와 아래 safe area는 유지한다. `start`·`end` 옆 시트의 닫힌 테두리는 유지한다.
- 행동·선택 시트 구성과 `titleVisibility`(개발 소스, 미게시): 2026-12-07 Utilverse 프로필 사진 시트에 대한 사용자 지적("하단 시트 좀 어색한데 하단 시트들도 개편해줘"). 가운데 18pt 제목 아래 아이콘 없는 왼쪽 정렬 행이 표면·구분선 없이 떠 있었고, 위험 행은 빨간 글자뿐이었다. 2026-10-17 결정의 기본값(제목 숨김)은 유지하고, 무엇을 고르는지 행만으로 알 수 없는 시트에만 작은 시작 정렬 제목을 켠다. 제품이 본문에 직접 그리던 가운데 제목은 이 prop으로 옮긴다. Web도 같은 축(`h2.hjm-sheet__title`, `data-surface`)을 갖췄다(같은 날).
- 입력 시트의 보이는 제목(2026-12-13): Utilverse 미니앱의 추가·고치기 시트가 손잡이 바로 아래 첫 입력칸으로 시작해, 같은 칸을 쓰는 두 시트가 무엇을 하는 화면인지 화면에서 구분되지 않았다(세 시뮬 QA, 화면 읽기 이름으로만 구분). 2026-10-17 기본값(제목 숨김)은 유지하고, 추가와 고치기가 같은 칸을 쓰는 입력 시트는 `titleVisibility="visible"`로 같은 작은 시작 정렬 제목을 켠다. 제목은 고정 영역이라 본문이 스크롤돼도 남는다. 사용자가 결정을 추천안에 맡겼다(같은 날).
- 시트에 보이는 제목 없음: 2026-10-17 사용자 결정 — 시트 위쪽 제목 줄(예: SearchScreen 필터 시트의 "필터")을 모든 시트에서 없앤다. `title`은 대화상자 접근성 이름으로 남는다. Native Select·Combobox 선택 시트와 GestureSheet도 같다. 같은 작업에서 머리가 손잡이 영역(`.hjm-sheet__drag`, 2026-10-16) 안으로 들어가 `.hjm-sheet > .hjm-sheet__header` 선택자가 맞지 않아 Dialog 위 여백 20이 섞이던 Web 결함을 고쳤다.
- 가림막 누르면 닫힘: 2026-10-17 사용자 결정 — 하단 시트도 시트 밖을 누르면 닫힌다(2026-10-16의 드래그 전용 기본을 대체). 닫기 경로는 손잡이·드래그와 같은 `requestClose`라 `busy`·`dismissPolicy`·제어형 owner의 확인을 그대로 따른다.
- 스크롤 영역을 시트 여백 끝까지: 2026-10-17 1.27.2 채택 점검. utilverse 테마·언어 시트(Native `scrollable`)에서 여백 20이 ScrollView 바깥에 있어 ListRow 선택 표면의 양옆이 잘렸다(3x 측정: 선택 테두리 옆 선 없음, 위 선 21–381pt). Web은 본문 스크롤 상자가 이미 여백을 안쪽에 두어 잘림 0(402·1280, LTR·RTL)이었고 Native를 같은 구조로 맞췄다(수정 후 옆 선 13pt·끝 13pt).
- Sheet가 제목 정렬·키보드·top inset·maxHeight 보정 소유: 2026-09-23 소비 감사에서 제품마다 Sheet를 직접 조립하며 이 값을 따로 보정하고 있었다.
- Native `keyboardAvoidance` 기본 true: 2026-10-16 키보드 전수 조사 — 입력 시트가 옵션을 빠뜨려 키보드에 가려졌다.
- 시트의 면이 키보드 뒤로 이어짐(Native, 개발 소스·미게시): 2026-12-23 iOS 캡처. 시트가 키보드 윗변에서 끝나 둥근 모서리 바깥으로 어두운 배경이 비쳤다. 면만 화면 아래 끝까지 이어지고 시트 높이·footer 위치·끌어 닫기 거리는 그대로다. 제품에서 따로 메우지 않는다.
- 이어지는 면의 자리와 옆 테두리(Native, 개발 소스·미게시): 2026-12-23 어두운 테마 캡처. 면을 `top: "100%"`로 두면 React Native가 안쪽 여백을 뺀 높이로 계산해 시트 아래쪽 테두리 24pt를 덮었다. 시트 아래 끝에 맞추고 같은 좌우 테두리를 준다.
- 닫힘이 정해지면 키보드도 함께 내려감(Native, 개발 소스·미게시): 2026-12-23 iOS 캡처. 시트가 내려간 뒤 키보드만 0.3~0.5초 남았다. 끌기·배경·뒤로 가기·제품의 `open={false}` 모두 같고, 닫기가 거절되면 유지한다. 끌기는 닫힐 거리(시트 높이의 `sheetDragRecipe.dismissDistanceRatio` 0.25)까지 끌지 않았으면 유지하고, 닿으면 손을 떼기 전에 끄는 중에 내려간다. 손을 뗄 때까지 기다리니 시트가 키보드 뒤로 사라지는 동안 키보드만 남았다. 그 뒤 되돌려 놓거나 제품이 닫기를 거절해도 시트만 남고 키보드는 다시 올리지 않는다. 이어서 뜬 확인 대화상자 밑에서 키보드가 다시 나올 수 있기 때문이다. 입력한 내용은 그대로다. 시트 밖 입력의 키보드는 건드리지 않는다. 닫히는 시트는 키보드 높이를 붙잡아 두고 그만큼 더 내려가 튀지 않는다.
- 키보드와 함께 움직임(Native, 개발 소스·미게시): 2026-12-23 iOS 캡처. 시트가 한 프레임에 최종 자리로 뛰고 키보드가 뒤따라 올라왔다. 이제 시트와 `footer`가 키보드 이벤트의 시간과 곡선으로 함께 움직이고, 포커스한 칸도 시작할 때부터 따라간다. 시작 시점은 [ScreenLayout](screen-layout.md)의 footer와 같다. 움직이는 동안 배치는 키보드가 없을 때의 크기를 유지하고 멈춘 뒤 한 번만 줄인다. Android는 키보드가 다 올라온 뒤 알리므로 짧게 뒤따라간다. 동작 줄이기에서는 바로 자리를 잡는다. 시트 본문에 놓인 `ScreenLayout`의 footer도 같이 움직인다. 하단 입력줄·버튼은 시트나 그 `ScreenLayout`의 `footer`에 둔다. 본문 안에 직접 두면 시트가 멈춘 뒤에야 제자리로 올라온다. 제품이 키보드 listener나 `LayoutAnimation`을 더하지 않는다.
- 낮은 자리에서 footer가 본문과 함께 스크롤(Native, 개발 소스·미게시): 2026-12-24. 가로로 든 iPhone에서 키보드가 오르면 시트에 170pt쯤 남는데 머리와 `footer`가 다 차지해, 보이는 제목에 버튼 하나인 시트도 쓰던 칸이 가려지고 세로로 쌓인 셋째 버튼은 시트 밖으로 밀렸다. Dialog와 달리 칸이 온전히 보이는 동안은 버튼을 고정해 둔다.
- 스크롤 본문이 화면 아래 끝까지 이어짐(개발 소스·미게시): 2026-12-23 iOS 캡처. 긴 목록 시트에서 마지막으로 보이는 줄이 글자 중간에서 잘리고 그 아래 약 42pt가 빈 띠로 남았다. 아래 여백이 스크롤 영역 밖에 있었다. 옆 시트는 아래 모서리가 둥글어 여백을 그대로 둔다. Native는 시트를 위로 당길 때도 줄이 이어지고, Web은 같은 색 면이 이어진다.
- 붙은 키보드가 있을 때 본문 아래 끌기는 키보드를 내림(개발 소스, 미게시): 2026-12-16 Utilverse 더치페이 시트 기기 QA. 숫자 패드를 내리려고 본문을 아래로 끌자 시트가 닫히기 시작했다. iOS 본문의 당겨 닫기 문(맨 위에서 시작한 끌기의 overscroll을 시트가 따라감)과 Android·스크롤 없는 본문의 끌기 responder가 키보드 유무를 보지 않았다. 본문의 `keyboardDismissMode`(iOS `interactive`)는 손가락이 키보드 위까지 내려가야 키보드를 끌어서 본문 위쪽의 끌기에는 닿지 않았다. 터치 시작 때 키보드가 붙어 있으면 그 터치는 시트를 끌지 않고 `Keyboard.dismiss`만 부른다. 손잡이는 시트를 끄는 명시적 손잡이라 그대로 둔다.
- 위로 민 본문 끌기도 키보드를 내림 → overlay 층 경계에서 스크롤 responder 협상 중단(개발 소스, 미게시): 같은 날 맛집 기록장 시트 QA. 시트 본문을 위로 밀어 아래 메모 칸을 보려 하자 키보드가 내려갔다. 시트 자신의 끌기 경로는 아래 방향만 본다. 시트가 React 자식으로 놓인 화면 본문 ScrollView가 본문의 첫 스크롤에서 responder를 가져갔고, 자기 스크롤을 못 본 채 놓이면서 포커스 칸을 blur했다(RN ScrollView `keyboardShouldPersistTaps="handled"`의 탭 해제 경로). `OverlayPresenter`가 층 루트에서 `onScrollShouldSetResponder` 전파를 멈춘다.
- 아래로 더 있는 스크롤 본문의 footer 위 선(개발 소스, 미게시): 2026-12-17 Utilverse 초안 미리보기의 "레시피 적기" 시트(높이 약 375pt). 본문이 "재료" 라벨 아래에서 잘리고 저장 버튼까지 빈 면이라 QA가 입력칸이 버튼 뒤에 가려졌다고 읽었다. 본문은 스크롤됐다(같은 날 기기 확인). `scrollable` 본문의 내용이 viewport 아래로 더 있으면 고정 `footer` 위에 ScreenLayout footer와 같은 1pt `colors.border` 선을 시트 폭으로 긋고, 끝까지 내리면 지운다. 선 자리는 늘 1pt로 두어 나타나고 사라질 때 배치가 움직이지 않는다.
- 스크롤 영역 위아래에 포커스 후광 자리(개발 소스, 미게시): 2026-12-17 Utilverse 룸메 정산 "쓴 돈 적기"·기분 일기 시트 QA. 키보드를 띄우면 마지막 입력칸이 본문 아래 가장자리에 딱 붙어 후광 아래쪽이 잘렸다. 본문은 이미 키보드 위 높이로 줄고 포커스 칸 전체를 보이도록 스크롤했지만, 마지막 칸이면 스크롤이 내용 끝에서 멈춰 보이기 여백(16)을 둘 수 없었고 스크롤 영역의 위아래 끝이 내용 끝과 같아 레이아웃 밖에 그리는 후광이 잘렸다. 위쪽에서 반쯤 잘린 라벨·선택지는 스크롤 위치이며 손가락으로 내리면 보인다(같은 날 기기 확인). 좌우 ListRow 여백과 같은 방식으로 스크롤 영역을 후광 폭만큼 넓히고 내용 안쪽에 같은 여백을 둔다.
- 포커스 칸 다음 칸까지 보이기(개발 소스, 미게시): 2026-12-20 Utilverse QA 35~37회차. 키보드·숫자 패드가 뜬 시트에서 포커스 칸만 본문 아래 끝(여백 16)에 맞춰 올리니 다음 칸은 라벨만 보이고 조작부는 본문 끝에서 잘렸다. 사용자가 보이는 라벨 아래를 누르면 그 자리는 footer라 저장하기가 눌렸다(돈 받음 토글, 과목 칩 줄, 낼 날 날짜 칸). 시트 본문(focus host)은 포커스 칸 높이 하나만큼 더 올려 다음 칸을 보인다. 포커스 칸 위쪽 여백과 내용 끝을 넘지 않는다. `ScreenLayout`(keyboard host)은 시트 위 키보드도 듣기 때문에 최소 이동을 유지한다(뒤 화면이 따라 움직이지 않게). 375×667 화면의 숫자 패드처럼 본문에 칸 두 개가 들어갈 자리가 없으면 다음 칸은 여전히 잘려 보인다. 화면 크기 문제이며 끌어 올리면 보인다.
- 스크롤 본문이 포커스된 입력칸을 따라감(개발 소스, 미게시): 2026-12-13 Utilverse 맛집 기록 시트(`keyboardAvoidance` + `scrollable` + `footer`). 키보드가 떠 있는 채 아래쪽 여러 줄 메모 칸을 누르자 칸이 저장 버튼 밑에 남아 첫 줄만 보였다. 시트는 키보드만큼 올라가기만 했고, 안쪽 `ScreenLayout`은 키보드 처리를 시트에 맡겨(`KeyboardAvoidanceContext`) 칸을 보이게 하는 쪽은 아무도 맡지 않았다. 시트 본문이 초점 이동(React 트리를 따라 올라오는 focus), 본문 크기 변화(키보드로 줄어든 viewport, 늘어난 여러 줄 칸), 키보드 표시 때 칸 전체를 다시 잰다. 선택 peer `react-native-keyboard-controller` 설치 여부와 무관하다.
- 디자인 프로필 상속(radius·floating shadow): 2026-10-07 테마 소비 경로 점검에서 고정 foundation/recipe 값이 남은 곳을 보완했다.
- 하단 시트 드래그 닫기(필수): 2026-10-16 사용자 결정.
- 1.13.0 이하 고정 높이 Sheet 함정: 2026-10-06 utilverse 채팅 도구 선택, iPhone 17 Pro · iOS 26.5에서 확인했다.

### 옆 읽기 패널의 아래로 끌어 닫기 (미게시)

다에리 편지 상세가 옆 시트 안에 별도 손잡이/포인터 처리/본문 이동을 복제하던 경로를 없애기 위해 추가했다.
`placement="end" swipeDirection="down" showClose={false}`로 공통 손잡이를 사용한다. 문구·반환 경로와
미저장 확인은 제품의 `onOpenChange`에 남기고, 본문에 닫기 손잡이를 다시 만들지 않는다.
Web은 최초 포인터만 드래그를 소유하며 다른 손가락의 종료/취소는 무시한다. 소유 포인터의 취소·캡처 해제는
제자리로 돌아가고, 짧은 드래그 뒤 브라우저가 발생시키는 click은 닫기 명령으로 바뀌지 않는다.
키보드/스위치의 손잡이 클릭은 `close-action`, 충분한 드래그는 `swipe`로 같은 소유자에게 요청한다.

```tsx
<Sheet placement="end" swipeDirection="down" showClose={false}
  open={open} onOpenChange={handleChange} title={title} closeLabel={closeLabel}>
  {readingContent}
</Sheet>
```

양 Showcase의 Sheet `ReadingPanel`은 이 API의 실제 실행 예제다. Native도 같은 prop을 사용하며
진입/종료의 가로 이동과 사용자의 아래 드래그를 합성한다.

- 미게시 손잡이 터치 목표 수정: 다에리 실제 Web에서 44×20px이 측정됐고 Native도 bar4+상하8=20pt였다.
  Native는 기존 hitSlop으로 실제 터치 영역은44pt였으나 배치/접근성 frame은20pt였다.
  양 renderer의 손잡이 frame은 control.minTouchTarget44 이상으로 맞추고 Native hitSlop도 보존한다. bar36×4 그림은 그대로이며
  닫기·drag·detent의 입력 영역만 공통 최소 목표를 충족한다.

2026-10-20 선택의창 장소 편집 실화면 수정(미게시): `footer`에 `BottomCTA`를 합성하면 시트가 바깥 여백·바탕·하단 safe area를 한 번만 소유하고 버튼은 본문과 같은 좌우 경계에 맞춘다. 앱에서 추가 padding이나 별도 하단 바를 덧대지 않는다. 자세한 계산은 [BottomCTA 배치](bottom-cta.md#배치)를 따른다.


## 지도와 함께 조작하는 하단 패널 — 미게시

2026-10-20 다에리의 지도 패널은 뒤 지도를 계속 조작해야 하므로 모달 Sheet나 GestureSheet로 대체할 수 없었다.
Native `SheetPanel`은 같은 sheet recipe의 표면·위쪽 모서리·손잡이·본문 여백을 사용하는 선택형 확장이다.
추가 canonical 컴포넌트가 아니며 Web은 기존 Card 기반 인라인 패널을 사용한다. Web에 없는 네이티브 지도 끌기를 흉내 내는 모달을 만들지 않는다.
`/sheet-panel`만 import하며 기존 Gesture Handler·Reanimated·Worklets peer가 필요하다. Gorhom이나 Modal provider는 필요 없다.

```tsx
import { SheetPanel } from "@hjmds/react-native/sheet-panel";

<SheetPanel handleLabel="여정 패널" maximumHeight={availableHeight} height={availableHeight}
  onHeightChange={setMapBottomInset}>
  <Text>선택한 여정</Text>
</SheetPanel>
```

- 배치는 손잡이(`sheetRecipe.handle`) → 본문이며 위 모서리만 `sheetRecipe.content.radius`로 둥글게 한다. 테두리도 하단 시트와 같아, 그림자로 구분되지 않는 어두운 테마·그림자 없는 프로필에서만 위와 좌우에 선을 그리고 아래에는 그리지 않는다. 하단은 화면에 붙어 지도색이 새지 않게 각진다. 좌우 바깥 여백은 부모의 대칭 `layoutStyle`로 연결한다.
- `maximumHeight`는 부모의 지도/탭 영역을 제외한 가용 높이, `height`는 선택 상태 간 유지할 높이다. 본문만 스크롤하며 고정 높이에서 남은 영역을 채운다. 부모가 이미 safe area를 제외한 지도 높이를 주므로 safe area를 다시 더하지 않는다.
- `safeAreaBottom`(기본 0)은 시트 아래 가장자리를 덮는 다른 요소의 높이다(예: 위로 솟은 하단 탭 버튼). 표면은 그대로 아래 끝까지 닿아 탭바와 한 면으로 이어지고, 본문 아래 여백과 접힌 상태의 보이는 높이에 이 값을 더해 내용과 손잡이가 가려지지 않는다. 음수·무한대는 `RangeError`다. 2026-10-25 다에리 지도 시트가 솟은 메아리 탭과 겹치지 않으려고 탭바 위로 떠서 지도 띠가 보였던 문제에서 추가했다.
- 접으면 손잡이만 남는다. 손잡이 끌기와 본문 맨 위의 아래 방향 끌기가 같은 snap 정책을 쓴다. 취소되면 시작 위치로 돌아오며 높이가 바뀌어도 접힘 상태를 유지한다. 내용 안에서 시작한 스크롤은 중간에 맨 위에 도달해도 시트를 끌지 않는다.
- `defaultExpanded`(미게시, 2027-01-01 비행중 창밖 화면): 기본은 펼친 채 시작한다. `false`면 손잡이와 `peek`만 보이게 접어서 시작한다. 장면이 먼저이고 상세는 열어 볼 때만 필요한 화면에 쓴다. 이후 상태는 사용자의 접기·펼치기가 소유한다.
- `renderSurface`(미게시, 2027-01-01 비행중): 불투명한 면·선·그림자 대신 제품이 준 재질(시스템 글라스 등)을 깐다. 풍경 위에 얹는 시트에 쓴다. 위쪽 모서리는 패널이 자르고, 그 위 글자의 대비는 제품이 책임진다. 어두운 재질이면 패널을 어두운 `HjmNativeProvider`로 감싼다.
- 접힌 동안 본문은 보이지 않는다. `safeAreaBottom` 자리에 본문 첫 줄이 잘려 비쳤다(2027-01-01). 펼치는 거리의 첫 1/3 동안 나타난다.
- `peek`(미게시, 2026-12-09 다에리 지도 시트): 접혀도 손잡이 아래에 남는 한두 줄 요약이다. 손잡이만 남기면 무엇을 고른 상태인지 사라져 시트를 계속 펼쳐 둔 채 지도를 가렸다. 접힌 높이는 손잡이 + 요약 + `safeAreaBottom`이고, 요약을 세로로 끌어도 손잡이와 같은 snap 정책으로 움직인다(가로 움직임과 탭은 요약 안 컨트롤이 갖는다). 요약은 접혀도 보조기술에 남는다.
- 손잡이를 눌러도 접기/펼치기가 가능하며 `accessibilityState.expanded`가 바뀐다. 접힌 본문은 보조기술에서 숨기고 뒤 지도는 숨기지 않는다. 포커스 격리·backdrop·Android back 가로채기는 없다.
- 제품의 가로 넘김은 `contentGesture`로 제공한다. 수직 동작/멀티터치/짧은 탭을 가로 넘김이 빼앗지 않도록 제품 gesture의 방향 기준을 지정한다. `handleActions`/`onHandleAction`으로 이전/다음 같은 도메인 접근성 행동을 추가할 수 있다. `overlay`는 제품 그림·소인 슬롯이다.
- 현재 호스트 검사와 소비 앱 타입/동작 검사 대상이며, 새 패널의 실제 iOS/Android 제스처·지도 동시 조작은 별도 기기 확인이 필요하다. 안정화·게시 완료를 뜻하지 않는다.


## Native 중첩 스크롤 소유권 (2026-11-06 수정)

목록을 읽는 스크롤과 시트 닫기를 동시에 처리하지 않는다. `scrollable` Sheet의 자체 본문,
`Select`·`Combobox`·`ScreenLayout`·embedded `SearchScreen`은 공통 연결을 사용한다.
최상단에서 시작한 새 아래 드래그만 시트를 닫는다. 목록 중간에서 시작해 최상단에 도달한
같은 손가락은 계속 목록이 소유하며 손잡이에서 시작하는 새 드래그는 별도로 닫을 수 있다.

제품이 시트 안에서 직접 스크롤을 렌더하면 `SheetScrollView`를 사용한다. ref와 기존 ScrollView
props를 보존하며 시트 밖에서는 일반 ScrollView다. 가상 목록은 `Sheet scrollable` 안에 넣지 않고
아래처럼 기존 FlatList의 host만 연결한다. 목록의 데이터·가상화·선택은 제품이 계속 소유한다.

```tsx
import { FlatList } from 'react-native';
import { Sheet, SheetScrollView } from '@hjmds/react-native/overlays';

<Sheet open={open} title={title} closeLabel={closeLabel} onOpenChange={setOpen}>
  <FlatList data={items} renderItem={renderItem}
    renderScrollComponent={props => <SheetScrollView {...props} />} />
</Sheet>
```

시간 휠·코드 창처럼 스크롤 자체가 입력인 곳에는 `gestureRole="input"`을 쓴다. 최상단에서도
그 입력이 손가락을 소유하고 손잡이로 닫기는 유지한다. 본문 아래에 다시 중첩된 스크롤도
상위 본문과 같은 제스처를 나누어 갖지 않는다. 이 연결은 11월 6일 전체 앱 감사에서 발견한
원시 ScrollView/FlatList의 위치 전달 누락을 해결하기 위한 것이며 게시 전까지 로컬 개발 소스에서만 사용한다.
