---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Web `Menu`의 닫기가 머리에 있어도(`dismissPlacement="header"`) 열 때 초점이 첫 항목에 간다. ×가 초점을 받아 두 곳이 활성처럼 보이고 ↓가 첫 항목을 건너뛰었다. 닫기 버튼에서 ↓는 첫 항목, ↑는 마지막 항목으로 가고, 닫기 버튼에 초점이 있는 동안 항목에는 활성 테두리를 그리지 않는다. 메뉴가 다시 그려져도 닫기 버튼의 초점을 빼앗지 않는다. 머리 닫기 버튼의 초점 테두리 아래쪽이 목록에 가려지던 것도 고쳤다.

Web에서 숫자 값이 RTL 화면에서도 제 방향으로 읽힌다. `.934`가 `934.`, `-3`이 `3-`, `99+`가 `+99`로 보였다. 차트 요약·범례·말풍선, 표 칸, 통계, `DescriptionList`, `Text numeric`, `CounterBadge`, `BottomNavigation`·`Sidebar` 배지, `Slider`, `Rating`, `ListRow`의 끝 값, `NumberField`에 적용된다. 정렬은 그대로다.

`RadarChart`의 긴 축 이름이 그래프가 놓인 폭 밖으로 나가지 않는다. 이름은 `size`가 아니라 놓인 폭 전체를 쓰고, 그래도 모자랄 때만 도형을 60%까지 줄인 뒤 이름을 줄인다. 부모에게 요구하는 폭은 `size` 그대로다. 화면 읽기 설명은 전체 이름을 읽는다. 한 계열일 때 맨 위 축의 값이 도형 꼭짓점과 겹치던 것도 고쳤다. `resolveRadarGeometry`에 선택 입력 `axisLabels`와 결과 `drawnLabel`을 더했다.
