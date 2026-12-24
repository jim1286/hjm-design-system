# 명령형 오버레이 (useDialog · useSheet)

`useToast`가 이미 갖고 있던 모양의 나머지 절반이다. 그 옆이 비어 있어서 제품마다 "열림
상태 + 마운트 지점 + 닫힘 완료 신호"를 다시 배선했다 — BurnTok `AppModal`이 `onDismiss`를
직접 만든 이유가 그것이다.

**이 층이 하는 일은 소유권 이전뿐이다.** 열림 상태와 마운트 지점을 provider가 갖고,
호출부는 "열어 줘"와 "닫혔다"만 안다. dismiss 판정·초점·격리는 여전히 Dialog/Sheet
계약이 갖는다 — 여기서 다시 구현하지 않는다.

```tsx
const openDialog = useDialog();
const handle = openDialog({ title: "지울까요", closeLabel: "닫기", children: <p>…</p> });
await handle.closed;   // portal이 사라지고 초점이 복구된 뒤
openSheet({ … });      // 그 다음에 다음 표면을 연다
```

**한 번에 하나만 연다.** 겹쳐 여는 화면은 스택 규칙(어느 것이 위인가, 뒤의 것은 inert인가)이
필요한데 그 판정은 이미 모달 스택이 갖고 있다. 명령형 API가 우회해 두 벌을 만들면
"닫았는데 아래 것이 안 살아난다"가 생긴다. 후속 오버레이는 `closed` 뒤에 여는 것이
계약된 순서다.

**타이머가 사라진다.** `closed`는 Dialog/Sheet의 `onDismissComplete`에서 resolve되므로
제품이 0ms 타이머로 정리 시점을 추측할 필요가 없다.

## 결과를 돌려주는 확인 대기열 — `AlertDialogQueueProvider` (2026-10-23, 개발 소스·미게시)

번뚝 웹 `components/ui/AppDialog.tsx`(321줄)와 앱 `AppDialog.tsx`(293줄)가 AlertDialog 둘레에 같은 것을 각자 만들었다.
결과 Promise, async confirm(처리 중 유지·실패 시 열린 채 오류), FIFO 대기열, 포커스 복귀, route scope, blocking 우선순위다.
위의 `useDialog`/`useSheet`는 Dialog·Sheet만 받고 두 번째 열기를 거부하며 RN에는 이 층이 없었다. 확인 질문은 다른 확인이 떠 있을 때
도착하는 것이 정상이므로 "한 번에 하나"를 거부가 아니라 **순서 대기**로 지키는 별도 공급자를 둔다.

| 소유 | 위치 |
| --- | --- |
| 순서·결과 1회 확정·scope 정리 | contracts `createAlertDialogQueue`(`components/alert-dialog`). `enqueue → Promise<AlertDialogResult>`, `settle`은 맨 앞 항목만, `retainScope`가 다른 scope 항목을 `interrupted`로, `setActive(false)`가 전부와 이후 요청을 `interrupted`로 끝낸다 |
| 한 대화상자의 확인·처리 중·실패 | 기존 `createAlertDialogSession`(AlertDialog). `request.onConfirm`이 Promise면 처리 중 닫힘을 막고, 거부되면 열린 채 오류를 보이며 Promise는 성공할 때까지 기다린다 |
| 화면 표시 | Web·Native `AlertDialogQueueProvider` + `useAlertDialogQueue().open(request, options?)` (`/alert-dialog-queue`) |

- **결과:** Web은 AlertDialog `onOpenChange(false, reason)`의 사유로(`confirm` → confirmed, 나머지 → cancelled 사유), Native는 native 닫힘 뒤 `onResult`로 확정한다.
  그래서 Native는 앞 대화상자가 사라진 뒤에 다음 대화상자를 띄운다.
- **scope:** 공급자 `scope`(보통 route)가 바뀌면 다른 scope의 질문은 화면에서 내려가고 `interrupted`가 된다. `open`은 호출 컴포넌트가 렌더된 scope에 묶이므로
  떠난 화면의 늦은 콜백도 다음 화면에 질문을 띄우지 못한다. 공급자가 사라지면 남은 질문과 이후 요청이 모두 `interrupted`다.
