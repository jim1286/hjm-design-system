# EntryFocusBoundary

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-07
- 근거: 양 renderer `src/screens.tsx`의 `EntryFocusBoundary`(내부 `BottomEntryFocusBoundary` 공개). 2026-12-07 Utilverse 초안 화면에서 화면 머리 아래·작성창 위에 실행 중인 미니앱 미리보기를 넣자, 미리보기 화면의 첫 입력창이 진입 초점을 가져가 화면 위로 키보드가 올라왔다.
- 스토리북: 없음

## 언제 쓰나

어떤 화면 안에 **다른 화면이나 입력 폼을 미리보기처럼 끼워 넣을 때**, 그 안의 `ScreenLayout`·입력창이 진입 초점(`initialFocus`)을 가져가지 못하게 감싼다.
바깥 화면이 진입 초점을 그대로 소유한다. 화면 하단 footer가 이미 쓰던 같은 경계를 공개한 것이다.

베타(개발 소스·미게시) API다. `/screens` 하위 경로로만 내보내며 root에는 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 화면 자체의 진입 초점을 끄기 | `ScreenLayout initialFocus="none"` |
| 화면 하단 고정 버튼 | `ScreenLayout footer`(이미 같은 경계 안) |
| 시트·대화상자 | [Sheet](sheet.md)·[Dialog](dialog.md)가 초점을 소유 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `EntryFocusBoundary` | 안쪽 화면·입력의 진입 초점 차단. 베타 | `@hjmds/react/screens` | `@hjmds/react-native/screens` |

## 최소 사용 예

```tsx
// Web
import { EntryFocusBoundary } from "@hjmds/react/screens";
<EntryFocusBoundary>
  <MiniAppPreview source={draft.source} />
</EntryFocusBoundary>
```

```tsx
// Native
import { EntryFocusBoundary } from "@hjmds/react-native/screens";
<EntryFocusBoundary>
  <MiniAppRuntime source={draft.source} />
</EntryFocusBoundary>
```

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 그리지 않는다. 자식 크기 그대로 | 렌더 결과는 자식뿐 |
| 간격 | 없음 | 같음 |
| 순서·정렬 | 자식 배치를 바꾸지 않는다 | 같음 |
| 고정·스크롤 | 놓인 자리를 따른다 | 같음 |
| 좁은 폭 | 영향 없음 | 같음 |

## 꼭 지킬 것

- 사용자가 직접 누른 입력창은 평소처럼 초점을 받는다. 막는 것은 화면 진입 때 자동으로 주는 초점뿐이다.
- 바깥 화면 전체를 감싸지 않는다. 그러면 그 화면의 진입 초점도 사라진다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 막는 것 | 안쪽 화면 진입 초점 이동 | 안쪽 첫 입력창 자동 초점(키보드) |
