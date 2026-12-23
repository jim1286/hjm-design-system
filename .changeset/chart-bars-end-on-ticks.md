---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Charts: vertical bars and stacked areas round their automatic domain out to the ticks, so a stack of 39 no longer rises past a top tick of 30. An explicit `domain` or `nice: false` is unchanged, horizontal bars keep the observed range, and a native stacked area now starts at zero.
