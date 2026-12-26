---
"@hjmds/react": patch
"@hjmds/react-native": patch
---

`SearchScreen`의 검색 전 본문은 `recentQueries` → `recentSearches` → `suggestedQueries` 순서다. 길이 제한이 없는 `recentSearches` 자리가 위에 있으면 최근 검색이 화면 밖으로 밀렸다. 둘 중 하나만 쓰는 화면은 그대로다.
