---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

부품 레시피를 새 기준으로 옮겼다. Button에 `weak`·`dangerWeak` tone과 크기별 모서리(10·12·16)를 추가하고, 보조 버튼 윤곽을 옅게 했다. 뜬 면은 그림자나 선 하나로만 구분한다(`resolveSurfaceEdge`). Card 기본 tone은 `default`다. SegmentedControl은 채운 손잡이가, Tabs는 밑줄이 스프링으로 움직이고 Switch는 테두리 없는 트랙에 흰 손잡이를 쓴다(`resolveSwitchThumbColor`). Sheet는 내용 높이가 기본이고 최소 높이 `minSizes`와 당김 저항을 갖는다. NumberField 스테퍼는 누르고 있으면 반복한다.

달력에 기록 점 `calendarRecipe.day.marker`를, 누적 막대에 조각 사이 틈과 바깥 끝만 둥근 `chartBarPath`를 추가했다. 키패드 기능 칸은 흰 면과 옅은 선으로, TagsInput 태그는 테두리 없는 옅은 브랜드 면으로 바뀐다.
