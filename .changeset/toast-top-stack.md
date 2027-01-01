---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Toasts sit at the top, right under the status bar on every screen (`placement` default `top`, `clearScreenHeaders` default `false`). Several toasts stack, three at most, and a press opens them (`maxVisible` default 3, `toastRecipe.stack`, pause reason `stack`).
