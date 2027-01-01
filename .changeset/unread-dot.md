---
"@hjmds/design-contracts": minor
"@hjmds/react": minor
"@hjmds/react-native": minor
---

An unread `NotificationRow` and `NotificationItem` carry one brand dot in the gutter before the portrait instead of a tinted ground (user decision, every app). `notificationRowRecipe.unreadDot` replaces `unreadBackground`, `unreadSize` and `forcedColorsMark`. The row's side padding is 24 instead of 16 (`notificationRowRecipe.paddingInline`), so the dot keeps 12 from the screen edge; align section titles with it. Drop a product's own dot in `trailing`.