- **포커스(Web):** 질문 묶음이 시작될 때 초점이 있던 요소를 기억해 묶음의 모든 대화상자가 그곳으로 돌려준다. 두 번째 대화상자가 지워진 첫 대화상자의 버튼으로 돌아가지 않는다.
  결과는 renderer 갱신보다 먼저 resolve되므로 `await open()` 바로 뒤에 다시 켠 trigger에 초점이 돌아간다. 대화상자가 떠 있는 동안 배경은 이미 inert이므로
  호출부가 trigger를 따로 disabled로 두지 않는다(번뚝은 disabled trigger 때문에 0ms 뒤 초점 재시도를 붙였다). 작업까지 기다릴 때는 `request.onConfirm`에 둔다.
- **우선순위(Web):** 공급자 `modalPriority`(기본 0)로 대기열 대화상자의 층을 정한다. 필수 gate는 더 높은 `modalPriority`의 모달로 두면 위에서 입력을 받고,
  대기열 대화상자는 그 아래에서 inert로 기다린다. 제품 DOM 감시로 대기열을 멈추지 않는다. Native AlertDialog에는 우선순위 축이 없어 제공하지 않는다.
- **StrictMode(Web AlertDialog 수정):** 열린 채 마운트한 AlertDialog는 StrictMode의 모의 unmount가 render 중 만든 세션을 interrupt해 확인·취소가 되지 않았다.
  재마운트 때 interrupt된 세션을 새로 만든다. 번뚝은 이를 피하려고 열기를 한 task 미뤘다.
- 아이콘(Web `icon`)·크기(`size`)는 요청별 `options`, Native 초점 복귀는 `options.returnFocusRef`로 넘긴다. 문구·행동은 `AlertDialogRequest`가 그대로 소유한다.

## 담긴 표시 — `OverlayRegion` (2026-12-08, Native, 개발 소스·미게시)

Native `Sheet`·`Dialog`·`AlertDialog`·`Menu`·`ImageViewer`는 창 전체를 덮는 RN `Modal`이다. 창의 일부에 남의 UI를 그리는
호스트(유틸버스 미니앱)에서는 그 UI가 연 시트가 호스트의 상단 바를 덮고 그 위에 가짜 바를 그릴 수 있었다.
`OverlayRegion` 아래에서 열린 이 오버레이들은 `Modal` 대신 region 안의 층에 그려지고 region 밖으로 잘린다.
설계와 근거는 포트폴리오 `docs/design/utilverse/CONTAINED_OVERLAY_DESIGN.md`다.

```tsx
import { OverlayRegion } from "@hjmds/react-native/overlay-region";

<OverlayRegion safeAreaInsets={{ top: 0, right: 0, bottom: windowInsets.bottom, left: 0 }} active={routeFocused}>
  {body}
</OverlayRegion>
```

| prop | 뜻 |
| --- | --- |
| `children` | 본문. 이 아래 어디서 열어도 region 층에 뜬다 |
| `safeAreaInsets` (필수) | region 각 변을 시스템 UI가 가리는 길이. 창 가장자리에 닿는 변만 창 inset을 넘긴다(상단 바 아래 region은 `top: 0`) |
| `active` (기본 `true`) | region이 앞에 있는지. `false`면 Android 뒤로 가기를 받지 않는다 |
| `onOpenChange` | 아무것도 열리지 않은 상태에서 오버레이가 처음 열릴 때 `true`, 마지막 것이 닫힐 때 `false`. region 옆에 자기 조작부를 둔 호스트가 비켜 주어 오버레이가 region 높이를 쓰게 한다(2026-12-18 유틸버스 초안 화면에서 미니앱 시트가 두세 줄 높이였다) |
| `layoutStyle` | 배치 전용(기본 `flex: 1`) |

- **언제:** 호스트가 자기 UI(상단 바 등) 아래 영역에 다른 주체의 화면을 그리고, 그 화면의 오버레이가 호스트 UI를 덮으면 안 될 때.
  일반 앱 화면에는 쓰지 않는다(창 단위 `Modal`이 맞다). 호스트 자신의 시트·확인은 region **밖**에 두어 창 단위로 남긴다.
- **담기는 것:** `Sheet`·`Dialog`·`AlertDialog`·`Menu`·`ImageViewer`와 이들을 여는 `Select`·`Combobox`·`DatePicker`·`TimePicker`·`ChoiceRow`·`ShareSheet`.
  **창 단위 그대로인 것:** `ImmersiveOverlay`(상태 바를 숨기는 계약), `ContextMenu`, 메시지 반응 선택, `CircularPhotoCropper`, `GestureSheet`(gorhom 포털).
  `Modal` 사용 지점은 `packages/react-native/test/modal-sites.test.ts`가 지킨다.
