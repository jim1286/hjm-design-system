---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Sheet: the scrolling body of a bottom sheet without a footer runs on to the screen's edge. Its end padding and the safe area now end the content, where they used to stand under the scroll area and cut the last visible row above an empty band. Sheets with a footer and side sheets are unchanged.
