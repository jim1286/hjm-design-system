---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

`GridReveal`을 열 때 완성된 그림이 잠깐 보였다가 지워지고 칸 등장이 시작되던 것을 고쳤다. 안쪽 `Image`가 다 불러올 때까지 자기 그림을 가린다. 불러오기에 실패하면 대체 표시가 바로 보이고, 동작 줄이기와 `active={false}`에서는 가리지 않는다.
