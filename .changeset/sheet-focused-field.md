---
"@hjmds/react-native": patch
---

Native `Sheet`의 `scrollable` 본문(`keyboardAvoidance` 켬)이 포커스된 입력칸 전체를 `footer`와 키보드 위로 스크롤한다. 키보드가 떠 있는 채 옮긴 초점, 늘어나는 여러 줄 입력, 키보드로 줄어든 본문에서도 따라간다. 시트가 키보드만큼 올라가기만 해서 아래쪽 칸이 저장 버튼 밑에 남던 결함(2026-12-13 Utilverse)을 고쳤다. `NumberField`도 라벨·도움말/오류 줄까지 필드 전체가 보이도록 잰다.