- **Modal과 다른 점:**
  - scrim은 region만 덮는다. region 밖(상단 바)은 어두워지지 않고 눌리며 **화면 읽기 도구에도 그대로 닿는다**(닫기·더보기를 늘 쓸 수 있어야 한다). 일반 모달 관례와 다르다.
  - 오버레이가 열린 동안 region 본문은 터치를 받지 않고 접근성 트리에서 숨는다. 여러 개가 열리면 나중에 연 것이 위이고 아래 것은 터치·접근성에서 빠진다.
    Sheet 안의 Select도 같은 층에 쌓인다(iOS 형제 Modal의 두 번째 표시 거부 제약이 없다).
  - Android 뒤로 가기는 `active`인 동안 맨 위 오버레이의 닫기 요청으로 간다. 닫기를 거절해도(처리 중·닫기 불가) 뒤로 가기는 소비한다.
  - safe area와 키보드 회피는 창이 아니라 region 기준이다(`safeAreaInsets`, region의 창 좌표). 호출부가 오버레이에 준 `safeAreaInsets`가 이기는 규칙은 같다.
    `ImageViewer`는 `safeAreaInsets`를 prop으로 받으므로 region 안에서는 region 기준 값을 넘긴다.
  - `presentationStyle`·`supportedOrientations`·`statusBarTranslucent` 등 창 전용 `Modal` prop은 무시된다. `ImageViewer`의 네이티브 `fade`는 불투명도 진입으로 대신한다(감속 모션이면 없음).
- **region 크기(2026-12-08):** region 안의 `Grid`·`DescriptionList`·`StatisticGroup` breakpoint와 측정 전 폭, `FloatingActionButton` 라벨 최대 폭,
  `ToastRegion` 카드 폭·남은 높이는 창 대신 가장 가까운 region의 측정 크기(`measureInWindow`)를 쓴다. region이 처음 측정되기 전 한 번은 창 크기다.
  아직 창을 읽는 것: `Dialog`·`AlertDialog` 버튼 세로 쌓기 기준 폭, `Sheet` 진입 이동 거리, `Menu`·`ImageViewer`의 측정 전 초기값.
- **무엇이 어디에 뜨는지:** `@hjmds/react-native/embeddability.json`이 공개 export(subpath + 이름)마다 `presentation`(`window`·`contained`·`none`),
  `optionalPeers`, `takesAddress`, `handsOutRef`를 적는다. 소스에서 파생하며(`pnpm api-map:sync`, `scripts/embeddability-manifest.mjs`)
  `packages/react-native/test/embeddability.test.ts`가 소스와 어긋나면 실패한다. 참조를 따라가 판정하므로 `window`로 넘치게 분류할 수는 있어도
  읽을 수 있는 코드를 `none`으로 놓치지는 않는다. `ShareSheet`는 "더보기"가 시스템 공유 시트(`Share.share`)를 열어 `window`다.
  의존 패키지에서 그대로 다시 내보내는 값만 그 re-export 바로 위의 `// @embeddability presentation=…: 이유` 주석으로 손으로 적는다.
- **선택 peer:** `react-native-teleport`(>=1.2.0, 네이티브 모듈 — 개발 빌드를 다시 만든다). 네이티브 포털이라 React 트리가 그대로여서
  시트 안에서도 호출부의 context를 읽는다. 이 하위 경로만 teleport를 import하고 루트 진입점에서는 내보내지 않는다.
  region은 teleport의 `PortalProvider`를 안에 두며 그 provider가 만드는 기본 `root` 호스트는 쓰지 않는다. 앱이 teleport의 `root` 호스트를
  직접 쓰면 region이 마운트된 동안 그 이름이 region 안 사본으로 갈 수 있으니 그런 앱에서는 쓰지 않는다.
- **Web:** 미지원. 유틸버스에 미니앱을 돌리는 웹 표면이 없다. 필요해지면 region이 기본 `portalContainer`를 공급하고 modal 층·scrim·inert·초점 가두기를
  region 기준으로 바꾼다(이름·prop 뜻은 그대로).
- **기기 확인 전:** 터치 전달, 접근성 낭독 순서, teleport된 뷰의 `measureInWindow`, Android edge-to-edge 키보드 좌표는 시뮬레이터·기기에서 확인한다.

## 화면을 떠난 창 — `OverlayScopeProvider` (2026-12-23, Native, 개발 소스·미게시)

