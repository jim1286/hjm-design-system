---
"@hjmds/design-contracts": minor
"@hjmds/react-native": minor
"@hjmds/react": patch
---

모션 규칙의 빈 곳을 채웠다(2026-12-08 HJM 확장 설계 §3).

- `EnterStagger`·`IconTransition`(Native `@hjmds/react-native/content-transition`, 베타): 구획 순차 진입은 마운트 때 한 번, 자식 사이 40ms·6번째에서 멈춤·8 상승(`stagger` 토큰 신설), 동작 줄이기에서는 함께 투명도만. 아이콘 교체는 이전 글리프가 `motion.fast` 동안 줄며 사라지고 새 글리프가 0.8에서 커진다(`contentTransitionMotion.icon`).
- 바뀌는 숫자는 고정폭: Native `CounterBadge`, Native·Web `Progress` 값 글자에 `numeric="tabular"`.
- 토큰 밖 값 정리: SegmentedControl 선택 표시 곡선을 Native·Web 모두 `easing.standard`로(전 ease-out), Native `Link` 눌림 투명도를 `opacity.pressed`로(전 0.72).
- 문서: 모션의 빈도 규칙·스프링 기본값, 둥글기의 동심 규칙(`resolveInnerRadius`).
