---
"@hjmds/react-native": minor
---

`HjmNativeProvider`에 `keyboardDoneLabel?: string`을 더했다(2026-12-16 Utilverse 기기 QA). iOS 숫자 패드(number-pad·decimal-pad·phone-pad)는 return 키가 없어서 `NumberField`나 숫자 `TextField`에 친 뒤 키보드를 내리려면 다른 칸을 눌러야 했다. 이 글자를 주면 HJM 입력(`NumberField`, `TextField`·`TextArea`·`SearchField`·`PasswordField`, `OtpField`)이 숫자 패드 위에 React Native 자체의 완료 키(`inputAccessoryViewButtonLabel`)를 붙이고, 누르면 return 키처럼 `onSubmitEditing` 뒤 blur한다(`NumberField`는 blur에서 값을 확정한다). 문구는 제품 소유라 생략하면 지금처럼 키가 없다. 중첩 Provider는 물려받고, 빈 문자열은 던진다. 칸이 자기 `inputAccessoryViewButtonLabel`·`inputAccessoryViewID`를 주면 그것이 이긴다. Android·Web은 바뀌지 않는다.
