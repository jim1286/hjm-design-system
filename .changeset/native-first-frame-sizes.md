---
"@hjmds/react-native": patch
"@hjmds/design-contracts": patch
---

React Native에서 자기 폭이나 높이를 재는 부품이 첫 몇 프레임 동안 비어 있거나 다른 크기로 보였다가 바뀌던 것을 고쳤다. 첫 화면을 그리기 전에 잰다. 대상: `ImageChoiceGroup`, `ShareSheet`, `Pagination`, `VirtualList`, `Slider`, `ImageComparison`, `ActivityHeatmap`, `Masonry`, `CollectionRail`, `DataTable`, `JourneyProgress`, `ProportionBar`, `ColorSwatchPicker`, `FieldGroup`, `Agreement`, `AuthScreenLayout`, `SpinWheel`, `SwipeDeck`, `TimerDisplay`, 차트, `BottomNavigation`, `IconTile`, `ListRow`, 점선 `Divider`, `DrawingEditor`, `ImageViewer`, 원형 사진 자르기. `ComparisonTable` 막대, `ColorPicker` 손잡이, `SegmentedControl`·`Tabs`의 전체 폭은 재지 않고 배치만으로 정한다. 숨은 자리에서 온 0은 크기로 쓰지 않고 보일 때 다시 잰다.
- 같은 화면에 비활성 버튼 등 멈춘 값을 다시 쓰는 부품이 있으면 폭을 재기 전 화면이 먼저 보이던 문제를 고쳤다. 등장 효과가 있는 `FloatingActionButton` 글자, `ContentTransition`의 `enterOnMount`, `TypingIndicator`는 첫 프레임부터 시작 모습으로 그린다.