iOS는 스택에 새 화면을 올려도 이미 떠 있는 `Modal`을 그대로 둔다. Diairy에서 편지의 메뉴를 연 채 알림으로 다른 편지에 가면
메뉴가 새 편지 위에 남아 차단·신고가 다른 사람에게 갈 수 있었다. 창은 자기를 연 화면의 것이므로 화면과 함께 사라져야 한다.

HJM은 라우터를 import하지 않는다. expo-router와 `@react-navigation`의 context 객체가 서로 달라 한쪽을 고르면 다른 쪽에서 조용히 동작하지 않는다.
제품이 자기 라우터의 context와 focus hook을 넘긴다. 쓰는 법과 제품이 지킬 것은 [사용 지침](usage/components/overlay-scope-provider.md)에 있다.

- **판정:** 모든 창이 `internal/overlay-gate.ts`의 `useOverlayGate`를 거친다. 렌더링 중에 판정하므로 새 화면이 앞에 오는 커밋에서 입력도 함께 막힌다.
  공급자가 없거나 라우트 밖이면 화면 이동에 반응하지 않는다.
- **적용 창:** `Sheet`·`Dialog`·`AlertDialog`·`Menu`·`ImageViewer`(`OverlayPresenter`)와 이들을 여는 컴포넌트,
  `ImmersiveOverlay`·`ContextMenu`·메시지 반응·`CircularPhotoCropper`(`WindowModal`), `GestureSheet`(gorhom 포털).
  `NativeContextMenu`는 OS가 띄우는 메뉴라 대상이 아니다. RN `Modal`은 `WindowModal` 한 곳만 그리며 `modal-sites.test.ts`가 지킨다.
- **region 안:** region에 담긴 창은 화면의 일부라 새 화면을 덮지 못하므로 닫지 않는다.
- **겹친 창(iOS·Android):** 바깥 창을 내리면 그 안에서 연 오버레이를 먼저 닫고, 마지막 하나가 창을 내리고 퇴장까지 마친 뒤 바깥 창을 내린다.
  화면을 떠날 때도, 소유자가 바깥만 닫을 때도, 공급자가 없어도 같다. 안쪽 소유자에게는 닫으라고 묻지 않으며, `open`이 남아 있으면 바깥이 다시 열릴 때 함께 보인다.
  iOS의 UIKit은 위에 창이 떠 있는 창을 내리라는 요청을 위의 창만 내리라는 뜻으로 받아 빈 창을 남긴다. 두 플랫폼 모두 창이 내려가면 안의 화면이 언마운트되어, 퇴장 중이던 안쪽 확인의 결과가 틀어진다.
  - 안쪽 창은 `visible`이 커밋될 때부터 센다. `onShow`는 등장 애니메이션이 끝나야 와서 늦다.
  - 창이 내려간 사실은 `internal/overlay-containment.tsx`의 `useOverlayWindow` 한 곳이 `onDismiss`로 한 번 알린다. Android에서도 같다. iOS가 알려 주지 않으면 400ms 뒤에 알린다. 다른 오버레이는 자기 대기 타이머를 두지 않는다.
  - **처리 중인 확인:** RN `Modal`은 투명해도 떠 있는 동안 모든 터치를 받는다. 그래서 처리 중이라고 바깥 창을 붙잡지 않는다. 확인창은 언마운트하고, **그 질문은 물어본 바로 그 오버레이가 다시 뜰 때까지만 보관한다.**
    - 다시 떴을 때 함께 마운트된 같은 문구의 확인창이 이어받는다. 이어받지 않은 질문은 그때 끝낸다. 열린 확인창이 다른 질문을 띄웠으면 말없이 끝내고, 아니면 소유자에게 닫기를 요청한다.
    - 그 오버레이가 언마운트되거나 화면의 대상이 바뀌면 돌아올 자리가 없으므로 바로 닫기를 요청한다. 시트 안의 시트는 바깥 시트가 내려가면 언마운트되므로 여기에 해당한다.
    - 닫기 요청은 `onOpenChange(false, { reason: "programmatic", moved: true })` 한 번이다. 작업은 계속되고 결과는 `onResult`(`left: true`)로 온다.
    - 보관된 동안 성공하면 `onOpenChange(false, confirm)`과 `onResult`(`left: true`)를 보낸다.
  - **늦은 `onShow`:** 닫기 시작한 뒤에 온 `onShow`는 등장·초점·제품 `onShow`를 모두 건너뛴다. 퇴장 애니메이션을 끊으면 창이 남아 터치를 막는다.
  - `ImageViewer`도 바로 언마운트하지 않고 `visible`을 먼저 내려 이 순서를 따른다. 닫히는 동안 사진은 닫기 직전 것을, `actions`는 최신 것을 그린다.
  - 소유자가 바깥 창을 통째로 언마운트하면(`{open ? <ImageViewer open /> : null}`) 기다릴 창이 없어 순서를 지키지 못한다. 관문을 거치지 않는 창이 하나라도 있으면 이 순서가 깨진다.
