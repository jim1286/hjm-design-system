# Dialog

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-13
- 근거: [Dialog](../../dialog.md), [명령형 오버레이](../../overlay-stack.md), recipe `dialogRecipe`(`src/component-recipes.ts`)
- 스토리북: `배포/컴포넌트/오버레이/대화상자`

## 언제 쓰나

화면 흐름을 잠시 멈추고 사용자의 주의가 필요한 **짧은 작업**에 쓴다. 이름 바꾸기, 짧은 입력·설정,
설명과 함께 고르는 행동처럼 본문(children)에 제품 내용이 들어가는 모달이다.

### Dialog · AlertDialog · Sheet 고르기

| 질문 | 고를 것 |
| --- | --- |
| 알림 한 줄 또는 "할까요?" 확인만 받는다(삭제·나가기 확인 포함) | [AlertDialog](alert-dialog.md) — `request`로 문구·`mode`(`alert`/`confirm`)·`tone`만 넘기고 중복 확인·busy·오류를 계약이 처리 |
| 제목·설명 아래 제품 본문(입력·선택)이 있는 짧은 작업 | **Dialog** |
| 목록·선택지가 길거나 높이를 단계로 바꾸거나 화면 아래/옆에서 올라와야 한다 | [Sheet](sheet.md) — `placement`·`size`·`detents` |

