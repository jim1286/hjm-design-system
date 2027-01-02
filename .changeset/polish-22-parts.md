---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Consistency pass over 22 parts.

- Fields: every placeholder is one step lighter than a value and still readable (Combobox and NumberField were too faint); DateRangePicker's two boxes use the type and height of other labelled fields; NumberField's value is 16; FilePicker, ImageChoiceGroup, Rating and ColorPicker use the one field label.
- Edges: Accordion's title and mark, and the edge buttons of SwipeActions, DrawingEditor, CollectionRail and ExpandableSearch, line up with the content edge.
- Notifications: `notificationRowRecipe.paddingInline` is 28 (was 24), so the unread dot stands on the 16 content edge; lists of NotificationItem that read the recipe follow.
- NotificationItem's unread dot no longer touches the sentence; VoiceNote shows its position once; Timeline opens with the same mark as Accordion; CodeBlock's header gap is halved; compact Steps drops its grey; a ChatRoomMembers role is 14; FieldGroup's description is muted.
