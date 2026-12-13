# TimerDisplay

- 단계: 컴포넌트
- 상태: 배포
- 지원: Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-13
- 근거: `src/timer.ts`(`timerRecipe`·스냅숏 순수 함수·`resolvePhasedTimer`), Native `src/timer.tsx`, 고리 `src/internal/progress-ring.tsx`
- 스토리북: 없음

## 언제 쓰나

카운트다운(고리)·스톱워치(숫자)·단계 반복 타이머(집중 → 쉬는 시간)의 **남은·지난 시간을 보여 줄 때** 쓴다.
상태는 제품이 저장하는 스냅숏 하나다. 값은 틱을 세지 않고 벽시계와 스냅숏의 차이로 읽으므로 화면이 꺼졌다 켜지거나 앱이 돌아와도 맞다.

베타(개발 소스·미게시) API다. 독립 하위 경로로만 내보내며 root에는 없다. Web renderer는 아직 없다(D4).

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 작업 진행률(0~100) | [Progress](progress.md) `shape="circular"` |
| 길이를 **입력**받음 | [NumberField](number-field.md)의 DurationField |
| 단계별 재생 위치 | [Steps](steps.md)의 StepPlayer |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `TimerDisplay` | 시간 표시. 베타 | 없음 | `@hjmds/react-native/timer` |
| `TimerDisplayProps`·`TimerDisplayTone`·`TimerSnapshot`·`TimerPrecision`·`TimerPhaseTone` | 타입 | 없음 | 같은 경로 |
| `idleTimer`·`startTimer`·`pauseTimer`·`resetTimer`·`settleTimer` | 스냅숏 옮기기 | 없음 | `@hjmds/design-contracts/components/timer` |
| `timerElapsedMs`·`timerRemainingMs`·`splitTimerValue`·`timerNextChangeMs` | 읽기·자리 나누기·다음 바뀌는 시각 | 없음 | 같은 경로 |
| `resolvePhasedTimer`·`nextTimerPhase`·`validateTimerPhases` | 단계 반복 | 없음 | 같은 경로 |
| `timerRecipe`·`validateTimerSnapshot`·`validateTimerDuration` | 고리·숫자 규격, 검증 | 없음 | 같은 경로 |

## 최소 사용 예

Web: 없음.

