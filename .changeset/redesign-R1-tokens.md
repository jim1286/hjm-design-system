---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

전면 개편의 토큰을 넣었다. 스프링 다섯(`press`·`release`·`move`·`settle`·`sheet`)과 Web `linear()` 곡선을 계산하는 `sampleSpring`·`springSettleDuration`·`resolveSpringCurve`, 눌림 크기 `pressScale`·`resolvePressScale`, `overlayMotion`·`progressMotion`·`skeletonMotion`, 단계별 자간을 추가했다. 기존 이름은 그대로다.

값이 바뀌어 화면이 달라진다: 입력칸 윤곽 `borderControl`이 옅어지고(`#8b95a1` / `#6b7684`), 안내 색이 보라에서 브랜드 계열로, 차트 첫 계열이 브랜드 색으로 바뀐다. 배경막은 밝은 테마 0.4·어두운 테마 0.6이고, 입력칸 높이 48, 큰 버튼 56, `layout.sectionGap` 32다.
