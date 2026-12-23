---
"@hjmds/react-native": patch
---

Native `DatePicker`의 `onOpenChange`가 시트를 닫은 방법을 구분해 알린다. 전에는 모두 `"outside"`였다. 뒤로 가기와 접근성 닫기 동작은 `"escape"`, 손잡이 누르기는 Web 닫기 버튼과 같은 `"trigger"`이고, 바깥 누름과 아래로 끌기는 `"outside"`다.
