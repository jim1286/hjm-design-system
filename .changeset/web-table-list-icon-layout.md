---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Web 표가 좁은 폭에서 낱말을 자르지 않고 자기 상자 안에서 가로로 스크롤된다(DataTable·Table). 머리 칸은 세로 가운데, 다중 선택 칸은 20 사각형이고 묶음 행의 회색 바탕을 없앴다. `tone`을 생략한 Icon은 Button·IconButton·FloatingActionButton·Badge·BottomNavigation 안에서 그 칸의 내용색을 따른다. 프로필로 이동하는 ListRow 아바타가 글자 열을 밀지 않고, AvatarGroup은 아바타 테두리를 지우지 않으며, 짧은 Badge는 접히지 않고, 32보다 작은 원형 Skeleton은 원으로 남는다.

Web의 `small` IconButton 아이콘이 레시피 값 20으로 그려진다(전에는 안쪽 여백 때문에 18로 줄었다). `edge`를 준 Web ghost Button은 투명 테두리를 두 번 세어 1 더 나가던 것을 고쳤다.
