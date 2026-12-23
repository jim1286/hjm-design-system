---
"@hjmds/design-contracts": minor
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Toast의 Provider나 Region이 화면에서 사라진 뒤에 `publish`나 `dismiss`를 불러도 오류를 던지지 않는다. `publish`는 `{ outcome: "ignored", reason: "disposed" }`를, `dismiss`는 `false`를 돌려주고 `onToastsChange`를 부르지 않는다. 화면을 떠나며 자기 알림을 거두는 effect 정리나 저장이 끝난 뒤의 알림이 화면 전체를 내리거나 뒤의 처리를 끊지 않는다. `ToastPublishResult`의 `ignored` 이유에 `disposed`를 더했고 기존 값은 그대로다. 사라질 때 이미 닫히던 알림은 `interrupted`가 아니라 원래 이유로 끝난다. Web의 `ToastProvider`는 React Activity로 숨겼다 다시 보여도 알림을 받는다.
