---
"@hjmds/design-contracts": patch
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Tabs, SegmentedControl, Accordion, DescriptionList, StatisticGroup, Timeline and Steps draw nothing while they have no items instead of throwing (SegmentedControl keeps its `actions`). Steps takes a single step, and an Avatar without a name draws its frame.
