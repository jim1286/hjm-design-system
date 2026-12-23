---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
---

Web `Carousel`을 터치로 옆으로 밀면 앱처럼 한 장 넘어간다(44 이상, RTL은 반대). 세로 스크롤과 링크 누르기는 그대로이고, 슬라이드 안의 가로 스크롤 영역·입력 요소·동영상 조작부·안쪽 Carousel과 `touch-action`으로 가로 끌기를 맡은 내용(색 영역·Splitter·차트·그림판 등)에서 시작한 밀기는 그쪽이 받는다. 슬라이드에 손을 대면 자동 넘김이 멈춘다. 그 밖에 슬라이드가 가로 끌기를 직접 쓰면 Native와 같은 `swipeEnabled={false}`로 끈다.
