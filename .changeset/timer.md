---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`TimerDisplay`(`@hjmds/react-native/timer`, 베타, root 아님)를 추가했다. 제품이 저장하는 스냅숏 하나(`TimerSnapshot`)를 벽시계와의 차이로 읽어 카운트다운은 고리, 스톱워치는 숫자로 보여 준다. 초 정밀도는 다음 바뀌는 시각까지의 `setTimeout`, 100분의 1초는 33ms 간격의 animation frame으로 다시 그리고, `active={false}`·백그라운드·언마운트에서는 타이머를 남기지 않는다. `onFinish`는 `startedAt`마다 한 번이다. 계약 `@hjmds/design-contracts/components/timer`에 순수 함수(`startTimer`·`pauseTimer`·`settleTimer`·`timerRemainingMs`·`splitTimerValue`·`resolvePhasedTimer`·`nextTimerPhase` 등)와 `timerRecipe`를 둔다.

`Progress shape="circular"`는 두 반쪽 테두리 대신 TimerDisplay와 같은 SVG 고리(`internal/progress-ring.tsx`)로 그린다. 지름·두께·끝 모양(`butt`)·12시 시작 방향은 그대로다.