확인 문구와 버튼 두 개를 Dialog로 직접 조립하지 않는다. 그것은 AlertDialog다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 결과 알림, 자동으로 사라지는 메시지 | [Toast](toast.md) |
| 화면 안에 남는 안내 | [Notice](notice.md) |
| 트리거 옆에 뜨는 비모달 내용 | [Popover](popover.md) |
| 화면 옆 보조 패널 | [SidePanel](side-panel.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Dialog` | 기본 | `@hjmds/react`, `/overlays` | `@hjmds/react-native`, `/overlays` |
| `OverlayStackProvider` | 확장 — 명령형 열기(`useDialog`·`useSheet`·`useOverlayStack`) | `@hjmds/react`, `/overlay-stack` | 없음 |
| `ImmersiveOverlay` | 확장 — 카드·scrim·머리 없이 화면 전체를 채우는 표현(1.31.0). 아래 [전체 화면 표현](#전체-화면-표현-immersiveoverlay) | `@hjmds/react`, `/overlays` | `@hjmds/react-native`, `/overlays` |

## 최소 사용 예

```tsx
// Web
import { Button } from "@hjmds/react/actions";
import { Dialog } from "@hjmds/react/overlays";

<Dialog
  open={open}
  onOpenChange={(next) => setOpen(next)}
  returnFocusRef={openButtonRef}
  title={t("album.rename.title")}
  description={t("album.rename.description")}
  closeLabel={t("common.close")}
  busy={saving}
  footer={
    <>
      <Button tone="secondary" onClick={() => setOpen(false)} disabled={saving}>{t("common.cancel")}</Button>
      <Button onClick={save} loading={saving}>{t("common.save")}</Button>
    </>
  }
>
  {body /* 제품 본문: TextField 등 */}
</Dialog>
```

Web에서 바깥 버튼으로 `open`을 제어할 때는 그 버튼의 ref를 `returnFocusRef`로 연결한다.
위 `openButtonRef`는 `useRef<HTMLButtonElement>(null)`로 만들고 여는 버튼의 `ref`에도 준다.
macOS WebKit은 버튼 클릭이 초점을 옮기지 않을 수 있어, 열기 직전 `activeElement`만으로는
닫힌 뒤 호출 위치를 복구할 수 없다(2026-10-13 브라우저 대조). `trigger` 슬롯을 사용하면 이 연결은 내부에서 처리한다.

```tsx
// Native
import { Dialog } from "@hjmds/react-native/overlays";

<Dialog
  open={open}
  onOpenChange={setOpen}
  onActionError={() => setSaveError(t("album.rename.failed"))}
  title={t("album.rename.title")}
  description={t("album.rename.description")}
  closeLabel={t("common.close")}
  busy={saving}
  primaryAction={{ label: t("common.save"), onPress: save }}
  secondaryAction={{ label: t("common.cancel"), onPress: () => undefined, tone: "secondary" }}
>
  {body /* 제품 본문 */}
</Dialog>
```

Native `save`는 저장 Promise를 반환한다. Dialog가 완료를 기다리고 성공했을 때 `close-action`으로 닫으므로
`onPress`에서 따로 `setOpen(false)`를 부르지 않는다. 실패는 Promise를 거절하고 `onActionError`에서 본문 오류로
표시한다. `void save()`로 반환값을 버리거나 오류를 잡아 성공으로 반환하면 성공으로 처리되므로 피한다.
이벤트 밖에서 시작한 요청은 외부 `busy`로 연결한다. 이전 즉시 닫힘 대응 예제가 현재 Promise 계약과 충돌해
2026-10-06 독립 재구현 검증에서 교정했다.

Native Dialog는 화면 하단에 붙은 키보드가 나타나면 그 위의 사용 가능한 영역에 가운데 정렬한다.
입력 본문은 내부에서 스크롤하고 제목·닫기·저장 행동은 그 밖에 유지한다. 본문에 남는 높이가 라벨 있는 입력칸 하나(88, 본문이 더 낮으면 그 높이)보다 작으면 제목과 행동도 같은 스크롤 안으로 들어가 카드 전체가 스크롤한다. 들어가고 나올 때 읽던 본문의 자리는 그대로다(개발 소스·미게시, 2026-12-24).
포커스한 입력칸은 두 경우 모두 보이는 곳으로 스크롤한다. 기기 방향이 아니라 실제로 남은 높이로 정하므로 제품이 가로 화면을 따로 처리하지 않는다. 별도 KeyboardAvoidingView를
중첩하지 않는다. iOS 입력 예제에서 저장 버튼이 키보드에 가려진 재현을 바탕으로 Sheet와 같은 좌표 계산을
공유한다(2026-10-13). Android가 이미 줄인 모달 높이는 다시 빼지 않으며 떠 있는 키보드는 이 여백 계산에서 제외한다.
카드는 키보드 이벤트의 시간과 곡선으로 함께 움직인다. 전에는 카드가 먼저 자리를 잡고 키보드가 뒤따랐다(2026-12-23 iOS 캡처,
개발 소스·미게시). AlertDialog도 같다. 동작 줄이기에서는 바로 자리를 잡는다.

```tsx
// Web 명령형: 앱 루트에 <OverlayStackProvider>를 두고
import { useDialog } from "@hjmds/react/overlay-stack";

const openDialog = useDialog();
const handle = openDialog({ title: t("album.rename.title"), closeLabel: t("common.close"), children: body });
await handle.closed; // portal 제거·초점 복구 뒤. 다음 오버레이는 여기서 연다
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `initialFocus` | `single-input` · `first-input` · `none` | `single-input` | 1.28.1. 열린 뒤(Native: 표시·진입 애니메이션 뒤, Web: 포커스 이동 시점) 포커스할 텍스트 입력. 기본은 텍스트 입력이 **하나뿐일 때만** 그 칸(이름 바꾸기·메모 한 줄), 여럿이면 기존 규칙(Web 첫 포커스 가능 요소, Native 접근성 포커스) 그대로. `first-input`은 `initialFocusTarget` 칸, 없으면 첫 칸. `initialFocusRef`(Web)가 있으면 그쪽이 이긴다. 열 때마다 다시 고른다. 1.28.2: 열린 뒤 칸이 늦게 나타나도 조작 전이면 고르고, 진입 종료 뒤 단계가 바뀌거나 입력이 새로 나타나도 자동 포커스를 다시 시작하지 않는다(1.33.0 정책 변경). 위에 다른 오버레이가 열려 있는 동안은 고르지 않는다 |
| `size` | `small` · `medium` · `large` | `medium` | Native recipe 최대 폭 320 · 420 · 640. Web 최대 폭 28rem · 36rem · 48rem(아래 배치 표) |
| `surface` | `canvas` · `elevated` | `canvas` | 개발 소스·미게시(2026-12-07, Web·Native). `elevated`는 카드를 테마 `surface`로 칠한다(`dialogRecipe.content.elevatedBackground`). 바탕이 캔버스 색인 어두운 화면에서 검은 카드가 같은 검은 면에 테두리로만 구분되던 문제(Utilverse 번뚝 검토)에서 나왔다. 안의 `List appearance="filled"`는 한 단계 위 `surfaceAlt`가 된다 |
| `dismissible` | `true` · `false` | `true` | `false`면 닫기 버튼과 바깥·Escape/back 닫기가 사라진다 |
| `busy` | `true` · `false` | `false` | 비동기 작업 중에는 `open`을 유지하고 `busy`로 반복 행동과 닫기를 막는다 |
| `motionOrigin` | `{ x, y, width, height }`(`TransitionRect`) | 없음 | 열기 직전 측정한 출발 영역. Web viewport/Native window의 물리 좌표를 쓴다. 1.14.0 양 renderer의 게시 타입에 포함. 선택적 stable 표현 계약이며 모든 기기·성능 검증 완료와 구분한다 |
| `closeLabel` | 현지화 문자열 | — | 양쪽 필수. 닫기 버튼의 접근성 이름 |
| `open`·`defaultOpen` | `boolean` | `false` | 제어형은 `open`+`onOpenChange`. Web 비제어형은 `trigger`가 필수다 |
| `onOpenChange` | `(open: boolean, detail: { reason }) => void` | — | Web `reason`: `"trigger"`·`"close-action"`·`"escape"`·`"outside"`. Native: `"close-action"`·`"back"`·`"outside"`·`"programmatic"`(미게시, 연 화면이 바뀜. [OverlayScopeProvider](overlay-scope-provider.md)). `busy`이거나 `dismissible={false}`면 닫기 요청을 보내지 않는다 |
| `onDismissComplete`(Web) | `(detail: { reason: "close-action" \| "escape" \| "outside" \| "programmatic" }) => void` | — | 한 번 열릴 때마다 한 번, portal 제거·초점 복구 뒤. 다음 오버레이는 여기서 연다 |
| `trigger`(Web) | `ReactElement`(버튼 요소) | — | 누르면 `reason: "trigger"`로 열린다 |
| `primaryAction`·`secondaryAction`(Native) | `{ label, onPress: () => void \| Promise<void>, tone?, disabled?, accessibilityHint? }` | — | 동기 함수는 같은 누름에서 닫힌다. Promise를 반환하면 기다리는 동안 누른 버튼이 loading이 되고 행동·닫기·back·바깥 닫기가 모두 막히며, 성공하면 `close-action`으로 닫힌다. 던지거나 거절되면 열린 채 행동이 다시 켜지고 `onActionError`를 호출한다. 외부 `busy`도 반복 행동·닫기를 막는다. 1.13.0 변경 — 1.12.1은 Promise를 무시하고 바로 닫았다 |
| `onActionError`(Native) | `(error: unknown) => void` | — | action 실패를 본문 오류·재시도로 연결한다. 오류를 처리하는 동안 초안을 보존한다. 없으면 개발 빌드에서 실패마다 `console.error`를 남긴다(중복 제거 없음). 1.13.0 변경 |
| `children`(Native) | `ReactNode` | — | 고정된 제목 줄 아래 스크롤 본문(`ScrollView`) 안에 들어간다. `FlatList`·`SectionList`를 넣지 않는다 |
| `contentStyle`(Native) | 배치 key만(`HjmCompositionStyleProp`) | — | 대화상자 상자의 배치. 높이는 `size`로 |
| `overlayLayer` | `ReactNode` | 없음 | 1.31.0. 카드 **밖** 화면 전체 층에 그리는 장식(끌기 미리보기·특정 위치 강조). 카드보다 위에 그려지고 Web viewport/Native window 좌표(`clientX`·`pageX`·`measureInWindow`)를 그대로 쓴다. 누름을 받지 않고 보조기술에서 숨긴다(Web `inert`·`aria-hidden`, Native `pointerEvents="none"`·`no-hide-descendants`). 조작할 내용은 `children`에 둔다 |
| `scrollEnabled` | `boolean` | `true` | 1.31.0. `false`면 사용자가 대화상자를 스크롤하지 못한다(현재 위치 유지). Web은 카드 `overflow: hidden`, Native는 본문 ScrollView `scrollEnabled`. 본문 안 끌기 제스처가 진행되는 동안만 끄고 끝나면 되돌린다. 내용을 자르는 용도로 쓰지 않는다 |
| `useDialog()`(Web) | `(request) => { closed: Promise<void>, close(): void }` | — | request는 `open`·`defaultOpen`·`onOpenChange`·`trigger`를 뺀 DialogProps. `OverlayStackProvider` 안에서만 |

- Dialog는 `layoutStyle`을 받지 않는다(Web 제외 15개 중 하나 — 포털로 가운데 그려져 배치할 흐름 안 루트가 없다).

### 디자인 프로필 상속

2026-10-07 테마 소비 경로 점검에서 고정 foundation/recipe 값이 남은 곳을 보완했다.
모서리의 recipe 역할은 유지하고 값은 가장 가까운 Provider의 `designProfile.tokens.radius`를
읽는다. Dialog/AlertDialog/Sheet/일반 Toast의 그림자는 `tokens.shadow.floating`을 읽으며
프로필 없는 소비자의 기본값은 유지한다. 상태·초안·선택·Modal teardown은 이 축의 소유가 아니다.
플랫폼 근사와 미검증 범위는 [프로필 계약](../../design-profile.md#오버레이선택-입력의-프로필-연결-보완)을 따른다.


## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 모서리 `radius.xl`, 테두리는 어두운 테마에서만(`dialogRecipe.content`). 폭(렌더 값): Native는 recipe 최대 폭 `small` 320 · `medium` 420 · `large` 640. Web은 `small` 28rem · `medium` 36rem · `large` 48rem이며 뷰포트 폭 − 32를 넘지 않는다. 닫기 버튼 44×44(`control.minTouchTarget`) | `src/component-recipes.ts`(`dialogRecipe`), `packages/react/src/styles.css` `.hjm-dialog*` |
| 간격 | 화면 가장자리와 최소 `spacing.md` 16. Web: 머리 위·좌우 `spacing.lg` 20, 본문 사방 `spacing.lg` 20, footer 좌우·아래 `spacing.lg` 20, footer 버튼 간격 `spacing.xs` 8. Native: 안쪽 `small` `spacing.lg` 20 · `medium`/`large` `spacing.xl` 24, 영역 사이 `spacing.md` 16, 제목–설명 `spacing.xs` 8, 머리–닫기 `spacing.sm` 12, 버튼 간격 `spacing.xs` 8 | `packages/react/src/styles.css` `.hjm-overlay`, `packages/react-native/src/overlays.tsx`(`Dialog`, `OverlayActions`) |
| 순서·정렬 | 화면 가운데에 뜨고 뒤는 scrim이 덮는다. 위에서 머리(제목·설명 \| 닫기) → 본문 → 행동 영역. 닫기 버튼은 머리 끝. 행동 순서는 **보조 → 주**. Web footer는 끝 정렬. Native는 두 버튼을 같은 폭으로 나란히 둔다. 버튼은 둘까지 둔다(Native `primaryAction`·`secondaryAction`). 파괴 행동은 `tone: "danger"`이지만 확인만 받는다면 [AlertDialog](alert-dialog.md)다 | 같은 파일 |
| 고정·스크롤 | Web은 대화상자 전체 높이가 뷰포트 − 32이고 넘치면 대화상자 안에서 스크롤한다. Native는 safe area 안의 가용 높이를 제한하고 머리 줄(제목·닫기)을 스크롤 밖에 고정한다. 설명과 본문은 함께 내부 ScrollView(`DialogFrame`)에서 전체 폭으로 스크롤하고, 행동도 스크롤 밖에 유지한다. 그래서 긴 본문을 스크롤해도 닫기에 닿는다. 본문에 남는 높이가 너무 작을 때만 카드 전체가 스크롤한다(위 키보드 설명). 목록 탐색처럼 긴 작업은 [Sheet](sheet.md)를 선택한다 | `packages/react-native/src/internal/dialog-frame.tsx` |
| 좁은 폭·큰 글자 | Web footer는 넘치면 줄바꿈한다. Native는 `textScale ≥ 1.6`이거나 창 폭 < 480이면 버튼을 세로로 쌓고, 이때 보조가 위·주 행동이 아래다 | `packages/react-native/src/overlays.tsx` |

```text
┌ scrim ──────────────────────────────────────┐
│  ← spacing.md 16 →                          │
│   ┌ Dialog (medium) ───────────────────┐    │
│   │ 앨범 이름 바꾸기               [×] │ ← 머리, 닫기 44(Native는 고정)
│   │ 설명 문구                          │ ┐
│   │ ┌ 본문(제품): TextField ─────────┐ │ │ Native 스크롤 영역
│   │ └────────────────────────────────┘ │ ┘
│   │                    [취소] [저장]   │ ← 보조 → 주, 끝 정렬(Web), 스크롤 밖 고정
│   └────────────────────────────────────┘    │
└─────────────────────────────────────────────┘
Native, 큰 글자 또는 폭 < 480:   [      취소      ]
                                 [      저장      ]  ← 주 행동이 아래
```

## 꼭 지킬 것

- Native `primaryAction`·`secondaryAction`은 Promise 완료 후 닫힌다. 처리 중 중복 실행·닫기를 막고, 거부되면 그대로 유지한다. `onActionError(error)`에서 제품이 지역화 오류와 재시도를 표시한다. 단순 호출을 성공으로 간주하면 초안이 유실되므로 완료를 기다린다(2026-10-06 지침 대조에서 발견).

- Web Escape는 안쪽이 먼저 쓴다. 열린 Popover·메뉴·달력·추천 목록·인라인 확인·인라인 편집·색 초안·펼친 SwipeActions 행이 첫 Escape로 닫히고, 다음 Escape가 맨 위 모달을 닫는다(Sheet·SidePanel도 같다). 제품 입력이 Escape를 직접 쓸 때는 `event.preventDefault()`로 알린다. `stopPropagation()`만으로는 막지 못한다. 모달 뒤 화면의 Escape 처리기는 `event.defaultPrevented`이면 아무것도 하지 않는다. 모달이나 그 안쪽이 이미 쓴 키다.
- 제목·설명·버튼·`closeLabel`은 i18n 키로 넣는다. 긴 문구는 자르지 않는다(계약이 줄바꿈·스크롤을 보장).
- 다음 오버레이는 닫힘 완료 뒤에 연다. Web은 `onDismissComplete` 또는 `handle.closed`를 쓰고 0ms 타이머로 추측하지 않는다.
  `OverlayStackProvider`는 한 번에 하나만 연다.
- Native에서 `title`에 요소를 넘기면 `accessibilityTitle`이 필수다.
- Native `children`에 `FlatList`·`SectionList`를 넣지 않는다. 본문이 이미 ScrollView 안이라 가상화가 풀리고 경고가 난다.
  긴 목록은 [Sheet](sheet.md)나 `map`으로 그린 짧은 목록을 쓴다.
- Native에서 저장처럼 실패할 수 있는 action은 `onActionError`를 넘긴다. 단발성 작업에 Promise를 반환하면 완료까지 닫히지 않으므로, 즉시 닫으려면 아무것도 반환하지 않는다.
- 배치 변경은 Native `contentStyle`(layout 전용)만 쓴다. 높이는 `size`로 정한다. Web은 `className`만 받으며 시각 override에 쓰지 않는다.

### 카드 밖 레이어 (`overlayLayer`)

폴더 안 아이콘을 끌 때처럼 손가락·포인터를 따라가는 미리보기는 카드 안에 그리면 카드의 안쪽 여백·스크롤·잘림·열림
변형 때문에 좌표가 어긋나고 카드에 갇힌다. `overlayLayer`는 카드와 같은 모달 안이지만 카드의 형제 층이라 이 문제가 없다.
끌기 제스처와 드롭 대상 측정은 카드 안 `children`이 소유하고, 층에는 현재 좌표의 그림만 넘긴다.
Native 입력 본문의 키보드 회피는 Dialog가 이미 맡는다(위 키보드 설명). 제품이 `KeyboardAvoidingView`를 다시 감싸지 않는다.
끌기 중에는 `scrollEnabled={!dragging}`으로 본문 스크롤을 잠근다. 잠그지 않으면 Native ScrollView가 세로 움직임을 가져가 끌기가 끊기고, Web은 카드가 함께 스크롤된다.

```tsx
// Native
<Dialog open={open} onOpenChange={setOpen} title={folder.name} closeLabel={t("common.close")}
  scrollEnabled={drag === null}
  overlayLayer={drag ? <DragGhost x={drag.pageX} y={drag.pageY} item={drag.item} /> : null}>
  {grid /* 끌기 responder와 measureInWindow 등록은 여기 */}
</Dialog>
```

<!-- usage-example: Web ../../../../../showcase/web/src/components/dialog-overlay-examples.tsx -->
- [Web 실행 예제](https://github.com/jim1286/hjm-design-system/blob/8afe62bcf44b4ced063998bc9669b55704265f2d/showcase/web/src/components/dialog-overlay-examples.tsx): `DialogOverlayLayerPreview`·`ImmersiveOverlayPreview`(`배포/컴포넌트/오버레이/대화상자`의 카드 밖 레이어·전체 화면 표현).
<!-- usage-example: Native ../../../../../showcase/native/src/dialog-overlay-preview.tsx -->
- [Native 실행 예제](https://github.com/jim1286/hjm-design-system/blob/8afe62bcf44b4ced063998bc9669b55704265f2d/showcase/native/src/dialog-overlay-preview.tsx): 같은 이름의 Native preview.

### 전체 화면 표현 (`ImmersiveOverlay`)

전광판·발표 화면처럼 **화면 자체가 내용**인 표현에 쓴다. 카드·scrim·머리·안쪽 여백이 없고, 제품이 그린 무대가 화면 끝까지
채운다. 아래에는 HJM 행동 줄(상태 문구 → 도구 행동 → 나가기 행동)이 safe area 안에 붙는다. 모달 스택·포커스 가두기·
배경 격리·닫힌 뒤 포커스 복귀·아래 화면의 진입 포커스 대기는 Dialog와 같다.

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open`·`onOpenChange` | `boolean`, `(open, { reason }) => void` | — | 제어형만. Web `reason`: `"exit-action"`·`"escape"`. Native: `"exit-action"`·`"back"` |
| `label` | 현지화 문자열 | — | 표현 전체의 접근성 이름 |
| `exitLabel` | 현지화 문자열 | — | 나가기 버튼에 보이는 문구(제품 문구) |
| `children` | `ReactNode` | — | 무대. 남은 높이 전체를 채우고 넘치는 부분은 잘린다 |
| `tools` | `ReactNode` | 없음 | 나가기 앞에 놓는 도구 행동(멈춤 등 `IconButton`) |
| `status` | `ReactNode` | 없음 | 행동 줄 위 상태 문구·`Notice` |
| `returnFocusRef` | ref | 없음 | 닫힌 뒤 돌아갈 대상 |
| `initialFocusRef`(Web) | ref | 나가기 버튼 | 열릴 때 포커스 |
| `modalPriority`·`portalContainer`·`className`(Web) | — | — | Dialog와 같다 |
| `onShow`(Native) | RN `Modal` `onShow` | — | 표시 완료 |

- Native는 `presentationStyle="fullScreen"` Modal에서 상태 표시줄을 숨기고 앱이 허용한 범위 안에서 세로·가로 회전을 따른다(`dialogRecipe.immersive.orientations`와 앱 Info.plist의 교집합. 앱이 세로만 허용하면 이 표현도 세로다). 무대는 화면 끝까지 그려지므로 읽어야 할 내용은 가운데 두거나 `useHjmNativeSafeAreaInsets`로 가장자리 절개를 피한다.
- Web은 viewport 전체를 덮는 고정 층이다. 브라우저 Fullscreen API는 요청하지 않는다. 새 사용자 활성화가 필요하고, 그 Escape는 페이지가 받기 전에 전체 화면만 끝내 오버레이가 창 안에 남으며, iOS Safari는 요소 전체 화면을 지원하지 않는다.
- 행동 줄 간격: 안쪽 `spacing.md` 16(아래·좌우는 safe area와 큰 값), 상태–행동 `spacing.xs` 8, 행동 사이 `spacing.xs` 8. 나가기 버튼은 `size="large"`로 남은 폭을 채운다.
- 화면 꺼짐 방지·움직임 같은 무대 동작은 제품 소유다.

```tsx
// Native
import { ImmersiveOverlay } from "@hjmds/react-native/overlays";

<ImmersiveOverlay open={presenting} onOpenChange={(next) => { if (!next) setPresenting(false); }}
  label={t("display.title")} exitLabel={t("displayClose")}
  status={<Text variant="caption" tone="muted">{t("displayWakeActive")}</Text>}
  tools={<IconButton tone="secondary" size="large" label={t("displayPause")} onPress={togglePause}><PauseGlyph /></IconButton>}>
  {sign /* 제품이 그린 전광판 */}
</ImmersiveOverlay>
```

실행 예제: 위 같은 파일의 `ImmersiveOverlayPreview`(`배포/컴포넌트/오버레이/대화상자` 전체 화면 표현).

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 행동 영역 | `footer`(ReactNode) | `primaryAction`·`secondaryAction`(`OverlayAction`) |
| 트리거 | `trigger` 요소 | 없음(`open` 제어 또는 `defaultOpen`) |
| `title`·`description` | ReactNode | `title`은 string 또는 요소+`accessibilityTitle`, `description`은 string. 설명은 닫기 옆이 아니라 본문과 같이 스크롤한다 |
| 닫힘 완료 신호 | `onDismissComplete` | 없음 |
| 초점 | `initialFocusRef`·`returnFocusRef` | `returnFocusRef` |
| 모달 층·마운트 | `modalPriority`, `portalContainer` | 없음. RN `Modal` prop(`onShow` 등)을 그대로 받음 |
| 명령형 API | `OverlayStackProvider` | 없음 |
| 창 대신 영역 안에 표시 | 없음 | `OverlayRegion`(`/overlay-region`, 미게시) 아래에서 열면 그 영역 안에 그려진다. [담긴 표시](../../overlay-stack.md#담긴-표시--overlayregion-2026-12-08-native-개발-소스미게시) |

## 함정

- Native action은 반환된 Promise가 성공한 뒤 닫기를 요청한다. 거절되면 열린 상태를 유지하며 `onActionError`에서 제품 오류 문구를 연결한다. 처리 중 중복 누름과 이전 요청의 늦은 닫힘을 차단한다.
- Native `DialogProps`는 RN `Modal` props(`style` 포함)를 그대로 받는다. 배치는 `contentStyle`로만 준다.
- Native는 제어형과 비제어형을 렌더 중에 바꾸면 예외가 난다.
- Native 기본 렌더러 예제는 실제 저장 서버가 없는 동기 완료 예시다. 제품에서는 저장 Promise를 반환하며, 예제의 영문 고정 문구는 제품 i18n 키로 치환한다. 닫기는 action이 요청하는 `close-action`이 맡는다.

### 선택적인 트리거 형태 전환 (게시 API·stable 표현 계약)

2026-10-07 [확장 카드·그리드 대조](../../../../../docs/plans/aceternity-interaction-adoption-2026-10-07.md) 중
실제 npm 1.14.0 양 renderer tarball의 `dist/overlays.d.ts`에서 이 옵션을 확인했다. 기존 미게시 표기를
수정한다. 테마 변경은 모서리·서체·그림자를 상속하며, 이 옵션의 출발 위치는 제품이 측정한다.
`designProfile.interactions.contentTransition`이 Dialog의 출발 위치나 shared-element 전환을
자동 선택하는 것은 아니다. 카드 안 상세 행동은 [Card](card.md)의 `actions` Button으로 제공한다.

양 renderer의 `motionOrigin?: TransitionRect`는 열기 직전에 측정한 트리거의
`{ x, y, width, height }`를 받는다. Web은 getBoundingClientRect, Native는 measureInWindow로
얻은 물리 viewport/window 좌표를 전달한다. 별도 HJM morph wrapper를 만들지 않고 기존
Dialog의 제목·닫기·busy·초점 복귀·초안 소유 계약을 그대로 사용한다.

Web은 닫기 전환이 끝나야 portal을 제거하고 onDismissComplete와 초점 복귀를 실행한다.
닫는 동안 내용은 inert이며 빠른 재열기는 같은 subtree를 유지하고 오래된 완료를 취소한다.
Native는 실제 Modal 콘텐츠를 측정하며 콜백이 오지 않으면 기존 enter 시간 내 일반 표시로
복귀한다. 뒤늦은 측정으로 닫힌 세션을 되살리지 않는다. 측정이 없거나 모션 감소이면
공간 전환 없이 기존 표현을 쓴다. Native에서 진입 후 크기가 달라지면 이전 측정으로
닫지 않고 일반 fade로 복귀한다. 다음 open에서 다시 측정한다. 이 옵션의 사용 예는 `버튼에서 이어지는 편집` 구성이다.

초안은 제품 상태에 두고 닫을 때 삭제하지 않는다. 내용·화면 회전·키보드로 목적지 크기가
달라지는 흐름은 실제 기기 검증 후 채택한다. 원점이 다른 좌표계를 혼합하지 않는다.

Web에서 버튼 위치와 상세 대화상자를 연결하는 최소 골격은 다음과 같다. 카드·이미지 전체에서
이어지는 효과가 필요하면 동일 좌표계의 그 영역을 측정한다. 아래는 버튼 영역을 쓰는 예이며
원본 이미지/제목을 복제해 이동시키는 shared-element 애니메이션은 아니다.

```tsx
import { useRef, useState } from "react";
import type { TransitionRect } from "@hjmds/design-contracts/content-transition";
import { Button } from "@hjmds/react/actions";
import { Card } from "@hjmds/react/display";
import { Dialog } from "@hjmds/react/overlays";

function RecordDetail() {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<TransitionRect>();
  const returnFocus = useRef<HTMLButtonElement>(null);
  return <>
    <Card title={t("record.title")} actions={<Button ref={returnFocus} onClick={event => {
      // Measure on activation: cached mount-time bounds become stale after scroll/layout.
      const { x, y, width, height } = event.currentTarget.getBoundingClientRect();
      setOrigin({ x, y, width, height });
      setOpen(true);
    }}>{t("record.openDetail")}</Button>} />
    <Dialog open={open} onOpenChange={setOpen} title={t("record.title")}
      closeLabel={t("common.close")} returnFocusRef={returnFocus}
      {...(origin ? { motionOrigin: origin } : {})}>
      <RecordFields />
    </Dialog>
  </>;
}
```

`RecordFields`의 초안은 제품의 편집 수명에 맞춰 Dialog 밖 상태에 둔다. Native에서는 측정 가능한
실제 View의 `measureInWindow`로 활성화 시점의 영역을 얻고, 좌표를 얻지 못해도 일반 Dialog를 연다.
측정 callback만 무기한 기다리면서 열기 행동을 막지 않는다. 버튼의 접근성 이름과 초점 복귀 대상을
유지하고, 카드 전체를 누름 가능한 비의미적 View/div로 바꾸지 않는다.

## 근거

- `overlayLayer`: 2026-10-18 번뚝 폴더 팝업. 끌기 유령 아이콘을 창 좌표로 카드 밖에 그려야 해서 Dialog 대신 raw RN `Modal`과 `KeyboardAvoidingView`를 썼다. 키보드 회피는 2026-10-13부터 Dialog가 이미 갖고 있었고, 카드 밖 층만 없었다.
- `scrollEnabled`: 2026-10-18 번뚝 폴더 팝업. 아이콘을 끄는 동안 본문 스크롤을 꺼야 해서(`scrollEnabled={!touchingIcon && !draggingId}`) raw `Modal`의 ScrollView를 유지했다.
- 남은 높이가 작으면 카드 전체가 스크롤(Native, 개발 소스·미게시): 2026-12-24 iPhone 가로 캡처. 「앨범 이름 바꾸기」에서 키보드가 오르면 카드에 146이 남았다. 제목과 버튼이 그 높이를 다 차지해 쓰고 있던 입력칸의 높이가 0이 됐다. 본문을 다른 스크롤로 옮기면 입력칸이 다시 마운트돼 초점과 키보드를 잃는다. 그래서 스크롤 하나가 본문을 늘 담고, 제목과 행동이 그 안팎을 오간다. 처음에는 안팎 두 스크롤을 두고 하나만 켰는데, 꺼지는 쪽에 이미 보낸 스크롤을 iOS가 취소하지 못해 입력칸이 사라지고 읽던 자리도 맨 위로 튀어 바꿨다. 오가는 동안 제목과 행동 버튼은 다시 마운트된다. 자리가 모자란지는 제목·버튼 묶음의 실제 높이에 간격과 여백을 더해 정한다. 처음에는 카드에서 본문을 뺀 나머지로 구해, 본문 없는 Dialog는 넘쳐도 알지 못하고 아래 버튼이 카드 밖에 남았다.
- `ImmersiveOverlay`: 2026-10-18 utilverse 전광판. Dialog·Sheet는 항상 카드·scrim(`full` Sheet도 위 safe area·모서리·머리)을 그려 상태 표시줄을 숨긴 가로 전광판을 표현하지 못해 raw RN `Modal`을 썼다. 표현만 다르고 모달 스택·포커스·닫기 계약은 Dialog와 같아 Dialog의 확장으로 둔다.
