---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

그래프 라벨 폭 어림을 글꼴 파일에서 잰 글자 종류별 폭으로 바꾼다. 한글 라벨은 실제에 가까워져 끝 라벨이 점에서 덜 밀리고 값·이름 칸이 좁아진다. 예전에 실제보다 좁게 세던 W·m·%는 넓어진다. `chartRecipe.axis.labelAdvance`의 `narrow`·`wide`는 글자 종류별 값으로 바뀐다.

Web 그래프가 RTL 화면에서도 라벨을 왼쪽에서 오른쪽 좌표에 그린다. 세로축 숫자가 그림 안으로 들어와 선과 겹치던 문제를 고친다.

산점도의 축 이름 줄도 RTL 화면에서 뒤집지 않는다. 세로축 숫자는 왼쪽인데 이름만 오른쪽에 놓였다. 이름 글자는 저마다의 방향으로 읽힌다.

두 계열 이상을 나란히 세운 세로 `BarChart`에서 `showValues` 글자가 하나라도 다른 막대나 다른 값 글자에 겹치면 그 그래프의 값 글자를 모두 그리지 않는다. `resolveBarGeometry`가 `valueLabelsFit`으로 정하고 Web·Native가 함께 따른다. 한 계열·누적·가로 막대는 그대로다.
