---
"@hjmds/design-contracts": patch
"@hjmds/react-native": minor
---

Native `ScreenLayout`의 당겨서 새로고침이 당긴 거리를 제품 표시에 알려 준다. `loadingIndicator` 안에서 `useScreenRefreshPull()`이 `pull`(Animated.Value, pt)과 `refreshing`을 주고, `scroll="content"` 목록은 `onScroll`에서 `useScreenRefreshScroll()`로 스크롤을 알린다. 알리지 않는 목록은 지금처럼 새로고침 중에만 표시된다. Android는 본문이 내려오지 않아 거리가 0이다.
