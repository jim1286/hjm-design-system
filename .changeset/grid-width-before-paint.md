---
"@hjmds/react-native": patch
"@hjmds/design-contracts": patch
---

여백 안에 놓인 React Native `Grid`가 첫 몇 프레임 동안 창 너비로 그려져 오른쪽이 잘리던 것을 고쳤다. 첫 화면을 그리기 전에 실제 폭을 잰다. `Grid` 칸 안에 놓인 `Grid`·`StatisticGroup`·`DescriptionList`·`CellGrid`도 칸 폭이 정해지면 다시 재서 첫 화면부터 맞는다. `onLayoutResolved`는 폭이 확정된 뒤에만 부른다.
