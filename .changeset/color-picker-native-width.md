---
"@hjmds/design-contracts": patch
"@hjmds/react-native": patch
---

Native `ColorPicker`가 자식을 늘리지 않는 부모(`alignItems: 'center'` 등)에서도 가능한 폭을 채운다. 채도 판의 높이를 제한한 뒤로 내용 폭까지 줄었고, 넓은 화면에서 추천 색이 많으면 한 열과 두 열이 끝없이 바뀌었다. 이제 Web처럼 줄바꿈이 열 수를 정해, 가로 ScrollView 안에서도 바뀌지 않고 두 열로 선다.

두 열로 열릴 때 색조·불투명도 손잡이가 막대 밖에 먼저 그려졌다가 제자리로 튀지 않는다.
