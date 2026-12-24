---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

`grouping="thousands"`인 `NumberField`에서 "10,000"을 모두 고르고 "10000"을 붙여 넣으면 쉼표를 지운 것으로 읽어 1,000이 되던 문제를 고쳤다. 커서 위치로 삭제와 붙여넣기를 가른다.
