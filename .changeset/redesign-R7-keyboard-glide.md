---
"@hjmds/design-contracts": patch
"@hjmds/react-native": patch
---

Sheet, Dialog, AlertDialog, ScreenLayout, ChatScreen and the question AuthScreenLayout now move with the keyboard, on the duration and curve its event reports, instead of taking their final place in one frame before it. A focused field scrolls along from the start, and a footer inside a Sheet or KeyboardAvoiding moves with the layout around it. Layout is cut once the motion has ended, and `LayoutAnimation`, which animated whatever the app committed next, is no longer used. Android follows shortly behind a keyboard it only reports once it stands; reduced motion applies the result at once. A transparent screen inside a Sheet covers its body with the sheet's colour while its footer rises.
