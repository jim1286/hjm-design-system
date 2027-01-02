---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Consistency pass over compositions.

- PricingChoice no longer repeats the chosen price under the options.
- DateEntry keeps year, month and day on one phone row; FieldGroup takes `inlineParts="text"` for parts without stepper buttons, and its help text matches TextField's.
- SelectionActionBar: equal-width buttons, clear before the action, and nothing but recovery once the selection is empty (on Web the keyboard moves to it).
- SortableCollection's move buttons stand side by side, so a row is one control high.
- CollectionRail draws no previous/next buttons for an empty list.
- TargetSummary takes an optional `unit`, drawn smaller than the number.
- ImportFieldMapping's title is larger than its values; DocumentResource's file name uses the card title type.
