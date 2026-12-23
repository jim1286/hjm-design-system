# OverlayScopeProvider

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-23
- 근거: [화면을 떠난 창](../../overlay-stack.md#화면을-떠난-창--overlayscopeprovider-2026-12-23-native-개발-소스미게시), Native `src/overlay-scope.tsx`. 2026-12-23 Diairy에서 편지의 메뉴를 연 채 알림으로 다른 편지에 가면 메뉴가 새 편지 위에 남아, 차단이 다른 사람에게 적용될 수 있었다.
- 스토리북: 없음

## 언제 쓰나

화면 이동이 있는 Native 앱의 **루트에 한 번** 둔다. 시트·메뉴·대화상자를 연 화면이 가려지거나 다른 대상으로 바뀌면 그 창이 함께 닫힌다.
iOS는 새 화면을 올려도 이미 떠 있는 창(`Modal`)을 그대로 두므로, 공급자가 없으면 창이 새 화면 위에 남는다.

HJM은 라우터를 알지 못한다. 제품이 쓰는 라우터의 context와 focus hook을 넘긴다. 개발 소스·미게시 API다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 화면이 하나뿐인 앱 | 두지 않는다. 없으면 지금과 똑같이 동작한다 |
| 어느 화면에서나 떠 있어야 하는 창(루트 레이아웃의 필수 안내) | 라우트 밖에 선언한다. 닫히지 않는다 |
| 화면 일부에 남의 UI를 가두기 | `OverlayRegion`([담긴 표시](../../overlay-stack.md#담긴-표시--overlayregion-2026-12-08-native-개발-소스미게시)) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `OverlayScopeProvider` | 기본 — 창이 자기 화면의 상태를 읽는 방법을 준다 | 없음 | `@hjmds/react-native/overlay-scope` |
| `createRouteOverlayScope` | 함께 쓰는 함수 — 라우터의 context·focus hook으로 `useScope`를 만든다 | 없음 | `@hjmds/react-native/overlay-scope` |

## 최소 사용 예

```tsx
// Native — 모듈 최상위에서 한 번 만든다
import { createRouteOverlayScope, OverlayScopeProvider } from "@hjmds/react-native/overlay-scope";

// NavigationRouteContext와 useIsFocused는 앱이 실제로 쓰는 라우터의 같은 패키지에서 가져온다.
const useScope = createRouteOverlayScope({ RouteContext: NavigationRouteContext, useIsFocused });

<OverlayScopeProvider useScope={useScope}>
  <Stack />
</OverlayScopeProvider>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `useScope` | `() => { active: boolean, id?: string } \| null` | — (필수) | 창이 선언된 자리에서 hook으로 불린다. 모듈 상수여야 한다. `null`이면 그 창은 화면에 속하지 않는다 |
| `createRouteOverlayScope`의 `RouteContext` · `useIsFocused` | 라우터의 라우트 context · focus hook | — (필수) | 둘은 같은 라우터 패키지의 것이어야 한다 |
| `createRouteOverlayScope`의 `targetParams` | `{ [라우트 이름]: 검색 파라미터 이름[] }` | 없음 | 경로 파라미터(`[id]`)는 저절로 대상이 된다. 화면이 보여 주는 대상을 검색 파라미터로 받는 라우트만 적는다. 적지 않은 파라미터는 바뀌어도 창이 닫히지 않는다(시트 안에서 필터를 `setParams`로 바꾸는 경우) |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 그리지 않는다. 자식 크기 그대로 | context만 준다 |
| 간격 | 없음 | 같음 |
| 순서·정렬 | 내비게이터 바깥, 앱 루트. `HjmNativeProvider`와의 순서는 상관없다 | 창마다 자기 자리에서 라우트를 읽는다 |
| 고정·스크롤 | 영향 없음 | 같음 |
| 좁은 폭 | 영향 없음 | 같음 |

## 꼭 지킬 것

- 화면을 떠나면 창은 `onOpenChange(false, …)`를 `programmatic` 이유로 한 번 부른다. 소유자가 거절해도 창은 보이지 않고, 돌아오면 다시 보인다. 쓰던 내용을 지키려면 이렇게 거절한다.

  ```tsx
  onOpenChange={(next, { reason, moved }) => {
    if (!next && reason === "programmatic" && !moved && dirty) return;
    setOpen(next);
  }}
  ```

- `moved: true`는 같은 화면이 다른 대상을 보여 준다는 뜻이다. **이때는 거절하지 않는다.** 돌아올 자리가 없어 창은 계속 숨어 있고, `open`이 `true`로 남으면 새 대상에서 다시 열 수 없다. 초안을 남기려면 닫고 입력값만 이전 대상의 것으로 보관한다. Menu처럼 이유만 받는 창은 거절하지 않는다.
- 숨은 동안 시트의 `children`은 마운트 해제된다. 지킬 입력값은 시트 밖의 상태에 둔다.
- 처리 중(`busy`)인 창과 닫을 수 없는 대화상자는 묻지 않고 숨겼다가 돌아오면 다시 보인다. 처리 중이던 확인은 뒤에서 계속되고, 성공하면 그대로 닫히며 실패하면 돌아왔을 때 오류를 보인다. 시트 안에서 연 `AlertDialog`도 같다. 시트가 내려가 확인창이 언마운트되어도 작업과 답은 남고, 시트가 다시 보일 때 확인창이 함께 마운트되면 이어받는다. 시트 안의 시트에서 물은 질문은 바깥 시트까지 내려가면 이어받지 않고 바로 `moved: true`로 닫기를 요청받는다. 이어받을 질문은 문구로 찾으므로 대상이 다르면 문구에 대상을 드러낸다. 버튼의 Promise를 기다리는 `Dialog`의 `actions`는 이어받지 않는다. 화면의 대상이 바뀌면 돌아올 자리가 없으므로 이것들도 처리가 끝난 뒤 한 번 `moved: true`로 닫기를 요청받는다. 시트가 내려가 보관된 `AlertDialog`는 처리가 끝나기 전에 바로 요청받고, 결과는 끝난 뒤 `onResult`로 온다(실패하면 `cancelled`·`programmatic`).
- 고른 직후 화면이 바뀌면 닫힌 뒤의 행동(`onActionAfterDismiss`, 상황별 메뉴의 `onAction`, 사진 출처)은 실행되지 않고 초점도 옮기지 않는다.
- Sheet `onDismissComplete`에서 화면을 옮기거나 다른 창을 열 때는 `left`가 없을 때만 한다. `left: true`는 다른 화면이 앞에 있다는 뜻이다. AlertDialog `onResult`의 두 번째 인자도 같다.
- iOS에서 시트를 연 채 공유 창·사진 선택기 같은 시스템 창을 띄우는 앱은 React Native 상류 수정이 들어간 빌드에서만 연결한다. 사진 선택기를 쓰면 expo-image-picker 수정도 함께 넣는다. 이유와 조건은 [시스템 창](../../overlay-stack.md#화면을-떠난-창--overlayscopeprovider-2026-12-23-native-개발-소스미게시)에 있다.
- 라우터에 따라 context 객체가 다르다. 다른 패키지의 context를 넘기면 라우트를 찾지 못해 창이 닫히지 않는다. 도입할 때 창을 연 채 알림이나 링크로 이동해 확인한다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 화면 이동 때 창 | 해당 없음 | 공급자가 있으면 연 화면과 함께 닫힌다 |
