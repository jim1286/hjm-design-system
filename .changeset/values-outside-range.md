---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

`NumberField`·`DurationField`·`Slider`·`Progress`가 범위 밖 값, `min`과 `max`가 같은 범위, 범위보다 큰 `step`에서 오류를 던지지 않는다. 받은 값을 그대로 보이고 사람이 바꿀 때 범위에 맞춘다. `min`이 `max`보다 크거나 숫자가 아닌 값은 계속 던진다. `NumberField`는 아무것도 적지 않고 칸을 나가면 `onValueChange`를 부르지 않는다.
