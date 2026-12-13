---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
---

`RevealText`(Native, 베타, `@hjmds/react-native/content-transition`)를 더했다. 뽑기·추첨 결과를 보일 때 후보 글자가 깜빡이며 느려지다(간격 `stagger.step` 40ms → `motion.fast` 120ms, 8프레임) 결과에서 멈추고, 결과는 `contentTransitionMotion.scale`에서 `motion.fast`·`easing.enter`로 놓인다. `revealKey`가 바뀔 때만 다시 돌고 감속 모션·`motion="none"`·앱 비활성에서는 바로 결과를 보인다. 깜빡임은 접근성에서 숨기고 이름은 처음부터 결과다. 계약: `revealTextMotion`·`resolveRevealIntervals`·`resolveRevealFrames`. 2026-12-13 Utilverse 17차 QA에서 뽑은 결과가 바로 나타나 뽑았다는 순간이 없었다.
