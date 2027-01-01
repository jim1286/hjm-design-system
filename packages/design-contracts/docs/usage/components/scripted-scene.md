# ScriptedScene

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.11.2 이후)
- 검토일: 2027-01-01
- 근거: `src/scripted-scene.ts`(`scriptedSceneRecipe`, `resolveSceneScript`, `sceneSeg`). 독립 계약 문서 없음(supplemental)
- 스토리북: `배포/컴포넌트/시각 효과/한 번 재생하는 장면`

## 언제 쓰나

제품의 중요한 순간을 **한 번** 보여 줄 때 쓴다. 표가 인쇄돼 나오거나 편지가 열리거나 보낸 것이 떠나는 장면이다.
주인공은 그 제품의 실제 물건이고 움직임은 그 물건이 움직이는 방식이다. HJM은 시계, 순간 알림, 눌러서 넘기기, 퇴장,
백그라운드 정지, 모션 줄이기, 읽어 주기, 그림 오류 격리를 맡고 그림·색·문구·시간표는 제품이 공급한다.

베타(개발 소스·미게시) API다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 앱을 켤 때의 장면 | [LaunchScene](launch-scene.md) |
| 저장·좋아요처럼 자주 하는 일의 결과 | [Toast](toast.md), [ContentTransition](content-transition.md) |
| 끝난 뒤 다음 행동을 고르는 화면 | [CompletionScreen](completion-screen.md) |
| 같은 자리의 내용이 바뀔 때 | [ContentTransition](content-transition.md) |
| 기다리는 동안 계속 도는 표시 | [Progress](progress.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ScriptedScene` | 배치·넘기기·읽어 주기까지 맡는 껍데기. 베타 | `@hjmds/react/scripted-scene` | `@hjmds/react-native/scripted-scene` |
| `useSceneClock` | 시계만. 배치와 접근성을 화면이 이미 가질 때 | 같은 경로 | 같은 경로 |
| `sceneSeg`·`sceneBump`·`sceneOvershoot` | 시각을 0~1로 바꾸는 함수(Native에서는 worklet) | 같은 경로 | 같은 경로 |
| `useSceneFrame` | 프레임마다 스타일을 쓰는 hook | 같은 경로 | 없음(`useAnimatedStyle`) |

Native는 `react-native-reanimated`와 `react-native-worklets`(optional peer)가 필요하다. root에서 export하지 않는다.

## 최소 사용 예

```tsx
// Native
import { ScriptedScene, sceneSeg, type SceneClock } from "@hjmds/react-native/scripted-scene";

const beats = { out: 900, torn: 1200 };

<ScriptedScene durationMs={2600} beats={beats} leaveMs={420} ground={veil}
  announcement={t("pass.printed")} skipLabel={t("common.close")}
  reducedCue="torn" onCue={(beat) => beat === "torn" ? haptic.success() : haptic.tick()} onDone={close}>
  {(clock) => <Pass clock={clock} />}
</ScriptedScene>

function Pass({ clock: { t, leave } }: { clock: SceneClock }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -200 * (1 - sceneSeg(t.value, 0, 900)) + 400 * leave.value }] }));
  return <Animated.View style={style}><PassArt /></Animated.View>;
}
```

```tsx
// Web: 그림 안에서 useAnimatedStyle 대신 useSceneFrame을 쓴다.
useSceneFrame(clock, (t, leave) => {
  if (ref.current) ref.current.style.transform = `translateY(${-200 * (1 - sceneSeg(t, 0, 900)) + 400 * leave}px)`;
});
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `durationMs` | ms | 필수 | 마지막 그림을 읽을 시간까지 포함한다 |
| `beats` | `{ 이름: ms }` | 없음 | `0..durationMs` 밖이면 오류를 던진다 |
| `onCue` | `(beat) => void` | 없음 | 시계가 지날 때 한 번씩. 넘겨서 지나치지 않은 순간은 부르지 않는다 |
| `placement` | `overlay` · `inline` | `overlay` | `inline`은 자리를 차지하고 마지막 그림이 남는다 |
| `announcement` | 문장 | 필수 | 시작할 때 한 번 읽는다 |
| `skipLabel` | 문구 | 없음 | 주면 전체가 넘기기 버튼이 된다. 없으면 넘길 수 없다 |
| `leaveMs` | ms | 0 | 부품이 빠져나가는 시간. `leave`가 0에서 1로 간다 |
| `reducedCue` | beat 이름 | 없음 | 모션 줄이기에서 시작할 때 부르는 하나(결과 햅틱) |
| `holdMs` | ms | 1540 | 모션 줄이기에서 완성된 그림을 두는 시간 |
| `active` | boolean | true | `false`면 그 자리에서 멈춘다 |
| `beforeReveal` | `(resume) => void` | 없음 | 아래 화면이 아직 가려져 있을 때 할 일. 끝나면 `resume()` |
| `onDone` | `() => void` | 없음 | 끝나거나 넘긴 뒤 한 번 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | `overlay`는 Native에서 부모, Web에서 화면 전체를 덮는다. `inline`은 그림 크기 | `scripted-scene.tsx` |
| 간격 | 없음. 그림이 안전 영역을 직접 비운다 | 없음 |
| 순서·정렬 | Native `overlay`는 화면 내용 **뒤에** 형제로 둔다. 그림은 가운데 | `scripted-scene.tsx` |
| 고정·스크롤 | `overlay`는 스크롤 영역 밖에 둔다 | 없음 |
| 좁은 폭 | 그림의 크기는 제품이 정한다 | 없음 |

## 꼭 지킬 것

- 시간표는 첫 렌더에서 한 번만 읽는다. 다시 재생하거나 다른 시간표를 쓰려면 `key`를 바꾼다.
- `t`가 `durationMs`일 때의 그림이 완성된 모습이어야 한다. 모션 줄이기는 그 그림을 그대로 보여 준다.
- `transform`과 `opacity`만 움직인다.
- 결과를 이 장면에서만 알리지 않는다. 넘긴 사람도 아래 화면에서 같은 내용을 볼 수 있어야 한다.
- 두 번째부터 짧게 보여 줄지는 제품이 정한다. 짧은 시간표를 주거나 장면을 띄우지 않는다.
- 2초를 넘기면 `skipLabel`을 준다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 그리기 | `useSceneFrame`, 숫자 `t`·`leave` | `useAnimatedStyle`, `t.value`·`leave.value` |
| 덮는 범위 | portal로 페이지 전체 | 부모 View. 네이티브 모달 아래 |
| 넘기기 | 누르기, Escape | 누르기, Android 뒤로 가기(`skipLabel`이 없으면 막기만 한다) |
| 모션 줄이기 | provider | provider 또는 기기 설정 |
| 읽어 주기 | `overlay`는 dialog 이름, `inline`은 status | `announceForAccessibility` |

## 함정

- 넘긴 뒤에도 `t`는 퇴장하는 동안 계속 흐른다. `leave`만으로 퇴장을 그린다.
- Android의 TalkBack에는 `accessibilityViewIsModal`이 없어 아래 화면이 계속 읽힐 수 있다. 필요하면 아래 화면을 제품이 숨긴다.

## 근거

Unairplane 표 인쇄, 다에리 편지 열기와 답장 보내기가 각자 만든 시계를 2027-01-01에 모았다.
