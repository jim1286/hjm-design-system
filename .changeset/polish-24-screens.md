---
"@hjmds/react": patch
"@hjmds/react-native": patch
---

Consistency pass over screens.

- An empty screen's title is as strong as the error and sign-in titles.
- EditorScreen, ModerationScreen, MediaSelectionScreen, OnboardingScreen and PermissionScreen draw their bottom buttons at BottomCTA's height (56, was 44). ModerationForm inside a host keeps 44.
- PermissionScreen asks for permission only once its content is ready; loading and failed states keep their own retry and the skip action.
- BottomCTA inside a padded ScreenLayout body lines up with the content instead of adding a second gutter.
- OnboardingScreen (Native) keeps the description next to its title.
- FollowListScreen's search field carries a search icon.
- SearchScreen shows "clear all" once when filters leave no results.
- ListDetailScreen's "load more" looks like LoadMore.
