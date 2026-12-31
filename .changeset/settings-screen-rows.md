---
"@hjmds/react": minor
"@hjmds/react-native": minor
"@hjmds/design-contracts": minor
---

SettingsScreen: a section takes `rows`, drawn as one List card named by the section's title, with `children` under it for a caption or notice. Sections that pass only `children` are drawn as before. `footnote` ends the page with one quiet line, for the app version. `ScreenLayout surface="grouped"`, the default for a settings screen with `rows`, tints the canvas where `bg` equals the cards (`groupedCanvas`).
