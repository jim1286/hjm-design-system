---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Dialog and AlertDialog paint the theme surface by default (`surface="elevated"`), so a tinted canvas no longer tints them. Pass `surface="canvas"` for the page colour.
