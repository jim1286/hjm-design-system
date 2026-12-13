---
"@hjmds/react-native": minor
---

`@hjmds/react-native/embeddability.json`을 추가했다. 공개 export(subpath + 이름)마다 `presentation`(`window`·`contained`·`none`), subpath가 불러오는 선택 peer(`optionalPeers`), 주소를 받는지(`takesAddress`), ref를 주고받는지(`handsOutRef`)를 소스에서 파생해 적는다. 앱 안에 다른 UI를 담는 호스트(Utilverse 미니앱)가 손으로 적던 목록 대신 읽는다. `pnpm api-map:sync`가 만든다.

`OverlayRegion` 안에서 `Grid`·`DescriptionList`·`StatisticGroup`의 breakpoint와 측정 전 폭, `FloatingActionButton` 라벨 최대 폭, `ToastRegion`의 카드 폭·높이가 창 대신 region의 측정 크기를 따른다. region 밖의 동작은 바뀌지 않는다.
