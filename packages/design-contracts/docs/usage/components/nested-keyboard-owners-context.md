# NestedKeyboardOwnersContext

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-17
- 근거: Native `src/keyboard.tsx`(`useKeyboardAvoidanceHost`), `src/overlay-region.tsx`, `src/screens.tsx`. 2026-12-08 Utilverse 초안 미리보기에서 `OverlayRegion` 안 시트의 입력을 누르자 바깥 `ScreenLayout`의 footer까지 키보드 위로 올라가 영역이 눌리고 시트의 아래 칸과 버튼이 가려져 추가
- 스토리북: 없음

## 언제 쓰나

제품이 `useKeyboardAvoidanceHost`로 키보드 대응 영역을 직접 만들 때, 그 hook이 돌려준 `nestedOwners`를 이 context로 안쪽에 제공한다.
안쪽 `OverlayRegion`은 자기 입력에 포커스가 있는 동안 키보드를 가져가고, 그동안 바깥 영역은 올라가지 않는다.
반대로 바깥 영역의 입력이 올린 키보드는 바깥 영역 것이라, 영역 안 화면(`ScreenLayout`·`KeyboardAvoiding`)은 여백을 주지도 본문을 스크롤하지도 않는다. 바깥이 올라가며 영역 전체가 이미 키보드 위에 있기 때문이다(2026-12-17 Utilverse 초안 화면: 미리보기 아래 `바꾸고 싶은 점`에 포커스하자 미리보기 화면이 올라가기 전 영역 크기로 겹침을 재 본문을 눌렀다). 영역 입력의 포커스가 키보드 이벤트보다 늦게 와도 영역이 키보드를 가져가는 순간 다시 잰다.
`KeyboardAvoiding`과 키보드 대응을 켠 `ScreenLayout`은 이미 제공하므로 보통 직접 쓸 일이 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 화면을 키보드 위로 올리기 | `ScreenLayout`(기본 `keyboardAvoidance`) 또는 `KeyboardAvoiding` |
| 안쪽 화면이 키보드 여백을 두 번 주지 않게 하기 | [KeyboardAvoidanceContext](keyboard-avoidance-context.md) |
| 영역 안에 오버레이와 키보드를 가두기 | `OverlayRegion`(이 context를 읽는 쪽) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `NestedKeyboardOwnersContext` | 키보드를 가져간 안쪽 영역을 바깥 키보드 대응 영역에 알리는 통로 | 없음 | `@hjmds/react-native/keyboard` |

## 최소 사용 예

```tsx
// Native — 제품이 직접 키보드 겹침을 재서 여백을 주는 영역
import { KeyboardAvoidanceContext, NestedKeyboardOwnersContext, useKeyboardAvoidanceHost } from "@hjmds/react-native/keyboard";

const host = useRef<View>(null);
const { overlap, nestedOwners } = useKeyboardAvoidanceHost(host);

<View ref={host} style={{ paddingBottom: overlap }}>
  <NestedKeyboardOwnersContext.Provider value={nestedOwners}>
    <KeyboardAvoidanceContext.Provider value>{children}</KeyboardAvoidanceContext.Provider>
  </NestedKeyboardOwnersContext.Provider>
</View>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `value` | `{ claim(key, focused) }` | `null`(제공자 없음) | `useKeyboardAvoidanceHost`가 돌려준 `nestedOwners`. 안쪽 영역이 포커스를 얻으면 겹침을 바로 0으로 두고, 놓은 뒤에는 다음 키보드 변화부터 다시 잰다 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 화면에 그리는 것 없음 | React context |
| 간격 | 없음 | 같음 |
| 순서·정렬 | 키보드 여백을 실제로 주는 영역 바로 안쪽에 둔다 | `KeyboardAvoiding` 구현 |
| 고정·스크롤 | 영향 없음 | 같음 |
| 좁은 폭·큰 글자 | 영향 없음 | 같음 |

## 꼭 지킬 것

키보드 여백을 실제로 주는 영역에서만, 그 영역의 `useKeyboardAvoidanceHost`가 돌려준 값을 제공한다. 바깥 대응 영역에 양보하는 안쪽 레이아웃은 제공하지 않는다(`ScreenLayout`도 자기가 키보드를 피할 때만 제공한다). 다른 영역의 값을 넘기면 키보드를 가져간 영역이 엉뚱한 영역을 멈춘다.

`useKeyboardAvoidanceHost`는 겹침 값이 실제로 바뀔 때만 레이아웃 애니메이션을 건다. `LayoutAnimation.configureNext`는 앱 전체의 다음 commit에 걸리므로, 값이 그대로인 키보드 이벤트(안쪽 영역이 가져간 키보드, 올린 것이 없는 내림)에서 걸면 다음에 오는 무관한 레이아웃이 애니메이션된다. 2026-12-17 Utilverse QA에서 입력 중 연 시트의 재배치가 그렇게 늘어나 패널이 사라지고 막만 남았다.
