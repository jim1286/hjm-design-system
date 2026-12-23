---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

이동 중에 다시 바꿔도 움직임이 지금 보이는 자리에서 이어진다.

- `Tabs` Native `gooey`: 빠르게 연달아 누를 때 표시선이 직전 출발 자리로 한 프레임 되돌아가지 않는다.
- `Tabs` Native `gooey`, Web `slide`·`gooey`: 이동 중 탭의 폭이나 자리가 다시 재져도 끝으로 건너뛰지 않는다.
- `ListMotion`: 줄을 뺄 때 `List` 카드가 먼저 줄어 마지막 줄이 잘리던 것을 고쳤다. 높이를 마지막 줄 아래에서 붙잡아 줄과 함께 줄인다.
- `ListMotion`: 움직이거나 나타나는 중인 줄을 지우면 새 자리가 아니라 보이던 자리와 진하기에서 흐려진다. Native에서 곧바로 다시 넣은 줄은 처음부터 나타난다.
- `ListMotion` Native: 넣기·빼기·순서 바꾸기의 첫 프레임에 줄이 새 자리로 튀지 않는다.
