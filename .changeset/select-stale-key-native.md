---
"@hjmds/react-native": patch
---

Native `Select`가 목록에 없는 controlled `selectedKey`를 받아도 `RangeError`를 던지지 않는다(2026-12-19). Web과 같이 선택 없음(`disallowEmptySelection`이면 첫 활성 항목)으로 그리고 그 값을 `onSelectionChange`로 한 번 알리며, 개발 모드에서 경고를 남긴다. 저장한 기록이 선택지를 바꾸는 사이 화면이 한 번 더 그려지면 화면 전체가 죽던 것(유틸버스 30회차 QA)을 막는다.