- **시스템 창(iOS, 네이티브 수정 필요):** 시트에서 연 공유 창·사진 선택기·카메라는 HJM이 세지 못한다. 그 상태에서 화면을 떠나면
  시스템 창만 내려가고 빈 시트 창이 새 화면의 터치를 막는다. JS에서는 시스템 창이 떠 있는지 알 수 없어 네이티브에서 고친다.
  - **빈 창:** React Native 상류 수정 [`f20f857241`](https://github.com/facebook/react-native/commit/f20f857241)을 앱의 0.88 패치에 넣는다. 위에 다른 창이 있으면 자기를 띄운 쪽에 dismiss를 보내 함께 내린다.
    HJM 창끼리 겹친 경우도 이 수정이 UIKit 쪽에서 풀지만, 앱에 들어가기 전에는 위의 안쪽부터 내리는 순서가 맡는다.
  - **끝나지 않는 사진 선택기:** 프로그램이 내린 선택기는 expo-image-picker가 결과를 주지 않아 `busy`가 풀리지 않는다. 결과 없이 사라진 선택기를 취소로 끝내도록 expo-image-picker를 고친다.
  - **공유 창:** `Share.share`·`shareAsync`의 Promise가 끝나는지는 기기에서 확인한 뒤 수정 여부를 정한다.
  - 두 수정이 든 빌드 전에는 시트를 연 채 시스템 창을 띄우는 앱에 공급자를 연결하지 않는다. 2026-12-24 다에리 개발 빌드(RN 0.88.0, 패치 다섯 개)의 사본에
    연결해 iPhone 17 Pro iOS 27.0 시뮬레이터에서 확인했다: 시트·공유 창·사진 선택기를 띄운 채 이동해도 빈 창이 남지 않는다. 앱 저장소에는 아직 넣지 않았다.
    편지 메뉴를 연 채 다른 편지로 이동, iPad, RTL, 동작 줄이기, 출시 빌드, 실기기는 확인하지 않았다.
- **AlertDialog 결과:** 답은 답한 순간의 렌더에 있던 `onResult`로 간다. `left`도 답한 때를 기준으로 정한다. A를 확인한 뒤 화면이 B로 바뀌어도 B의 콜백이 받지 않는다.
- **닫기 거절:** 닫기를 요청한 호출의 상태 변경이 커밋된 때에도 `open`이면 거절이다. 0ms 타이머나 microtask로 판정하지 않는다.
  렌더보다 먼저 돌면 확인한 답이 취소로 바뀐다. `AlertDialog`·`Sheet`·`Dialog`와 Web이 같다.
- **대상이 바뀐 닫기:** `onOpenChange` detail에 `moved: true`가 함께 온다. 소유자는 가려진 닫기만 거절할 수 있다. 이전 대상의 창을 새 대상 위에 다시 띄우지 않는다.
- **닫힘 완료:** 창의 `visible`이 실제로 내려가고 `useOverlayWindow`가 해제를 알린 뒤에 완료를 알린다. 안쪽 창을 기다리는 동안 먼저 알리면 소유자가 창을 언마운트해 순서가 깨진다.
- **떠났는지 판정:** 화면의 `active`나 대상이 실제로 달라졌을 때만 떠난 것으로 센다. Suspense 대체 화면이나 Activity 숨김은 화면 이동이 아니다.
- **AlertDialog 수정:** 처리 중인 확인을 소유자가 강제로 닫으면 층 해제·초점 복귀·다시 열기가 빠지던 결함을 같이 고쳤다. 결과는 Web처럼 `interrupted`다.
- **기기 확인 전:** 겹친 창의 순서(안쪽 창이 뜨는 도중에 바깥을 닫는 경우, 시트 안 `ImageViewer`를 연 채 이동하고 `onDismissComplete`에서 시트를 언마운트하는 경우 포함), 400ms 상한, 애니메이션 없이 바로 내려가는 창(`ImmersiveOverlay`, 감속 모션의 `ImageViewer`·메시지 반응)은 기기에서 확인한다.
