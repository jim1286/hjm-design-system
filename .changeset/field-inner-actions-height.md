---
"@hjmds/react": patch
"@hjmds/react-native": patch
---

A field keeps its 44 height with a 44 action inside. `PasswordField` and a `MessageComposer` showing its attach action drew 46, because the action sat inside the frame's border, and the composer shrank by 2 when the first character replaced attach with send. On Web `NumberField` drew 46 for the same reason. The target now lies over the border.