```tsx
// Native
import { TimerDisplay } from "@hjmds/react-native/timer";
import { idleTimer, startTimer, pauseTimer, settleTimer } from "@hjmds/design-contracts/components/timer";
const [snapshot, setSnapshot] = useStored("egg", idleTimer); // 제품의 저장소
<TimerDisplay
  label={t("timer.egg")}
  snapshot={snapshot}
  durationMs={6 * 60_000}
  active={screenFocused}
  formatAccessibleValue={(ms) => t("timer.remaining", { minutes: Math.floor(ms / 60_000), seconds: Math.ceil(ms / 1000) % 60 })}
  statusLabels={{ running: t("timer.running"), paused: t("timer.paused"), finished: t("timer.finished") }}
  onFinish={() => setSnapshot((s) => settleTimer(s, 6 * 60_000, Date.now()))}
/>
// 화면 footer의 주 행동: setSnapshot((s) => s.status === "running" ? pauseTimer(s, Date.now()) : startTimer(s, Date.now()))
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `label` | string | 필수 | 접근성 이름. 그리지 않는다 |
| `snapshot` | `TimerSnapshot` | 필수 | 제품이 가진 상태(controlled) |
| `durationMs` | number | 없음 | 주면 카운트다운, 빼면 스톱워치. 1초 이상 100시간 미만 |
| `presentation` | `"ring"` · `"digits"` | 카운트다운 `ring`, 스톱워치 `digits` | 스톱워치에 `ring`이면 `TypeError`(채울 끝이 없다) |
| `size` | `"medium"` · `"large"` | `"large"` | 고리 160/232, 두께 8/10. 자리가 그보다 좁을 때만 자리 폭까지 줄어든다 |
| `precision` | `"seconds"` · `"centiseconds"` | 카운트다운 `seconds`, 스톱워치 `centiseconds` | 카운트다운은 올림(끝나기 전까지 `0:01`), 스톱워치는 내림 |
| `tone` | `TimerDisplayTone`(= Progress tone) | `"brand"` | 고리 색. `phase.tone`이 있으면 그것 |
| `phase` | `{ label; index; count; tone? }` | 없음 | 숫자 위 한 줄(`caption`, muted)과 고리 아래 `count`개의 점(PageIndicator 점) |
| `formatAccessibleValue` | `(ms) => string` | 필수 | 화면 읽기용 값 |
| `statusLabels` | `{ running; paused; finished }` | 필수(`announceStatus={false}`면 생략 가능) | 상태가 바뀔 때 한 번 알린다 |
| `announceStatus` | `boolean` | `true`(`timerRecipe.defaults.announceStatus`) | `false`면 상태 변화를 알리지 않는다. `announceRemainingAt`은 그대로 알린다(개발 소스·미게시 2026-12-13) |
| `announceRemainingAt` | `readonly number[]` | `[]` | 카운트다운이 이 값(ms)을 지날 때 한 번 알린다 |
| `active` | boolean | `true` | `false`(화면이 초점을 잃음)면 틱·고리 움직임·콜백이 없다. 앱이 백그라운드여도 같다 |
| `onFinish` | `() => void` | 없음 | 카운트다운이 0에 닿으면 `startedAt`마다 한 번. 마운트·복귀 때 이미 지났으면 그때 한 번 |

### 한 화면에 여러 개(`announceStatus`)

스톱워치 본 시계 아래 랩 줄처럼 같은 스냅숏을 보는 표시가 여럿이면 상태가 바뀔 때마다 표시 수만큼 "일시정지"가 대기열에 쌓였다
(2026-12-13 Utilverse QA). 상태를 대표하는 표시 하나만 기본값으로 두고 나머지에 `announceStatus={false}`를 준다.
`false`인 표시는 `statusLabels`를 받지 않아도 된다. 각 표시의 `timer` 역할·이름·값은 그대로라 초점을 옮기면 값이 읽힌다.

```tsx
<TimerDisplay label={t("stopwatch.total")} snapshot={snapshot} formatAccessibleValue={speak} statusLabels={statusLabels} />
{laps.map(lap => <TimerDisplay key={lap.id} label={lap.label} snapshot={lap.snapshot} size="medium" formatAccessibleValue={speak} announceStatus={false} />)}
```

## 상태와 모습

| 상태 | 고리 | 숫자 |
| --- | --- | --- |
| `idle` | 가득 찬 고리 | 전체 시간 |
| `running` | 시계 방향으로 연속해서 줄어든다 | 초 경계마다(100분의 1초는 33ms마다) |
| `paused` | 멈춘 자리 | 멈춘 값, `muted` |
| `finished` | track만 | `0:00` |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 자리 폭을 채우고 고리는 가운데. 고리는 레시피 크기의 정사각형이 제 크기를 갖고, 자리가 더 좁을 때만 그 폭으로 줄어든다. 부모의 측정 폭을 읽지 않으므로 내용 크기로 정해지는 부모(가운데 정렬 스택·가로 줄) 안에서도 같은 크기다. 2026-12-13 내용 크기 부모에서 시작 전 24pt·시작 뒤 110pt로 접히던 결함을 이렇게 고쳤다. 호는 정사각형이 배치된 뒤 그 크기로 그린다 | `timerRecipe.ring`, `timer.tsx` `TimerRing` |
| 간격 | 고리와 점 사이 `spacing.sm` 8, 단계 이름과 숫자 사이 `spacing.xs` 4 | `timerRecipe.gap`·`phase.gap` |
| 순서·정렬 | 단계 이름 → 숫자(고리 안) → 점 | `timer.tsx` |
| 고정·스크롤 | 본문과 함께 스크롤된다. 주 행동은 화면 footer에 고정 | 없음 |
| 좁은 폭 | 고리가 자리 폭으로 줄고 숫자는 한 줄을 유지하며 글자가 줄어든다 | `adjustsFontSizeToFit` |

## 꼭 지킬 것

- 시작·멈춤·기록 버튼은 넣지 않는다. 주 행동은 화면의 `ScreenLayout.footer`가 갖는다.
- 스냅숏은 저장한다. 값은 `Date.now()`와의 차이라 화면이 쉬어도 맞는다. 기기 시각을 사용자가 바꾸면 값이 튄다(뒤로 간 경우만 0 아래를 막는다).
- 숫자: `numeric="tabular"`. `large`는 `heroNumeric` 44/52(Statistic hero와 같은 예외), `medium`은 `title`. 1시간 이상이면 `h:mm:ss`.
- 틱: `seconds`는 다음 바뀌는 시각까지의 `setTimeout`을 매번 다시 건다(`setInterval` 밀림 없음). `centiseconds`는 animation frame에서 33ms 이상 지났을 때만 숫자 하나를 다시 그린다.
- 고리: 남은 시간만큼의 선형 `Animated.timing` 하나(SVG 속성이라 JS driver). 멈춤·재개·길이 변경은 스냅숏이 주는 지금 값에서 이어 간다. 평면 한 색, 끝은 둥글게.
- 동작 줄이기: 고리가 초마다 한 칸씩 움직인다.
- 접근성: 루트 하나가 `timer` 역할·이름·값을 가진다. 값은 매 초 읽지 않는다. 상태 변화(`announceStatus`가 `true`일 때)와 `announceRemainingAt`만 대기열로 알리고 앱이 비활성이면 알리지 않는다. 고리·점은 숨긴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 지원 | 아직 없음(D4) | `@hjmds/react-native/timer` |
| 알림 | — | iOS·Android 모두 `announceForAccessibilityWithOptions(…, { queue: true })` |

## 함정

- 화면 밖에서 끝나는 순간의 알림은 없다. 로컬 알림 예약은 제품의 일이다(D10). 화면 켜 두기도 제품이 정한다.
- `active`에 화면 초점을 넘기지 않으면 뒤에 쌓인 화면의 타이머가 계속 틱한다.
- `onFinish`에서 `settleTimer`로 `finished`를 저장한다. 저장하지 않으면 다음 마운트에서 같은 `startedAt`으로 다시 부른다.

## 근거

- TimerDisplay 추가: 2026-12-08 HJM 확장 설계 §1-1, D12 이름. 시간을 **보여 주는** 컴포넌트가 없었다.
- 고리 하나로 통일(D1): 두 고리 구현은 다음 수정이 한쪽에만 들어간다. `Progress` 원형도 같은 SVG 고리를 쓰며 끝 모양 `butt`·지름·두께를 그대로 넘겨 모양을 유지한다.
