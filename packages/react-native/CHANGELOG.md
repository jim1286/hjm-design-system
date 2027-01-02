# @hjmds/react-native

## 2.13.1

### Patch Changes

- 0d15300: Android: a field focused on entry opens its keyboard even when the screen is not attached to the window yet.
- 11481b5: ChatMessage: holding a Card that opens something now brings up the message menu, the same as holding the bubble.
- 5e52e92: ComparisonTable: a row whose two values are both null shows its numbers without the empty bar tracks.
- 790bbbb: ComparisonTable: the side names that stay under the bar replace the ones in the table instead of fading in beside them.
- e070618: Consistency pass over 22 parts.

  - Fields: every placeholder is one step lighter than a value and still readable (Combobox and NumberField were too faint); DateRangePicker's two boxes use the type and height of other labelled fields; NumberField's value is 16; FilePicker, ImageChoiceGroup, Rating and ColorPicker use the one field label.
  - Edges: Accordion's title and mark, and the edge buttons of SwipeActions, DrawingEditor, CollectionRail and ExpandableSearch, line up with the content edge.
  - Notifications: `notificationRowRecipe.paddingInline` is 28 (was 24), so the unread dot stands on the 16 content edge; lists of NotificationItem that read the recipe follow.
  - NotificationItem's unread dot no longer touches the sentence; VoiceNote shows its position once; Timeline opens with the same mark as Accordion; CodeBlock's header gap is halved; compact Steps drops its grey; a ChatRoomMembers role is 14; FieldGroup's description is muted.

- 9afffd1: Consistency pass over screens.

  - An empty screen's title is as strong as the error and sign-in titles.
  - EditorScreen, ModerationScreen, MediaSelectionScreen, OnboardingScreen and PermissionScreen draw their bottom buttons at BottomCTA's height (56, was 44). ModerationForm inside a host keeps 44.
  - PermissionScreen asks for permission only once its content is ready; loading and failed states keep their own retry and the skip action.
  - BottomCTA inside a padded ScreenLayout body lines up with the content instead of adding a second gutter.
  - OnboardingScreen (Native) keeps the description next to its title.
  - FollowListScreen's search field carries a search icon.
  - SearchScreen shows "clear all" once when filters leave no results.
  - ListDetailScreen's "load more" looks like LoadMore.

- 802bcf3: Consistency pass over compositions.

  - PricingChoice no longer repeats the chosen price under the options.
  - DateEntry keeps year, month and day on one phone row; FieldGroup takes `inlineParts="text"` for parts without stepper buttons, and its help text matches TextField's.
  - SelectionActionBar: equal-width buttons, clear before the action, and nothing but recovery once the selection is empty (on Web the keyboard moves to it).
  - SortableCollection's move buttons stand side by side, so a row is one control high.
  - CollectionRail draws no previous/next buttons for an empty list.
  - TargetSummary takes an optional `unit`, drawn smaller than the number.
  - ImportFieldMapping's title is larger than its values; DocumentResource's file name uses the card title type.

- 833dd87: ScreenLayout: a centred title no longer stays half faded when the scroll stops partway; at rest it is either shown or gone.
- 04c5fc2: TimePicker wheel: pressing another row while the wheel is still moving no longer leaves it between rows or off the chosen time.

## 2.13.0

### Minor Changes

- b0f8ab9: `CommentThreadRow` keeps 12 between the avatar and the words (`commentThreadRecipe.avatarGap`, was 8; `replyIndent` follows to 44), and the ⋮ button gives the empty 8 on each side of its dots to the words and the like (`menuOverlap`), so the comment column is wider and the dots stand nearer the like.
- 4d5199a: `ImageChoiceGroup` takes `size="small"` (36 picture, 44 target, ring only) for colour dots and symbols, and `columns` for an even split.
- f09afb9: `CommentThreadItem.repliesPage` takes `place: "start"` for replies that are older than the ones shown. The "more" action then stands above them and opens the branch whole; below them, it let older replies slide in over what was being read.
- f09afb9: An unread `NotificationRow` and `NotificationItem` carry one brand dot in the gutter before the portrait instead of a tinted ground (user decision, every app). `notificationRowRecipe.unreadDot` replaces `unreadBackground`, `unreadSize` and `forcedColorsMark`. The row's side padding is 24 instead of 16 (`notificationRowRecipe.paddingInline`), so the dot keeps 12 from the screen edge; align section titles with it. Drop a product's own dot in `trailing`.

### Patch Changes

- fff2e12: Dialog and AlertDialog paint the theme surface by default (`surface="elevated"`), so a tinted canvas no longer tints them. Pass `surface="canvas"` for the page colour.
- 7b4e36e: A grouped Menu is one surface from edge to edge instead of a surface card on a canvas panel.
- 066c18d: An Agreement with one item draws no "all" row. A Korean time at the end of a notification sentence no longer breaks inside.

## 2.12.1

### Patch Changes

- 194201a: LineScore shows every inning of an extra-inning game in narrower cells; what still does not fit fades at its start.
- f539570: Column names of a long DataTable, and the two names of a ComparisonTable on Native, stay at the top while the screen scrolls.
- 8a29d13: Toasts sit at the top, right under the status bar on every screen (`placement` default `top`, `clearScreenHeaders` default `false`). Several toasts stack, three at most, and a press opens them (`maxVisible` default 3, `toastRecipe.stack`, pause reason `stack`).

## 2.12.0

### Minor Changes

- Basic parts look like what they do. Buttons are capsules by default; a theme with tighter corners keeps its own. A field with a visible label carries it inside a 56 frame. Cards lift with a soft brand shadow at radius 20, and are a lighter plate on dark. Chips, segmented grooves and tags are pale brand plates without a line, a chosen chip is the solid brand plate, and the segmented thumb is white and raised. Badge gains `variant="soft"`, which is the new default; pass `filled` for a solid plate. Notice, AlertDialog marks, soft badges and tags share clear status grounds (`resolveStatusSurface`). Progress has a tinted track, a round end and a readable amount.

  Actions side by side share one width and the dismissing one keeps an outline. AlertDialog centres its mark and copy, keeps `[cancel][confirm]` in one row on phones, and takes `icon` on React Native too.

  Notification rows put the person first: the name is the emphasised run, the time follows the sentence, the kind sits on the portrait, and unread is the row ground alone. `NotificationRow` takes `detail`, `trailing` and `unreadLabel`; `NotificationItem` takes `avatarBadge`, and its `statusLabel` is now read by assistive technology only.

  Icon buttons are circles by default, `SplitAction` is one joined capsule, `ToggleGroup` wears the Chip's plates, and finished steps are a pale brand mark. Status grounds in every recipe resolve through a new `statusSurface` colour reference. The automatic warning mark of a danger menu item appears only in menus whose items have glyphs. Horizontal card rails leave room for the card shadow.

  `ProfileScreen` draws its edit action as an outlined full-width button. `PermissionScreen` takes `icon`, and Web `EmptyState` takes `illustration`. Filter recovery and empty searches show a matching icon.

  Tables, counter badges and stacked avatars fill with the card they stand on instead of the canvas, so a dark theme's card no longer shows a darker box behind them.

- Screens get one lead and the controls answer the hand (2027-01-01 user decision).

  - ScreenLayout: `lead` and `leadTone` for the screen's main thing. The centred title leaves with the content as the body scrolls and returns at the top; exit and actions stay, and a chat keeps its subject. Native `renderScreenBodyScroll` connects a product list in a `scroll="content"` screen. `navigationKey` with BottomNavigationInsetProvider returns to the top when the selected tab is pressed again (`useBottomNavigationReselect` for lists).
  - The bare back and close marks start on the screen gutter. Native ScreenHost carries a `brand` lead on under the status bar.
  - Avatar fallbacks, unread rows, settings icons and hover use a light brand or seeded tint instead of grey (`tintSeed`, `resolveAvatarTint`). EmptyState takes `preview`, and `icon` on Native.
  - Carousel slides follow the finger. Toasts with an action close after 10 seconds unless `durationMs: null`. Result and CompletionScreen draw Lucide icons and enter once. New LikeButton (`/like-button`).
  - Native `haptics` on HjmNativeProvider: a product plays them in one place, and a product that adopts it removes its own calls on the same controls.
  - Web Sheet gains `renderSurface`, and Web EnterStagger exists.
  - Deprecated, still working: GridReveal, GravityLetters, ScrollProgress, ProgressiveBlur, MorphingMenu, NativeContextMenu, CarouselMotion, shared transition and liquid toast entries, Web Sheet detents.

- HJM ships one theme. The ten built-in design profiles are removed together with `hjmDesignPresets`, `HjmDesignPreset` and the `extends` option of `defineHjmDesignProfile`. Products hand in their own colours with `brandPalette`, or colours plus corners, shadow, type and material with `designProfile`; anything left out is the HJM default. `defineHjmDesignProfile()` with no input is that default.

  This removes public names in a minor release at the owner's explicit request: no product used them except one surface material, which now lives in that product.

- SceneBackdrop takes the product's own scene with `renderScene`, on Web too (`@hjmds/react/scene-backdrop`) and on Native without Skia (`@hjmds/react-native/scene-backdrop-core`), with `sceneKey`, `stillTime`, `frameIntervalMs`, `resolutionScale`, `paused`, `lowPower` and `accessibilityLabel`. New FlapText (beta, `/flap-text`): a split-flap board for a time, a score or a code. Web BottomNavigation capsule gains `renderSurface`, as Native.
- New ScriptedScene and `useSceneClock` (beta, `/scripted-scene`): one clock for a moment played once, with named beats, a touch to skip, a leaving phase, pausing in the background, reduced motion and an announcement. New PaperPiece (beta, `/paper-piece`): a ticket with a tear-off stub, a perforated stamp or a toothed receipt drawn by one outline. ContentTransition gains `preset="stamp"` with `stamp` and `onLand`. LaunchScene shares the scene helpers; its API is unchanged.

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @hjmds/design-contracts@2.12.0

## 2.11.2

### Patch Changes

- Calendar: the mark dot keeps clear of the day circle (compact). MessageComposer: one-line height no longer grows on the first letter, and the leading action sits on the text inset. SearchScreen: cards' shadows are no longer cut inside a sheet.

## 2.11.1

### Patch Changes

- Native `ListRow`: `ref` is declared on the props. It already reached the press target; only the type refused it.

## 2.11.0

### Minor Changes

- A Card without `tone` is `raised` again: a shadow and no line. `tone="default"` keeps the flat outlined card.
- a18ec18: Barcode (Native beta, `@hjmds/react-native/barcode`): EAN-13 and Code 128 bars for product and member numbers, black on white in every theme, with an empty slot and a message for a value it cannot draw. Needs `react-native-svg`.
- 64615bd: Calendar takes `isPicked`: several days can be picked at once, each filled like the selected day.
- e413582: ChatMessage photos can work as in Instagram DMs. `reactions.mediaHold`: holding a `media` photo opens the message menu and `doubleTapValue` works on it, without the ⋮ button on Native. `mediaLayout="stack"`: several photos are overlapping cards turned by a sideways drag (`grid` stays the default). Web gains `reactions.doubleTapValue`.
- ac8fec1: CommentThreadScreen: the thread scrolls once to `revealedReplyId` when that reply is drawn out of view, so a reply just sent is not left under the composer.
- e413582: MessageComposer `attachmentAction` takes `persistent`: in icon mode the attachment button stays in the field, before the send button, once there is something to send. Default unchanged.
- ac8fec1: ContextMenu: a controlled menu takes `anchorX`, so a menu opened by a button at the end of the screen hangs under that button.
- fb7fcc8: DatePicker takes `clearable={false}`: a field that always holds a date shows no clear button.
- f735cc7: Handwriting (Native beta, `@hjmds/react-native/handwriting`): what a person wrote, in Nanum Pen Script (SIL OFL 1.1). The 3.2 MB face has its own entry, so only an app that shows handwriting carries it.
- e413582: ImageViewer (and ImageViewerCore) takes `onDismissComplete`, called once the viewer is gone from the screen: the place to focus a field or open another overlay.
- a18ec18: MarqueeText (Native beta, `@hjmds/react-native/marquee-text`): a line longer than its box passes slowly; with reduced motion it stands with an ellipsis and a screen reader hears it once.
- 5ccc4a8: `MultiDateCalendar` picks several days on one month: days out of range are disabled, a month with under a week left opens the next one, and paging keeps one height. On Web a week of blanks in any Calendar now keeps its row.
- 1511c89: NodeDiagram (Native beta, `@hjmds/react-native/node-diagram`): names in boxes joined by lines, for families, organisations and steps. The component places them; it needs `@dagrejs/dagre` and `d3-hierarchy`.
- PatternBoard (Native beta, `pattern-board` subpath): a pattern of up to 40 by 40 coloured cells, painted through a window.
- RangeBar (web and native beta, `range-bar` subpath): one row's low to high on a scale several rows share.
- a18ec18: RulerPicker (Native beta, `@hjmds/react-native/ruler-picker`): a value chosen by sliding a ruler under a needle, with `onValueCommitted` when it rests and adjustable actions for screen readers.
- 4a6b1da: SceneBackdrop (Native beta, `@hjmds/react-native/scene-backdrop`): rain, snow, stars, waves, bubbles, leaves or petals moving slowly behind content, chosen by name. It needs `@shopify/react-native-skia` and `react-native-reanimated`.
- ScratchReveal and TouchPicker (Native beta), and coloured parts in a ListRow `description` on Web and Native.
- eddd66d: SettingsScreen: a section takes `rows`, drawn as one List card named by the section's title, with `children` under it for a caption or notice. Sections that pass only `children` are drawn as before. `footnote` ends the page with one quiet line, for the app version. `ScreenLayout surface="grouped"`, the default for a settings screen with `rows`, tints the canvas where `bg` equals the cards (`groupedCanvas`).
- 0638ba3: SwipeActions takes `moreButton="assistive"`: the row-end more button is drawn only under reduced motion or a screen reader, for lists with another visible path to the same action.
- 6a68705: TimePicker takes `openAt`, the time an empty field's wheel opens on. Without it the wheel still opens on the clock's time.

### Patch Changes

- Screens no longer measure and commit again after they close while the keyboard is still coming up.
- `DatePicker` keeps a number together with any Hangul unit that follows it.
- ad67f67: The capsule BottomNavigation is as tall in a dark theme as in a light one: its outline no longer adds to its height.
- e132bc0: A closing Sheet, Dialog or AlertDialog takes no further press from the moment it closes, so a quick second press on its button does not run it twice.
- 7c1282d: DatePicker keeps a number and its unit (4일) on one line in a narrow field.
- 5ca4497: ScreenLayout: the fade above the footer of a transparent screen in a Sheet takes the sheet's colour instead of the page's, which drew a dark band across a dark sheet.
- 294bce5: RadioGroup and CheckboxGroup, grouped: the rule between rows ends at the row padding as a List separator does, instead of running into the card border.
- b687611: Hold menu (ChatMessage, CommentThread): while the menu is up the pressed message itself is not drawn, so it no longer shows twice when the keyboard closes and the thread moves down.
- 80ea7e6: NumberField keeps the number when a further digit would carry it past `max` (or a non-positive `min`), instead of replacing it with the bound. A replaced or pasted number still settles on the bound.
- e413582: An overlay opened from a focused field no longer starts on that field's keyboard: a Sheet used to stand up on it, drop with it and rise again.
- b7001ae: PageIndicator: compact dots stand 16 apart as on the platform page control, and with maxVisibleDots the dots by an edge that hides more pages get smaller.
- DatePicker and TimePicker: `required` marks the label with `*`, as the other fields do.
- 5ca4497: SearchScreen: other words scroll the body back to its top, so results opened below scrolled browsing content no longer begin mid-list.
- e413582: A list in a Sheet (`SheetScrollView`) keeps the `gap`, `alignItems` and `justifyContent` of its `contentContainerStyle`. A visible Sheet title shows the string `title`; `accessibilityTitle` is only what a screen reader says.
- ad67f67: A scrollable Sheet scrolls to the first field error that has just come up when it is out of view, so a refused save says why.

## 2.10.3

### Patch Changes

- Native `ConversationRow`: `muted` draws a crossed bell after the title of a conversation whose notifications are off; a long title is cut before it. The default is `false`, and the host's accessible name should say it too.

## 2.10.2

### Patch Changes

- Native `ChatMessage`: `replyAction.swipeWithTimestamp` shares the row swipe by direction with `timestampPresentation="swipe"`. For received and own messages alike, swiping right replies and swiping left shows the time.
- Native `ChatMessage`: `reactions.doubleTapValue` gives that reaction on two quick taps (300ms) on the bubble. It only adds; taking it back stays in the hold menu.
- Native `ChatMessage`: `reactions.summary.onPress` opens something else than the hold menu, such as who reacted.
- Native `ChatMessage`: `reactions.summary.placement: "attached"` hangs the reactions on the bubble's lower edge at its start side, for sent and received messages alike, on the page colour with a hairline. The default stays `"beside"`.
- Native `ChatMessage` and `ReactionPicker`: `more.onPress` (instead of `more.options`) makes + close the menu and open the product's own emoji picker; `value` may then be an emoji outside `options`.
- Native hold menu: a message taller than the screen shows its beginning, so the actions stay in view.
- Native `VirtualList`: `keyboardShouldPersistTaps="handled"`, so the first press on a row chooses it instead of only closing the keyboard.

## 2.10.1

### Patch Changes

- Native `SegmentedControl` (`presentation="connected"`): subtract the track `borderWidth` from measured item coordinates before placing the sliding selection indicator inside `PhysicalLayer`, restoring symmetric top/bottom and left/right track padding (2pt on all sides instead of 3pt/1pt).

## 2.10.0

### Minor Changes

- 199a560: AuthScreenLayout에 `arrangement="question"`과 `actions` 슬롯을 추가했다. 제목(20/28 · 700)은 위에서 시작 쪽으로 정렬하고 버튼은 화면 아래에 고정하며, Native에서는 키보드 위로 올라온다. AuthProviderButton에 높이 52의 `size: "large"`를 추가했다. 기본값은 그대로라 기존 화면은 바뀌지 않는다.
- c7d0372: 세로 `BarChart`의 범주 라벨을 `LineChart`와 같은 `resolveChartCategoryTicks`로 폭에 맞춰 고른다(첫·끝 막대 중심 사이 폭 기준). 폭을 보지 않던 `n/12`개마다 하나 규칙이 막대 26·28개에서 약 300pt에 라벨 9~10개를 겹쳐 그렸다(2026-12-19 Utilverse 「추세」). `resolveChartCategoryTicks`는 선택 인자 `fontSize`(렌더러가 그리는 라벨 크기)를 받고, 보이는 이웃 라벨 사이가 항상 가장 긴 라벨 + `spacing.sm` 이상이 되도록 개수를 정수 간격에서 정한다(평균 간격으로 정해 반올림하면 이웃이 한 칸 가까워져 맞닿았다). 그래서 좁은 `LineChart`에서도 라벨이 조금 줄 수 있다. `BarChart`에 선택 prop `cursorLabel?: (index: number) => string`(LineChart와 같은 시그니처, 기본은 지금처럼 범주 + 값)을 더했다.
- c15c324: `CalendarFoldHeader`에 `bounds`(`from`·`to`)와 `weekStartsOn`을 추가했다. 한 주(접힘)나 한 달(펼침)을 옮긴 곳에 볼 수 있는 날이 하나도 없으면 그 화살표가 흐려지고 눌리지 않는다. 범위 끝에 걸친 주로는 옮길 수 있고 범위 안의 가장 가까운 날을 돌려준다. 판정은 공용 `resolveCalendarFoldStep`이 한다. `bounds`를 주지 않으면 전과 같다. 월 변경 처리기가 없어 눌리지 않던 `Calendar`의 월 화살표도 같은 흐림으로 그린다.
- d071054: 고른 `Card`와 `Surface tone="selected"`를 회색 면 대신 흰 면에 2px 브랜드색 테두리로 그린다. 보통 테두리와 브랜드색이 같은 테마에서도 굵기로 구분되고, 내용 위치는 그대로다. 흰 카드 사이에서 회색 카드는 꺼진 것처럼 보였다. 선택된 `Card`는 `bordered={false}`여도 이 테두리를 그린다.
- a2319cd: `Card`에 `titleLines`와 `textSize`를 더했다. 긴 제목은 정한 줄 수에서 말줄임으로 끝나고, `textSize="large"`는 제목과 설명을 한 단계씩 키운다. `ListRow`의 같은 이름 속성과 뜻이 같고 기본 모양은 그대로다.
- 094e655: Native `CellTrace`(`@hjmds/react-native/cell-trace`, 베타, `react-native-gesture-handler` 필요)를 추가했다. 손가락으로 칸을 따라 끄는 판으로, 손을 댄 뒤 지나간 칸 전부를 `onTrace(path)`와 `onTraceEnd(path)`로 준다. 빠르게 쓸어도 사이 칸이 빠지지 않고, `line`을 주면 칸을 잇는 선을 글자 아래에 그리며, 화면 읽기로는 칸을 차례로 활성화해 같은 path를 만든다. 계약 `@hjmds/design-contracts/components/cell-trace`의 `cellBox`(네모)·`cellLine`(곧은 줄)·`linkCells`(이어진 길)가 path를 흔한 모양으로 바꾼다.

  `CellGrid`에 `selectedEdge="inset"`을 추가했다. 색으로 채운 칸(`brand`·`category`)의 고른 테두리를 칸 안으로 2pt 들인다. 기본 `"flush"`는 지금까지와 같다. `resolveCellGridLayout`은 `belowMinimum: "shrink"`를 받으면 최소보다 작은 칸을 거절하지 않고 줄여 그린다(기본 `"reject"`).

- 3e88225: `LineChart`·`BarChart`·`Sparkline`에 선택 prop `tone?: "dataviz" | "brand"`(기본 `dataviz`, 지금과 같음)를 더했다. `brand`면 계열이 하나뿐인 차트에서 `color`가 없는 그 계열을 테마의 브랜드 글자색(`chartRecipe.brandSeries` = `content.brand`)으로 그린다. 계열이 둘 이상이면 팔레트를 그대로 쓴다. 2026-12-13 Utilverse QA에서 초록 포인트 색 화면의 단일 계열 기록 그래프가 팔레트 파랑으로 그려져 겉돌았다. 계약: `ChartTone`·`usesChartBrandSeries`·`chartRecipe.defaults.tone`. Web은 provider CSS 변수로 칠한다.
- 1847bf3: `CheckboxGroup`에 `selectionTone`(`neutral` 기본 · `brand` · `brand-outline`)을 더했다. `RadioGroup`과 같은 값과 모양이다.
- 629317a: `CompositionLayout` gains `stateHeight="fill"`: a loading, empty, error or restricted state that replaces a whole list takes the height its column parent has left and centres there.
- bc6ab5a: `SwipeActionsCore`, `SwipeDeckCore`, `SortableCollectionCore` and `ImageViewerCore` draw the same parts without Reanimated, Worklets and Zoom Toolkit, for a host that runs untrusted code in a runtime of its own. The parts under the usual names do not change.
- 5a0f929: `DataTable`의 행 묶음 이름이 고정 열보다 길어도 고정 구역이 넓어져 첫 스크롤 열을 덮지 않는다. 이름은 Web처럼 표 폭까지 이어진다.

  행 누름이 없거나 `disabled`인 행에서 글자가 아닌 셀은 `getCellText`를 줘도 화면 읽기 도구에서 숨기지 않아, 셀 안의 버튼·링크에 닿을 수 있다.

  열에 선택 속성 `readAsText`를 더했다. `getCellText`가 셀 전체를 대신하고 누를 것이 없는 열이라는 표시이며, Native는 그 셀을 행 이름으로 한 번만 읽는다. 주지 않으면 지금처럼 따로 닿는다. Web은 셀을 제자리에서 읽어 바뀌지 않는다.

- 3ff013f: `DrawingEditor`에 `onDirtyChange`를 더했다. 편집기가 그렸는지를 알려 주지 않아 제품이 시스템 뒤로 가기를 막을 수 없었고, Android에서 뒤로 가면 그림이 묻지 않고 사라졌다. 기본 모양과 동작은 그대로다.
- 120ff30: `Combobox`가 제품이 바꾼 확정 값을 입력칸에 보여 준다(Web·Native). 폼 초기화나 서버 값 불러오기로 `value`/`selectedKey`가 바뀌어도 입력칸에는 이전 라벨이 남아 있었다. 번역처럼 라벨만 바뀐 경우에도 입력칸이 옛 라벨 그대로면 새 라벨로 바뀐다. Web에서 사용자가 입력해 값이 지워질 때는 입력 중인 글자를 지우지 않고, 글자 조합 중(Web)이나 검색 중(Native)에는 끝난 뒤에 맞춘다. `inputValue`를 제어하면 바꾸지 않으며, 이 맞춤은 `onInputValueChange`를 부르지 않는다. 규칙은 새 계약 함수 `resolveComboboxInputSync`(타입 `ComboboxInputSync`) 하나를 두 renderer가 함께 쓴다.

  Web `Combobox`는 `items`가 빈 배열이어도 오류를 던지지 않고 `emptyMessage`나 `loadingMessage`를 보인다. 중복·빈 값 검사는 그대로다. 목록을 새로 받아 고른 항목이 빠져도, 고르는 순간 목록이 바뀌어도 값과 라벨을 유지한다(Web·Native). 불러온 목록에 처음부터 없던 값은 지금처럼 `RangeError`다.

- 5c744ad: ImageViewer: `items[].caption` replaces the line under the photo, and `null` draws none while the name stays for a screen reader. `onIndexChange` is called once with the photo the viewer starts at, each time it opens or gets other photos, and then only when the photo changes; Native repeated it after renders and Web never told the start.
- 09040ab: `HjmNativeProvider`에 `keyboardDoneLabel?: string`을 더했다(2026-12-16 Utilverse 기기 QA). iOS 숫자 패드(number-pad·decimal-pad·phone-pad)는 return 키가 없어서 `NumberField`나 숫자 `TextField`에 친 뒤 키보드를 내리려면 다른 칸을 눌러야 했다. 이 글자를 주면 HJM 입력(`NumberField`, `TextField`·`TextArea`·`SearchField`·`PasswordField`, `OtpField`)이 숫자 패드 위에 React Native 자체의 완료 키(`inputAccessoryViewButtonLabel`)를 붙이고, 누르면 return 키처럼 `onSubmitEditing` 뒤 blur한다(`NumberField`는 blur에서 값을 확정한다). 문구는 제품 소유라 생략하면 지금처럼 키가 없다. 중첩 Provider는 물려받고, 빈 문자열은 던진다. 칸이 자기 `inputAccessoryViewButtonLabel`·`inputAccessoryViewID`를 주면 그것이 이긴다. Android·Web은 바뀌지 않는다.
- cd04ea2: Native `LaunchScene`(`/launch-scene`, 베타)을 추가했다. 앱의 시작 장면이 시스템 시작 화면을 이어받을 때 쓰는 공통 껍데기로 시계, 눌러서 넘기기, 준비 대기, 퇴장, 모션 줄이기를 맡는다. 그림과 움직임은 앱이 공급한다.
- 0562c99: Carousel에 `reserveHeight`(가장 높은 슬라이드 높이를 유지)와 `indicator`(`density`·`maxVisibleDots`)를, AttachedPhoto에 주소를 받는 동안의 로딩 액자(`photo.uri` 생략)를 추가했다. Native AlertDialog의 두 행동은 공통 Button으로 그린다. Native 아래쪽 토스트는 키보드가 실제로 덮은 높이만큼만 올라간다. TimePicker·DatePicker·사진 출처·공유 시트는 본문이 길면 스크롤한다. CompositionLayout의 행동은 다음 줄로 내려가도 끝에 붙는다. Native ScreenLayout·CompositionLayout의 빈 결과·오류·제한 상태는 iOS에서도 한 번 음성으로 알린다. Native 가로 Tabs의 탭 줄은 Tabs에 높이를 주어도 늘어나지 않고 패널이 남은 높이를 받는다.
- 071252c: `ListRow`에 선택 prop `completed?: boolean`을 더했다(생략하면 지금과 같다). 체크리스트 줄의 완료 상태로, `true`면 제목을 `content.tertiary`(`textSub`, 본문 대비 4.5를 지키는 가장 옅은 글자색) 글자색에 취소선으로 그린다(`listRowRecipe.completed`, tone보다 우선, 행 불투명도는 그대로). 누르는 줄은 Native `accessibilityState.checked`, Web `aria-pressed`로 완료 여부를 알린다. `selected`와 함께 주면 `validateListRowCompletion`이 거부한다. 2026-12-13 Utilverse QA에서 끝낸 항목이 열린 항목과 같아 보였다.
- fec9171: `ListRow`의 `tone`·`descriptionTone`·`trailingTextTone`에 회색 `subtle`을 더했다. 끝났거나 지난 줄을 낮춰 보일 때 쓰며 Text `tone="subtle"`과 같은 색이다. 기본 모양은 그대로다.
- ad9e40b: `ListRow`의 `textSize`가 `{ title, description, trailing }`도 받는다. 적은 자리의 글자만 한 단계 커지고 나머지는 그대로다. `"regular"`와 `"large"`는 전처럼 줄의 글자 전부에 적용된다. 웹의 `"large"`는 앱처럼 글자로 준 `trailing`도 키운다.
- 2369336: Native `ListRow`의 `trailingText`가 문자열 말고 조각(`{ text, tone }`)의 배열도 받는다. "3,000원 · 2개"처럼 두 값을 한 글자로 이어 쓴 줄에서 하나만 칠할 수 있다. 색이 없는 조각은 `trailingTextTone`을 따르고, 접근성 이름은 조각을 이은 글이다. 문자열을 주던 줄은 그대로다. 타입 `ListRowValuePart`를 함께 내보낸다.
- 0bb6840: A TopBar title that wraps to two lines is centered line by line, as on web.
- 17d7f53: Notice (Native): the action wraps under the copy when the copy would keep less than its share of the row, as Web already does. The percentage basis resolved to 0 before the row had a width, so the action always stayed beside the copy and narrow slots broke the title one letter per line.
- 582cb46: `NumberField`에 선택 prop 두 개를 더했다(2026-12-13 Utilverse 더치페이 QA). 생략하면 지금과 같다.

  - `grouping?: "none" | "thousands"`(기본 `none`): `thousands`면 입력하는 동안에도 정수 부분에 세 자리마다 ASCII 쉼표를 보인다(`100000` → `100,000`). 쉼표는 표시만이고 draft·parse·`onValueChange`는 그대로다. 붙여 넣은 `1,234,567`은 1234567, 쉼표 바로 뒤에서 지우면 그 앞 숫자를 지운다. 커서는 방금 친 숫자 뒤에 둔다(Web `setSelectionRange`, Native는 한 번만 `selection`을 주고 다음 선택 이벤트에서 놓는다). 계약: `groupNumberFieldDraft`·`ungroupNumberFieldText`·`editGroupedNumberFieldText`·`numberFieldGroupSeparator`.
  - `stepperVisibility?: "visible" | "hidden"`(기본 `visible`): `hidden`이면 −/+ 버튼을 그리지 않고 값을 TextField처럼 시작 쪽 `spacing.md` 안쪽에 둔다(`numberFieldRecipe.stepperless`). ↑/↓ 키와 Native 접근성 증감 행동은 남는다. Web은 `data-steppers` 속성으로 CSS를 고른다.

- ee86a26: Native `OverlayScopeProvider`(`@hjmds/react-native/overlay-scope`)를 추가했다. 앱 루트에 한 번 두고 라우터의 라우트 context와 focus hook을 넘기면, 시트·메뉴·대화상자·사진 보기·상황별 메뉴·메시지 반응·`GestureSheet`를 연 화면이 가려지거나 다른 대상으로 바뀔 때 그 창이 함께 닫힌다(`programmatic`). 처리 중이거나 닫을 수 없는 창은 숨었다가 돌아오면 다시 보이고, 아직 실행하지 않은 메뉴 행동과 초점 이동은 버린다. 공급자가 없으면 창은 화면 이동에 반응하지 않는다. 아래의 겹친 창·`AlertDialog`·`ImageViewer` 변경은 공급자가 없어도 적용된다.

  - 화면이 다른 대상으로 바뀐 닫기에는 `onOpenChange` detail에 `moved: true`가 붙는다. 소유자는 이 닫기를 거절하지 않는다.
  - `Dialog`·`ImmersiveOverlay`의 닫힘 이유에 `programmatic`, `Sheet` `onDismissComplete`에 `left`를 더했다.
  - 처리 중인 `AlertDialog`를 소유자가 닫으면 초점 복귀와 다시 열기가 빠지던 문제를 고쳤다. 공급자가 없어도 결과가 `cancelled`·`interrupted`로 온다(전에는 오지 않았다). 작업이 실패했거나 실행되지 않았다는 뜻은 아니다.
  - 겹친 창은 안쪽이 퇴장까지 마친 뒤 바깥을 내린다(iOS·Android). 바깥 창을 닫으면 안쪽 창도 함께 닫힌다. 두 창을 함께 닫을 때 안쪽 확인 결과가 `left: true`로 오거나 안쪽 `Sheet`의 `onDismissComplete`가 오지 않던 문제를 고쳤다.
  - 시트 안 `AlertDialog`가 처리 중일 때 화면을 떠나 시트가 내려가도 작업의 답이 소유자에게 온다. 전에는 돌아오면 같은 질문을 다시 물었다.
  - 처리 중인 질문을 둔 채 화면의 대상이 바뀌면 `moved: true`로 닫기를 요청한다. 전에는 작업이 실패하면 새 대상에서 묻지 않은 확인창이 떴다.
  - 열자마자 닫은 `Sheet`·`AlertDialog`가 화면에 남아 터치를 막던 문제를 고쳤다. 닫기 시작한 뒤에는 `onShow`를 부르지 않는다.
  - `Menu`에서 고른 뒤 닫히는 동안 Android 뒤로 가기를 누르면 고른 행동이 사라지던 문제를 고쳤다.
  - 처리 중 닫은 질문의 늦은 성공이 다음 질문을 닫지 않는다. Activity로 숨었다 돌아온 `AlertDialog`의 버튼이 듣지 않던 문제를 고쳤다.
  - Web: 닫히는 중에 다시 연 `Sheet`가 닫히지 않던 문제, 거절된 `Dialog`·`SidePanel` 닫기의 사유가 다음 닫기에 남던 문제, 열린 `AlertDialog`의 `mode`가 바뀌면 초점이 원래 버튼으로 돌아가지 않던 문제를 고쳤다.
  - 확인한 `AlertDialog`의 결과가 드물게 `cancelled`로 오던 문제를 고쳤다. 닫기를 거절했는지를 타이머가 아니라 커밋된 `open`으로 정한다. Web `AlertDialog`·`Sheet`도 같다. Web에서 확인 뒤 닫기를 거절하면 버튼이 계속 꺼져 있던 문제도 고쳤다.
  - 확인이 실패한 뒤 다시 누르면 화면에 보이는 렌더의 `onConfirm`을 부른다(Native·Web). 전에는 창을 열 때의 것을 불렀다. 계약 세션에 `update(request)`를 더했다.
  - `AlertDialog` `onResult`는 답한 순간의 렌더 콜백을 부르고, 두 번째 인자 `{ left?: true }`로 답한 뒤 화면을 떠났는지 알린다. 닫기를 받고 바로 언마운트해도 결과가 온다. StrictMode에서 열린 채 마운트되면 버튼이 듣지 않던 문제를 고쳤다.
  - `ImageViewer`는 닫을 때 창을 내린 뒤 언마운트한다. 다음에 열면 전과 같이 `initialIndex`에서 시작한다.

- 9fc70af: `PieceBoard`(`@hjmds/react-native/piece-board`, 베타, root 아님)를 추가했다. 여러 칸을 덮는 조각을 받침과 판 사이에서 손가락으로 끌어 옮기는 판이다. 블록 놓기, 차 빼기, 말 옮기기처럼 칸에 맞는 놀이와 작전판, 가구 배치처럼 촘촘한 칸(`surface="plain"`)에 두는 배치를 같은 자리(`{ column, row }`)로 다룬다. 판 밖과 겹침은 판이 막고 놀이의 규칙은 `canPlace`로 받는다. 끌 수 없는 사람은 조각과 갈 자리를 차례로 누르며, 화면 읽기나 접근성 활성화로 고르면 화살표와 놓기 버튼이 나온다. 계산은 `@hjmds/design-contracts/components/piece-board`에 있다.
- 79249d7: `Progress`의 값이 바뀌면 막대·고리·`segments`가 튀지 않고 지금 자리에서 새 값까지 `motion.normal` 200ms·`easing.standard`로 이어진다(Native·Web 기본 동작, 새 prop 없음). 첫 표시와 불확정에서 처음 알게 된 값은 바로 그리고, 동작 줄이기에서는 바로 바뀐다. `ScrollProgress`는 스크롤을 그대로 따라가도록 움직임에서 뺐다. Web의 `--hjm-progress-sweep`는 등록된 속성(`@property`)이 됐고 불확정에서는 `none`이다.
- c0f099d: `Rating`에 선택 prop 두 개를 더했다(2026-12-13 Utilverse QA). 생략하면 지금과 같다.

  - `valueLabelVisibility?: "visible" | "hidden"`(기본 `visible`): `hidden`이면 별 옆(입력형은 별 아래)의 값 글자를 그리지 않는다. 읽기 전용의 접근성 이름 `label: 값`과 입력형 radio의 점수 이름은 그대로다.
  - `size?: "small" | "medium"`(기본 `medium`): `small`은 읽기 전용 줄 크기(별 `glyph.xs` 14, 간격 `spacing.xxs` 4, 값 글자 `caption`, 별과 글자 가운데 정렬). 입력형은 타입과 `resolveRating`이 `small`을 거부한다. 계약: `ratingRecipe`·`resolveRatingSize`·`RatingSize`·`RatingValueLabelVisibility`.

- aaebf1b: 부품 레시피를 새 기준으로 옮겼다. Button에 `weak`·`dangerWeak` tone과 크기별 모서리(10·12·16)를 추가하고, 보조 버튼 윤곽을 옅게 했다. 뜬 면은 그림자나 선 하나로만 구분한다(`resolveSurfaceEdge`). Card 기본 tone은 `default`다. SegmentedControl은 채운 손잡이가, Tabs는 밑줄이 스프링으로 움직이고 Switch는 테두리 없는 트랙에 흰 손잡이를 쓴다(`resolveSwitchThumbColor`). Sheet는 내용 높이가 기본이고 최소 높이 `minSizes`와 당김 저항을 갖는다. NumberField 스테퍼는 누르고 있으면 반복한다.

  달력에 기록 점 `calendarRecipe.day.marker`를, 누적 막대에 조각 사이 틈과 바깥 끝만 둥근 `chartBarPath`를 추가했다. 키패드 기능 칸은 흰 면과 옅은 선으로, TagsInput 태그는 테두리 없는 옅은 브랜드 면으로 바뀐다.

- aaebf1b: 전면 개편의 토큰을 넣었다. 스프링 다섯(`press`·`release`·`move`·`settle`·`sheet`)과 Web `linear()` 곡선을 계산하는 `sampleSpring`·`springSettleDuration`·`resolveSpringCurve`, 눌림 크기 `pressScale`·`resolvePressScale`, `overlayMotion`·`progressMotion`·`skeletonMotion`, 단계별 자간을 추가했다. 기존 이름은 그대로다.

  값이 바뀌어 화면이 달라진다: 입력칸 윤곽 `borderControl`이 옅어지고(`#8b95a1` / `#6b7684`), 안내 색이 보라에서 브랜드 계열로, 차트 첫 계열이 브랜드 색으로 바뀐다. 배경막은 밝은 테마 0.4·어두운 테마 0.6이고, 큰 버튼 56, `layout.sectionGap` 32다.

- acf53d1: - `SwipeDeck` `actions[].icon` and `undoIcon` accept a Lucide component (`icon: Heart`). HJM draws it in the button's content colour and, in the direction hint, in the pill's. Elements still work and keep their own colour. The direction buttons now stand in the middle of the deck beside either undo presentation.
  - An input `Rating` draws bare stars like the read-only one, without an outline around each. The 44 radio targets stay. The read-only score text is centred on the stars at `medium` too.
  - `ChoiceRow` ends with the down arrow of a closed `Select`. `trailing` replaces it and `null` leaves the end empty.
  - `ToggleGroup` follows `Chip`: idle items take `border.default` and a medium label, pressed ones `selection.border` and a semibold label (`toggleGroupRecipe.idle.fontWeight`, `pressed.fontWeight`).
- 8dd0daf: The glyph at the end of a field now stops at the field's inset, as far from the frame as the text on the other side. `SearchField` (clear, busy), `PasswordField`, `Combobox`, `DatePicker` (clear) and the `NumberField` steppers each drew it at a different distance, between 12 and 28. Touch targets keep 44 and reach into the inset.

  - `Combobox` shows a down arrow while it is empty; touching it opens the sheet.
  - `TimePicker` shows a clock at the start of its closed field, like the calendar on `DatePicker`. The chosen row of its list is outlined like the wheel's centre row, without a grey fill.

- aaebf1b: Every one-line input shares one frame: 44 high, 16 inside, one resting outline. `TextField`, `Select`, `Combobox`, `NumberField`, `DatePicker`, `TimePicker` and `TagsInput` read it from `fieldFrameContract`. Focus and error are drawn by a ring over the frame that fades in 120 ms, and nothing moves.

  - An error on `Field` also reaches the frame of the HJM input inside it.
  - One-line text on iOS sits in the middle of the frame again; `lineHeight` on a one-line `UITextField` pushed it down.
  - `Combobox` puts the same query editor at the top of its sheet, because the sheet covers the field. Opening it by touch moves focus there; opening it by typing does not, so a Korean syllable being composed is not cut.
  - `NumberField` drops the dividers, uses Lucide `Minus`/`Plus`, and repeats while a stepper is held (`numberFieldRecipe.stepper.hold`). It stops on release and at either end.

- aaebf1b: Pressing a control now answers with motion as well as colour. `Button`, `IconButton`, `Chip`, `ActivityChip`, `ToggleGroup`, `AuthProviderButton`, `ImageChoiceGroup`, `ColorPicker` swatches and radio/checkbox cards shrink their face slightly and spring back; the touch target keeps its size. The amount comes from `pressScale` and `spring`. Reduced motion, a disabled control and a pending button keep only the colour. `Button` and `IconButton` take `pressMotion="none"` for anything tapped in quick succession. Choice cards inside a scroller wait 70 ms before they answer and let go once the finger travels 8 pt, so an `onPressIn` on such a card arrives that much later.

  A pending `Button` fades its label into the spinner and then into the completion mark, and its width never changes. A loading `IconButton` now reports `disabled` with `busy`, as `Button` does.

- aaebf1b: `SegmentedControl` and the choice cards slide their selection mark by default. The mark is placed without motion on the first render, a second tap redirects it at its current speed, and `selectionMotion="none"` keeps the immediate switch. `SegmentedControl` draws one brand thumb in a white groove, without the ring.

  `Switch` draws the recipe track on iOS and Android instead of the platform control, so both platforms and the Web share 48 × 28 (`small` 44 × 26). `Slider` draws a single 4 pt track with a white thumb. A selection mark on a brand-filled card inverts its two colours so it stays visible.

- acf53d1: Corrections from the first iOS captures of the redesign.

  - `Calendar` (`medium`) draws a 40 circle in the middle of its unchanged 44 target, and a marked day's dot sits closer to its number.
  - `List appearance="filled"` and `QuickActions` tiles draw the same 1pt line as `Card`.
  - A `List` that is the first or last content of a padded `Card` or `Surface` overlaps its outer row padding with the card's. Rows keep their height and target.
  - `ProportionBar` picks segment icon colours at 3:1, white first. Do not draw text on a segment.
  - `BarChart` bars out of focus are opaque (`resolveChartRestFill`), so grid lines no longer show through.
  - `CommentThreadRow` always ends on the heart: product `actions` and the menu stand before it. Remove `edge="end"` from a control passed as `actions` that no longer ends the row.
  - `Tabs appearance="gooey"` draws a 3pt line (`tabsRecipe.gooeyIndicatorHeight`), was 6.
  - A loading or failed `mediaAlbum` page draws an outline in the photo's shape, and the time beside an album centres on its page controls.
  - Chart plots leave room for the focus ring at the edges (9, was 8). The `PieChart` exclusion legend uses the shared checkbox mark on the legend's edge.
  - `Notice tone="info"` mixes the brand colour at the same 10% as the other tones.

- aaebf1b: The selection mark of `Tabs` and of `BottomNavigation` (tile and capsule) slides to the next destination. `Tabs` takes `selectionMotion="none"` for the immediate switch. `Accordion` and `Collapsible` open by their own height instead of a `LayoutAnimation` of the whole app, with one turning chevron. `Steps` draws the current step and the reached line in the brand colour.

  - A loading placeholder of `ScreenLayout` and `CompositionLayout` stays invisible for 200 ms, then shows for at least 300 ms and crossfades, so content may arrive up to 300 ms later once it was shown.
  - `Calendar` takes `isMarked` and draws the dot under the number without growing the row. Dots drawn through `renderCellContent` should move to it.
  - Stacked `BarChart` segments round only the outer end and leave a thin gap; horizontal bars with values draw no grid lines. `ChartLegendItem` takes `outlineColor`, which `ProportionBar outlined` uses.
  - `CommentThreadRow` accepts a plain string body, and its like count stays on one uncut line.
  - Titles apply the letter spacing of their type step.

- aaebf1b: Cards, overlays and lists separate by one thing at a time. `Card` rests on a hairline without a shadow, and a `List` inside a `Card` draws no frame of its own. `Menu`, `Dialog`, `Popover` and floating bars use the shadow alone in light and a line in dark. `ListRow` shows a press as an inset shape.

  - `Sheet` is as tall as its content, the first content sits right under the handle, and one or two footer buttons fill the width in equal cells. The new `minSize` keeps a least height for a body that changes while open. A drag moves the scrim with the panel, resists upward and hands its speed to the settle or close. `FilterSheet` follows its content too, instead of `large`.
  - `ShareSheet` draws people as unfilled circles with a check, puts copy and share right under them, and shows the send button only once someone is chosen.
  - `BottomCTA` and a `ScreenLayout` footer dissolve into the ground instead of drawing a line or shadow, and only while content continues below (`contentBelow`). Bar buttons are `large`, so screens that computed the bar height need the new one.
  - `Toast` can be swiped away and `Notice` draws its tone icon by default.
  - `Avatar` with an `action` now occupies its drawn size; the 44 touch target reaches out through `hitSlop`.

  Overlays keep only a short fade under reduced motion.

- 0b12e7d: Two parts match Web. `PricingChoice` options are plain radios, so its Card is the only frame. `TargetSummary` draws its value with `Statistic density="hero"`.

  `agreementRecipe.itemLayout.labelBasis` is deprecated: neither renderer reads it.

- aaebf1b: Native `VirtualList`에 당겨서 새로고침(`onRefresh`·`refreshing`·`refreshLabel`)을 추가했다. Native `AnimatedStatistic`은 숫자 전체 대신 바뀐 자릿수만 움직이고, 10자를 넘는 값과 라틴 숫자가 아닌 값은 바로 바꾼다.
- aaebf1b: 새 베타 부품을 Web과 Native에 함께 추가했다. 모두 root가 아닌 자기 subpath로 가져온다.

  - `ProportionBar`: 하나의 합을 이름 있는 부분으로 나눈 막대. 정수 퍼센트의 합은 100이고 아주 작은 부분은 `<1%`로 적는다.
  - `JourneyProgress`: 두 곳 사이를 가는 표식. 계산한 위치(`certainty="estimated"`)는 점선이고 도착으로 그리거나 숫자로 알리지 않는다.
  - `RefreshingContent`: 새로 받는 동안 내용을 흐리게 두고 계속 쓰게 한다.
  - `SheetSteps`: 열린 시트 안의 단계 이동. 방향, 뒤로 줄, 포커스를 맡는다.
  - `CompletionScreen`: Result와 아래에 고정된 BottomCTA를 묶은 흐름의 마지막 화면.
  - `ListMotion`·`ListMotionRow`: 짧은 목록에서 한 줄을 넣고 빼고 옮길 때의 움직임.
  - Web `IconTransition`: Native와 같은 아이콘 교체 전환.

- 7422baa: `RevealText`(Native, 베타, `@hjmds/react-native/content-transition`)를 더했다. 뽑기·추첨 결과를 보일 때 후보 글자가 깜빡이며 느려지다(간격 `stagger.step` 40ms → `motion.fast` 120ms, 8프레임) 결과에서 멈추고, 결과는 `contentTransitionMotion.scale`에서 `motion.fast`·`easing.enter`로 놓인다. `revealKey`가 바뀔 때만 다시 돌고 감속 모션·`motion="none"`·앱 비활성에서는 바로 결과를 보인다. 깜빡임은 접근성에서 숨기고 이름은 처음부터 결과다. 계약: `revealTextMotion`·`resolveRevealIntervals`·`resolveRevealFrames`. 2026-12-13 Utilverse 17차 QA에서 뽑은 결과가 바로 나타나 뽑았다는 순간이 없었다.
- 67a1707: Native `ScreenLayout`의 당겨서 새로고침이 당긴 거리를 제품 표시에 알려 준다. `loadingIndicator` 안에서 `useScreenRefreshPull()`이 `pull`(Animated.Value, pt)과 `refreshing`을 주고, `scroll="content"` 목록은 `onScroll`에서 `useScreenRefreshScroll()`로 스크롤을 알린다. 알리지 않는 목록은 지금처럼 새로고침 중에만 표시된다. Android는 본문이 내려오지 않아 거리가 0이다.
- a32f38a: `Section`에 `titleTone`을 더한다. 제목 색만 `Text tone` 값으로 바꾸고 크기·굵기·자리는 그대로 둔다. 색 하나 때문에 화면이 `Section`을 버리고 제목을 직접 그리는 일이 있었다.
- 9ea2473: Native `SpinWheel`(이름 있는 칸이 돌다 뽑힌 결과에서 멈추는 돌림판), `SwipeArea`(판 밀기를 방향으로 알리는 영역), `DrawingPad`·`DrawingView`(입력 화면 안의 손그림 칸과 그 그림)를 베타로 추가했다. 그림은 8,000자 이하의 글자 하나로 저장된다. 그림판은 가로로 긴 종이(`shape`)와 따라 쓸 흐린 글자·네모 칸·모눈(`guide`)을 받는다.
- cb385f6: `ScreenLayout`과 `CompositionLayout`의 빈 상태·오류·접근 제한 안내가 같은 간격을 쓴다. 제목과 설명 사이는 8, 문구와 `stateAction` 사이는 16으로 `EmptyState`와 같다. 전에는 화면 전체 안내가 12, 구역 안내가 0이어서 같은 실패가 화면마다 다르게 보였다.
- 1b64f13: `SwipeDeck`(Native, 베타)

  - 선택 prop `undoPresentation?: "icon" | "text"`(기본 `icon` = `swipeDeckRecipe.defaults.undoPresentation`, 지금과 같음)을 더했다. `text`면 되돌리기를 `undoLabel` 글자의 작은 ghost Button(`swipeDeckRecipe.buttons.undo.text`)으로 그리고 `undoIcon`을 받지 않는다. 2026-12-13 Utilverse 퀴즈에서 되돌리기 그림만으로는 뜻이 읽히지 않았다.
  - 결함 수정: 팬 콜백(`onStart`·`onUpdate`·`onEnd`)이 다시 담은 변수에 붙어 있어 worklets Babel 플러그인이 worklet으로 바꾸지 않았고, Gesture Handler가 끌기 전체를 JS 스레드에서 돌렸다(설계는 UI 스레드). 콜백을 `Gesture.Pan()`에 바로 이어 붙였고 실제 플러그인으로 변환 여부를 검사하는 테스트를 더했다.

- 89c3915: Add `success`, `info` and `warning` to Text `tone`: meaning-bearing text colours that read the feedback foreground tokens, on Web and Native.
- 12f2aaf: `TimePicker`에 `dayPeriod`를 더했다. 주면 시 앞에 오전·오후 열이 붙고 12시간으로 읽는다. 값은 그대로 24시간 `HH:mm`이고, 주지 않으면 전과 같다.
- 932cdcc: Native `TimePicker`의 기본 `selectionStyle`을 `list`에서 `wheel`로 바꿨다. 목록이 휠과 똑같이 보여 돌리면 골라지는 줄 알고 이전 시각을 저장하는 일이 있었다. 눌러서 고르는 목록이 필요하면 `selectionStyle="list"`를 준다. Web 기본은 `list` 그대로다.

  휠은 도는 동안 가운데를 지나는 시각을 따라간다. 도는 중에 「선택 완료」를 누르면 두 열이 멈춘 뒤 멈춘 시각이 저장된다. 빈 `field`의 휠은 지금 시각에서 열리고, 아직 고르지 않은 열에는 가운데 테두리를 그리지 않는다.

  `ref`로 받는 `TimePickerHandle.settle()`을 더했다. `inline` 휠을 자기 버튼으로 확정하는 폼이 휠이 멈춘 시각을 기다려 받는다. 다시 만지거나 바깥에서 값이 바뀌거나 잠기거나 사라지면 `null`이다.

  Web 휠에서 PageUp·PageDown이 화면만 옮기고 값은 그대로 두던 것을 고쳤다. 보이는 줄 수만큼 옮겨 고른다.

  휠이 도는 중에 바깥에서 값을 바꾸면(프리셋 등) 두 열이 바로 그 시각에 선다. 지나가던 분이 새 시에 섞이거나, 분이 우연히 같은 열이 계속 구르던 것을 고쳤다.

  바깥에서 값을 바꾼 뒤 남은 움직임이 새 시각을 바꾸거나 휠을 줄에서 벗어나게 하던 것도 고쳤다. Web 트랙패드 관성, Android에서 누른 줄로 가던 이동, 값이 두 번 이어서 바뀌는 경우다.

- bde8646: `TimerDisplay`(Native)에 선택 prop `announceStatus?: boolean`(기본 `true` = `timerRecipe.defaults.announceStatus`, 지금과 같음)을 더했다. `false`면 상태 변화를 읽어 주지 않고 `statusLabels`도 생략할 수 있다. `announceRemainingAt`은 그대로 알린다. 2026-12-13 Utilverse QA에서 스톱워치 랩 줄마다 같은 상태가 겹쳐 읽혔다.
- dc32db6: `DatePicker`·`Calendar`·`DateRangePicker`·`TimePicker`가 날짜나 시각으로 읽을 수 없는 값(`""` 등)에서 오류를 던지지 않고 고르지 않은 것으로 그린다. `DateRangePicker`는 시작 없는 `end`와 `start`보다 앞선 `end`도 같게 다루고, `maxRange`를 넘는 `value`는 그대로 보인다. React Native는 개발 때 경고를 한 번 남긴다. 제품이 든 값은 바꾸지 않으며, `validate*` 함수는 계속 던진다.
- ca2f991: Native `ColorPicker`는 적고 있는 HEX가 올바른 색이면 완료·blur를 기다리지 않고 `onValueChange`로 알린다(Web은 지금처럼 Enter·blur). 색이 아닌 글자인 동안은 둘 다 `onDraftValidityChange(false)`로 알린다. Native 색 판을 끌어도 시트가 따라 내려가지 않는다. `DateRangePicker`의 `summary` 칸을 누르면 다음 날짜가 그 쪽 끝만 바꾼다(`collapsible`은 지금처럼 줄 전체가 펼침 버튼). Native `Menu`의 `trigger`에 `IconButton`을 넣어도 메뉴가 열린다.
- 9d0a1ae: `NumberField`·`DurationField`·`Slider`·`Progress`가 범위 밖 값, `min`과 `max`가 같은 범위, 범위보다 큰 `step`에서 오류를 던지지 않는다. 받은 값을 그대로 보이고 사람이 바꿀 때 범위에 맞춘다. `min`이 `max`보다 크거나 숫자가 아닌 값은 계속 던진다. `NumberField`는 아무것도 적지 않고 칸을 나가면 `onValueChange`를 부르지 않는다.

### Patch Changes

- 7433d50: iOS에서 키보드가 다 올라와 본문이 줄어드는 순간 스크롤이 맨 위로 돌아가 입력칸이 footer와 키보드 뒤에 가려지던 문제를 고쳤다(`ScreenLayout`, 질문형 `AuthScreenLayout`, `Sheet`). 키보드가 없을 때 본문이 한 화면에 다 들어가는 화면에서 생겼다.
- d826f37: Android에서 같은 순간의 스크롤이 무시돼 입력칸 아래 테두리와 글자 수가 footer 뒤에 남던 문제를 고쳤다.
- 41ebfb2: Android에서 키보드가 다 올라온 뒤 하단 버튼이 키보드 높이만큼 한 번 더 위로 튀었다가 돌아오던 문제를 고쳤다. 키보드를 따라 움직이는 화면·시트·대화상자가 함께 쓰는 코드다.
- de991db: `AlertDialog`: 확인 작업이 끝난 뒤 창이 닫힐 때까지 확인 버튼의 도는 표시와 흐린 취소 버튼을 유지한다. 닫히는 동안 취소가 다시 켜져 보였다.
- 7f94087: Android 3버튼 내비게이션에서 화면 바닥 버튼(`ScreenLayout` footer, `BottomCTA`, `AuthScreen`, 전체 화면 조작 줄)이 시스템 막대에 딱 붙던 것을 고친다. 막대가 버튼으로 찬 높이(40dp 이상)이면 화면 여백을 막대 위에 더한다. 제스처 막대와 iOS는 지금처럼 여백과 안전 영역 중 큰 쪽이다.
- e6ad9f6: 가운데 정렬 `AuthScreenLayout`이 Android에서 자판만큼 스크롤할 자리를 만들고 입력 중인 칸을 자판 위로 올린다. 화면 끝까지 그리는 창은 자판이 떠도 줄지 않아 로그인 칸과 버튼이 자판 밑에 남았다. iOS 동작은 그대로다.
- 702d6ed: 세로 `BarChart`의 범주 라벨이 모두 자기 막대 가운데에 선다. `resolveBarGeometry`가 세로 막대에서도 `categoryLabels`를 받아, 처음·끝 라벨이 그래프 폭 안에 가운데로 들어가도록 plot 양끝을 모자란 만큼만 줄인다. 두 렌더러는 라벨을 `[0, width]` 안에 둔다. 28개 막대에서 plot 안으로 당겨진 끝 라벨 "12/19"가 12/18 막대 밑에 서서, 그 막대의 말풍선 "12월 18일"이 하루 어긋나 보였다(2026-12-19 Utilverse 「추세」 QA 30회차). 칸이 넓은 차트(7개 막대 등)는 바뀌지 않는다.

  `showFocusLabel`인 세로 `BarChart`는 `LineChart`처럼 plot 위에 말풍선 줄(`spacing.xxxl`)을 둔다. 말풍선이 맨 위 가로선과 가장 높은 막대를 덮었다. Native 말풍선(`LineChart`·`BarChart`)은 고정 88pt 상자 대신 글자 폭만큼 넓어 "12월 13일 · 열기 54" 같은 문구가 잘리지 않는다.

- f95fa23: `BarChart`의 값 0 막대를 그리지 않는다(쌓기·묶음 모두, 길이 0). 모든 값에 둔 1px 하한이 빈 날의 바닥과 쌓은 막대 꼭대기(0인 계열)에 색 선을 그렸다(2026-12-19 Utilverse 「추세」). 0이 아닌 값은 계속 최소 1px이고, 0 막대도 포커스·`showValues`·모션에는 남는다. Web 쌓은 막대의 둥근 끝은 0인 계열을 건너뛰어 실제로 보이는 맨 위 조각에 붙는다.

  새 계약 함수 `resolveChartCategoryLabels(categories, positions, bounds, fontSize?)`와 `ChartCategoryLabel` 타입을 더했다. 범주 라벨을 고르고 위치까지 정한다: 라벨은 가운데 정렬하되 plot 끝을 넘으면 그만큼 안으로 당기고, 이웃은 기존 리듬(가장 긴 라벨 + `spacing.sm`)과 당겨진 뒤 글자 상자 사이 `spacing.xxs`를 함께 지킨다. 세로 `BarChart`의 끝 라벨이 오른쪽 끝에서 잘리던("12. 19." → "12. 19") 결함과 값 축 없이 첫 라벨이 왼쪽 밖으로 나가던 결함을 고친다. `LineChart`도 같은 함수를 쓰며 끝 라벨 자리는 예전 시작·끝 정렬과 같다. 끝 라벨이 이웃에 붙던 좁은 폭에서는 라벨이 줄 수 있다(8개월 선 차트는 plot 300px부터 모두, 276px에서 넷). `resolveChartCategoryTicks`는 2.8 게시 API라 남기되 deprecated다.

  비제어 차트 포커스(`LineChart`·`BarChart`)는 계약대로 범주 레이블을 따라가다 그 레이블이 없어지면 영구히 해제되고 `onFocusChange(null, { scrubbing: false })`로 알린다. 전에는 없는 동안 숨겨 두었다가 같은 레이블이 다시 나오면 되살아났다(7일에 고른 날이 13주·26주를 지나 4주에서 다시 나옴).

- e1dcfa3: `BottomNavigation`이 처음 그려진 뒤 구독을 시작하기 전에 키보드가 닫혀도 막대가 숨은 채 남지 않게 한다.
- e4f7814: `Calendar`에 `renderCellContent`를 쓰면 주와 주 사이를 12 띄운다. 날짜 아래 글이 자기 날짜보다 아랫줄 날짜에 더 가깝던 것을 고친다. 한 주만 보이는 접은 달력과 내용이 없는 달력은 그대로다.
- 29d03d6: `Card`의 `actions` 좌우·아래 여백이 카드 `padding`을 따른다. `md`가 아닌 카드에서 본문과 버튼의 시작선이 어긋나던 것을 고쳤다. `padding="none"`은 전과 같이 16을 둔다.
- eb1405c: Charts: vertical bars and stacked areas round their automatic domain out to the ticks, so a stack of 39 no longer rises past a top tick of 30. An explicit `domain` or `nice: false` is unchanged, horizontal bars keep the observed range, and a native stacked area now starts at zero.
- fe36855: Size a horizontal BarChart's right gutter to its widest `showValues` label instead of a fixed 48px, so a long value such as "1시간 30분" past the longest bar is no longer cut off.
- d268dbc: 그래프 라벨 폭 어림을 글꼴 파일에서 잰 글자 종류별 폭으로 바꾼다. 한글 라벨은 실제에 가까워져 끝 라벨이 점에서 덜 밀리고 값·이름 칸이 좁아진다. 예전에 실제보다 좁게 세던 W·m·%는 넓어진다. `chartRecipe.axis.labelAdvance`의 `narrow`·`wide`는 글자 종류별 값으로 바뀐다.

  Web 그래프가 RTL 화면에서도 라벨을 왼쪽에서 오른쪽 좌표에 그린다. 세로축 숫자가 그림 안으로 들어와 선과 겹치던 문제를 고친다.

  산점도의 축 이름 줄도 RTL 화면에서 뒤집지 않는다. 세로축 숫자는 왼쪽인데 이름만 오른쪽에 놓였다. 이름 글자는 저마다의 방향으로 읽힌다.

  두 계열 이상을 나란히 세운 세로 `BarChart`에서 `showValues` 글자가 하나라도 다른 막대나 다른 값 글자에 겹치면 그 그래프의 값 글자를 모두 그리지 않는다. `resolveBarGeometry`가 `valueLabelsFit`으로 정하고 Web·Native가 함께 따른다. 한 계열·누적·가로 막대는 그대로다.

- dd370db: 네이티브 차트가 화면 스크롤을 선택으로 받지 않는다. 손이 닿는 순간 고르고 스크롤이 가져간 뒤에도 확정해, 막대 차트를 쓸어 올리기만 해도 막대 하나가 선택되고 나머지가 흐려졌다. 탭은 손을 뗄 때, 길게 누르기와 가로 끌기는 그 동작이 확인될 때 고른다. 웹 차트도 스크롤로 취소된 터치를 선택으로 확정하지 않는다.
- 79c500b: A Chip wider than its label, such as one given a share of its row, draws the label in the middle instead of at the start edge.
- 3e0d14a: Native `ColorPicker`가 자식을 늘리지 않는 부모(`alignItems: 'center'` 등)에서도 가능한 폭을 채운다. 채도 판의 높이를 제한한 뒤로 내용 폭까지 줄었고, 넓은 화면에서 추천 색이 많으면 한 열과 두 열이 끝없이 바뀌었다. 이제 Web처럼 줄바꿈이 열 수를 정해, 가로 ScrollView 안에서도 바뀌지 않고 두 열로 선다.

  두 열로 열릴 때 색조·불투명도 손잡이가 막대 밖에 먼저 그려졌다가 제자리로 튀지 않는다.

- e30c0d3: `ColorPicker`의 손잡이가 흰색·검정·투명 체크 등 어떤 색 위에서도 보인다. 밝은 테마에서 흰색을 고르면 Native 불투명도 손잡이가 사라졌다. 채도 판·막대·미리보기·견본(`ColorSwatchPicker` 포함)의 테두리는 테마 글자색에서 섞어, 밝은 테마의 흰색과 어두운 테마의 짙은 색이 바탕에 묻히지 않는다.

  채도 판의 높이는 280에서 멈춘다. 안쪽 폭이 616 이상이면 막대·HEX·추천 색이 판 옆에 선다. 폰 가로에서 판이 화면을 다 차지해 색조 막대에 닿기 어려웠다. 그보다 좁고 판 높이가 280 이하인 폭의 배치는 그대로다.

- 1bb69e3: `CompositionLayout`에 배열로 넘긴 `layoutStyle`이 사라지던 문제를 고쳤다. 시트 안 `SearchScreen`(`embedded`)의 결과·최근 검색이 높이 0으로 그려져 보이지 않았다.
- a9a27df: 다크 `border`를 `#6a788a`에서 `#3a434f`로 낮춰 카드 테두리와 구분선이 라이트처럼 조용하게 보인다. 컨트롤 외곽인 `borderControl`은 그대로다. ImageComparison의 나눔선은 `borderControl`을 쓴다.
- 0d0b6f4: `DataTable`이 너비를 정하지 않은 열의 기본 폭(고정 96, 나머지 72) 때문에 마지막 열을 잘랐다. 글자는 다 들어가는데 기본 폭만으로 카드보다 넓어지면, 측정한 글자 폭까지 줄여 모든 열을 보인다. `width`를 정한 열과 JSX로 그린 열은 줄이지 않고, 글자만으로도 넘치면 지금처럼 가로로 스크롤한다.
- 50fa16f: A DataTable measures a cell drawn as one plain `Text` (a number in a tone) like a string cell, and each header at its own width. One coloured score kept its column at the default width, and the sort mark's room was added to the cells' width, so the last column of a six-column table was cut on a 370 card although every text fitted.
- 066c5a5: `DataTable`이 칸마다 모든 줄을 다시 읽어 열 너비를 구하던 것을 열마다 한 번으로 줄인다. 줄이 많은 표를 처음 그리는 시간이 크게 준다. 보이는 모습은 그대로다.
- 3df378f: DateRangePicker 요약의 시작·끝 칸을 회색 면 대신 가는 테두리로 나눈다. 다음에 고를 칸의 브랜드 테두리는 그대로이고, `dateRangeRecipe.summary.field`의 `background`가 `border`·`borderWidth`로 바뀌었다.
- 7768582: Native Dialog와 AlertDialog에 남은 높이가 작을 때(iPhone 가로에서 키보드가 오른 경우) 본문이 0으로 눌려 쓰고 있던 입력칸이 사라지던 것을 고쳤다. 본문에 라벨 있는 입력칸 하나만큼도 남지 않으면 제목과 버튼도 본문의 스크롤 안으로 들어가 카드 전체가 스크롤하고, 포커스한 입력칸은 보이는 곳으로 스크롤한다. 들어가고 나올 때 긴 본문에서 읽던 자리는 그대로다. 본문 없이 제목과 버튼만 있는 Dialog도 낮은 자리에서는 카드 안에서 스크롤해 아래 버튼까지 닿는다. 키보드가 떠 있는 채 자리가 넓어질 때도 쓰던 입력칸이 보이는 곳에 남는다. 제목과 버튼은 키보드가 오르기 시작할 때 함께 움직이기 시작해, 오르는 동안에도 쓰던 입력칸이 제목 밑으로 사라지지 않는다. 키보드가 오르다 도로 내려가면 카드 내용이 한 번에 튀지 않고 스크롤해 제자리로 돌아온 뒤 제목과 버튼이 고정된다. 돌아오는 짧은 동안에는 끌기를 받지 않고 버튼은 그대로 눌린다. 키보드가 오르자마자 도로 내려가도 iOS에서 Dialog, Sheet, ScreenLayout의 본문이 내용 끝 너머에 멈추지 않는다. 높이가 충분하면 제목과 버튼은 지금처럼 고정된다. 공개 API는 그대로다.
- 5c744ad: DrawingEditor: the button that throws a drawing away is the danger button.
- 5c744ad: Tabs, SegmentedControl, Accordion, DescriptionList, StatisticGroup, Timeline and Steps draw nothing while they have no items instead of throwing (SegmentedControl keeps its `actions`). Steps takes a single step, and an Avatar without a name draws its frame.
- 0562c99: 입력 부품이 같은 틀을 쓴다. Select·Combobox·NumberField·DatePicker·TimePicker·TagsInput·OtpField·ColorPicker HEX의 안쪽 면이 화면 배경(`bg`)이 아니라 `surface`다. Native 한 줄 입력의 높이는 테두리를 포함해 44다. 라벨·도움말·오류의 글자와 간격을 맞췄고, 오류가 나도 도움말이 남는다. DatePicker는 값을 골라도 폭이 줄지 않고, OtpField·TagsInput은 다른 입력과 같은 포커스 표시를 그린다. Native 가로 RadioGroup·CheckboxGroup은 줄을 바꾸고, SegmentedControl은 고를 때 폭이 변하지 않으며, Slider·Progress·Agreement의 긴 라벨이 넘치지 않는다. Web 알약 SegmentedControl의 `overflow="scroll"` 레일이 다시 스크롤된다.
- 94a1b2c: A field keeps its 44 height with a 44 action inside. `PasswordField` and a `MessageComposer` showing its attach action drew 46, because the action sat inside the frame's border, and the composer shrank by 2 when the first character replaced attach with send. On Web `NumberField` drew 46 for the same reason. The target now lies over the border.
- f329127: `FlipCard`를 `pressToFlip={false}`로 쓸 때 iOS에서 도는 카드가 화면의 다른 뷰를 회전축에서 쪼개 절반을 가릴 수 있던 것을 막는다. 카드가 자기 층을 갖는다.
- 6219b2f: Native `ScreenLayout`과 `AuthScreenLayout`이 키보드가 떠 있는 동안 내용이 늘거나 하단 영역이 커져도 쓰고 있는 입력칸을 계속 보이게 한다. 위쪽 미리보기가 커지며 입력칸이 하단 버튼 뒤로 밀리던 결함(2026-12-23 Spint)을 고쳤다. 바뀌기 직전에 칸이 보이고 있었을 때만 움직이므로 다른 곳을 보는 중에 늦게 뜬 사진이 화면을 끌어오지 않으며, `Sheet`도 같은 기준을 쓴다. 보이는 자리보다 큰 여러 줄 입력은 줄이 늘 때 위아래로 오가지 않고 끝을 유지한다. 키보드가 먼저 뜬 뒤 초점이 전달된 입력칸도 드러낸다.
- a841b26: `GridReveal`을 열 때 완성된 그림이 잠깐 보였다가 지워지고 칸 등장이 시작되던 것을 고쳤다. 안쪽 `Image`가 다 불러올 때까지 자기 그림을 가린다. 불러오기에 실패하면 대체 표시가 바로 보이고, 동작 줄이기와 `active={false}`에서는 가리지 않는다.
- 29d03d6: 여백 안에 놓인 React Native `Grid`가 첫 몇 프레임 동안 창 너비로 그려져 오른쪽이 잘리던 것을 고쳤다. 첫 화면을 그리기 전에 실제 폭을 잰다. `Grid` 칸 안에 놓인 `Grid`·`StatisticGroup`·`DescriptionList`·`CellGrid`도 칸 폭이 정해지면 다시 재서 첫 화면부터 맞는다. `onLayoutResolved`는 폭이 확정된 뒤에만 부른다.
- 7ccdf63: `grouping="thousands"`인 `NumberField`에서 "10,000"을 모두 고르고 "10000"을 붙여 넣으면 쉼표를 지운 것으로 읽어 1,000이 되던 문제를 고쳤다. 커서 위치로 삭제와 붙여넣기를 가른다.
- 120ff30: Web `LoadMore`의 더 보기·다시 시도는 `loading`·`error`를 거쳐 같은 자리로 돌아오면 여러 번 실패해도 다시 요청한다. 성공한 뒤 다음 커서를 반영하기 전에 또 누르면 같은 페이지를 다시 요청하지 않는다. Native `ScreenLayout`은 빈·오류·제한 상태에서 당겨 새로고침할 때도 `loadingIndicator`를 보이고, 자리표시가 남아 있는 동안에는 겹쳐 그리지 않는다. Native `CircularPhotoCropper`는 끌기와 두 손가락 확대가 겹쳐도 사진의 위치와 배율이 이어진다. Native `SwipeActions`는 처리 중 행이 사라져도 실패를 `onError`로 알린다. `MessageComposer`는 `lengthFeedback`이 없어도 `maxLength`를 넘기는 이모지 칸과 보내기를 막는다.
- 120ff30: Native `DatePicker`의 `onOpenChange`가 시트를 닫은 방법을 구분해 알린다. 전에는 모두 `"outside"`였다. 뒤로 가기와 접근성 닫기 동작은 `"escape"`, 손잡이 누르기는 Web 닫기 버튼과 같은 `"trigger"`이고, 바깥 누름과 아래로 끌기는 `"outside"`다.
- ede9077: Native 메시지·댓글을 길게 눌렀을 때 떠오르는 미리보기가 원본과 같은 자리·같은 폭에 놓인다. 아바타 자리만큼 왼쪽에 놓여 뒤의 원본이 겹쳐 보였다. 메뉴 카드도 누른 말풍선 끝에 맞춘다.

  메뉴가 열린 채 화면이 회전하거나 나뉘면 미리보기와 메뉴를 보이는 범위 안의 메시지 쪽 끝에 함께 놓는다.

- 596b451: `ImageChoiceGroup`에서 고른 그림의 체크 원을 `onPrimary`와 짝인 `primary`로 칠한다. 어두운 테마에서 밝은 하늘색 원에 흰 체크가 놓여 잘 보이지 않았다.
- f99cdf1: iOS에서 시각 휠이 아직 도는 동안 같은 시트·화면 본문의 다른 버튼을 눌러도 눌린다. 바깥 본문 스크롤이 안쪽 스크롤의 이벤트를 자기 것으로 보고 누름을 가져가던 문제로, 휠뿐 아니라 본문 안에서 미끄러지는 모든 스크롤에 해당한다. 본문을 직접 끌면 누름은 전처럼 취소된다.
- 00c9276: JourneyProgress: a side of the line shorter than `journeyProgressRecipe.leastRoad` is not drawn, so no speck of line or cut end dot stands beside the marker near either end.
- eb1405c: JourneyProgress: the line and its dots are open where the marker stands, so an outline glyph is not crossed by the road on any surface.
- b1a12ba: Android에서 화면 끝까지 그리는 앱의 바닥 버튼·입력줄·토스트가 내비게이션 막대 높이만큼 자판을 덜 피하던 것을 고친다. React Native가 보내는 자판 높이에는 그 막대가 빠져 있어, 이제 자판 위쪽 위치로 잰다. iOS는 그대로다.
- 6df6a06: 키보드를 따라 움직이는 화면·시트가 개발 빌드에서 렌더할 때마다 Reanimated의 「.value inside reanimated inline style」 경고를 남기던 것을 없앴다. 움직임은 그대로다.
- 5fbce61: react-native-web에서 시트를 저장하고 닫을 때 하단 버튼이 이미 내려간 키보드의 높이에 떠 있던 것을 고쳤다. 키보드가 가리는 높이를 잰 답이 한 박자 늦게 오는 동안 키보드가 내려갔거나 다른 영역이 키보드를 가져갔으면 그 답을 버린다. iOS·Android 앱은 재는 즉시 답을 받아 바뀌지 않는다. 공개 API는 그대로다.
- 6505301: `LaunchScene`이 걷히는 도중 바탕이 반쯤 사라지면 상태 막대 글자색을 앱에 돌려준다. 어두운 테마에서 다 걷힐 때까지 검은 글자가 어두운 앱 위에 남던 문제를 고쳤다. `onDone` 시점은 그대로다.
- 0562c99: Data display layout: neighbouring CollectionRail Cards and Surfaces end on one line; on Native, Card header commands, DescriptionList and Statistic columns, and CellGrid are measured before the first paint; ProfileSummary numbers share one line whether pressable or not; LoadMore keeps its height while loading; the Accordion panel is inset on both sides; the Calendar fold handle and a pressable ChartLegend row are 44 tall; long ComparisonTable names share the row; chat members without commands give their trailing slot to the name.
- a1f5d96: `SegmentedControl`의 항목 `leading`과 브랜드색으로 채워진 선택 항목의 `leading`에 색을 정하지 않은 아이콘을 넣으면 글자색을 따른다. 밝은 테마에서 흰 글자 옆 아이콘이 검게 남던 문제를 고쳤다. `SegmentedControl`에서는 크기를 정하지 않은 아이콘이 `renderLeading`과 같은 `sm`으로 그려진다.
- aeaaf1e: `ListMotion`이 움직이는 동안 줄을 읽고 누를 수 있게 고쳤다.

  - 순서를 바꾸면 옮긴 줄을 맨 위에 또렷하게 그리고, 지나쳐지는 줄은 겹치는 동안 흐려졌다가 돌아온다.
  - `List` 구분선이 줄의 글자를 가로지르지 않는다. 정지 화면의 위치와 색은 그대로다.
  - 줄을 지운 직후 아래 줄의 보이는 버튼이 눌리지 않던 문제를 고쳤다. 다른 줄의 빈 자리가 누름을 먼저 받고 있었다.
  - 새 줄은 그 자리에 있던 줄이 비켜난 뒤 나타난다.

- 1913986: 하단형 `Menu`의 제목·보조 설명을 목록과 같은 카드 안 맨 위에 둔다. 닫기 버튼이 아래에 있으면(`dismissPlacement="footer"`, Web은 `none`도) 가림막 위에 그려져 밝은 테마에서 읽기 어려웠다. 불러오는 중·빈·오류 문구도 Web에서 같은 카드에 놓인다.

  Native `Menu`의 `grouped`·`bottom` 제목·보조 설명이 닫기 자리와 관계없이 Web과 같은 모양이 된다. 가운데의 옅은 제목 대신 행 내용의 시작선에 맞춘 강조 제목과 한 줄 보조 설명이며, 제목 없이 `description`만 줘도 보인다.

  Native `anchored` 메뉴의 `title`은 이제 보이지 않고 접근성 이름으로만 쓰인다(Web과 같음). `SearchScreen`의 정렬 메뉴도 그렇다.

  Native 메뉴의 묶음 사이에 Web과 같은 구분선을 그린다. 항목이 없는 묶음은 이름과 선을 그리지 않는다.

  Web에서 보이는 제목은 메뉴의 접근성 이름, 보조 설명은 접근성 설명이 된다.

  Native Menu의 `sections` 항목도 `items`처럼 `textValue`를 생략할 수 있다(생략하면 `label`). 문서에는 선택값인데 `sections`로 주면 던졌다.

  메뉴 묶음 사이 선의 폭을 항목 사이 선과 같게 했다. 8pt씩 짧아 더 큰 구분이 약해 보였다.

  하단형 메뉴의 아래 닫기 버튼에 초점이 가면 초점 테두리가 위쪽만 보이던 것을 고쳤다(Web).

- 568e304: Web `Menu`의 닫기가 머리에 있어도(`dismissPlacement="header"`) 열 때 초점이 첫 항목에 간다. ×가 초점을 받아 두 곳이 활성처럼 보이고 ↓가 첫 항목을 건너뛰었다. 닫기 버튼에서 ↓는 첫 항목, ↑는 마지막 항목으로 가고, 닫기 버튼에 초점이 있는 동안 항목에는 활성 테두리를 그리지 않는다. 메뉴가 다시 그려져도 닫기 버튼의 초점을 빼앗지 않는다. 머리 닫기 버튼의 초점 테두리 아래쪽이 목록에 가려지던 것도 고쳤다.

  Web에서 숫자 값이 RTL 화면에서도 제 방향으로 읽힌다. `.934`가 `934.`, `-3`이 `3-`, `99+`가 `+99`로 보였다. 차트 요약·범례·말풍선, 표 칸, 통계, `DescriptionList`, `Text numeric`, `CounterBadge`, `BottomNavigation`·`Sidebar` 배지, `Slider`, `Rating`, `ListRow`의 끝 값, `NumberField`에 적용된다. 정렬은 그대로다.

  `RadarChart`의 긴 축 이름이 그래프가 놓인 폭 밖으로 나가지 않는다. 이름은 `size`가 아니라 놓인 폭 전체를 쓰고, 그래도 모자랄 때만 도형을 60%까지 줄인 뒤 이름을 줄인다. 부모에게 요구하는 폭은 `size` 그대로다. 화면 읽기 설명은 전체 이름을 읽는다. 한 계열일 때 맨 위 축의 값이 도형 꼭짓점과 겹치던 것도 고쳤다. `resolveRadarGeometry`에 선택 입력 `axisLabels`와 결과 `drawnLabel`을 더했다.

- 6008c24: Native `MessageComposer`가 보내는 중(`pending`)에 키보드를 내리던 것을 고쳤다. 초점과 키보드를 유지하고, 그동안 친 글자는 보낸 글에 섞이지 않게 되돌린다. 입력창을 흐리게 하지도 않는다. Web은 전부터 같다.

  보내는 중에 친 변경이 입력창을 비운 뒤 늦게 도착해 보낸 글이 다시 나타나던 것도 고쳤다. 변경이 일어난 시각이 비우기보다 앞서면 보내는 중에 친 다른 글자처럼 버린다. 비운 뒤에 친 글은 보낸 글로 시작해도 그대로 들어간다.

- acad9ae: iPhone을 가로로 든 채 시트·대화상자·메뉴·이미지 뷰어·사진 자르기·길게 누르기 메뉴를 열면 화면이 세로로 돌던 것을 고쳤다. 앱이 허용한 방향을 그대로 따른다. 세로만 허용하는 앱은 전과 같다.

  가로 화면에서 `ContextMenu`와 메시지 길게 누르기 메뉴가 카메라 영역을 피한다. 원형 사진 자르기는 도중에 화면을 돌려도 맞춘 구도를 유지한다.

- efd2f4b: React Native에서 자기 폭이나 높이를 재는 부품이 첫 몇 프레임 동안 비어 있거나 다른 크기로 보였다가 바뀌던 것을 고쳤다. 첫 화면을 그리기 전에 잰다. 대상: `ImageChoiceGroup`, `ShareSheet`, `Pagination`, `VirtualList`, `Slider`, `ImageComparison`, `ActivityHeatmap`, `Masonry`, `CollectionRail`, `DataTable`, `JourneyProgress`, `ProportionBar`, `ColorSwatchPicker`, `FieldGroup`, `Agreement`, `AuthScreenLayout`, `SpinWheel`, `SwipeDeck`, `TimerDisplay`, 차트, `BottomNavigation`, `IconTile`, `ListRow`, 점선 `Divider`, `DrawingEditor`, `ImageViewer`, 원형 사진 자르기. `ComparisonTable` 막대, `ColorPicker` 손잡이, `SegmentedControl`·`Tabs`의 전체 폭은 재지 않고 배치만으로 정한다. 숨은 자리에서 온 0은 크기로 쓰지 않고 보일 때 다시 잰다.
  - 같은 화면에 비활성 버튼 등 멈춘 값을 다시 쓰는 부품이 있으면 폭을 재기 전 화면이 먼저 보이던 문제를 고쳤다. 등장 효과가 있는 `FloatingActionButton` 글자, `ContentTransition`의 `enterOnMount`, `TypingIndicator`는 첫 프레임부터 시작 모습으로 그린다.
- 6aba162: Pagination drops sibling pages when the numbered window is wider than its container, so Next no longer wraps onto a second row on phones.
- 7a2a6c3: In a right-to-left layout, scrolling chip rows (SegmentedControl, RadioGroup, CheckboxGroup, ShortcutRail) open at their first option, and a row that fits rests on the right. DataTable hides its edge fade at the last column instead of the first, and LineScore opens at the live period. LineScore, MatrixTable, ColorSwatchPicker and ReactionPicker follow the provider's direction without a parent that sets it.
- c1ae9fd: React Native Web에서 `TextField`·`SearchField`·`TextArea`·`NumberField`·`Combobox`의 글자칸이 좁은 입력칸 폭에 맞게 줄어든다. 브라우저의 기본 폭(약 150px)이 남아 입력칸 둘을 나란히 두면 긴 값이 테두리를 넘었다.
- 8bdf1a6: Native `NumberField`가 격자 밖 글자를 치는 동안에도 blur가 확정할 값을 알린다(2026-12-19 Utilverse QA 29회차 B). step 0.1 칸에 `62.47`을 적고 키보드를 연 채 시트의 저장을 누르면, 그때까지 마지막으로 격자에 맞았던 62.4만 `onValueChange`로 알려져 62.4가 저장됐다. Native는 다른 버튼을 눌러도 blur가 오지 않는다(`keyboardShouldPersistTaps`). 이제 글자는 `62.47` 그대로 두고 가장 가까운 격자 값 62.5를 바로 알린다. 자릿수는 막지 않는다.

  - 계약: `resolveNumberFieldTypedValue(input, descriptor)`가 한 번의 입력이 알릴 값을 정한다. 반환은 `{ value, settle }` 또는 `undefined`(미완성 글자, 또는 더 치면 범위에 들어올 수 있는 min 아래 글자)이며, `settle`이 참이면 경계 밖 글자를 그 경계로 바꾼다(2026-12-09 결정 그대로).
  - Web은 누르기 전에 blur가 먼저 일어나므로 타이밍이 그대로다. 경계 밖 글자를 맞추는 부분만 같은 함수를 쓴다.

- e332efa: `OnboardingScreen`의 건너뛰기를 제목 줄 끝에 둔다. 머리줄이 있으면(`exit` 또는 `backPlacement="header"`) 머리줄 끝, 없으면 본문 맨 위 제목과 같은 줄이다. 지침의 자리(머리 끝)와 달리 본문 진행 문구 아래에 떠 있었다. `Sheet`의 옆 시트는 창이 넓어도 footer 버튼 둘을 같은 폭의 두 칸으로 놓는다.
- 6aba162: `ScreenLayout headerPosition="overlay"`가 첫 화면부터 본문을 머리줄 아래에 둔다. 머리줄 높이를 `onLayout` 뒤에야 알아 무거운 화면에서 본문이 머리줄에 겹쳤다가 내려앉던 문제를 고쳤다.

  첫 배치부터 직전 화면의 머리줄 높이로 시작해, 로딩 틀에서 본문 틀로 바뀌는 순간의 짧은 겹침도 없앤다.

- ad96a58: `OverlayRegion`을 웹으로 그릴 때(react-native-web) `Select`를 열면 영역 전체가 위로 밀려 빈 화면이 되던 것을 고친다. 영역은 웹에서 `overflow: clip`으로 잘라 스크롤되지 않는다. iOS·Android는 그대로다.
- 7f8ba93: 함께 쓰는 라이브러리의 peer 범위를 넓혔다. 정확한 버전으로 묶여 있어 Expo 58.1의 safe-area-context 5.11과 worklets 0.13.3을 쓰는 앱에서 경고가 났다. lucide, dnd-kit, sortables, reanimated-carousel, React Navigation은 같은 계열의 새 버전을 받고, screen-transitions는 4.2.0도 받는다. Web에 내장한 lucide는 1.96.0이다. `@react-native-menu/menu`는 2.4, `framer-motion`은 14도 받는다.
- eb1405c: PhotoSourceSheet icons use the light brand tone instead of a fixed grey. ChatRoomMembers menu buttons end their glyph on the row edge. Avatar initials of a name that starts in Hangul, Han or kana are its first character only.
- 46214f8: `CircularPhotoCropper`와 `ImageViewer`의 검은 바탕 위에서 상태 막대 글자를 밝게 한다. 밝은 테마의 Android에서 시계·신호 표시가 검은 글자로 남아 보이지 않았다. 닫으면 앱이 정한 색으로 돌아간다.
- 932cdcc: 가로로 스크롤되는 칩 줄에서 이름이 긴 칩이 화면보다 넓어져 시작도 끝도 보이지 않던 결함을 고쳤다. `ShortcutRail`, `CheckboxGroup`·`RadioGroup` 칩, `SegmentedControl` 알약, `SearchScreen` 필터 줄의 칩은 `chipRecipe.railMaxWidth` 240에서 멈추고 이름을 한 줄 줄임표로 끝낸다. 화면 읽기 이름은 전체이며 줄바꿈하는 배치는 그대로다.
- 23d2261: With the keyboard up, a control under the unseen outer view of a lifted footer answers again. The footer of a ScreenLayout, a Sheet and an AuthScreenLayout is held in place by two opposite offsets, and the outer, empty view took the touches a keyboard's height above the footer.
- 2d12bc1: - `Combobox` options and section labels in the sheet start on the same line as the text of the sheet's field, and the chosen check ends on the line of its trailing icon. They used the 12 collection inset, 5 short of the field text. The extra 8 below the field is gone, leaving the sheet's own body gap.
- acf53d1: - `Agreement` places every full-text link the same way: at the row's end while all labels and links fit on one line, otherwise all under their labels, starting where the label text starts. Rows used to wrap one by one against a reserved 70% label width, even with room left.
  - `TagsInput` text sits on the same line as its tags on iOS.
  - Selected chips of `CheckboxGroup`, `RadioGroup`, `Checkbox` and `Radio` (`presentation="chips"`) carry the check of a selected `Chip`. `indicator="none"` leaves it out.
  - `PasswordField` `size="large"` uses its 20 inset, as Web does.
- 2d12bc1: - `PasswordField` (and `PasswordRulesField`) keeps a Latin keyboard on iOS after the password is shown. A product's `keyboardType` still wins. Android is unchanged.
  - The `TimePicker` sheet starts with the handle alone, as `DatePicker`'s does, instead of a row holding only a close button. The handle and the backdrop are the close buttons for screen readers, named by `labels.cancel`.
- 2d12bc1: `Sheet` carries its face down behind the keyboard, so the scrim no longer shows beside the rounded top corners of the iOS keyboard. Its height, footer position and drag distance are unchanged. A side panel squares its lower corners while the keyboard covers its end.
- 377b0ef: Sheet, Dialog, AlertDialog, ScreenLayout, ChatScreen and the question AuthScreenLayout now move with the keyboard, on the duration and curve its event reports, instead of taking their final place in one frame before it. A focused field scrolls along from the start, and a footer inside a Sheet or KeyboardAvoiding moves with the layout around it. Layout is cut once the motion has ended, and `LayoutAnimation`, which animated whatever the app committed next, is no longer used. Android follows shortly behind a keyboard it only reports once it stands; reduced motion applies the result at once. A transparent screen inside a Sheet covers its body with the sheet's colour while its footer rises.
- d50a49f: iOS에서 키보드가 올라오는 동안 하단 입력칸·버튼이 키보드 뒤로 가리던 것을 고쳤다. ScreenLayout, ChatScreen, AuthScreenLayout, Sheet, Dialog, AlertDialog의 올라가는 움직임이 다시 그리기를 기다리지 않고 키보드 이벤트에서 바로 시작하고, 늦게 시작한 움직임은 키보드가 이미 간 자리부터 곡선을 잇는다. 키보드와 창 크기가 한 번에 바뀌어도(iPad 회전, Android 창 줄이기) 최종 자리는 새 창 크기로 정한다. 공개 API와 최종 자리는 그대로다.
- 377b0ef: 이동 중에 다시 바꿔도 움직임이 지금 보이는 자리에서 이어진다.

  - `Tabs` Native `gooey`: 빠르게 연달아 누를 때 표시선이 직전 출발 자리로 한 프레임 되돌아가지 않는다.
  - `Tabs` Native `gooey`, Web `slide`·`gooey`: 이동 중 탭의 폭이나 자리가 다시 재져도 끝으로 건너뛰지 않는다.
  - `ListMotion`: 줄을 뺄 때 `List` 카드가 먼저 줄어 마지막 줄이 잘리던 것을 고쳤다. 높이를 마지막 줄 아래에서 붙잡아 줄과 함께 줄인다.
  - `ListMotion`: 움직이거나 나타나는 중인 줄을 지우면 새 자리가 아니라 보이던 자리와 진하기에서 흐려진다. Native에서 곧바로 다시 넣은 줄은 처음부터 나타난다.
  - `ListMotion` Native: 넣기·빼기·순서 바꾸기의 첫 프레임에 줄이 새 자리로 튀지 않는다.

- 377b0ef: Sheet: dragging it as far as closes it puts the keyboard of its own field away while the finger is still down, so the keyboard no longer stands alone while the sheet goes behind it. The sheet stays under the finger meanwhile. A drag that comes back, or a refused close, keeps the sheet and does not raise the keyboard again.
- 377b0ef: Sheet: the scrolling body of a bottom sheet without a footer runs on to the screen's edge. Its end padding and the safe area now end the content, where they used to stand under the scroll area and cut the last visible row above an empty band. Sheets with a footer and side sheets are unchanged.
- 77a862c: `JourneyProgress`의 이동하는 창이 레일 밖 이웃의 터치를 가로채지 않는다. `CalendarFoldHeader`는 달력의 최대 폭에서 멈춰 넓은 화면에서도 월 이름이 날짜 칸 가운데에 온다.
- 77a862c: `QRCode`의 `fallback`이 스스로 시작 쪽에 붙는 `Link`여도 문서대로 QR 아래 가운데에 놓인다.
- 77a862c: `TimePicker` Web 패널이 팝오버 안쪽 폭을 채운다(`panelWidth` 304→360). `CodeBlock`은 회색 채움 대신 바탕색과 테두리로 그린다. `ColorSwatchPicker layout="scroll"`은 온전한 색만 보이게 폭을 나눠 `DrawingEditor`의 마지막 색과 팔레트 버튼 간격이 다른 색 사이와 같다. 고른 참여자의 해제 배지를 4 바깥으로 옮겨(`chatRoomRecipe.removeBadgeOverhang`) 라틴 두 글자 이니셜을 가리지 않는다.
- 5e767fb: Native `Sheet`에서 연 오버레이 안의 `VirtualList`가 `onRefresh`를 받아도 예외를 던지지 않고, 그 화면의 바닥글 위 흐림을 알린다. 길게 누른 메뉴의 미리보기는 누른 메시지와 같은 카드 틀·글자색·정렬로 그려진다. 탭 줄을 손으로 미는 중에 선택이 바뀐 뒤에도 다음 선택으로 이동한다. 화면이 React `Activity`로 숨었다 돌아와도 바닥글 위 흐림이 남는다. Web `SidePanel`을 앱 틀 안에 두어도 안쪽 화면 아래에 하단 막대 높이만큼 빈 여백이 생기지 않는다. `ChatMessage` 사진 칸을 채우는 받는 중·실패 표시 방법을 문서에 적었다. 말풍선 면이 없는 Web 보낸 메시지(사진만, `contentSurface="none"`) 안의 글자가 흰 바탕에 흰색으로 보이지 않는다. `OverviewScreen`의 구분선 목록(`collection="rows"`)은 줄마다 화면 바탕색을 칠하지 않아 종이 줄무늬나 결이 글자 뒤에서 끊기지 않는다. `Surface`와 `Card`의 겉보기는 바뀌지 않는다. Web `Select`는 고른 항목이 목록 아래에서 잘리지 않고 온전히 보이게 열리며, `Select`·`Combobox`·`Mentions`·`CommandPalette`·`ContextMenu`·`Menubar`는 키보드로 옮긴 줄을 목록 안에서 따라간다. 이때 페이지는 함께 움직이지 않는다. 화면보다 긴 `Menubar` 목록은 안에서 스크롤된다. Web의 가로로 미는 선택 줄은 고른 항목을 본문 폭 안에 멈춘다. 말풍선 면이 없는 보낸 메시지의 답장 인용 띠와 바탕이 흰색 대신 브랜드 색으로 보인다. Native `Sheet` 안의 `ScreenLayout`(`scroll="content"`)을 채우는 `VirtualList`도 그 화면의 바닥글 위 흐림을 켠다. `DrawingEditor`(Web·Native)에 선택 prop `resolveErrorMessage`를 더해 저장 실패의 이유를 제품 문구로 보여 준다. 없으면 지금처럼 `labels.failed`이고, 그림을 이미지로 바꾸지 못한 실패도 `labels.failed`다. Web `Menubar`는 열려 있는 동안 패널이 초점을 갖고 고른 항목을 화면 읽기 도구에 알리며, 닫히면 메뉴 이름으로 초점이 돌아간다. 바깥을 눌러 닫을 때 페이지는 움직이지 않는다. `CommandPalette`는 다시 열면 첫 명령부터 시작하고, `Combobox`와 `CommandPalette`는 검색어를 입력하면 결과를 맨 위부터 보여 준다. Web `SegmentedControl`의 connected와 text는 `overflow`를 주지 않아도 넘치면 고른 항목을 보여 주고 초점 고리가 스크롤되는 줄에서 잘리지 않는다. 좌우 여백이 없고 그 선에서 잘리는 본문(Sheet 안 `ScreenLayout`, `body-edge`)에 바로 둔 text는 첫 항목 고리의 시작 쪽 변만 보이지 않는다. 스크롤 줄보다 넓은 항목은 Web·Native 모두 읽기 시작 쪽에 맞추며, `resolveScrollRevealOffset`에 선택 인자 `direction`을 더했다. grouped·bottom `Menu`의 초점 고리가 잘리지 않는다. 가로로 미는 `RadioGroup`과 `SegmentedControl`은 부모가 다시 그려져도 사용자가 민 위치를 지키고, 이름이나 폭이 바뀌면 직전에 보이던 선택 항목만 다시 드러낸다(Web·Native 같음). Native `CodeBlock`은 RTL 화면에서도 코드를 왼쪽에 맞추고 가로 스크롤을 왼쪽에서 시작한다. 가로 `RadioGroup`과 `CheckboxGroup`의 `plain` 항목 사이가 12에서 24로 넓어져 표시와 제 이름이 한 묶음으로 보이고, 줄바꿈한 줄 사이는 4다. `EventAttendanceCard`의 참석자 사이도 8에서 20으로 넓어졌다. `SegmentedControl`의 `actions`가 나타나거나 사라져도 가로로 미는 줄이 다시 만들어지지 않아 스크롤 위치와 고른 항목이 그대로 보인다. 그림자로 구분되지 않는 어두운 테마와 그림자 없는 프로필에서 Native `SheetPanel`은 하단 `Sheet`처럼 위와 좌우에, 하단형 `Menu`는 앵커형·그룹형처럼 떠 있는 면에 가는 선을 그린다(Menu는 Web도 같음).
- 7508d6c: `JourneyProgress`의 `valueLabel`이 표식과 함께 움직이고, 표식이 닿기 전에 도착점이 채워지지 않는다. `MessageComposer`는 답장 대상을 골라도 입력창 폭이 그대로다(카드가 바깥으로 12 넓어진다). Native `Dialog`의 제목 첫 줄과 Web `Popover`의 여러 줄 제목 첫 줄이 닫기 버튼과 가운데가 맞는다. Native 가로 `RadioGroup`·`CheckboxGroup` 아래에 선택지 줄 수만큼 빈 높이가 남지 않는다. Native `CodeBlock`의 강조 글자는 글자용 브랜드 색을 쓰고, `Avatar`는 사진을 받는 동안 비어 보이지 않는다. `ChatMessage` 사진 칸은 바탕을 칠하지 않아 투명한 그림이나 덜 채우는 사진 뒤에 회색이 보이지 않는다(받는 중 표시는 `preview`가 그린다).

  오른쪽에서 왼쪽으로 쓰는 기기에서 Native `Tabs`·`SegmentedControl`·`BottomNavigation`의 선택 표시와 `Slider`·`Menu`·차트 말풍선 등 잰 위치에 놓는 부분이 반대편에 놓이지 않는다. 탭 줄은 이동 중 폭이 바뀌어도 끊기지 않고 이어 간다. 카드 안의 Native `List` `grouped`는 자기 틀을 지킨다. Web `Surface`·`Card`의 `raised`는 그림자가 보이지 않는 테마에서 선을 그리고, 누른 카드는 원래 테두리 안에서 놓으면 실행되고 밖에서 놓으면 취소된다. 닫히는 중 다시 연 Web `CommandPalette`는 고른 명령을 그때 한 번 실행하고, Native `Select`·`Combobox`는 버린다. 오버레이가 자신을 연 카드·바닥글의 크기와 여백을 물려받지 않는다. Native `SpinWheel`의 오른쪽·아래 가장자리가 소수 폭에서 잘리지 않는다.

  Native 오버레이(`Dialog`·`Sheet`·`AlertDialog`·`Menu`·`ImmersiveOverlay`·`ContextMenu`·`ImageViewer`·사진 자르기·길게 누른 메뉴)는 선언된 자리의 글자색·정렬·카드·목록 행·화면 바닥글·키보드 회피 값을 물려받지 않는다. 보낸 말풍선 안에서 연 대화상자의 글자가 흰 바탕에 흰색이던 것과, 바깥 목록의 구분선 시작 위치가 바뀌던 것이 함께 고쳐진다. Web 포털도 같은 기준으로 끊는다. 화면이 Suspense로 잠시 숨었다 돌아와도 바닥글 위 흐림이 남고, 오른쪽에서 왼쪽으로 쓰는 iOS의 탭 줄은 첫 이동부터 끊기지 않는다.

- dda6ce7: 스크롤을 내린 채 닫았다가 다시 연 Sheet가 화면을 돌리거나 키보드가 오를 때 맨 위 본문을 끝으로 보내거나 쓰던 입력칸을 가리지 않는다. ScreenLayout의 `scroll`이나 AuthScreenLayout의 `arrangement`를 바꿔 스크롤러가 새로 생겼을 때도 지난 위치로 계산하지 않는다. 닫히는 중에 다시 연 Sheet는 내려가 있던 본문을 당겨도 닫히지 않고 본문이 먼저 올라오며, 한 Sheet 안에서 목록이 바뀌면 새 목록의 맨 위에서 바로 당겨 닫을 수 있다. 한 Sheet에 함께 놓인 목록은 저마다 자기 위치로 판단하고 자기 `onScroll`만 부르며, 다른 목록이 아직 흐르고 있어도 손가락이 당긴 목록으로 Sheet를 닫을 수 있다. React Activity로 숨겼다 다시 보인 목록은 위치와 `onScroll`을 잃지 않는다. 비었다가 다시 채워진 ShortcutRail과 줄바꿈에서 가로 스크롤로 돌아온 선택 줄은 고른 항목을 보이는 곳으로 옮긴다. Activity로 숨긴 ToastRegion은 알림을 끊지 않고 시간을 멈춘 채 갖고 있다가 다시 보인다. 숨은 동안의 `publish`와 `dismiss`는 제품이 넘긴 목록에서 이어지고, 사라지던 중에 숨은 알림은 원래 이유로 끝난다. 다시 보인 ScreenLayout은 머리의 자리를 위쪽 ToastRegion에 다시 알려 알림이 머리를 덮지 않는다. 숨는 순간 끊긴 타이머 때문에 Combobox 입력칸이 포커스를 받지 못하거나 DrawingEditor의 굵기 미리보기가 남아 있던 것도 고쳤다. 공개 API는 그대로다.
- 308884b: `SearchScreen`의 검색 전 본문은 `recentQueries` → `recentSearches` → `suggestedQueries` 순서다. 길이 제한이 없는 `recentSearches` 자리가 위에 있으면 최근 검색이 화면 밖으로 밀렸다. 둘 중 하나만 쓰는 화면은 그대로다.
- 3d8bc12: Native `Select`가 목록에 없는 controlled `selectedKey`를 받아도 `RangeError`를 던지지 않는다(2026-12-19). Web과 같이 선택 없음(`disallowEmptySelection`이면 첫 활성 항목)으로 그리고 그 값을 `onSelectionChange`로 한 번 알리며, 개발 모드에서 경고를 남긴다. 저장한 기록이 선택지를 바꾸는 사이 화면이 한 번 더 그려지면 화면 전체가 죽던 것(유틸버스 30회차 QA)을 막는다.
- 5c744ad: Tabs, SegmentedControl and BottomNavigation on the web renderer: the selection mark follows an item that moved without changing its size, for example after an earlier one was removed.
- eb1405c: Sheet: once a close is decided the keyboard of a field inside the sheet goes down with it, and the panel leaves without jumping as the keyboard height falls. The face under a bottom sheet starts at the panel edge and carries its side borders, so the dark outline is no longer interrupted.
- 3c63c7e: Native `Sheet`의 `scrollable` 본문(`keyboardAvoidance` 켬)이 포커스된 입력칸 전체를 `footer`와 키보드 위로 스크롤한다. 키보드가 떠 있는 채 옮긴 초점, 늘어나는 여러 줄 입력, 키보드로 줄어든 본문에서도 따라간다. 시트가 키보드만큼 올라가기만 해서 아래쪽 칸이 저장 버튼 밑에 남던 결함(2026-12-13 Utilverse)을 고쳤다. `NumberField`도 라벨·도움말/오류 줄까지 필드 전체가 보이도록 잰다.
- ee3d1df: Sheet: the title and the rest of the header row drag the sheet, as the handle does. React Native's Modal took a touch that no button asked for, so the drag never heard it.
- c6d7f27: Native `Sheet`: 키보드가 시트에 붙어 있을 때 본문을 아래로 끌면 시트가 아니라 키보드가 내려간다(2026-12-16 Utilverse 기기 QA). 숫자 패드를 내리려고 끌었는데 시트가 닫히기 시작하던 결함을 고쳤다. iOS 스크롤 본문은 맨 위에서 시작한 끌기의 당겨 닫기 문을 열지 않고 첫 아래 overscroll에서 `Keyboard.dismiss`를 부르며, Android 스크롤 본문과 스크롤 없는 본문은 시트가 끌기를 가져가던 순간에 대신 키보드를 내린다. 판단은 터치 시작 때 한 번이라 같은 손가락은 키보드가 내려간 뒤에도 시트를 끌지 않고, 다음 끌기부터 지금처럼 시트를 닫는다. 손잡이·머리 줄 끌기는 키보드가 있어도 시트를 움직인다.
- 5c744ad: Sheet: the entrance and the drag move the layer that fills the screen instead of the panel, and the panel keeps its height while it leaves. A sheet whose content changed as it closed showed again for a frame or two before it was gone.
- d5c899a: Native `scrollable` Sheet에 남은 높이가 작을 때(iPhone 가로에서 키보드가 오른 경우) 머리와 `footer`가 자리를 다 차지해 쓰고 있던 입력칸이 사라지고, 쌓인 버튼 일부가 시트 밖으로 밀리던 것을 고쳤다. 키보드가 올라와 있고 본문에 조작 하나가 온전히 보일 자리도 남지 않으면 그동안만 `footer`가 본문 끝으로 들어가 함께 스크롤한다. 버튼 하나와 입력칸이 함께 보이는 높이에서는 지금처럼 버튼이 고정된다. 입력칸이나 제품 컴포넌트가 든 `footer`는 버튼 안에 든 것까지 옮기지 않는다. 키보드가 없거나 높이가 충분하면 버튼과 시트의 위치·움직임은 그대로이고 공개 API도 그대로다.

  iOS에서 `footer`가 없는 하단 시트는 키보드가 다 오른 순간 본문 스크롤이 위로 되돌아가 쓰던 입력칸이 잠깐 가려지던 것도 고쳤다.

  Android에서 창 자체가 키보드만큼 줄어드는 앱(`adjustResize`)에서도 같은 기준으로 `footer`가 옮겨지고, 칸을 데려오는 스크롤 도중에 `footer`가 나타나거나 자리를 바꿔도 쓰던 칸이 끝까지 올라온다.

- f292254: Native `SheetPanel`이 접히고 펴지는 스프링에 `mass`가 빠져 Reanimated 4의 기본값 4로 움직이던 것을 고쳤다. 하단 `Sheet`를 놓았을 때와 같은 `spring.sheet`를 쓴다. 더 빨리 출발하고 끝에서 부드럽게 멎으며, 넘치지 않는 것은 그대로다.

  스프링 토큰이 `SpringConfig`(stiffness·damping·mass 모두 필수)를 지키는지 형으로 확인한다. 앱이 `withSpring`에 값을 직접 넣을 때의 주의를 모션 지침에 적었다.

- 3785d32: `StatisticGroup arrangement="bar"`가 폭을 재기 전 첫 프레임에도 한 줄을 유지한다. 화면 전체 폭으로 나눈 칸이 카드 안에서 넘쳐 마지막 칸이 잠깐 다음 줄로 떨어지던 문제를 고쳤다.
- 7cc90a1: 가만히 있는 화면이 끝없이 다시 그려지던 것을 막는다. 가운데 정렬 `ScreenLayout` 머리글, `SwipeDeck`의 되돌리기, `AuthScreen` 안내, `Card` 머리글 명령, 길게 누른 메시지 메뉴는 잰 크기로 자기 자리를 정하는데, Android가 자리에 따라 1픽셀 다르게 반올림한 값을 번갈아 저장했다. 이제 물리 픽셀 1개 이내의 차이는 먼저 잰 크기를 유지한다.
- 94a1b2c: The line of vertical `Steps` runs from mark to mark. On Web it was drawn over the marks and stayed grey after a completed step, unlike the horizontal rail and Native; on both it stopped short of the next mark.
- 377b0ef: `SwipeDeck` keeps a card mounted from the back of the deck until it has left, so photos no longer go blank when a card is committed, refused or undone in flight. State inside a card now survives the change of place too: follow `renderCard`'s `top` to reset it. A drag that is cancelled (a button took the card, the deck was disabled) no longer commits, and after a short flick the next card grows to full size instead of jumping. A card sent up now flies away instead of vanishing at once, and a card flicked again before the screen has updated commits only once.
- 99c0508: 어두운 테마에서 표가 카드보다 밝은 면으로 떠 보이지 않는다. Native `DataTable`의 본문과 Web·Native `LineScore`·`MatrixTable`·`ComparisonTable`의 바탕을 머리 행·카드와 같은 화면 배경색으로 맞췄다. 두 색이 같은 테마에서는 그대로다.
- ed87793: `TagsInput`의 삭제 터치 영역이 태그 글자와 옆 칩까지 덮어, 글자를 눌러도 태그가 지워지던 문제를 고쳤다. 영역은 44를 지키면서 칩 둘레의 빈틈까지만 넓힌다(`tagsInputRecipe.remove.outset`). 중복으로 거절된 초안은 입력칸에서 비운다(`clearsTagsInputDraft`). 남아 있으면 다음 태그 앞에 붙었다. 개수·규칙 거절은 전처럼 초안을 남긴다. 틀 안쪽 여백은 다른 입력칸과 같은 16이고, 첫 태그가 붙어도 틀 높이가 변하지 않는다. 안내 글도 다른 입력칸과 같은 보조 글자색이다.
- 917a0ef: `TimePicker`에서 한 열이 아직 도는 동안 다른 열을 끌면, 그 열은 가만히 있고 시트 본문이 끌리던 것을 고쳤다. 도는 열의 스크롤 이벤트 때문에 바깥 스크롤이 손가락을 가져가고 있었다. 이제 만진 열이 손을 뗄 때까지 손가락을 지킨다. 열을 짧게 끌었다 놓을 때 끌기를 시작한 칸이 눌려 값이 되돌아가던 것도 고쳤다.
- 8daa781: iOS에서 첫 줄이나 마지막 줄에 선 `TimePicker` 휠을 바깥쪽으로 끌면 시트 본문이 대신 움직이던 것을 고쳤다. 휠이 그 손짓을 갖고 제자리에 선다.
- 7407887: TimePicker 휠을 빠르게 밀면 가운데 칸과 읽히는 시각이 다르게 멈추던 문제를 고쳤다. 휠은 자기가 보낸 값 중 마지막 하나만 기억해, 앞서 보낸 값이 돌아오면 바깥에서 바꾼 값으로 보고 따라가기를 끊었다. 이제 아직 돌아오지 않은 값을 모두 기억한다.
- ff8d4d8: `CompositionLayout`(`ProfileSummary` 포함)과 `ItemSummary`의 제목 옆 배지가 제목 줄의 가운데가 아니라 위쪽에 붙던 것을 고친다. `ScreenLayout` 머리글과 같은 자리를 쓴다.
- bf92e04: Toast의 Provider나 Region이 화면에서 사라진 뒤에 `publish`나 `dismiss`를 불러도 오류를 던지지 않는다. `publish`는 `{ outcome: "ignored", reason: "disposed" }`를, `dismiss`는 `false`를 돌려주고 `onToastsChange`를 부르지 않는다. 화면을 떠나며 자기 알림을 거두는 effect 정리나 저장이 끝난 뒤의 알림이 화면 전체를 내리거나 뒤의 처리를 끊지 않는다. `ToastPublishResult`의 `ignored` 이유에 `disposed`를 더했고 기존 값은 그대로다. 사라질 때 이미 닫히던 알림은 `interrupted`가 아니라 원래 이유로 끝난다. Web의 `ToastProvider`는 React Activity로 숨겼다 다시 보여도 알림을 받는다.
- 5de45c6: Web 키보드 초점 테두리를 한 규칙으로 맞춘다. 코드 상자의 테두리는 둥근 모서리를 따르고, 배경 그림 카드의 `backgroundInteraction`과 `mediaAction`은 어떤 사진 위에서도 보이는 흰 선·검은 선 테두리를 카드 모서리를 따라 그린다. 탭·가상 목록·반응·바로가기 줄·첨부·색 견본처럼 스크롤 상자 가장자리에 붙은 항목의 테두리가 잘리지 않고, 반쯤 가려진 항목에 키로 닿으면 온전히 보인다. 브라우저 기본 테두리가 나오던 코드·표·분할 창·회전판·사진 보기·밀기 버튼 등은 HJM 테두리를 쓰고, `Switch`와 누르는 `Card`의 겹친 테두리와 건너뛰기 도착점·처리 결과의 테두리는 사라진다.

  긴 글이 여러 줄이 되는 `CommandPalette`·`TransferList`·`Sidebar`·`TagsInput` 항목에 위아래 여백이 생기고, `Checkbox`·`RadioGroup`·`TaskList`·`Menu`·`Menubar`·`EmptyState`의 긴 주소는 상자 안에서 줄바꿈된다. `CommandPalette`는 결과 수와 관계없이 위에서 10vh 자리에 머문다. `ListRow`는 Web·Native에서 긴 글자 값이 제목을 한 글자 폭으로 밀지 않고 줄바꿈된다. 낮은 화면에서는 남은 높이까지 줄어 마지막 항목까지 닿는다. `Checkbox`·`RadioGroup`·`CheckboxGroup`·`Switch`·`EmptyState`의 이름·제목·설명은 옆에 긴 글이 있어도 낱말 중간에서 끊기지 않는다. 6em까지만 지키고 긴 주소는 폼·격자·가로 줄에서도 화면을 넘지 않는다. 노드로 준 라벨은 낱말을 자르지 않으며, 거기에 넣은 긴 주소는 제품이 `overflow-wrap`을 정한다. `Form`의 칸과 선택 묶음의 제목은 그런 라벨이 있어도 폼 폭 안에 머문다. 입체 버튼·채팅 줄·스크롤되는 `Carousel`·`Splitter` 칸·`CollectionRail`의 초점 테두리는 내용에 가려지지 않고, `Splitter`는 칸 안에 고정된 줄 위에도 보인다. 입체 `outline` 버튼의 면은 평면과 같은 배경·테두리를 가져 두께 색이 비치지 않는다. 가로로 넘기는 칩과 알약 `SegmentedControl`은 좌우 여백 없는 화면을 옆으로 밀지 않는다. 여러 줄 태그의 글자가 둥근 모서리에 닿지 않는다. RTL Native `ListRow`의 줄바꿈된 값이 끝 쪽에 붙는다. `ColorPicker`의 막대는 Alt·Ctrl·⌘를 함께 누른 방향키에 값을 바꾸지 않는다. 한 줄짜리 화면은 그대로다.

- 0562c99: Web 표가 좁은 폭에서 낱말을 자르지 않고 자기 상자 안에서 가로로 스크롤된다(DataTable·Table). 머리 칸은 세로 가운데, 다중 선택 칸은 20 사각형이고 묶음 행의 회색 바탕을 없앴다. `tone`을 생략한 Icon은 Button·IconButton·FloatingActionButton·Badge·BottomNavigation 안에서 그 칸의 내용색을 따른다. 프로필로 이동하는 ListRow 아바타가 글자 열을 밀지 않고, AvatarGroup은 아바타 테두리를 지우지 않으며, 짧은 Badge는 접히지 않고, 32보다 작은 원형 Skeleton은 원으로 남는다.

  Web의 `small` IconButton 아이콘이 레시피 값 20으로 그려진다(전에는 안쪽 여백 때문에 18로 줄었다). `edge`를 준 Web ghost Button은 투명 테두리를 두 번 세어 1 더 나가던 것을 고쳤다.

- e799a13: `CircularPhotoCropper`, `ImageViewer`, `ImmersiveOverlay`가 iPhone에서 상태 막대를 창이 놓인 뒤에 정한다. 창이 뜨기 전에 정한 값은 React Native의 iOS Modal이 앱의 색으로 되돌려, 밝은 테마에서 시계와 배터리가 검은 사진 바탕에 묻혔다.

## 2.9.0

### Minor Changes

- f713f6f: `CellGrid`(`@hjmds/react-native/cell-grid`, 베타, root 아님)를 추가했다. 열 수가 정해진 누르는 칸 격자로, 판(`variant="board"`, 2~10열)과 키패드(`variant="keypad"`, 3~5열) 두 모양이 있다. 칸 크기는 창이 아니라 자기 자리의 폭(높이가 묶이면 높이도)에서 내림으로 정하고 첫 측정 전에는 그리지 않는다. 판 칸은 32pt, 키패드 키는 44×52pt보다 작아지면 거절한다. 칸마다 `button` 역할·선택·비활성 상태를 알리고, 눌림은 상태 층만 바로 켜고 `motion.fast`로 지운다. 계약은 `@hjmds/design-contracts/components/cell-grid`(`cellGridRecipe`·`validateCellGrid`·`resolveCellGridLayout`·`resolveCellGridTone`).

  `resolveInnerRadius(outer, padding)`(`@hjmds/design-contracts/foundations`)를 추가했다. 바깥 반경에서 안쪽 여백을 뺀 값 이하의 가장 큰 radius 토큰을 돌려주는 동심 반경 규칙이다. 기존 recipe 값은 바꾸지 않았다.

- f713f6f: `@hjmds/react-native/embeddability.json`을 추가했다. 공개 export(subpath + 이름)마다 `presentation`(`window`·`contained`·`none`), subpath가 불러오는 선택 peer(`optionalPeers`), 주소를 받는지(`takesAddress`), ref를 주고받는지(`handsOutRef`)를 소스에서 파생해 적는다. 앱 안에 다른 UI를 담는 호스트(Utilverse 미니앱)가 손으로 적던 목록 대신 읽는다. `pnpm api-map:sync`가 만든다.

  `OverlayRegion` 안에서 `Grid`·`DescriptionList`·`StatisticGroup`의 breakpoint와 측정 전 폭, `FloatingActionButton` 라벨 최대 폭, `ToastRegion`의 카드 폭·높이가 창 대신 region의 측정 크기를 따른다. region 밖의 동작은 바뀌지 않는다.

- f713f6f: `FlipCard`(`@hjmds/react-native/flip-card`, 베타, root 아님)를 추가했다. 카드 전체를 눌러 다른 면을 보는 두 면 카드다(controlled `face`·`onFaceChange`). 각도 값 하나를 `spring.responsive`로 몰아 앞면 0→180°, 뒷면 180→360°로 돌리고 90°에서 투명도로 면을 바꾼다(`backfaceVisibility`에 기대지 않는다). 동작 줄이기에서는 회전 없이 `motion.fast` 투명도 교체다. 두 면을 함께 마운트하고 안 보이는 면은 터치와 낭독에서 뺀다. `pressToFlip={false}`면 루트는 묶음일 뿐이다. 계약은 `@hjmds/design-contracts/components/flip-card`. 구성 지침 "앞면과 상세 정보 전환"은 버튼으로 오가는 정보 카드로 역할을 좁혔다.
- f713f6f: List now defaults to `appearance="filled"` (one bordered card) instead of `plain`, from `listRecipe.defaults.appearance`. A list that sits inside a card or sheet, or that wants bare rows, states `appearance="plain"`.
- f713f6f: `ListRow selected`의 기본 모양을 바꿨다(2026-12-08 사용자 결정). 선택된 행은 회색 배경(`selection.background`)과 각진 1pt `borderControl` 테두리 대신, 배경·테두리 없이 행 끝에 브랜드색 Lucide `check`(`glyph.sm`, Icon `strong`, `content.brand`)를 그린다. 둥근 `List appearance="filled"` 카드 안에서 각진 회색 상자가 거칠어 보였기 때문이다. 순서는 trailing → check → disclosure chevron이며 체크가 chevron을 대신하지 않는다. `selected={false}`인 행은 같은 크기의 빈 상자를 미리 둬서 선택이 바뀌어도 trailing 위치·제목 줄바꿈·행 높이가 움직이지 않고, `selected`를 생략한 행은 상자가 없다. 체크는 장식이며 선택 상태는 기존 `aria-pressed`·`aria-current`·`accessibilityState.selected`가 전한다.

  recipe: `listRowRecipe.selectionMark`를 추가하고 더 그리지 않는 `listRowRecipe.states.selectedBackground`를 뺐다. Native ListRow는 선택 테두리 자리였던 투명 1pt 테두리를 없애고 recipe 여백을 그대로 쓴다(글자 위치·행 높이 동일). Web은 `.hjm-list-row[data-state="selected"]`·`.hjm-list-row-frame[data-state="selected"]`의 배경·inset 테두리를 지웠다. 체크 간격 변수는 같은 릴리스의 선택 종류 정리(`selection-treatment.md`)에서 공통 `--hjm-selection-mark-gap`으로 합쳤다. 공개 prop은 바뀌지 않았다.

- f713f6f: 모션 규칙의 빈 곳을 채웠다(2026-12-08 HJM 확장 설계 §3).

  - `EnterStagger`·`IconTransition`(Native `@hjmds/react-native/content-transition`, 베타): 구획 순차 진입은 마운트 때 한 번, 자식 사이 40ms·6번째에서 멈춤·8 상승(`stagger` 토큰 신설), 동작 줄이기에서는 함께 투명도만. 아이콘 교체는 이전 글리프가 `motion.fast` 동안 줄며 사라지고 새 글리프가 0.8에서 커진다(`contentTransitionMotion.icon`).
  - 바뀌는 숫자는 고정폭: Native `CounterBadge`, Native·Web `Progress` 값 글자에 `numeric="tabular"`.
  - 토큰 밖 값 정리: SegmentedControl 선택 표시 곡선을 Native·Web 모두 `easing.standard`로(전 ease-out), Native `Link` 눌림 투명도를 `opacity.pressed`로(전 0.72).
  - 문서: 모션의 빈도 규칙·스프링 기본값, 둥글기의 동심 규칙(`resolveInnerRadius`).

- f713f6f: Native `OverlayRegion`(`@hjmds/react-native/overlay-region`)을 추가했다. 그 아래에서 연 `Sheet`·`Dialog`·`AlertDialog`·`Menu`·`ImageViewer`(와 이들을 여는 `Select`·`DatePicker`·`TimePicker` 등)는 창 단위 `Modal` 대신 region 안의 층에 그려지고 region 밖으로 잘린다. 열린 동안 region 본문의 터치·접근성을 막고, Android 뒤로 가기를 맨 위 오버레이로 보내며, safe area·키보드 회피를 region 기준으로 준다. 선택 peer `react-native-teleport`(>=1.2.0)를 쓰고 루트 진입점에서는 내보내지 않는다. region 밖의 동작은 바뀌지 않는다. catalog에서는 `Dialog`의 companion이다.
- f713f6f: 선택 행의 모양을 뜻에 따라 세 종류로 하나씩만 정의했다(2026-12-08, 설계: 포트폴리오 `docs/design/HJM_SELECTION_TREATMENT_DESIGN.md`). 같은 "선택"이 컴포넌트마다 회색 면·각진 테두리·브랜드 글자·굵기로 갈라져 고른 값·지금 보는 항목·키보드 위치가 구분되지 않았기 때문이다.

  - `chosen`(고른 값): 행 끝 브랜드색 Lucide `check`(`glyph.sm`, Icon `strong`, `content.brand`)만 그리고 면·굵기는 바꾸지 않는다. 고르지 않은 행도 같은 빈 상자를 둔다. Select·Combobox·Menu(radio·다중) 옵션의 회색 면과 굵은 글자를 없앴고(사용자 결정), Web Combobox·Menu에 없던 체크를 더했다. ChoiceRow 시트는 끝 체크를 ListRow `selected`에 맡기고 Web 낭독을 `aria-current`에서 `aria-pressed`로 바꿨다. TransferList는 앞 체크박스만 남기고 행 면·테두리를 뺐다.
  - `current`(지금 보는 항목): 테두리 없는 `selection.background` 면 + 주 글자 600. Tree 선택 노드, 선택형 Timeline 기록, DataTable 선택 행(Native는 첫 열 이름 칸만 600), Sidebar 현재 항목(브랜드 테두리·글자에서 바꿈, 사용자 결정). Web 강제 색에서는 1px `Highlight` outline을 더한다.
  - `active`(키보드 위치): Web 캔버스 면 + 브랜드 1px 안쪽 테두리로 모양은 그대로이고, Select·Combobox·Menu·ContextMenu·Menubar·CommandPalette·Mentions·TagsInput이 같은 규칙 하나를 쓴다. Native는 누름 면 그대로다.
  - TimePicker 휠 칸은 칸 관용 표현이라 면을 유지하는 예외다.

  contracts: `selectionTreatmentContract`·`SelectionTreatmentKind`를 추가했다. `collectionItemContract`의 키 이름은 그대로이며 값은 이 계약을 가리킨다(`selectedIndicator` 값이 `selection.content`에서 `content.brand`로 바뀜). `listRowRecipe.selectionMark`·`selectRecipe/comboboxRecipe.selectionIndicator`·`menuRecipe.indicator`가 `chosen.mark`를 가리키고(`menuRecipe.indicator.color`가 `content.brand`로 바뀜), `selectRecipe/comboboxRecipe.optionLabel.selectedFontWeight`와 `timelineRecipe.item.selected.border`·`borderWidth`를 뺐다. Web CSS 변수 `--hjm-list-row-selection-gap`(미게시)은 `--hjm-selection-mark-gap`으로 합쳤다. 공개 prop과 renderer export 이름은 바뀌지 않았다.

- f713f6f: `SwipeDeck`(`@hjmds/react-native/swipe-deck`, 베타, root 아님)를 추가했다. 맨 위 카드를 좌우(선택적으로 위)로 밀어 고르는 카드 더미로, 같은 일을 하는 `IconButton` 줄과 방향별 접근성 행동을 함께 둔다. controlled다: 제품이 `onCommit`에서 항목을 빼고, 날아간 뒤에도 맨 위에 남은 카드(거절)는 제자리로 돌아온다. 그리는 카드는 세 장 이하, 동작 줄이기에서는 밀기를 끄고 버튼만 남긴다. 판정은 계약 `@hjmds/design-contracts/components/swipe-deck`의 `"worklet"` 순수 함수(`lockSwipeDeckAxis`·`resolveSwipeDeckRelease`·`swipeDeckHint` 등)가 UI 스레드에서 한다. Gesture Handler·Reanimated·Worklets가 필요하다(선택 peer, `./sheet-panel`과 같은 경계).
- f713f6f: `TimerDisplay`(`@hjmds/react-native/timer`, 베타, root 아님)를 추가했다. 제품이 저장하는 스냅숏 하나(`TimerSnapshot`)를 벽시계와의 차이로 읽어 카운트다운은 고리, 스톱워치는 숫자로 보여 준다. 초 정밀도는 다음 바뀌는 시각까지의 `setTimeout`, 100분의 1초는 33ms 간격의 animation frame으로 다시 그리고, `active={false}`·백그라운드·언마운트에서는 타이머를 남기지 않는다. `onFinish`는 `startedAt`마다 한 번이다. 계약 `@hjmds/design-contracts/components/timer`에 순수 함수(`startTimer`·`pauseTimer`·`settleTimer`·`timerRemainingMs`·`splitTimerValue`·`resolvePhasedTimer`·`nextTimerPhase` 등)와 `timerRecipe`를 둔다.

  `Progress shape="circular"`는 두 반쪽 테두리 대신 TimerDisplay와 같은 SVG 고리(`internal/progress-ring.tsx`)로 그린다. 지름·두께·끝 모양(`butt`)·12시 시작 방향은 그대로다.

- f713f6f: 유틸버스 미니앱 흡수 2차(`docs/design/utilverse/HJM_EXTENSION_DESIGN_2.md`)에 맞춰 네 컴포넌트를 추가형으로 넓혔다. 기존 공개 prop의 뜻은 바꾸지 않았다.

  `CellGrid`(Native): `renderCell`이 세 번째 인자로 칸 내용 모양(`color`·`size`·`strokeWidth`)을 받고, `null`·`undefined`를 돌려준 칸은 `text`를 그린다. 판(`board`)에 칠하지 않는 `quiet` 톤, 데이터 시각화 팔레트에서 오는 `category1`~`category8` 톤(글자 대비 4.5:1 계약 테스트)을 더했다. `onCellPress`는 선택이 되어 생략하면 보기 전용 격자가 되고(키패드는 거절), 칸마다 `readOnly`를 줄 수 있다. 계약에 `resolveCellGridCategoryColors`·`resolveCellGridGlyphSize`·`cellGridCategoryTones`를 더했다.

  `SwipeDeck`(Native): 버튼·접근성 행동으로 넘길 때 카드가 제자리에서 `motion.slow`로 날아가고 방향 표지가 함께 떠오르며, 다음 카드가 `motion.normal`로 커져 올라온다. 동작 줄이기에서는 그대로 즉시 바뀐다.

  `SwipeActions`: Native를 Gesture Handler `Pan` + Reanimated로 다시 만들었다(`ReanimatedSwipeable` 제거). 열기·닫기·되튐 판정은 새 계약 `@hjmds/design-contracts/components/swipe-actions`의 `"worklet"` 함수가 하고, 오른쪽 행동은 글자 폭에 맞춘 평평한 칸으로 드러나며 행 끝의 `ellipsis` 버튼이 같은 행동을 연다. 선택 prop `onArmedChange`·`rowSurface`·`active`를 더했다. Web은 `actionsLabel`을 주면 같은 접힌 행동 모양(더보기 버튼·Esc 닫기·`rowId`/`openRowId`/`onOpenRowChange`·`rowSurface`)을 쓰고, 주지 않으면 지금 DOM 그대로다.

  `VirtualList`(Web·Native): `height`를 생략하면 자리를 채운다(Native 첫 `onLayout`, Web `ResizeObserver`; 잰 높이 0이면 `TypeError`). `rowHeight`에 `"singleLine"`·`"twoLine"` 이름을 받고(`resolveVirtualListRowHeight`), `scrollRef`로 `VirtualListHandle`(`scrollToOffset`·`scrollToIndex`·`scrollToEnd`)을 넘긴다. Native는 `ScreenLayout scroll="content"` 본문에서 본문 여백만큼 뻗고, `scroll="screen"` 본문에서 자리를 채우려 하면 `TypeError`를 던지며, 시트 안에서는 `SheetScrollView`로 스크롤한다. `SheetScrollView`는 가로 바깥 여백을 감싸는 응답 상자로 옮긴다.

- f713f6f: 유틸버스 미니앱 화면에서 제품이 따로 그리던 공통 크롬·면·행을 HJM 공개 API로 옮겼다(2026-12-07). 모두 추가 옵션이며 기존 기본값과 모양은 그대로다.

  면과 숫자

  - Surface `tone: "filled"`(Web·Native): 테마 `surface`로 채우고 테두리 없는 묶음 카드. radius를 생략하면 tone이 정한다(`filled` `xl`, 나머지는 기존과 같은 `lg`). Card `tone="filled"`도 `bordered`·`radius`를 생략하면 tone을 따른다.
  - List `appearance: "filled"`(Web·Native): 같은 카드에 행을 담는다. `listRecipe.appearances`가 색 역할과 radius를 소유한다. 떠 있는 면(시트·대화상자 `surface="elevated"`) 안에서는 `surfaceAlt`로 칠해 면과 구분된다.
  - Statistic `density: "hero"`(Web·Native): 화면의 결과 숫자 하나를 `heroNumeric` 44/52 고정폭 숫자로 그린다. `StatisticGroup`은 받지 않는다(`validateStatisticGroupDensity`). Web은 `--hjm-type-hero-numeric-size`·`-line-height` 변수를 낸다.
  - StatisticGroup `arrangement: "inline"`과 `getItemAction`(Web·Native): 값 → 이름 순의 한 줄 메타 통계("7 써본 사람 · 5 팔로워"), 항목마다 선택적 누름 행동. `getItemAction`은 inline에서만 받는다.

  오버레이

  - Dialog·AlertDialog·Sheet `surface: "elevated"`(Web·Native): 캔버스색 어두운 화면 위에서 떠 있는 면으로 칠한다.
  - Sheet `titleVisibility: "visible"`(Web·Native): 손잡이 아래 작은 시작 정렬 제목.
  - ChoiceRow 시트(Web·Native): 작은 제목 아래 `List appearance="filled"` 카드 하나와 선택된 행 끝의 체크. 이미 체크된 행을 누르면 저장 없이 닫힌다. 선택 상태는 Native `selected`, Web `aria-current`.
  - ChoiceRow `open`·`onOpenChange`(Web·Native, 둘 다 주거나 생략): 화면이 초점을 잃을 때 호스트가 시트를 닫을 수 있다. 생략하면 지금처럼 ChoiceRow가 열림을 소유한다.
  - ChoiceRow `leadingIcon`(Web·Native): 행 표시를 ListRow `leadingIcon`으로 그려 주변 설정 행과 같은 색 판을 쓴다. `leading`과 함께 줄 수 없다.
  - PhotoSourceSheet `onRemove`·`labels.remove`·`appearance: "filled"`·`surface`(Web·Native): 현재 사진 지우기 행을 마지막 카드에 따로 둔다(`validatePhotoSourceRemoval`).
  - 내부 사진 보기·자르기 화면은 제품 brand palette를 이어받는다(Provider `brandPaletteMode: "extend"`).

  행·링크·배지

  - ListRow `leadingIcon`(Web·Native): 평면 색 판 위 흰 글리프(`plate`) 또는 판 없는 글리프(`glyph`). `leading`과 함께 줄 수 없다. 그라데이션은 없다.
  - Link `tone: "neutral"`·`size: "small"`(Web·Native).
  - CounterBadge `dot`(Native, Web과 같게)과 NotificationBell `indicator: "dot"`(Web·Native): 숫자 없는 점을 글리프 모서리에 둔다(`resolveIconButtonDotOffset`).
  - FollowListScreen `density`(Web, Native와 같게).
  - Native ToastRegion·Web ToastProvider `topOffset`: 화면 머리 높이(`screenHeaderHeight`)만큼 위쪽 알림을 내린다.

  화면 크롬

  - BottomNavigation `capsule`: `leadingAction`과 `configuration.primaryActionPlacement: "inline"`(`resolveBottomNavigationInlineActionIndex`·`validateBottomNavigationLeadingAction`, `bottomNavigationRecipe.leadingAction`).
  - `TopBarActionGroup`(Web·Native): 끝 열 도구 2~3개를 구분선 있는 한 알약으로 묶는다(`validateTopBarActionGroup`, `topBarRecipe.actionGroup`).
  - `EntryFocusBoundary`(Web·Native, `/screens`): 화면 안에 끼운 미리보기 화면이 진입 초점을 가져가지 않게 한다.

  새 베타 컴포넌트(독립 하위 경로, root 아님)

  - `IdentityLink`(`/identity-link`): 22 아바타와 닉네임을 한 프로필 링크로, 흐린 꼬리는 링크 밖에(`identityLinkRecipe`·`validateIdentityLink`).
  - `QuickActions`(`/quick-actions`): 대등한 동작 2~4개를 같은 폭 타일 한 줄로(`quickActionsRecipe`·`validateQuickActions`).
  - `ItemSummary`(`/item-summary`): 항목 상세 머리 — 56 그림, 만든 사람, 제목, 설명, 원본 링크, 통계 줄(`itemSummaryRecipe`·`validateItemSummary`).

  공개 지도: 2026-11-04에 분류 없이 내보낸 `CalendarFoldHeader`를 Calendar 보조 이름으로 분류했다.

## 2.8.1

### Minor Changes

- e9e0ce2: Add `emphasis`, `stroke` and `lowSample` to chart series so one line chart can compare a highlighted series against thinner, dashed context lines, while small-sample observations stay off the line and out of the automatic value domain.
- e9e0ce2: Add `selectionTone="brand"` to selectable Chips: the selected chip uses the opaque primary plate, matching SegmentedControl brand selection.
- e9e0ce2: Add `loadingPlaceholder` to ScreenLayout and CompositionLayout: a skeleton drawn in the content's place while loading, announced once as busy, instead of the centered Spinner.
- e9e0ce2: Add a `strong` Tag variant: the outline capsule on the canvas plate with a control-strength border and primary text, so tags stay distinct on white cards.

### Patch Changes

- e9e0ce2: Keep the screen gutter above the home indicator at the end of a screen-scrolled body (16 + safeAreaBottom); footers keep max(16, safeAreaBottom).

## 2.8.0

### Minor Changes

- edf7284: Add shared Cartesian chart summaries with fixed selected values, aligned comparison legends, readable category ticks, and extrema outside the plot. Keep plot-only consumers compatible and preserve missing observations.

### Patch Changes

- 670d3e2: DataTable `fill={false}` keeps natural column widths in short tables instead of stretching the scrolling columns to the container.
- b535e3a: Fix record display defects found in the 2026-11-06 review: multi-series line and bar charts show a series legend by default, sparklines bridge interior gaps and keep isolated points, table heat uses the dataviz red–blue diverging pair instead of the violet status accent, the line score team column gets a pinned edge, the matrix my-team tint stays on the row name, and Web circular progress shows its ring content.
- 4ad319a: Reset nested scroll touch ownership at the sheet boundary so dragging the handle still dismisses the sheet after interacting with an embedded list.
- 4ad319a: Keep nested list scrolling separate from Sheet dismissal. Connect Select, Combobox, ScreenLayout and SearchScreen to the Sheet scroll owner, expose SheetScrollView for custom and virtualized lists, protect time-input wheels, and retain the activating movement when React Native grants the responder. A gesture starting mid-list remains a list scroll after reaching the top.

## 2.4.0

### Minor Changes

- 8731cd8: Calendar에 `fold`(`expanded`·`onExpandedChange`·`label`)를 추가했다. 접으면 선택한 날짜(없으면 오늘)가 있는 주만 보이고, 격자 아래 손잡이로 그 자리에서 한 달을 펼친다. 보이는 줄은 공용 `resolveCalendarVisibleRows`, 손잡이 크기는 `calendarRecipe.fold.handle`이 정한다.
- 8731cd8: SegmentedControl pills accept a controlled `value={null}` that selects no pill, for filters that page their options (a decade of season years) while the chosen value sits on another page. Pressing a pill still reports its value. Connected and text presentations reject `null` with a TypeError. Web hides the sliding highlight when nothing is selected.
- 8731cd8: Select items accept an optional `selectedLabel`, shown in the closed field when the item is chosen; the option list and the accessible value keep `label`. A full option name with its code ("도루저지율 (CSP)") wrapped a half-width field to two lines.

  ShortcutRail paints a 24px remove (×) part instead of the full 44px target and drops the label's trailing padding beside it, so a removable chip no longer reads about twice its label. The remove target stays 44px by extending past the chip's trailing edge (`shortcutRailRecipe.removeWidth`/`removeHitSlop`).

  Horizontal card RadioGroups use the same 8px gap as vertical ones (`selectionGroupRecipe.orientations.horizontal.gap.card`, was 16), so a date-card rail no longer reads as scattered cards.

- 8731cd8: Select에 `selectionMode="multiple"`(`selectedKeys`·`onSelectedKeysChange`·`formatSelectedLabels`)을 추가했다. 목록을 닫지 않고 항목을 토글하며 필드는 고른 이름을 목록 순서대로 잇는다.
- 8731cd8: Table columns centre their header and cells by default (`dataTableColumnDefaults.align` is now `center`) for DataTable on Web and Native and for the Web Table. Record tables hold mostly short counts under headers of very different length, so end-aligned numbers looked scattered. `align` is kept for compatibility. Native non-text cells now follow the resolved column alignment instead of falling back to start when `align` is unset.

## 2.3.0

### Minor Changes

- 4515a79: Add PhotoAttachmentField and AttachedPhoto to the image-viewer subpath: one optional photo under written content, shared by Spint marks and Diairy letters. A small "photo" action opens the common PhotoSourceSheet; the attached photo shows as a preview (opens ImageViewer) with an always-visible corner remove button. The product uploads at submit. The contract adds photoAttachmentRecipe, resolvePhotoAttachmentActions and resolvePhotoAttachmentPreviewSize. PhotoSourceSheet keeps its screen-flows export.

  Support product decoration around the photo preview and a controlled source sheet, transparent PNG drawing for stickers, and an optional input content font on both renderers.

### Patch Changes

- a30f132: Reserve space for persistent line-chart cursor bubbles and bottom extreme labels so high and low values stay visible inside the chart.

## 2.2.0

### Patch Changes

- Version aligned with the 2.2.0 train (design-contracts peer `>=2.2.0 <2.3.0`); no Native API change.

## 2.1.0

### Minor Changes

- e3e7d92: Allow chart labels to remain visible after selecting a point and center screen title badges in native layouts.
- 668566f: Add `CircularPhotoCropper` (image-viewer subpath, Web and Native): Instagram-style circular framing for profile photos with drag and pinch/wheel zoom. It returns the source-pixel square under the circle (`resolveCircularPhotoCrop`); the product crops and uploads it.
- e787b7f: CommentThreadRow draws the author name as the same member-profile action as `avatarAction` on Web and Native, keeping its text style. Rows without `avatarAction` are unchanged.
- f42ea9e: Add `CommentThreadItem.textActions` on Web and Native: product text actions drawn after Reply in the comment's action line, styled like Reply (for example "See original"/"See translation"). Rows without it are unchanged.
- 676a119: `ImageViewer` (Native) closes when an unzoomed photo is pulled down, like other photo viewers: the photo follows the finger and the chrome fades; a long or fast downward pull calls `onClose`, a short or upward one springs back. Zoomed photos keep panning. No product wiring is needed.
- ad9e323: Make the outline capsule the default for static Tag metadata, with a transparent background and shared Web/Native geometry.
- 4de82db: Add `ProfileSummary.avatarView` on Web and Native: on another member's profile the avatar frame becomes an image button that opens the product's ImageViewer. Profiles without it are unchanged.
- a58db00: Add opt-in RadioGroup selectionTone="brand" and "brand-outline" using the theme primary/onPrimary pair, including preview text contrast, while preserving neutral selection by default.

### Patch Changes

- fb3f8c2: Keep a scrolled list inside a plain Sheet body (an embedded SearchScreen) from dragging the sheet: the list now drives the sheet pull and only a pull from its top moves the sheet.
- Updated dependencies [668566f]
- Updated dependencies [ad9e323]
- Updated dependencies [a58db00]
  - @hjmds/design-contracts@3.0.0

## 3.0.0

### Minor Changes

- e3e7d92: Allow chart labels to remain visible after selecting a point and center screen title badges in native layouts.
- 668566f: Add `CircularPhotoCropper` (image-viewer subpath, Web and Native): Instagram-style circular framing for profile photos with drag and pinch/wheel zoom. It returns the source-pixel square under the circle (`resolveCircularPhotoCrop`); the product crops and uploads it.
- e787b7f: CommentThreadRow draws the author name as the same member-profile action as `avatarAction` on Web and Native, keeping its text style. Rows without `avatarAction` are unchanged.
- f42ea9e: Add `CommentThreadItem.textActions` on Web and Native: product text actions drawn after Reply in the comment's action line, styled like Reply (for example "See original"/"See translation"). Rows without it are unchanged.
- 676a119: `ImageViewer` (Native) closes when an unzoomed photo is pulled down, like other photo viewers: the photo follows the finger and the chrome fades; a long or fast downward pull calls `onClose`, a short or upward one springs back. Zoomed photos keep panning. No product wiring is needed.
- ad9e323: Make the outline capsule the default for static Tag metadata, with a transparent background and shared Web/Native geometry.
- 4de82db: Add `ProfileSummary.avatarView` on Web and Native: on another member's profile the avatar frame becomes an image button that opens the product's ImageViewer. Profiles without it are unchanged.
- a58db00: Add opt-in RadioGroup selectionTone="brand" and "brand-outline" using the theme primary/onPrimary pair, including preview text contrast, while preserving neutral selection by default.

### Patch Changes

- fb3f8c2: Keep a scrolled list inside a plain Sheet body (an embedded SearchScreen) from dragging the sheet: the list now drives the sheet pull and only a pull from its top moves the sheet.
- Updated dependencies [668566f]
- Updated dependencies [ad9e323]
- Updated dependencies [a58db00]
  - @hjmds/design-contracts@3.0.0

## 2.0.0

### Minor Changes

- a8e564f: Add an optional Native AuthScreenLayout backdrop that scrolls with the screen content.
- 4fdd9a4: Add Avatar imageFit="contain" to preserve the whole picture, including its corners, within the avatar frame on Web and Native. Keep the existing cover treatment by default.
- 7e3ac36: Add DateRangePicker `collapsible` on Web and Native. The summary becomes a toggle button for the grid while presets stay visible; the grid starts folded and folds again after a preset or a completing date (`resolveDateRangeExpandedAfterSelection`). Add the `{ all: true }` preset length (the empty range) and the standard filter presets `dateRangeRecipe.presets.standard` (1 day, 1 week, 1 month, 3 months, all). Pickers without `collapsible` are unchanged.
- feab657: ProfileSummary wraps stats into rows of at most four equal cells (`profileSummaryRecipe.stats.maxPerRow`) on Web and Native; a short last row keeps the same cell width. Summaries with four or fewer stats render as before.
- a2e9c6a: Add scrolling RadioGroup card and chip rails that keep selected and focused options visible while retaining disabled dates and radio semantics.

### Patch Changes

- 8c02a33: Keep Button and IconButton tone backgrounds and borders unchanged when selected. IconButtonLink follows the same treatment for the current destination. Preserve accessible state and filled-tone foreground contrast.

  The selected recipe now contains only foreground treatment; read retained background and border from tones[tone] instead of states.selected. Component selected/current props remain unchanged.

## 1.50.0

### Minor Changes

- 255f96f: Promote DrawingEditor and the ShareSheet composition to stable for their documented Web and Native contracts. Drawing input remains pointer or touch based; upload and platform integration stay product-owned.

## 1.49.0

### Minor Changes

- 507ec5f: Add Card badgesPlacement="corner" for short tilted labels at the upper-right corner without increasing content height. Diairy uses it for NEW collection labels.
- 507ec5f: Add an optional DrawingEditor entry with shared history, paint tools, crop preview and failed-save draft preservation. Diairy and Spint consume the shared editor while products retain account, upload and navigation ownership.
- 507ec5f: Make the journal timeline the default with an explicit record variant, and preserve image-choice grid columns for short lists. Consumers using the previous timeline appearance can select the record variant.

### Patch Changes

- 6504420: Keep Sheet's pan responder and its accumulated drag state across keyboard, layout and controlled-owner updates. Read current dismissal policy and callbacks without replacing an active responder, and stop spring-back motion when a new drag begins.
- 155c3c0: Close a swipe-dismissible Sheet from a downward drag on its body, not only the handle strip. A scrollable body hands the pull to the sheet only when it is already at the top; otherwise the same drag scrolls the content back first. Native iOS reads the pull from the body ScrollView's top overscroll, because UIScrollView keeps its own pan under a JS responder. Android and plain bodies use the shared drag responder. Web uses touch pull-downs on the body and leaves mouse text selection alone.

## 1.48.0

### Minor Changes

- d303522: Add borderless semantic status badges and use selection colors for the current LineScore period independently of team-brand emphasis. Align the native table indentation assertion with its logical RTL-aware padding.
- f19e165: Promote the remaining documented component and optional-adapter contracts to stable, and move the follower/following screen to the released Storybook section. Preserve the documented optional peer and router-host boundaries.

  Correct Native ColorPicker hue/opacity tracks so their physical colour axis remains left-to-right in RTL, including drag calculations and thumb placement. Restore its missing default/environment fixture and make the environment proof honor explicitly directed coordinate subtrees.

- 2f2263a: Add `ShareSheet` (`@hjmds/react/share-sheet`, `@hjmds/react-native/share-sheet`) with `shareSheetRecipe` and send-outcome helpers in `@hjmds/design-contracts/share-sheet`: one Sheet with optional in-app recipients (search, multi-select, sent lock, partial-failure retry) plus copy link and the OS share sheet, generalized from BurnTok's share sheets.

## 1.47.0

### Minor Changes

- 1c4f4ea: Provide shared member-profile actions for standalone avatars, comments, messages, notifications, conversation/list rows and room/social participants. Keep profile targets separate from content commands and connect Web/Native Showcase member navigation.
- 1c4f4ea: ColorPicker edits colour as HSV on Web and Native: a saturation/brightness area, hue and opacity bars, a HEX field with a round preview and preset swatches. `labels` now take `hue`, `saturation`, `brightness` (and `presets` with presets) instead of `color` and the Native RGB channel labels. The new companion `ColorSwatchPicker` picks one of several round swatches with radio semantics, in a wrapping group or a single scrolling toolbar row. Contracts add `pickerHsv`, `pickerHexFromHsv`, `pickerHueColor` and `pickerHueStops`. Native ColorPicker requires `react-native-svg`.
- 1c4f4ea: Add FollowListScreen with controlled follower/following tabs, search, profile rows and isolated follow actions on Web and Native.

  Use circular 48px standard member portraits on both renderers and profile/conversation summaries, retaining explicit compact avatar sizes. Add message actions and a sorting/search toolbar slot to relationship lists.

  Make outlined avatars use a 1px borderControl outline at 50% alpha by default on Web and Native.

- 1c4f4ea: Add a neutral background tone for flat tile bottom navigation, preserving the selected brand tile in light and dark themes.
- 1c4f4ea: Unify date range paint, comment reply paging, settings groups, compact card headings and independent member actions across Web and Native. Refine notification previews, carousel gestures, menu dismissal and slider interaction while retaining product-owned destinations and content.
- 1c4f4ea: Expose ConversationListScreen so products and Showcase share conversation gutters and search/notice placement. Add NotificationInboxScreen rowPresentation for preview rows and omit empty notice regions. Existing NotificationItem consumers keep their screen-owned gutter.
- 1c4f4ea: Native `SheetPanel` takes `safeAreaBottom`: the space at its bottom edge that something else covers, such as a raised bottom-navigation item. The surface still reaches the edge; the body padding and the folded visible height grow by that amount so content and the handle stay uncovered.

## 1.46.1

### Patch Changes

- 8575b93: Document and demonstrate compact numeric chat unread receipts on Web and Native using the shared caption size.

## 1.46.0

### Minor Changes

- 208157e: Add persistent message editing context to MessageComposer on web and native. Demonstrate sent-message edit/delete recovery and group unread counts in Storybook. Use named icon controls for recognizable retry, replay and playback actions while preserving confirmation labels and keyboard focus.

## 1.45.0

### Minor Changes

- 3fe3ec4: Chat room screens (ChatRoomDetails, ChatRoomProfile, ChatRoomCreate, ChatRoomInvite) now render inside ScreenLayout, so header placement, the screen gutter and scrolling match every other HJM screen; ChatRoomProfile `title` is required. Room sections are flat, and the exits at the bottom are full-width buttons (history deletion secondary, leave and room deletion danger). Details tools accept `pressed` for toggles such as mute, drawn with the selected surface.

## 1.44.0

### Minor Changes

- d025b41: Redesign chat room management after KakaoTalk, Telegram and WhatsApp screens on Web and Native. Member pickers (ChatRoomCreate, ChatRoomInvite) gain a search contract with optional server search and a selected-people strip that deselects on tap; invite confirms from the top bar. ChatRoomMembers adds an invite row (ListRow `tone="brand"`), trailing role marks and a named icon menu (`memberActions`, replacing `actions`). ChatRoomProfile shows an edit mark on the photo, an optional name character count, and reports photo failures (`labels.photoError`) apart from save failures. Adds `chatRoomRecipe`. Quoted reply rails are now a straight bar clipped by the rounded quote box instead of a tapered one-sided border. The 1.43.0 chat room props that changed had no consumers.

## 1.43.0

### Minor Changes

- ebe0534: Add controlled chat room details, profile editing, group creation, member selection/invitation and confirmed room actions on Web and Native. Preserve failed drafts, distinguish local history deletion from membership exit, and expose permission-owned member management through anchored menus. Include visible chat surfaces and reply rails prepared after 1.42.0.

## 1.42.1

### Patch Changes

- 5a0f011: Keep incoming chat bubbles, their tails and typing indicators visible against the light chat canvas by using the alternate neutral surface on Web and Native. Use a filled product primary/onPrimary pair for outgoing messages, including nested neutral Text. Replace faint reply separators with a contrasting 3px leading quote rail, inspired by iMessage surface contrast and Telegram quote hierarchy.

## 1.42.0

### Minor Changes

- c54d768: Make the focus rail the default Steps presentation on Web and Native. Add compact overview and vertical active-content presentations while preserving cursor-based navigation, localized status, controlled drafts, 44pt touch targets and illustrated product marks.

  Default SegmentedControl to brand-filled selection on Web and Native, with neutral selection remaining opt-in. Include the unpublished additions since 1.41.2: character counts, scrollable multi-select chips, controlled dialog queues, media viewer triggers, provider palette inheritance, screen-host safe areas and pull to refresh, ChoiceRow item pictures, elevation, compact collection rails, avatar and icon accessories, routing adapters and Native wrapping fixes. Preserve the corresponding public contracts and usage guidance.

  Promote all remaining experimental Storybook entries by consolidating the focus, compact and vertical Steps examples into the existing deployed navigation entry, retaining its public IDs. Remove duplicated package export/version lists from boundary tests while preserving checks for real published targets and optional native peers.

## 1.41.2

### Patch Changes

- a54f7b2: ChoiceRow passes ListRow `density` through and requires `errorLabel` only for async saves; a synchronous `onValueChange` closes the sheet without an unused error message.

## 1.41.1

### Patch Changes

- 2f95346: ChoiceRow announces whether its sheet is open (Web `aria-expanded`/`aria-haspopup`, Native `expanded`), accepts a Native `accessibilityHint`, and keeps the sheet header fixed while long choice lists scroll.

## 1.41.0

### Minor Changes

- ced2ef7: Add `ChoiceRow` (`/choice-row`) for settings that pick one value, such as language or theme. The row shows the product-confirmed value and opens a sheet of choices; an async save keeps the sheet busy and a rejected save keeps it open with the error. Promote the remaining Storybook experiments (save feedback composition, KeyboardAvoidanceContext guide).
- f3c9fe9: Separate the default neutral selection surface from brand accents and primary actions. TimePicker, Chip, chip groups and neutral SegmentedControl share `surfaceSelected` in light and dark themes, with product palette overrides and readable selection text.

  Complete the selection-role criteria across ordinary selected tabs, capsule navigation, reactions, toggles, cards and collection rows. Add the selected Surface tone; keep active-descendant focus, compact value indicators and explicit solid/brand/tile emphasis distinct. Validate all readable foreground roles on the selection surface and adjust light secondary copy for contrast.

- 61a18ee: Add an opt-in TimePicker wheel selection style with centered snapping, unavailable-slot handling, shared draft confirmation, Web keyboard navigation and native adjustable actions. Preserve the existing list default and HH:mm value contract.

## 1.40.0

### Minor Changes

- e47c49a: Add the web ImageViewer with full-screen black photo presentation, contained images, zoom/pan, selected-photo navigation and shared modal focus handling. Align Native ImageViewer with the same black presentation and leading close control while retaining existing image-host and inspection contracts.

### Patch Changes

- e47c49a: Leave the docked bottom edge of Sheet open instead of drawing a clipped-looking horizontal border against the viewport. Preserve side-sheet outlines, safe-area padding and the existing top corners.

## 1.39.0

### Minor Changes

- 94cfb13: Add an optional faint missing-interval bridge to LineChart without creating values, focus targets or filled areas for absent observations.

## 1.38.1

## 1.38.0

### Minor Changes

- 035799a: Add CompositionLayout aside and footerAside slots so passive supporting artwork stays beside wrapped heading/body copy and secondary metadata uses the full-width footer. Adopted by Diairy postcard letter lists in local development; publishing remains separate.

  Add primary/onPrimary selection through SegmentedControl selectionTone="brand" and Tabs indicator="solid" on Web and Native. Keep neutral defaults, align compact statistics and comment spacing with current product compositions, and resolve neutral/strong status fills through semantic palette roles.

### Patch Changes

- 035799a: Apply the shared 8px button-group spacing to Card, Result, ProfileSummary, BottomCTA and inline action controls in both renderers. Keep body spacing and the dedicated geometry of composite controls unchanged, and align usage guidance with the corrected action groups.
- 035799a: Use 36pt screen exits and header tools with a 4pt gap. TopBarAction and notification bells have no added hit area. Web Button and IconButton now accept an explicit hitSlop, matching Native; their existing size defaults and non-header hit expansion remain unchanged.
- 035799a: Enlarge step indicators to 44px and inset the rail by 16px on each side so custom marks have room and endpoint steps stay away from the screen edges.

## 1.37.2

### Patch Changes

- e07240e: Composite Notice panel tints over an opaque theme canvas so map and photo content cannot show through feedback. Preserve unframed status feedback and title-only layout.

## 1.37.1

### Patch Changes

- c8d103f: Restyle standard toasts with shared light/dark notification chrome, bare compact icons and text-first summaries. Remove the inline-card save-feedback example while preserving general Notice/Card APIs and toast interactions.

## 1.37.0

### Minor Changes

- 6f3a5bc: Use the shared Sheet for Select and Combobox so collection pickers inherit the drag handle, dismissal policy, safe areas, and content spacing. Preserve selection callbacks after native dismissal.

  Add the shared small Sheet size at 40% of available height for short explanatory content.

  Use the raised shadow token for raised surfaces and cards on Web and Native, preserving floating shadows for overlays.

  Add Notice appearance="status" for persistent saved feedback inside cards and forms. Reuse Badge and Notice announcements; preserve the default panel. Document compact Toast, summary Toast and inline saved-result compositions on Web and Native.

  Preserve brand scopes through resolved Provider bridges, apply shared density defaults on Native, validate filled badge contrast, and use theme/profile tokens for chart labels. Reuse canonical state opacity tokens and update theme guidance.

  Use primary text with medium weight for selected TimePicker values while preserving the product selection background.

  Add compact CompositionLayout headings and refine pill segmented-control labels/padding on both renderers. Include the source-driven Showcase coverage and directional recipe fixes since 1.36.1.

## 1.36.1

### Patch Changes

- Align ShortcutRail usage status and examples with its released Storybook classification, remove stale unpublished labels, and group the promoted rail under navigation while preserving existing story URLs.

## 1.36.0

### Minor Changes

- Promote QuoteCard and ShortcutRail stories to the released section on Web and Native. Align the bundle checker with the documented opt-in animated counter peers of social and toggle compositions.

- Give unselected category pills a raised surface and control outline so their boundaries remain visible over colored backgrounds. Preserve selected colors and touch targets in both renderers.

  Add grouped, anchored and bottom Menu presentations with shared item/selection and after-dismiss actions. Grouped and bottom lists separate rows and keep dismiss actions distinct; Native anchored menus measure their trigger and available safe-area space. Comment menus default to anchored and accept an explicit presentation. Native Menu no longer repeats the trigger name as a visible heading unless title is supplied. Document selection rules and add Web/Native examples.

  Present photo sources as matching icon list rows with shared light/dark neutral plates independent of product brand palettes instead of outlined buttons. Preserve localized labels, disabled/camera availability behavior, synchronous Web selection and Native selection after sheet dismissal.

  Add PasswordField autofillHint="none" for non-account secrets and a LoadMore disabled lock for mutation/refetch work in both renderers. Tighten inline action spacing to 8, join curved chat bubble tails, and keep the share icon inside its viewport.

## 1.35.1

### Patch Changes

- Allow referenced repeatable rows to remain editable while removal is disabled, and expose the list footer on ListDetailScreen so creation actions remain pinned during list/detail adoption.

## 1.35.0

### Minor Changes

- Release the shared card, badge, action sizing, entry-focus, message composition, and screen layout improvements adopted by portfolio products. Reserve prominent inline bottom-navigation clearance inside the painted bar so footers and navigation remain continuous.
- 2be1c34: Add stable TimePicker contracts and Web/Native renderers with a shared two-column draft, explicit confirmation/cancellation, unavailable times, and inline form composition. The approved design replaces the earlier independent Select composition for new consumers. Development source only; no versioning or package publication was performed.

### Patch Changes

- 2be1c34: Support the Expo SDK 58 / React Native 0.88 development dependency train. Replace the removed InteractionManager API with the same cancellable post-commit scheduling, derive native host refs from React ComponentRef, and keep emitted declarations on public React Native exports. Expand the native adapter peers for the SDK 58 combination. Native binary and device verification remain separate from package build/type checks.
- 2be1c34: Exclude bottom-anchored ScreenLayout footer inputs, including chat/comment composers and nested footer screens, from page-entry focus. Preserve entry focus for upper search and body inputs.

## 1.34.0

### Minor Changes

- 7ade479: Use the raised surface as the default Card treatment on Web and Native, matching Today Baseball schedule cards. Existing cards without a tone gain the shared floating shadow; set tone="default" to retain a flat card. Surface defaults remain unchanged.
- 7ade479: Use compact rounded solid status badges with white bold copy, matching the Today Baseball reference. Support leading and trailing decorative icons on both renderers; retain the outline variant and semantic tone mapping.

### Patch Changes

- 7ade479: Keep native action menus within the menu recipe width, size short lists to their content, and separate dismissal from menu actions.
- 7ade479: Keep the native screen name on the root when a duplicate route heading is hidden. Document the shared contextual-title rule and navigation/tools TopBar composition; titles identifying a subject or task remain visible when needed.

  SearchScreen now uses a placeholder and persistent accessible name by default, so navigation icons align with the input instead of the input-plus-label block.

## 1.33.2

### Patch Changes

- 855f1b0: Keep EmptyState title and description at body size on both renderers, including when a web host inherits a larger font.

## 1.33.1

### Patch Changes

- 474106b: Keep empty-state copy at the shared 14pt body size in screen and embedded compositions. Remove supporting copy from ScreenLayout and TopBar headers; retain the deprecated input props for source compatibility until the next major cleanup. Required guidance belongs in body content.

## 1.33.0

### Minor Changes

- 401e47f: Focus the first eligible input on page entry, including chat and auth pages. Stop restarting automatic focus when fields appear after entry. Disable automatic input focus throughout bottom sheets, including nested screen bodies and footers, while retaining modal containment and manual input focus.

  Prepare renderer contracts peers for the next 1.33 train before Changesets versioning, as required by RELEASE_GOVERNANCE.md.

## 1.32.1

### Patch Changes

- 47f2a3d: Promote conversation list, chat date separator, typing indicator, and page indicator Storybook entries from experiment to deployment on Web and Native. Update packaged usage guidance while retaining beta API maturity and existing behavior.

## 1.32.0

### Minor Changes

- 784d15b: BottomCTA actions accept `buttonRef` (Web `Ref<HTMLButtonElement>`, Native `Ref<View>`) pointing at that action's button, so a Dialog, Sheet or ImmersiveOverlay opened from the footer action can return focus to it through `returnFocusRef`. The component `ref` (Web) still names the bar.
- 784d15b: BottomNavigation gains recipe-driven theme frames and a lifted selected icon: `configuration.shape` (`standard` default · `rounded` · `pill` · `compact` · `square`, floating + emphasis selection only) picks the floating surface's radius token and inner padding from `bottomNavigationRecipe.shapes`, and `configuration.iconEmphasis: "lift"` (default `scale`) raises the selected icon one 4pt step and dims idle icons (`bottomNavigationRecipe.icon.liftEmphasis`) as the non-color cue for full-color app-icon artwork. Defaults render exactly as before.
- 784d15b: IconTile `icon` also accepts a function that receives `IconTileArtwork` (`{ edge }`: 64 for `size="fixed"`, the measured cell-clamped edge for `size="fill"`), so fixed-size image artwork sizes itself without the product re-computing the 48–68 clamp. Contracts add `resolveIconTileFillEdge(cellWidth)` for layout estimates made before a tile measures. A ReactNode `icon` renders as before.
- 784d15b: ImageChoiceGroup gains three additive options (web + native): an item `description` (one muted caption line under the name, read once as the tile's description — `aria-describedby` / `accessibilityHint`), `itemLabelLines` 1 | 2 for word-keeping two-line names, and `virtualized={{ height, overscan? }}` for long lists, where the group scrolls itself and mounts only rows near the viewport (Web windows rows with the VirtualList `resolveVirtualWindow` math, Native uses a FlatList of fixed-height rows; both keep the radiogroup/group semantics). Every tile in a group reserves the same caption block so rows stay even. Contracts add `resolveImageChoiceCaptionLines`, `resolveImageChoiceTileHeight`, `resolveImageChoiceColumns`, `resolveImageChoiceOuterSize`, `validateImageChoiceItemLabelLines` and recipe keys `itemLabelMaxLines`, `itemDescription*`, `virtualViewportInset`; blank descriptions throw. Defaults are unchanged (Web wraps a visible item label in a `hjm-image-choice__caption` span of the same height).
- 784d15b: `MediaAlbumPageStatus` (`/screens`, `mediaAlbumRecipe.pageStatus`, `validateMediaAlbumPageStatus`) draws a loading (spinner named by `label`) or failed (announced text + optional retry Button) page of a ChatMessage/CommentThreadRow `mediaAlbum`, centered in the frame. While it is shown the page frame drops its single accessible image name and `onPress` open action, so the status and retry button are reachable by screen readers and pointer; the frame and page wrapper keep their elements, so the product's page is not remounted. The press-to-open target is now an overlay button over the page instead of a button wrapping it (web `.hjm-media-album__open`; images inside the page are styled through `.hjm-media-album__content > img`).
- 784d15b: MediaSelectionScreen and MediaSelectionCell accept `disabled` (default `false`): while the host builds output from the selection it locks every item's move, rotate and remove actions so the order cannot diverge from the job, and leaves the upload's own retry/cancel live. On Web the locked actions are `aria-disabled`, so a focused action keeps keyboard focus for the length of the job; the list-boundary move buttons stay natively disabled.
- 784d15b: ModerationForm accepts `description` and `actions`, filling its CompositionLayout header (title, muted line such as the report time, trailing action such as refresh), so review queues no longer wrap the form in a second CompositionLayout to place them.
- 784d15b: Pagination accepts results without a known total: `descriptor={{ currentPage, hasNext }}` with `composeCurrentPageLabel({ page })` renders previous, a product-composed current page label (`paginationRecipe.pageLabel`) and next, with no numbered window. Contracts add `PaginationOpenEndedDescriptor`, `isPaginationOpenEndedDescriptor` and `resolvePaginationOpenEndedDescriptor`; the bounded forms and `composeAccessibleName` are unchanged.
- 784d15b: ChatMessage `reactions.summary.readOnly` (default `false`) draws the reaction counts for readers who cannot react (guests) in the same place beside the time as non-interactive caption text named by `label` (no pill surface, no press target), so products no longer render guest counts as their own caption in `actions`.
- 784d15b: ScreenLayout `contentInset="body-bleed"` keeps the header, notice and footer gutters and removes every body padding, so a map or canvas meets the header, both screen edges and the footer. Without a footer the body, as the last region, still clears `safeAreaBottom` (Native) and an overlay BottomNavigation, without the gutter. Fix: with `body-edge` and `body-bleed` the shared loading/empty/error state group keeps the screen gutter (it has no inset of its own and put its copy against the screen edge); ready bodies are unchanged.
- 784d15b: SearchScreen accepts `filtersRole` (`"narrow"` default, `"scope"`). Scope filters choose what is searched (search kind, region, map area), so the filter rail and sheet trigger now stay on a query-caused zero result as its recovery path instead of being hidden; narrowing filters keep the previous behaviour. The rule moved to the new contract resolver `resolveSearchFilterRailVisible` (with `SearchFiltersRole`) that both renderers call.

### Patch Changes

- 784d15b: BottomNavigation's covered height has one owner: ScreenLayout's last region (footer, else body), including `scroll="content"` screens and screens composed on ScreenLayout. The 1.31.0 usage guide told `scroll="content"` screens to add `useBottomNavigationInset()` to their list, which doubled the space; the guide is corrected and both renderers now have a test that the inset is applied exactly once. Rendering is unchanged.
- 784d15b: Toast stripe contract: there is no edge stripe — the tone badge (or product media) carries tone, and no option to hide one is offered. Web no longer renders the always-hidden `.hjm-toast__tone-mark` element (and its `display: none` rule), Native drops the unreachable stripe branch, and `toastRecipe.toneMark` (width 0) is marked `@deprecated`, kept only for recipe-shape compatibility until the next major. Visual output is unchanged; product rules or palette overrides that "hide the stripe" can be deleted.

## 1.31.0

### Minor Changes

- 1006160: AuthScreenLayout accepts `title` and `exit`: it draws the ScreenLayout centered header band (the same icon-only back/close exit, gutter and title step) above the centered sign-in block, so login and signup routes no longer stack a separate TopBar above the layout. On Web the hero tagline defaults to `h2` when a title is present.
- 1006160: BottomNavigation reports the height it covers through `BottomNavigationInsetProvider` / `useBottomNavigationInset` (Web's fixed bar always, Native with the new `placement="overlay"`), and ScreenLayout pads its last region by it; items accept `prominent` for a selectable raised center destination, and `configuration.iconSize` (`large` 44, `xlarge` 52) enlarges the icon slot for app-icon artwork.
- 1006160: Card now accepts `onActivate` together with `actions`: the whole card opens while each action stays an independent target (Web keeps an `<article>` with a covering activator button, Native makes media and body one Pressable beside the actions row), so products no longer rebuild an inner Pressable for open-plus-delete cards.
- 1006160: New `ChatDateSeparator` (`/screens`): a centered, product-formatted date or time row between ChatScreen timeline groups (`chatDateSeparatorRecipe`); Web renders `<time>` when `dateTime` is given.
- 1006160: CommentThreadItem gains `timePlacement: "actions"` to put the time with Reply under a rich (non-text) body, and a `panel` slot for an inline edit/report/block form under the Reply line, outside the long-press target (`commentThreadRecipe.panelGap`).
- 1006160: Add `overlayLayer` to Dialog: a decorative, viewport/window-sized layer drawn above the card but outside its frame (for example a drag ghost in window coordinates), never a pointer target and hidden from assistive technology.
- 8afe62b: Add `scrollEnabled` (default `true`) to Dialog. `false` locks user scrolling while a gesture inside the body owns the pointer, such as dragging an item in a folder popup: Web keeps the card's offset with `overflow: hidden`, Native disables the body ScrollView.
- 1006160: EditorScreen accepts `stepBack`: while supplied, the header exit is a back chevron that returns to the previous step without opening the discard prompt, and it is locked during save; omitting it on the first step restores the cancel close exit.
- 1006160: IconTile adds `frame` (`surface` | `none`), `shape` (`squircle` | `square` | `circle`) and `size` (`fixed` | `fill`, clamped to `iconTileRecipe.fillMinSize`–`fillMaxSize`), so complete product launcher artwork, theme icon shapes and grid-sized icons use the shared tile. Defaults keep the framed 64 squircle.
- 1006160: ImageChoiceGroup accepts `showItemLabels` to show each item's name under its tile inside the same press target (one ellipsized caption line, `imageChoiceRecipe.itemLabel*`), without changing what assistive tech reads.
- 1006160: Add `ImmersiveOverlay`, a Dialog companion for edge-to-edge presentations (no card, scrim or header; Native presents full screen with the status bar hidden and rotation allowed) that keeps the HJM modal stack, focus trap, focus return and reasoned dismissal, with values in `dialogRecipe.immersive`.
- 1006160: ChatMessage and CommentThreadItem accept `mediaAlbum`, a paged photo set whose `renderPage(index)` runs only for the shown photo (counter row with previous/next icon buttons, `mediaAlbumRecipe`), so products that authorize each image fetch one page at a time instead of mounting every preview; `media` is unchanged and passing both throws.
- 1006160: MediaSelectionScreen exports its item cell as `MediaSelectionCell` so virtualized hosts (VirtualList, FlatList renderItem) render the same preview, upload status and actions, and both accept an optional `rotate` action placed before remove.
- 1006160: Hold-menu rows (`reactions.menuActions` on ChatMessage and comment rows) accept `tone`, the Menu item vocabulary, so destructive rows such as delete use the danger tone that only `reportAction` had before.
- 1006160: ModerationScreen adds `variant="review"` for operator decisions (required free-text reason, product-labelled decisions with optional confirmations, one decision at a time, `resolution` once decided), and the new companion `ModerationForm` renders the same report or review fields without screen chrome for letters, cards and sheets.
- 1006160: New `PageIndicator` exposes Carousel's position dot row for product-owned pagers, backed by the `resolvePageIndicator` / `getPageIndicatorTarget` contracts and `carouselRecipe.dot`; Carousel now renders the same dot row.
- 1006160: ProfileScreen accepts `editPlacement="summary"`, which draws the edit action first in the action row of the ProfileSummary inside `summary` as a small secondary button (`profileSummaryRecipe.editAction`) instead of the ghost button below the summary.
- 1006160: ChatMessage `reactions.summary` draws the current reaction counts beside the time as one button that opens the same hold menu (`chatMessageRecipe.reactionSummary`, validated by `resolveChatReactionSummary`), so products no longer show counts as status tags that cannot open the menu.
- 1006160: ScreenLayout accepts `titleLeading`, a decorative identity mark (team logo, tool artwork) before the centered or start title; with `titleVisibility="hidden"` the mark stands alone as the heading named by `title`. It also accepts `loadingIndicator`, the same brand loading visual CompositionLayout takes, while the shared state keeps its accessible name and centering.
- 1006160: Semantic icons add `arrowUp`, `arrowDown`, `rotate` and `unblock`, and their 24-unit paths move into the contract as `semanticIconPaths` (with `isSemanticIconName`). Web draws them built in; Native draws the same paths through the new optional `@hjmds/react-native/icon-svg` entry (`renderSemanticGlyph`, react-native-svg peer).
- 1006160: Steps accepts `onStepPress`: steps before the cursor (new resolved `revisitable` flag) become one named button over marker and label with a 44 minimum target (`stepsRecipe.press`), while the current and later steps stay static.
- 1006160: Tabs accept `indicator="filled"`, which marks the selected tab with a brand-tinted pill (`tabsRecipe.indicators.filled`) instead of the underline and drops the list divider; the moving indicator becomes a sliding pill.
- 1006160: Text gains a product `color` role that replaces the tone color while keeping HJM metrics and font face, and a `numeric` axis (`tabular`/`proportional`) for stable digits on Web and Native. Native also exports `useHjmTextFace` so product text that cannot be a Text keeps the Provider's font face instead of falling back to the OS font.
- 1006160: New `TypingIndicator` (`/screens`): an incoming-bubble row of pulsing dots for a ChatScreen timeline with a localized `label` announced politely and an optional `avatar`; the dots stay still under reduced motion (`typingIndicatorRecipe`).

### Patch Changes

- 1006160: MessageComposer now announces `error` assertively when it appears: Web through an always-mounted alert region and iOS through `announceForAccessibility` (Android already used the field message's assertive live region), matching FieldGroup errors.
- d227f32: Announce Field errors the same way on every Field-based control. Web keeps one pre-mounted assertive region that carries the error id (linked by `aria-describedby`) and hides the visible copy from assistive technology, so the error is announced once and read once; MessageComposer drops its own hidden alert. Native announces each new error on iOS for TextField, TextArea, Select, Combobox, NumberField and choice groups, as Android's live region already did.
- 1006160: Fix entry focus for a screen rendered inside a modal: a product modal that wraps the screen no longer blocks it on Web, and a ScreenLayout inside a Dialog or Sheet now enters with the overlay (after its activation or native presentation) instead of losing focus to the overlay's first control or focusing before the Modal is shown.

## 1.30.0

### Patch Changes

- bb640b7: Consolidate canonical registration metadata in the catalog, derive stable component IDs and renderer evidence from it and generated public exports, and promote 22 screen/composition contracts and their Web/Native surfaces to stable after focused renderer proofs. Optional extensions keep their independent maturity.

  Name the Web ScreenLayout scroll region and mirror Native DataTable alignment, indentation and pinned edges in RTL while preserving complete measured cell values. Correct the conversation-row Metro export condition. Renderer evidence imports the granular `@hjmds/design-contracts/catalog` entry, and Native ImageChoiceGroup evidence no longer claims a `native-actions` scenario its contract does not require. Existing component names and shipped IDs remain supported; this change does not publish packages or update consumer apps.

## 1.29.0

### Minor Changes

- 9cbd80b: 22 screen compositions shipped from `./screens` and `./screen-flows` (`ScreenLayout`, `CompositionLayout`, `SettingsScreen`, `SearchScreen`, `EditorScreen`, `PermissionScreen`, `OnboardingScreen`, `ModerationScreen`, `ChatScreen`, `NotificationInboxScreen`, `CommentThreadScreen`, `ListDetailScreen`, `MediaSelectionScreen`, `ProfileScreen`, `ChatMessage`, `NotificationRow`, `NotificationItem`, `CommentThreadRow`, `ProfileSummary`, `IconTile`, `MessageComposer`, `PhotoSourceSheet`) are canonical catalog rows now (`beta` on both surfaces) with stable component ids, overview/individual Storybook items on both platforms, and first-party renderer evidence claims. Products that already use them stop failing the consumer source gate with "does not resolve to the pinned component catalog"; as beta rows they are declared through `optionalBetaAdoptions` until promoted. Their recipes (`screenPatternRecipe`, `searchScreenRecipe`, `chatMessageRecipe`, `commentThreadRecipe`, `notificationRowRecipe`, `profileSummaryRecipe`, `iconTileRecipe`, `composerQuickInsertRecipe`) join `recipeRegistry`. Known promotion debt is recorded in the evidence gap maps (Web: MediaSelectionScreen accessibility, NotificationItem and CommentThreadRow long-copy; Native: CommentThreadRow long-copy, and no Native OnboardingScreen claim until its mount scroll guards the host method). `AuthScreenHero`/`AuthScreenFooter` and `ClipboardIconButton` are classified as companions in the public component map.

### Patch Changes

- 9cbd80b: `AuthScreenLayout` gains `initialFocus` (`"first-input" | "none"`, Web and Native) with the ScreenLayout entry-focus rules. The default stays `none` (`initialFocusDefaults.auth`) because auth screens lead with provider buttons; a signup nickname step opts in with `first-input`.
- 9cbd80b: Entry focus no longer reaches under an open overlay on Native either (Web already skipped open modals). HJM `Dialog`, `AlertDialog` and `Sheet` join an overlay stack while presented (until their exit and dismissal finish, where return focus runs); a screen or sheet scope below does not choose a field while an overlay above it is open, and taps inside that overlay do not count as interaction with the screen. When the overlay closes and the user has not touched the screen yet, the pending entry focus runs then (first-signup consent dialog over a nickname screen). Web now enters after the commit's effects so a modal opening in the same commit blocks entry instead of taking focus and handing it back, and it retries when an HJM modal closes. Native sees only HJM overlays, so full-screen app modals should be HJM overlays.
- 9cbd80b: Entry focus covers fields that appear after entry (additive). New contracts rule `resolveEntryFocus` (`screen-patterns`, phases `entering` / `open` / `settled`) is shared by Web and Native. A scope that entered without focusing stays open until the user interacts with it (Native touch or scroll, Web pointer, key, wheel or touch while no modal is above): a field registering meanwhile (shown after data loads) gets the entry focus. After entry, a field marked `initialFocusTarget` that mounts is focused when it appears, in any `initialFocus` mode, unless another text field has focus or an overlay is above — a search field revealed by a tap, or each step's field in a multi-step `Sheet` / `EditorScreen`. Products drop `autoFocus` on revealed fields and manual step-change `ref.focus()`.

## 1.28.1

### Patch Changes

- 1190b17: `AuthScreenFooter` links take an optional `accessibilityHint` (Native `accessibilityHint`, Web visually hidden `aria-describedby` text; blank strings throw) and, on Web, `target`/`rel` for `href` links (`rel` defaults to `noreferrer noopener` for `_blank`, as on Link). The visible label stays the link name.
- 1190b17: `AuthScreenLayout` owns the bottom safe area like ScreenLayout. Native gains `safeAreaBottom` (default 0): the layout's bottom padding is `max(paddingBlock, safeAreaBottom)` (paddingBlock while the keyboard is open), never their sum, and the iOS-only automatic content inset adjustment is removed (it summed the home indicator onto paddingBlock on iOS while Android got nothing). The top safe area is host-owned, as for ScreenLayout. Web pads `max(paddingBlock, env(safe-area-inset-bottom))`. Migration: drop the bottom `SafeAreaView` / `paddingBottom: insets.bottom` wrapper and pass `safeAreaBottom={insets.bottom}`; a screen that relied on the iOS automatic top inset must inset its top in the host (TopBar `safeAreaTop` or SafeAreaView top).
- 1190b17: `CollectionRail` gains `bleed`: inside the default inset ScreenLayout body it scrolls to the screen edges while its first and last items rest on the body gutter (viewport reaches across the gutter and pads it back — the ListRow bleed room rule; Web `--hjm-screen-body-inline`, Native body inset context, 0 inside overlays and `body-edge`/`none` bodies). New `useScreenBodyScrollRoom()` (`/screens`, both platforms) gives a product scroller that owns a `scroll="content"` body the same room, so a bleeding rail inside a FlatList is not clipped. Web ScreenLayout body inline padding is now expressed through `--hjm-screen-body-inline` (values unchanged).
- 1190b17: Native `ListDetailScreen` passes `safeAreaBottom` to the detail pane as well as the list pane; detail content no longer sits under the home indicator. Every native screen composition that renders a ScreenLayout now forwards `safeAreaBottom` (usage: screen-layout.md).
- 1190b17: Native `OnboardingScreen` accepts `safeAreaBottom` and forwards it to its ScreenLayout, so the next/back footer pads `max(16, inset)` without a product wrapper.
- 1190b17: Screen entry focus (additive). Text fields (TextField, TextArea, SearchField, PasswordField) register with the nearest screen or overlay scope, which focuses one field after entry using the shared contracts rule `resolveInitialFocusTarget` / `initialFocusDefaults` (`screen-patterns`). New props: `ScreenLayout`/screen compositions `initialFocus` (`"first-input" | "none"`, default `none`; SearchScreen and EditorScreen default `first-input`; ChatScreen and CommentThreadScreen stay `none` so the keyboard does not cover the history), `Sheet`/`Dialog` `initialFocus` (default `single-input`: only a lone text entry is focused; AlertDialog follows the same default), and field `initialFocusTarget` (true prefers the field, false excludes it). Disabled and read-only fields are never chosen; focus is never taken from a field the user is in (Web also not under an open modal). Native focuses after the enter interaction (sheets after they are shown); Web on mount with `preventScroll`. Screens focus once per mount; overlays on every opening. Web `initialFocusRef` still wins. Products replace their own `autoFocus` / delayed `ref.focus()` with these props.
- 1190b17: `SearchScreen` accepts `footer` (the ScreenLayout footer slot, with Native `safeAreaBottom`), so a bottom action or ad bar sits in the screen footer instead of outside the screen with its own inset.
- 1190b17: `Skeleton` gains `buttonShape` (`rounded` | `pill`, default Button's default) for `shape="button"`: the corner comes from `buttonRecipe.shapes` and the theme radius, the same axis as Button `shape`, so pill-button products get pill placeholders. `skeletonRecipe.shapes.button.radius` now derives from the Button default shape (unchanged value `md`).

## 1.28.0

### Minor Changes

- f5d88f4: Sheets no longer draw a visible title line (2026-10-17 user decision). `title` stays required and names the dialog: Web renders it in a visually hidden `h2` referenced by `aria-labelledby`, Native keeps it as the dialog `accessibilityLabel` plus an off-layout screen-reader header. The header row is drawn only for a description or a visible ×, and the × keeps its inline-end place. Native Select/Combobox selection sheets and `GestureSheet` follow the same rule; a Native element `title` is no longer drawn (`accessibilityTitle` names the sheet). `sheetRecipe.title` visual values are removed. Web: the sheet header sits inside the drag zone, so the `.hjm-sheet > .hjm-sheet__header` rule had stopped matching and the Dialog's 20px top padding leaked in; the rule now scopes by the sheet.

  A backdrop press now closes sheets in every placement (2026-10-17 user decision; bottom sheets had been drag-only since 2026-10-16): `resolveSheetDismissPolicy` defaults `outsideDismiss` to true. Closing goes through the same request path as the handle and drag, so `busy`, `dismissPolicy` and a controlled owner's discard confirmation still apply. The Native backdrop is a button named by `closeLabel`.

- f5d88f4: Skeleton is a filled, clearly visible placeholder again (2026-10-17 user request "스켈레톤 유아이 개선해줘": the Native story showed one faint outlined bar on white). Cause: `skeletonRecipe.background` was `semanticColors.canvas` — the page color itself — and both renderers added a hard-coded 1px `border` outline, so the shape disappeared on white and read as an empty input in dark. New `semanticColors.surface.placeholder` (`text` at 12% alpha) is the fill; it tints whatever it sits on, so it stays visible on canvas, Card surfaces and profile palettes. Web now reads the fill from the recipe through the provider variable `--hjm-skeleton-background` instead of a stylesheet copy; both renderers drop the outline. ListRow `loading` placeholders use the same fill so a loading screen mixing both reads as one state.

  Additive API: `shape` gains `media` (16:9 by width, `aspectRatio` in the recipe) and `button` (medium button height 44, radius `md`); new `lines` prop (text only) draws N lines with the last one at 60% (`skeletonRecipe.lines`) under one pulse, so paragraph placeholders are not rebuilt from loose bars. Native unlabelled Skeletons are also hidden from Android accessibility (`importantForAccessibility="no-hide-descendants"`), and circles no longer shrink in a row. Existing props, defaults (`block`, pulse on, reduced motion static) and Native `width`/`height`/`radius` precedence are unchanged. Visual change: every Skeleton becomes a grey fill without an outline.

### Patch Changes

- f5d88f4: Login screen hero and policy links follow `authScreenRecipe` (2026-10-17 user feedback, "굵기랑 크기 줄여" / "간격 줄여"). New `AuthScreenHero` (mark, eyebrow, title, description) and `AuthScreenFooter` (consent notice and policy links) fill the `AuthScreenLayout` slots on Web and Native. The tagline uses `typography.heading` 24/32 at the title weight 500 (`titleLarge` 20/28 in compact) instead of the 32/40 display heading that `Top large` gave, so a Korean slogan fits one line at 402. Policy links are caption, brand colour and underlined, separated by `linkGap` 8 + "·" + 8 (about 19px between texts instead of 40–42 from ghost-button padding plus a Stack gap); the 44px touch target is a background-less height plus an invisible inline extension (Web pseudo-element, Native hitSlop). `authScreenRecipe.title` is now `typography.heading`, and the resolved descriptor carries `titleVariant`.
- f5d88f4: All text weights are one step lighter (2026-10-17 user decision, "굵기 좀더 줄여"). Display headings `heading.level1`/`level2` are semibold 600 (brutalist keeps 800); `typography.title`, `titleLarge`, `heading` and heading levels 3–5 are medium 500; Text emphasis is regular 400, medium 500 and strong 500, with `strong` following the title weight. Label stays 500 and body 400. Component recipes follow the same mapping: titles use the title weight, labels and emphasized text 500, display numbers (Statistic value) and selected/checked states 600. Web CSS reads `--hjm-type-title-weight` and `--hjm-text-emphasis-*` instead of fixed bold/semibold, and card, dialog, sheet, alert dialog, side panel, tour, notice, empty state and result titles no longer fall back to the browser's bold. Native tables, charts and counter badges read the same recipe values, and Pretendard draws 500/600 with the Medium/SemiBold faces.
- f5d88f4: NotificationBell takes `edge` like IconButton; the overhang goes on the bell root, so its glyph slot lands on the top-bar inset while the badge keeps the icon corner. The Native scrollable Sheet body now reaches the sheet's padding edge with the padding inside its scroll content (as the Web body), so ListRow surfaces inside it are no longer cut; content does not move. VirtualList and the Sheet share one internal bleed-room rule, and the Web VirtualList room now reads the rem bleed variable. Usage docs record that the screen gutter belongs to ScreenLayout: an outer Container gutter with contentInset="none" is not a supported shape.
- f5d88f4: List `indented` separators follow the text column of the row above them instead of a fixed 52 start: 52 (leading 40 + gap 12) after a ListRow with a leading element, 0 after one without, ending on the row's trailing content edge (0) instead of bleeding −8. `listRecipe.separators` gains `leadingInsetStart`; ListRow exposes its leading presence (Web root `data-leading`, Native List item context). `full` is unchanged.
- f5d88f4: MatrixTable cells no longer hard-code a Korean joining word in their accessible names: the default is language-neutral ("row, column: value") and `cellAccessibilityLabel` lets products phrase it.
- f5d88f4: Remove the large (display) type tier (2026-10-17 user decision, "글자 너무 커", "큰 글자 정책은 없애"). The largest text in HJM is now `typography.heading` 24/32. `heading.level1` (was 40/48/600) and `heading.level2` (was 32/40/600) are deprecated aliases with the same value as `level3` (24/32/500); new code builds hierarchy with `level3` → `level4` (20) → `level5` (18) and sets the document level with `semanticLevel`. `Top size="large"` reads `heading.level3` (24) instead of `level2` (32). Design profiles reject any typography or heading step above 24px with `RangeError`, and profile `typography.heading` overrides now also flow into level1/2. The editorial (56/42/30) and brutalist (48/38/30) enlarged headings are gone; brutalist keeps its 800 heading weight only, and minimal drops its now-redundant medium-weight overrides. The Statistic value keeps semibold 600 explicitly instead of borrowing the removed display weight.
- f5d88f4: Screen footer bottom inset is max(16, safe area), never 16 + inset. Native `ScreenLayout` gains `safeAreaBottom`: the last region (footer, else body) pads `max(16, safeAreaBottom)` (16 while the keyboard is open) instead of the host's bottom SafeAreaView edge plus 16. A `BottomCTA` inside the footer adds only the part of its `safeAreaBottom` the footer does not already cover, on Web (`max(padding, env())` footer) and Native alike, so the button-to-edge gap is 16 without a home indicator and 34 with one, not 50 (2026-10-17 "전체적으로 버튼 아래 여백이 많아").
- f5d88f4: SegmentedControl (`connected`) now has the same outer height as Button, IconButton and Chip of its size step: small 36, medium 44 (2026-10-17 user request "높이 맞춰" — the sort control and the saved-only chip in one row were 46 and 36 tall). `segmentedControlRecipe.sizes` gains `height` (outer height); `minHeight` stays the option height inside the track, now height − 2 × (padding + border) = 26 / 34, and `hitSlop` (9 / 5) extends options vertically only to the 44 target. Web draws the track inside a new `.hjm-segmented__scroller` that reaches past a small track by negative margin, so the options' hit area is not clipped by the horizontal scroll and the layout height does not grow; Native does the same with a wrapping View, a ScrollView with negative vertical margin, and an inner track View. Stacked large-text rows keep 44 options with no slop. Visual change: connected segmented controls are 10px shorter (track 46→36 small, 54→44 medium); `pills` and `text` presentations are unchanged.
- f5d88f4: A Switch row with a visible description is compact on Web and Native (2026-10-17 user report, notification settings "간격이 커"). `switchRecipe.rowPaddingVertical` (8, the comfortable list-row padding) is drawn above and below the copy and `switchRecipe.rowTwoLineMinHeight` is now 56 (body 20 + 4 + caption 16 + 8 × 2) instead of borrowing ListRow's 68, which is sized for a larger title and left 14 above and below the switch copy. A switch with `labelVisibility="hidden"` keeps the 44 control height even when it has a description. Stacked switch rows go in a `List` without a gap between them; the notification settings and search condition examples no longer add a Stack gap, so the row pitch is 56 instead of 84.

## 1.27.2

### Patch Changes

- 548ecba: Edge alignment from the 2026-10-17 measured audit. `IconButton` and `Button` gain `edge?: "start" | "end" | "both"` (logical, RTL-aware): a ghost control keeps its touch target but overhangs that container edge so its glyph slot or label sits on the inset — (visible diameter − glyph slot) / 2 for IconButton (`resolveIconButtonEdgeOverhang`, medium 10, follows `minimumVisualTarget`), the inline padding for Button (`resolveButtonEdgeOverhang`, + the 1px transparent border on Web); framed tones do not move. Applied to ScreenLayout/TopBar/SearchScreen `exit`, SavedItemsScreen create, ListDetailScreen refresh, MediaSelectionScreen add, UploadItem cancel/retry, InlineEdit, RepeatableFieldGroup and TableColumnSettings row-end tools, and SearchScreen sort / clear-all (glyph or label 26–31 → 16 from the edge). CommentThreadRow centres its like/actions/more targets on the author's first line (`commentThreadRecipe.actionAnchor`) and its trailing column overhangs so the last glyph slot ends on the row inset (Web 174 → 160 on a 162→160 author line, more 28 → 16); the Web `<time>` no longer inflates that line. Native UploadItem draws its close/refresh glyphs instead of font "×"/"↻", which sat ~5pt below centre.
- 08e0253: ListRow text now sits on its container's content edge (the 16 screen gutter on a default screen) and only the row surface — pressed/hover/selected fill, focus ring, hit area — bleeds outward by `listRowRecipe.surfaceBleed` (= density `paddingHorizontal`, 8). Rows used to keep that 8 inside the content box, so row text started at 24 while section titles and result headers started at 16 (Native also added its transparent 1pt selection border: 25). `listRecipe.separators` are measured from the content edge (indented 52 → still at the text; full spans the row surface) and `listRecipe.grouped.paddingInline` keeps room for the bleed inside a grouped list's clip. Plain Web lists no longer clip. VirtualList viewports keep the bleed as padding and bleed by the same amount on both platforms. Web `trailingAction` now shares one frame/surface with the row like Native, and SearchScreen recent queries use `trailingAction` with an `edge="end"` IconButton on both platforms. Rows need a container with at least 8 of inline inset; put ListRow/NotificationItem in a `default` screen body, not `body-edge`.
- 548ecba: Alignment fixes from the 2026-10-17 measured audit. Web ListRow trailing content (chevrons, switches, text) now centers on the row instead of riding the text baseline 2–2.5px high. Notice icon, title first line and the inline Web action share one first-line anchor (line box, or the 36 small-button height when an action is present); the Native icon box follows the title's scaled line height. Web NavigationBar drops the extra brand inset so brand and end controls both sit at the bar padding (13/13). Timeline dot, label first line and timestamp center on the label's first line on Web and Native. `chatMessageRecipe.avatarSize` is now `avatarRecipe.sizes.small` (32, was 36, which no Web Avatar step could render).
- c053d95: Toast: align the tone badge (or media top), first text line and close glyph on one first-line anchor and make the inline insets symmetric. `toastRecipe.surface.padding` is now `{ block, inline }` (12/16), with new `toastRecipe.anchor.blockSize` (32) and `toastRecipe.close.blockOverhang`/`inlineOverhang` derived from the badge, touch target and glyph. Web and Native both consume these values; a single-line toast is 12 + 32 + 12 = 56 with every centre at 28 and the close glyph ending 16 from the card edge like the badge's start inset (also under RTL).

## 1.27.1

### Patch Changes

- d9b51dc: ScreenLayout with `contentInset="none"` no longer tells BottomCTA that the footer owns its bar, so BottomCTA keeps its own border, padding and surface there; the Web footer drops its top rule under `none`, as on Native.

## 1.27.0

### Minor Changes

- de29daf: Route titles are always centered: remove `headerAlignment` from `ScreenLayout` (and screens built on it, `ListDetailScreen.detail`) and `centered` from `TopBar`; extra actions stay at the top-right. `screenHeaderRecipe.titleLevel` is removed (only `centeredTitleLevel`). `ScreenFlowAction.icon` renders header actions such as `ListDetailScreen` refresh as icon buttons so they do not squeeze the centered title.
- 6dcb898: Add opt-in dotted vertical drops for missing LineChart periods on Web and Native. Each observed edge of a gap drops straight to the plot floor at its own category position; the two sides never connect across missing seasons. Preserve null values, unfilled missing regions, and observed-only focus navigation without assigning zero or changing the domain.
- ab7bddb: Extend the measured chat and comment standard. The hold menu now shows the reaction strip (only when
  options exist), the message preview and an action card: the exact time, reply, product `menuActions` and a
  danger-tone `reportAction` last. `ChatMessage` gains `replyQuote` (an HJM-drawn "X에게 답장" quote whose tap
  opens the original) and `media` photos (`resolveChatMediaColumns`; photo-only messages drop the bubble), hides
  the author on own messages and draws a flat-topped tip. `ChatScreen` centers its header by default, takes an
  `avatar` and uses a 10pt timeline gutter. `MessageComposer` wraps the reply target and input in one card.
  Comments accept `reactions` (long press, action-only when no options), `reactionSummary` and optional
  `media`; the like count is a bare number under the heart.
- 3739d81: Component review E (data display): neutral and brand Badge/Tag plates draw `border.default` so they no longer vanish on the canvas; QRCode stacks and centers its fallback under the code (`qrCodeRecipe.fallbackGap`); Carousel and CollectionRail previous/next are icon buttons on both renderers, and Native Carousel shows Web's position dots as one adjustable page control instead of a caption and numbered buttons; LineScore and MatrixTable highlight with `dataTableFamilyRecipe.highlight` (surface tint) instead of the canvas-white selected row, Web LineScore pins the team and total columns, and Native LineScore opens at the live/latest period; Native MatrixTable heat fills the cell like Web; ImageComparison frames take the image radius; Asset accessory sits outside the end/bottom corner on both renderers (RTL-safe); FolderPreview centers artwork, label and open mark. New: `Collapsible` `marker="none"` with `CollapsibleMarker`, Web `ClipboardIconButton`. Korean text wraps between words (Web `word-break: keep-all`, Native `lineBreakStrategyIOS="hangul-word"`).
- 3aecab0: `MessageComposer` gains `quickInserts`: an evenly spread emoji row above the input that appends the emoji to
  the draft (Instagram comment sheet). The Web hold menu follows the measured look: 18px card radius with
  actions, 28px emoji in 48px targets, 56px touch rows and an optional `submenu` chevron.
- f24ca60: Keep `headerAlignment` (ScreenLayout and screens built on it, `ListDetailScreen.detail`) and TopBar `centered`, with centered as the default: `headerAlignment` now defaults to `"center"` (was `"start"`). Web ScreenLayout uses the same fixed header band as Native (`screenHeaderRecipe`), so the title sits at the same height with or without exit/action buttons.
- 52f2c21: Add `ImageChoiceGroup` (image tile single/multiple selection) with `imageChoiceRecipe`; Native `Chip` forwards its ref; `ListDetailScreen` places screen actions beside refresh; register `KeyboardAvoidanceContext` in the public map.
- 5ca0cee: Add an optional inline DescriptionList layout with aligned labels, wrapping values and row separators for long read-only records. Preserve the existing stacked layout by default.
- 71f741d: Render `Text variant="label"` at medium (500) by default and draw `heading.level1`/`level2` bold (700) instead of heavy (800) on Web and Native (2026-10-17 user decision).

  - `typography.label.fontWeight` is now `"500"` and `heading.level1`/`level2` are `"700"`; `Top size="large"` titles follow `heading.level2`.
  - New `textRecipe.variantWeight` and `resolveTextDefaultWeight(variant, typography, designProfileActive)`: both renderers use it when `emphasis` is omitted, so label renders its token weight even without a design profile. Other variants keep `regular` outside a profile. Explicit `emphasis` still wins.
  - Web Text now places the default variant weight before caller `style`/`layoutStyle`, matching Native's style order (previously a profile weight overrode an explicit style weight).
  - The brutalist preset pins its level1/2 headings to 800 explicitly to keep its documented strong emphasis.
  - Native `fonts="pretendard"` draws these weights with the bundled `Pretendard-Medium` and `Pretendard-Bold` faces.

- 92723e8: Adopt the measured chat and comment standard. `ChatMessage` gains `groupPosition` (from the new
  `resolveChatMessageGroups`) so a run shows its author, avatar and tip once and its time once beside the last
  bubble; bubbles are filled, borderless and compact (`chatMessageRecipe`), and `bubbleTail` now defaults to
  `true`. `ChatScreen` gains an optional `jumpToLatest` control. Comment rows follow `commentThreadRecipe`:
  32/24 avatars, the like count under the heart, quiet text reply/expand actions and replies aligned with the
  parent text column. Timeline hosts should drop their own message gaps.
- c7999fb: Add the canonical Native `ContextMenu` (`@hjmds/react-native/context-menu`): long-press (and an accessibility
  action) on a host pressable opens the hold-menu card with icon slots and danger-tone rows, then runs the item
  after the modal is gone. Conversation rows use it for the measured DM row menu.
- 35ef8ef: Keyboard handling moves into the components (2026-10-16 keyboard audit): `ScreenLayout` gains
  `keyboardAvoidance` (default on) that pads only the real overlap and scrolls the focused input into view,
  `Sheet` now defaults `keyboardAvoidance` to `true`, and `KeyboardAvoidanceContext` lets nested layouts inside
  KeyboardAvoiding or a keyboard-aware Sheet/Dialog skip duplicate padding. New hooks: `useKeyboardOverlap`,
  `useScrollFocusedInputIntoView`.
- ddfda06: Bundle Pretendard (SIL OFL 1.1) as the default UI face. Web: `import "@hjmds/react/fonts/pretendard.css"` (variable dynamic subset). Native: register `hjmPretendardFonts` from `@hjmds/react-native/fonts` (e.g. expo-font) and pass `fonts="pretendard"` to `HjmNativeProvider`; Text picks the face for its final weight. `fontFamily.ui` now starts with Pretendard Variable/Pretendard (Inter removed). `typography.heading` and `titleLarge` drop from 800 to 700.
- 71f741d: `ScreenLayout` gains `contentInset="body-edge"`: header, notice and footer keep the screen gutter while the body drops its
  inline padding, so full-width list rows (ConversationRow, NotificationRow) supply their own 16pt inset instead of stacking
  to ~32pt (review S5#9). `contentInset="none"` keeps its host-owns-all-insets meaning. Contracts export
  `ScreenContentInset`/`screenContentInsets`.

  `CommentThreadScreen` and `CommentThreadRow` gain `commentMenu` (`label(item)`, `items(item)`, `onAction(item, id)`; Native
  also `dismissLabel`): HJM renders the trailing vertical-dots IconButton in every comment row and opens the shared Menu with
  danger items last (`resolveCommentMenuItems`, `CommentMenuItemDescriptor`, `commentThreadRecipe.menuGlyphSize` in contracts).
  The `actions` slot is unchanged.

- b1d07e4: Add `exit` to `ScreenLayout` (and every screen built on it) and `TopBar`: leaving a screen is an icon-only back/close button fixed at the header's leading edge. `ListDetailScreen` detail back and `EditorScreen` cancel now render that icon instead of a text button; Native `ListDetailScreen` `detail.leading` is removed (use the built-in back). Add `actionGroupRecipe` (stacked buttons 8, inline 12) and use it for Sheet/Dialog footers. Web centered `ScreenLayout` header now sizes side columns by their controls with a title-size heading, matching Native.
- dc2cde2: Remove the free `leading` slot from `ScreenLayout` and every screen built on it; the header's leading edge is only the icon `exit`. Every product use was a hand-made back button. `SavedItemsScreen` renders its collection back as the `exit` icon. Migrate `leading={<Back… />}` to `exit={{ kind: "back", label, onClick | onPress }}`. `TopBar` keeps `leading` for non-exit content such as a brand link.
- ed78e1c: Web/Native parity from the reference screen comparison: route titles use `Heading` at `screenHeaderRecipe.titleLevel` (start, level3) and `centeredTitleLevel` (centered, level5) on both renderers — Native previously drew regular-weight Text. `Switch` defaults to `presentation="row"` on Web as on Native (label first, track trailing); pass `inline` for compact toolbars. Native `Heading` gains `align`.
- b394f91: Bottom sheets close by dragging (2026-10-16 user decision). `swipeDismiss` now defaults to `true`; bottom
  sheets default to no backdrop dismissal (`resolveSheetDismissPolicy`) and no visible × (`showClose`,
  `resolveSheetCloseButton`). Web and Native draw the handle on every bottom sheet, follow the drag from the
  handle/header and close past `sheetDragRecipe` thresholds with reason `swipe`; the handle is also the
  accessible close control, and Escape/back stay. Flutter adds `showHjmBottomSheet` with the same defaults.
  `KeyboardAvoiding` pads only the real keyboard overlap, and the icon-mode `MessageComposer` reserves the send
  button so typing no longer resizes the field.
- 7901e9f: Icon slots for tool actions: `SavedItemsScreen` now requires `createCollectionIcon` (Web and Native) and always renders the create-collection action as an `IconButton` named by `labels.createCollection`; the text-button fallback is removed because header tool actions are icons. Migrate by passing the product's add glyph. Web `Popover` `closeIcon` is optional and renders an `IconButton` named by the existing label; omitting it keeps the text button.

### Patch Changes

- 56ada36: Register `ImageChoiceGroup` in the component catalog (beta on both renderers) and add `screenHeaderRecipe`; Native `ScreenLayout` reads its header heights and padding from it instead of literals.
- 6dcb898: Keep line-chart extreme labels on opposite sides of their points so fixed rank domains do not overlap the labels, including inverted axes.
- 380d162: The Native hold menu anchors to the pressed content's measured top, so the preview stays in place (strip
  above only when reactions exist); comments default to an action-only menu like the Instagram comment sheet.
- 5e505a6: Component review B: ReactionPicker `wrap` draws chip frames on both renderers; `bottomCtaRecipe.contentMaxWidth` (720) caps BottomCTA content and the OverviewScreen toolbar; Native evidence registers ImageChoiceGroup.
- 0ab0539: Component review C (inputs): Agreement and TransferList rows draw the Checkbox indicator (`selectionControlRecipe.indicatorBorderWidth`), Agreement items share the all-row inset (`agreementRecipe.itemLayout.paddingHorizontal`), TransferList move buttons stack with gap 8 and draw direction icons, Native TransferList matches the Web panel structure; DatePicker draws a calendar icon and icon clear/close buttons; Web PasswordField uses the `visibility`/`visibilityOff` icons; Sortable/TaskList rows fit on one line with icon move buttons; FieldGroup inline parts use `inline.minWidth` (128) on both renderers and split rows evenly on Native; NumberField value inset is `xxs`/`xs`; Calendar caps at `calendarRecipe.maxWidth` (360); Native Select/Combobox/NumberField use the control border, TagsInput tags get `tagsInputRecipe.tag.border`, Rating cells round and start-align the clear action, plain Statistic drops its inset.
- 9e39cc7: Component review D: `bottomNavigationRecipe.presentations.*.contentMaxWidth` (480 for `bar`) centers the bar items on both renderers; Native Steps take all colors from `stepsRecipe`; Native NavigationBar actions wrap in one row; Native connected SegmentedControl keeps one-line labels and scrolls sideways like Web; Native tab divider spans the full width.
- 148f258: Component review F: `resultRecipe.glyphs` gives Result the same default status mark on both renderers; Web `Progress` shows the percentage as default `valueText` (as documented and as Native already did); Native `GravityLetters` gains an optional `level`; ActivityChip fits its content on Web.
- b997cc8: Composer fixes from the composition review: the reply card no longer remounts the input when a reply ends
  (focus stays in the field), and the send slot reserves the button diameter instead of rendering a hidden
  duplicate send button. Native `Combobox` results rise above the keyboard.
- de37950: Design profiles: `OverviewScreen` lays its tools and collection out in one reading-width column (`overviewContentLayout`, replacing the unreleased `overviewToolbarLayout`), so card edges line up with the fields above them; the grid minimum column width is derived from that column so three columns still resolve. `resolveDesignProfileCollectionItem` gives both renderers the same item framing: rows are now unframed items divided by rule lines, cards/grid stay framed. The minimal, editorial and terminal presets are distinct: minimal uses achromatic hairlines with no shadows and framed cards, editorial uses a system serif display/reading stack with a larger heading scale and ruled rows, terminal uses monospace with square corners, a green-grey light canvas (the darkest on which the fixed accent inks stay readable) and a black console in dark mode. Native translates a generic serif stack to Georgia on iOS and `serif` elsewhere.
- e1d81cb: Native hold menu follows `holdMenuRecipe` measured from the Instagram DM hold menu: full-width 60pt
  reaction strip with 28pt emoji, the pressed bubble as its own preview on its side, and a 200pt action
  card with 56pt rows and optional `submenu` chevrons.
- ac2dcfd: Polish the hold menu from the simulator review: Native strip reactions are 44pt circles spread across the
  row (six reactions fit without scrolling), the floating × is gone (backdrop, Escape and the screen-reader
  close target remain), and comment menus accept `reactions.replyIcon` for the automatic reply row.
- 9fccb92: Titled centered `ScreenLayout` headers are 52pt tall with 4pt vertical padding (was 60/8), matching the iOS navigation bar band.
- a501bca: Fit Native DataTable column widths to measured header and plain cell text, including sort arrows and summary values, rather than truncating exact records to the supplied width. Keep pinned and scrolling header/body widths synchronized.
- ef1b418: Web Progress paints the brand fill on the sunken track (native `<progress>` appearance no longer falls back to UA green); UploadItem cancel/retry are ghost IconButtons on both renderers (unused `uploadItemRecipe.action` colors removed); showcase scenario labels and the Tabs roadmap summary are Korean.
- d5d298a: BottomCTA inside a ScreenLayout footer draws only its copy and actions; the footer owns the border, padding and surface. Web Section keeps its header on one row at any width and stacks only at large text, like Native.
- 1b3686a: Place navigation beside the search field on search-first screens with hidden titles.
- 1b3686a: Keep centered header controls stable by applying measured side spacing only to the title, outside the controls' Yoga width constraints.

  Measure intrinsic control rows inside equal, non-shrinking side columns. Keep controls in normal flow so their height contributes to the header, preventing title/badge wrapping from feeding back into control measurement and moving the screen body.

- 4004b6a: Web/Native parity from the reference screen comparison: Native Avatar uses `avatarRecipe` colors and size-stepped bold initials (`resolveAvatarInitialsTextVariant`); Native NotificationItem shows status·time as a muted caption; Native AuthScreenLayout hero centers its copy like Web; Native Top title no longer collapses inside a centered hero; Web ListRow title/description follow `listRowRecipe` (bodyLarge/body); Web ConversationRow keeps the space before its "·" separator.

## 1.26.1

### Patch Changes

- d5f01c2: Align static and actionable profile statistics in equal-width, vertically centered cells, preserving independent callbacks and disabled states.

## 1.26.0

### Minor Changes

- 1bae9c1: Share notification rows, profile summaries and icon tiles across product screens, add Native Pagination, preserve heading semantics and expose complete centered state announcements. Use platform-correct accessibility properties for Native charts rendered on Web.

## 1.25.0

### Minor Changes

- 13127b9: Expose TopBar titleContent for an independently interactive product control in the shared title slot, exclusive with text title affordances.

## 1.24.0

### Minor Changes

- e73ae51: Provide shared conversation rows and product composition slots for toolbar subtitles, branded loading artwork, centered screen content, transparent product canvases, and native scroll host events. Preserve product data, branding, and navigation while moving common layout and state behavior into HJM.

## 1.23.0

### Minor Changes

- 33855df: Expose CompositionLayout for shared composition regions and CommentThreadRow for virtualized comment lists. Add ScreenLayout titleBadge placement and reuse composition layout in profile screens. Align all screen/composition ownership guidance: HJM owns structure and presentation; products connect data and extensions.

## 1.22.0

### Minor Changes

- 4fa2a54: Add optional SearchScreen resultSummary.countVisibility for searches that show a list without a visual result total. Hidden totals preserve sorting, loading rows, empty states, and accessible announcements. Requested for Yajalal Expo search on 2026-10-14.

### Patch Changes

- 4fa2a54: Allow ComparisonTable to hide duplicate side names while keeping accessible row identity; improve comparison row spacing and contrast.

## 1.21.0

### Minor Changes

- 76d1f53: Add opt-in hidden route titles and centered contextual screen headers, including list-detail panes. Preserve default headings, state handling, navigation and editor cancellation.
- fb292cc: Chart and DataTable absorption (2026-10-14 user request to absorb well-known chart and table libraries; Yajalal had rebuilt the same scrubbing line chart, bars and sortable stat table on its own).

  - Chart: new `@hjmds/design-contracts/components/chart` geometry contract (line/area/stacked area, grouped and stacked bars, pie/donut, radar, scatter, nice ticks, monotone curve, focus stepping, `describeChart` text alternative) and `LineChart`, `BarChart`, `PieChart`, `RadarChart`, `ScatterChart`, `Sparkline`, `ChartLegend` on Web (`@hjmds/react/chart`, SVG) and Native (`@hjmds/react-native/chart`, react-native-svg). Missing values draw as gaps, bars always include zero, `invert` puts the best rank on top, radar axes share one domain, pie ignores negative values, and series colors come from the product or the dataviz palette (never status colors). Line charts scrub by horizontal drag and step via arrow keys (Web slider) or adjustable increment/decrement (Native). This reverses the earlier tokens-only decision; dataviz token values are unchanged.
  - DataTable: new Native renderer `@hjmds/react-native/data-table` (pinned columns plus horizontal scroll, `onRowPress`/`selectedRowId`). Column options `sortDescFirst` and `pinned: "start"`, renderer `summaryRow` slot on Web and Native. `getNextDataTableSortState` takes an optional first direction (default ascending, unchanged behavior).
  - Sorting helpers in `@hjmds/design-contracts/components/data-table`: `dataTableFirstSortDirection`, `toDataTableSortValue`, `compareDataTableValues`, `sortDataTableRows` (stable, missing values last in both directions) and `splitPinnedDataTableColumns`. Renderers still never reorder rows.

- e8a0a15: Add controlled inline editing, repeatable field groups, scoped selection actions, search filter recovery and table column settings through collection-editing subpaths on Web and Native. Reuse existing FieldGroup and ActionSession behavior, retain drafts on failure and leave persistence and operation-specific undo with products.
- 4b1dbef: Add six controlled data-workflow compositions including CSV mapping with validated funnel/cohort/correlation/target/histogram calculations and matching Web/Native entrypoints.

  Add independent controlled PieChart category exclusion with real totals, recalculated percentages, stable colors and a total-aware center slot.

  Add SplitAction, AccountSwitcher, PasswordRulesField and PricingChoice compositions with controlled selections, actual async callbacks, failure recovery and product-owned password rules and billing contracts.

  Add MediaTransport with real engine-controlled play/pause/seek, matching Web/Native morphing controls, unknown-duration handling, pending request guards and failure recovery. Keep SVG frame updates outside React rendering.

  Add TransferTask and StreamingAnswer compositions driven by actual transfer observations, explicit stream completion, confirmed cancellation and retained partial output.

  Add BezierEditor, Web ShortcutRecorder, FollowProfileCard, EventAttendanceCard, ExpandableSearch, ReplyMessage/ReplyComposer and ToggleFeedbackButton with product-owned adapters, request guards and failure recovery.

  Add Button completion sizing, MessageComposer near-limit feedback, continuously observed Tabs pager position, BarChart geometry transitions and LineChart transitions/scrub emphasis. Preserve existing selection contracts and motion cancellation without React frame renders.

- 6603ac4: Add an opt-in compact Calendar size with 28px date indicators and unchanged 44px minimum date targets, for dense annotated calendars such as baseball schedules. Medium and large keep their existing appearance.

### Patch Changes

- 9e39b1b: Reduce unused space below centered icon-only screen headers while retaining the gap between notice tabs and body filters.

## 1.20.0

### Minor Changes

- 5ad946d: BottomNavigation: add `configuration.surface: "raised"` for tile selection. The bar uses the surfaceAlt role with a thick borderControl lower edge instead of the floating shadow, and the selected tile gets a darker lower edge over the brand fill. The default `flat` keeps the existing appearance. Requested by Spint for its wooden-sign tab bar (2026-10-13).

## 1.19.0

### Minor Changes

- fde269f: Complete layer guidance and recovery flows: add independent detail state/notice/retry slots to ListDetailScreen, keep empty-chat input, lock onboarding navigation during persistence, and center empty collections. Index comment replies and saved covers without repeated per-row scans, preserve virtual-list keyboard focus, and handle native reduced-motion snapshot races. Refresh token/component guidance and runnable composition/screen recovery examples.

  Audit runtime recovery paths: ignore superseded action outcomes even during synchronous completion subscribers, and restore list focus after a detail trigger is removed. Verify actual input-sheet and staged-drawer failure/retry flows on Web and Native hosts.

  Fix interaction lifecycle defects found by focused runtime audits: IME and readonly input guards, date reselection, picker/form cancellation, controlled overlay dismissal and nested Escape ownership, stable list focus, stale media/gesture callbacks, and toast/progress behavior.

  Preserve navigation context after collection deletion: recover VirtualList focus/viewport and reconcile uncontrolled Carousel selection, numbering and focus. Keep Native CounterBadge hook order stable across zero/nonzero values.

  Handle dynamic interaction changes: stop disabled or interrupted splitters, recover removed menu/tree/accordion selections and focus, close locked selects, isolate Avatar requests, cancel abandoned native photo choices, and keep message gestures owned by their initiating pointer.

  Complete focused lifecycle fixes: validate search counts before loading/nonempty shortcuts, restore authentication focus after pending, dismiss locked date pickers and preserve field focus, respect RTL menu navigation and dynamic disabled state, cancel abandoned long presses, and finish number transitions on hidden/unmount.

  Continue remaining runtime checks: preserve retryable pagination cursors and suppress retired footer callbacks, keep inline confirmations bound to the current action, recover dynamic tab focus, prevent stale native menu actions, and suspend optional avatar/statistic motion safely.

  Close additional public interaction gaps: reconcile removed consent/selection values, report only accepted agreement state, retain retryable transfer selections, preserve collection/pagination/collapse focus, guard IME color commits, repair skip-link and RTL tour behavior, and clean up partially started decoration animations.

  Keep native Dialog, AlertDialog, and Sheet accessibility visibility separate from their animation hosts so reopening an iOS modal preserves its controls in the accessibility tree. Clarify explicit return-focus wiring for externally controlled web modals and provide working edit/cancel/save and named-delete examples on both platforms.

  Keep native centered modal actions above docked keyboards using measured modal bounds, sharing Sheet's resize/floating-keyboard handling. Ignore locked or empty file-picker completions and evaluate native selections against current capacity and callbacks.

  Center document preview/export state messages with their respective actions. Keep local previews usable when native sharing is unavailable, and reset preview state when switching example documents.

  Prevent editor submission while its content is unavailable, retire discard prompts when leaving becomes locked, and require a fresh confirmation after a moderation action is withdrawn. Preserve web screen keyboard context when focused content is replaced.

  Preserve web media-selection keyboard context after accepted removals and reorders, including disabled boundary moves, without overriding intentional external focus.

  Keep Web Collapsible focus on its disclosure trigger after pointer dismissal so keyboard reopening also works in WebKit.

  Preserve Web InlineConfirm focus during pending and return the retiring confirmation group to its successful result without stealing intentional external focus.

  Remove the remaining Native deprecated visual style props and style merges (breaking). Keep canonical layoutStyle, platform/renderer slots, and general development diagnostics. Add semantic ListRow danger tone on both renderers and AlertDialog size; allow EmptyState illustrations to retain their intrinsic size. AlertDialog/Sheet contentStyle now accepts placement keys only. Published consumers must migrate and upgrade together; this changeset does not publish or update installed dependencies.

  Fill lower-level contracts used by larger compositions: add inline FieldGroup layout and reuse it in DateEntry/DurationField; centralize saved-draft feedback and search debounce policy; expose StatusText as Text's inline announcement companion; add Native ListRow loading parity and use shared row geometry in both SearchScreen renderers. Bind repeated touch targets to the existing control token.

  Include the approved shared changes: support floating BottomNavigation tile selection with equal widths and persistent labels, and use platform-owned accessibility focus for Expo web hosts. The photo-album-navigation and toast-card-press changesets describe the accompanying carousel, viewer, chat and toast behavior.

### Minor Changes

- fde269f: Add optional counter navigation to CarouselMotion on Web and Native. Use a centered loading Spinner in the Native image viewer and animate chat swipe release without rendering Native message trees on every drag frame.
- fde269f: Add opt-in whole-card Toast activation with `press: { accessibilityLabel, onPress }` on Web and Native, including Liquid Toast. Keep action/close controls independent, support Web keyboard activation, and reuse the shared once-per-revision lifecycle with callback-then-dismiss ordering and the `press` dismiss reason. Pressable notices persist by default; existing descriptors keep their behavior. Consumers exhaustively handling ToastDismissReason must include `press`.

## 1.18.0

### Minor Changes

- 32eec30: Add opt-in inward timestamp reveal (incoming right, outgoing left) to ChatMessage and connected bubble tails across Web and Native. Measure bounded native composer text at its available width independently of the iOS editor viewport, growing before the maximum line cap enables scrolling.

  Support forward/backward content slides for paged grids, and keep segmented-control artwork and labels aligned horizontally.

- 8989fbd: Make the panel the Toast (2026-10-10 user request). Every Toast — Web, Native and the optional Native liquid card — now draws the panel: `xl` (24) corner, an optional decorative `media` (any ReactNode, 44 units, hidden from assistive technology) that replaces the tone badge, an optional step `progress` (`{ steps: readonly string[]; current: number }`, 2–5 non-empty steps; dots plus labels under the description, current step appended to the default announcement) and the action pill under the copy at the start edge (`toastRecipe.action.align` `"end"` → `"start"`). The liquid card drops its two-row banner/footer action for the same columns and its unprofiled settled corner becomes 24 (`liquidToastRecipe.radius`). `ToastProgressDescriptor` is exported; `ResolvedToastDescriptor` gains `media` (null when absent) and `progress`. Existing descriptors keep working; the visual change is the larger corner and the action position.

  Add `ActivityChip` (`/activity-chip` on contracts, `@hjmds/react` and `@hjmds/react-native`; contracts also re-export from the root): a 44-unit status pill with decorative `media`, a one-line `label`, `emphasis` (`default` | `emphasis`) and `expanded`, exposed as a disclosure button (`aria-expanded` / `accessibilityState.expanded`). It is a new name because `Chip` carries selection roles; it stays outside the frozen catalog (supplemental in the public API map). Add the `activity-status` composition guide and experimental Storybook items: pressing the chip opens a persistent panel Toast (stable id, `durationMs: null`, media + progress), pressing again closes it, and completion updates the chip and the panel in place.

- 8989fbd: Add accessible whole-card activation with selected and disabled feedback, retaining passive Card and actions-slot behavior.

### Patch Changes

- 8989fbd: Remove the selected outline from Button and IconButton in both renderers. Selection keeps its content color and accessibility state; keyboard focus remains separate. Native resolves an explicit null selected border without falling back to the secondary-tone border. No consumer prop migration is required.

## 1.17.2

### Patch Changes

- 692a733: Align settings-row Switch labels to the shared body typography role on Web and Native. Preserve inline typography, touch targets, descriptions and interaction contracts; no consumer API migration is required.

## 1.17.1

### Patch Changes

- ba7d815: Reduce SettingsScreen group headings to subordinate labels and remove redundant group rules. Retain heading semantics, row controls and screen scrolling on Web and Native. No consumer API migration is required.

## 1.17.0

### Minor Changes

- 56ce875: Add an optional CommentThreadScreen threadHeader slot to both renderers. Product introductions and filters scroll with comments instead of requiring a tall fixed header or nested scroll region. Existing callers remain unchanged.

## 1.16.2

### Patch Changes

- bcdd973: Match floating bottom-navigation edge press backgrounds to the inner frame radius so holding the first or last tab does not obscure its border. No API migration.

## 1.16.1

### Patch Changes

- a3a01b6: Place CommentThreadScreen item actions beside the heart in one inline row on Web and Native.
  Comment previews use a vertical-ellipsis Menu trigger. The existing actions and likeAction APIs,
  product permissions, and independent action callbacks are preserved. Consumers that used actions
  for wide body content should move that content to body; this slot now owns trailing comment actions.
- a3a01b6: Restore the floating BottomNavigation top border to the existing all-edge recipe.
  React Native's explicit borderTopWidth=0 overrode borderWidth=1, leaving the top edge
  missing unless a consumer supplied deprecated surfaceStyle. Bar and capsule geometry,
  router activation, center actions, safe-area padding and keyboard behavior are preserved.
  Consumers may remove that compatibility override after installing the corrected published train.

## 1.16.0

### Minor Changes

- 89d03ba: Add the granular `collection-rail` entry for finite, independently interactive multi-visible collections. The shared placement/scroll resolver handles measured widths, logical RTL navigation, finite ends and focus exposure; Web and Native keep every keyed item mounted and compose existing Card/Dialog detail actions.

  Use CollectionRail for finite horizontal collections, List for vertical rows, and Carousel for a single selected/inert panel. Product selection, drafts, server state and detail data remain product-owned. Existing imports/props are unchanged; no optional peer or root export is introduced. Rationale and usage are in `docs/collection-rail.md` and its usage guides. This addition remains experimental and outside the 1.15.0 publication snapshot.

- 0a7ddfc: Add optional display/reading font stacks to app-owned design profiles and a Text fontRole override. Heading and titled/body Text default to their family roles; ui/code-only profiles keep their current fonts. Font assets and native registration stay product-owned. This resolves the independent display/reading reference gap without changing text metrics, heading semantics, input state or adding a typography engine.
- 13d5525: Add a static ruled layer and validated ruledSpacing to EffectSurface. Paper profiles compose it with grain. Ruling stays in host units outside decorative motion, while existing input, focus, content and optional SVG-host failure contracts are preserved. Tape, rotation and torn boundaries are not supplied by this layer.

### Patch Changes

- 8dd30cd: Make FloatingActionButton consume the nearest design profile's existing floating shadow role. Flat profiles also remove Android elevation. Keep legacy depth without a profile and preserve the action instance, focus, scroll collapse, safe-area positioning and content clearance. No new public prop is required.
- b37c88b: AuthScreenLayout's mainCard inherits the closest design profile's lg surface corner role, matching Web. The neutral recipe fallback, mounted input drafts, centered pending loader and provider-button branding remain intact.
- ae697d8: Render static notebook ruling with an explicit physical SVG tile on iOS. A one-unit tile containing a percentage-width rectangle produced no visible lines on the existing iPhone 17 Pro / iOS 26.5 development host. The tile now uses the configured spacing for both its width and height, while keeping the line one host unit thick and outside the animated layer.

  The Native paper comparison uses the existing 640-unit comparison viewport and an outer scroll container so its screen, input, records and actions remain reachable. Public descriptors and product state ownership are unchanged. See `docs/qa/2026-10-07-native-reference-validation.md` for device scope and remaining validation boundaries.

- b37c88b: Make Sidebar, SkipNav and Menubar corners follow the nearest Web profile, and connect Native FilePicker, UploadItem and TransferList corners to their existing md roles. Preserve standalone recipe geometry, selection, focus, disabled states and host actions.

  Connect both Top renderers to the existing large heading.level2 and medium typography.titleLarge profile roles while preserving default metrics, semantic heading level, display font and trailing action state.

- b37c88b: Keep Native action, selection, navigation and picker labels on the nearest profile UI font while retaining reading fonts for body content. Match Web TopBar behavior: clickable titles use UI fonts and static headings use display fonts.

  Connect Web Toast title and description line heights to selected profile body typography while preserving legacy ratios without a profile. Preserve host actions, selection, edited drafts, focus and dismissal behavior.

- 88bbe6a: ToggleGroup inherits the closest product design profile's md corner role on both renderers while retaining neutral recipe corners, multiple selection, disabled states and focused Web actions. No new prop or selection engine is introduced.

## 1.15.0

### Minor Changes

- ca12e8a: Add ten experimental reference design profiles with validated light/dark palettes, appearance tokens, interaction defaults and composition/screen choices. Products define partial overrides once and pass the normalized profile to their Web or Native provider; explicit component props and brand overrides retain precedence. Add optional OverviewScreen using existing screen/state/grid/disclosure engines, plus persistent inline/collapsible tools. Existing consumers without a profile keep their defaults. Real glass backdrop blur and clay inset shadows remain unsupported; see the design-profile contract and research/QA report for coverage.
- e6a9ab4: Add portable surface material settings to design profiles and apply real glass backdrop filtering and clay inset shadows to existing Surface/Card. Resolve readable semantic fill from the final product palette, retain opaque unsupported/reduced-transparency fallbacks, and preserve content state independently of decoration. Native products register an optional backdrop host and confirm inset capability once on HjmNativeProvider; no new mandatory peer or wrapper component is added. See docs/design-profile.md for host conditions and device-validation limits.
- 7c56dbc: Add plain sliding selection feedback to existing Tabs. Inherit the design profile's selectionMotion when appearance is omitted; explicit standard/slide/gooey wins and vertical tabs keep their canonical line. Preserve selection, keyboard activation and panel mounting, and continue interrupted motion from its current visible position. Default consumers without a profile keep standard appearance. No new controller or animation dependency; actual native geometry/performance remain to be verified.

### Patch Changes

- 21aeab3: Add separate composer placeholder, blur notification, linked validation copy, and opt-in IME-safe Enter sending. Local attachments can disable removal while preparation runs without locking text entry. Existing newline behavior and receipt-owned draft clearing remain the defaults.
- d6b5439: Let rounded Asset frames inherit the nearest design profile's medium radius.
  Explicit square/circle geometry, fixed media sizes, labels and media instances remain unchanged.
- ddceb0b: Connect existing Popover, BottomCTA and Native floating/capsule BottomNavigation shadows to the nearest design profile. Keep BottomCTA's upward shadow direction and remove Android elevation for zero-opacity profiles. Preserve non-profile styling, non-modal focus, drafts, safe-area spacing and product-owned actions/routes; Popover remains Web only. Native geometry/performance still require device validation.
- d465249: Add all five visual heading levels to optional design profiles. Both renderers consume the selected profile without changing semantic heading levels or text scaling. Partial typography overrides keep their existing level3–5 aliases; explicit heading metrics take precedence. Profiles inherit unchanged foundation sizes unless configured, and ordinary consumers without a profile retain the original scale.
- 1eb5583: Connect the optional Native liquid Toast's settled corner and raised shadow to the nearest design profile, keeping its circular origin, standard fallback and existing store/actions. Match RN content clipping to Skia geometry and reserve shadow paint bounds on all canvas edges, including negative offsets. Existing calls without a profile retain their recipe corner/depth. The geometry helper accepts an optional finite non-negative settled radius; Native rasterization, gestures and accessibility still require device validation.
- 3021ce0: Connect native editor, numeric, slider and code-header text hosts to the product UI font profile. Preserve drafts and neutral OS defaults, and apply controlled text scaling once in TagsInput. Document native font registration ownership and the reference review scope; no new public API or dependency.
- 6bd405e: Apply design-profile radius and floating-shadow roles to existing overlays, adaptive choices and feedback consumers. Keep ordinary defaults, modal/action/selection state, fixed circle geometry, explicit Skeleton dimensions and managed Liquid Toast presentation. Zero-shadow Native profiles also suppress Android platform elevation. No new public API or peer dependency; custom profiles use the existing Provider input. Native device/accessibility validation and full theme-consumer review remain open.
- 1bb40eb: Connect existing native form, collection, navigation and optional gesture input presentation to inherited design-profile radius and typography roles. Preserve selection and drafts, grow large password frames from the same scaled metrics, and provide the profile code font on both renderers. Keep code syntax LTR inside RTL shells without altering its original text. No public component, mandatory peer or product-state API changes. See docs/design-profile.md and docs/code-block.md for semantic-role and native font ownership details.
- 06daaa5: Use the Provider radius token for Card's inner media clip so it matches the outer Surface when a design profile changes. Preserve the separate clipping layer and exterior raised shadow; no props or foundation defaults change.

## 1.14.0

### Minor Changes

- f98f4b5: Add Agreement descriptor.disabled to freeze consent changes during submission without altering required-item validity, selected consent, or detail reading. Keep Web focus and native disabled semantics, and provide matching interactive examples and usage guidance.

  Keep large-text agreement labels readable by wrapping long detail actions beneath them, and render fixed-size selection marks without font scaling overflow.

- f98f4b5: Allow Native Avatar to use a product image host with the canonical fallback and source-generation-safe error callback. This preserves consumer disk-cache and loading-fallback behavior without adding Expo Image to HJM. The default native Image renderer is unchanged.
- f98f4b5: Add opt-in enterOnMount to ContentTransition for new data rows, preserving stable keys and existing default behavior. Provide a Web/Native live-list experiment with immediate batch updates, draft retention, deletion and motion controls.
- f98f4b5: Show DateEntry group errors once while preserving affected-field borders and accessible descriptions. Respect externally described invalid state in Web TextField and add Native text-field invalid state plus accessibilityHint support. Announce native date group errors once on iOS.
- f98f4b5: Expose experimental DateEntry through dedicated subpaths. Compose existing text fields with lossless date drafts, product-controlled parsing and error visibility, localized order and birthdate autocomplete. Keep calendar selection in DatePicker and Calendar.
- f98f4b5: Add optional measured motionOrigin presentation to existing Dialog on both renderers. Keep canonical modal state, dismissal and focus ownership, retain Web content through exit, and guard stale Native measurement callbacks. Register the experimental draft-preserving editing composition; no external animation engine is introduced.
- f98f4b5: Expose experimental DocumentResource through dedicated subpaths. Compose file metadata, independent preview/export/menu actions and explicit failure recovery. Distinguish download initiation from host-confirmed saving. Keep file access, permissions and durable outcomes product-owned; provide Web/Native usage and interactive examples.

  Restore Web keyboard focus after removing preview retry within the same document, without taking focus from another control or a replacement document.

  Allow product review gates to disable export and export retry without disabling document preview or preview recovery.

- f98f4b5: Expose experimental FieldGroup through dedicated subpaths. Keep named groups, independent field feedback and guarded edits separate from form submission. Provide Web fieldset/legend semantics and Native per-control accessibility bindings.

  Invalidate retained callbacks after committed field removal even when the same id is reinserted. Preserve active bindings across normal rerenders and Strict Mode effect replay, while blocking edits during cleanup and after unmount.

- f98f4b5: Add controlled ImageViewer inspection with fit, double-fit and output-size modes, intrinsic image dimensions, clamped two-axis pan and accessible directional controls. Remount the image host and reset readiness on mode, viewport and retry changes. Preserve the existing Gallery when inspection is absent.
- f98f4b5: Expose ImageViewer supportedOrientations and horizontal safe-area insets for full-screen viewing. Keep controls and feedback clear of landscape cutouts and allow localized button labels to wrap. Products retain manifest and OS rotation policy ownership.
- f98f4b5: Allow ImageViewer to render product image hosts and report per-image loading, readiness and error states. Preserve host cache/display events while keeping retry and feedback in HJM. Ignore callbacks from retired attempts and sessions, and retain errors until retry.

  Move retry feedback above the gallery gesture layer so real native taps reach it, and give feedback an opaque semantic surface for legibility over decoded images.

- f98f4b5: Add isolated ProgressiveBlur subpaths with shared logical-edge, scroll-boundary and focus visibility rules. Web renders masked backdrop layers; Native accepts a product-owned blur/mask host and isolates decoration failures. Register an experimental list preview and usage guidance; no blur engine enters published renderer dependencies.
- f98f4b5: Add experimental, granular Rating and ImageComparison compositions with shared validation,
  localized accessibility, existing Image/Slider behavior and no new dependencies. Add opt-in
  ContentTransition animateHeight without an exiting interactive subtree. Existing transition
  defaults remain unchanged; no migration is required unless opting into the new APIs.

  Provide matching experimental Web/Native stories for input/read-only ratings, image comparison,
  adaptive panel height, action feedback, upload recovery, product feature cards and contextual tools.
  See docs/plans/ui-reference-application-2026-10-06.md for adoption decisions and validation limits.

- f98f4b5: Add opt-in SegmentedControl selectionMotion="slide" for connected and pill presentations. Keep the existing radio selection engine and hit targets, with measured RTL/large-text layout, reduced-motion and inactive-host fallback.

  Keep Web pill selection backgrounds behind the entire scaled label by applying the same vertical inset padding as Native.

- f98f4b5: Add an opt-in noise layer to EffectSurface with a shared static alpha tile and semantic tint. Existing grain and defaults remain unchanged. The Native SVG peer does not implement FeTurbulence, so this original raster texture avoids adding a new runtime. This is a visual experiment, not SVG-filter pixel parity.
- f98f4b5: Add TaskList renderItemAction for independent per-item controls. Provide effective disabled state and keep the action below the checkbox so long labels remain readable and action presses do not toggle completion. The slot also works through renderCollection.

### Patch Changes

- f98f4b5: Keep image-comparison captions aligned with their physical before/after sides in RTL. Document image-host verification and use compatible deterministic PNG showcase fixtures.
- f98f4b5: Promote the 17 reviewed Web/Native Storybook experiments and their usage guides after explicit user approval. Preserve Web story IDs and optional product-host boundaries. Keep Native onboarding guidance inside the existing scroll body so 200% text and a keyboard cannot collapse the input area; keep completion actions fixed. Repair the native Agreement artwork regression assertion and add DateEntry, FieldGroup and DocumentResource to the real Metro reachability fixture.

  See docs/qa/2026-10-07-experiment-promotion-release.md for observed flows, release validation and unverified product environments.

- f98f4b5: Keep built-in removal and menu glyphs inside their fixed icon frames at large text sizes. Preserve accessible control labels and scalable surrounding text; cover SearchField, recent search, applied filters, tags, message reply/attachment controls and reaction menus.

## 1.13.1

### Patch Changes

- 1be91fc: Fix five gaps found while utilverse adopted 1.13.0 (2026-10-06, iPhone 17 Pro / iOS 26.5, accessibility-large). Both renderers; the only API change is one optional SearchScreen prop.

  - SegmentedControl `presentation="pills"` no longer stacks into a column at large text (new `segmentedControlRecipe.pills.largeTextLayout: "wrap"`). Pills wrap inside a block and stay on one scrolling line inside a rail (SearchScreen `filtersOverflow="scroll"` or a product ScrollView); radio selection and focus order are unchanged. `connected` still stacks from 1.6x. Visual change: large-text pills that used to be a full-width column now render as wrapped or one-line pills.
  - Native Chip uses its recipe height as a minimum (`minHeight`) instead of a fixed `height`, so large-text labels such as the SearchScreen filter trigger and suggested queries are no longer clipped. Web already used `min-block-size`. Visual change: chips grow with large text; 1x is unchanged (36 / 44).
  - Native fixed-size Sheet (`size` `medium`/`large`/`full`, side sheets) gives its body the remaining height (`flexGrow: 1`, `minHeight: 0`), as Web `.hjm-sheet__body` already did, so a `flex: 1` child such as SearchScreen fills it instead of collapsing to 0pt. With `scrollable` the ScrollView grows but its content container does not. Visual change: the footer of a fixed-size Native sheet now sits at the bottom of the sheet; `auto` sheets are unchanged.
  - SearchScreen closes the keyboard on every commit. Native calls `Keyboard.dismiss()` when a suggestion, recent or suggested query is picked (one-step and two-step). Web moves focus from the picked row or chip, which unmounts, to the results region (`.hjm-search-screen__results`, `tabIndex=-1`, no focus ring) instead of letting it fall to `<body>`; leaving the field also closes a mobile browser keyboard. Enter keeps focus in the field.
  - SearchScreen adds optional `hostGutter` (`ContainerGutter`, default `none`). With `filtersOverflow="scroll"` the rail bleeds over the screen padding plus this host gutter, so with `contentInset="none"` inside a Container or Sheet it reaches the host edge while its first chip stays on the gutter. Default behavior is unchanged.

  Migration (utilverse, origin/main 077b190): after upgrading to this patch, remove the three workarounds. `ToolThemeFilter` drops its large-text `Select` branch once pills keep one row in a rail. `ChatToolPicker` drops `layoutStyle={{ flexBasis: height }}` once the fixed-size Sheet body fills, and passes `hostGutter="regular"` (Sheet padding `spacing.lg`). `notification-tools` drops `Keyboard.dismiss()` from `onSubmit` and passes `hostGutter="regular"` (its Container gutter). Products on 1.13.0 keep the workarounds.

## 1.13.0

### Minor Changes

- def5311: Add experimental category pills through the existing SegmentedControl contract and SavedItemsScreen through ListDetailScreen/Grid. Preserve app-owned themes, collection membership and persistence; document and demonstrate both platforms. Improve keyboard access to scrolling story surfaces and labeled badges.

  Use the shared Spinner for initial screen loading, retaining localized accessibility names without visible loading copy. Preserve keyboard scrolling when a virtualized screen switches to replacement guidance.

- def5311: Expose MessageComposer.inputRef so a comment reply can focus the existing growing field.
  Reuse the DM composer in both experimental comment screens without any photo action or attachment
  props. The send icon appears only after text entry; cancelling reply context keeps
  the draft. Remove the separate always-visible comment submit control.

  Use the large field radius for the shared composer so growing text does not intersect tall pill corners.

- def5311: Add optional MessageComposer.sendPresentation="circle" for the user's screenshot: a filled primary
  circular button inside the growing field. Both comment and DM fixtures use a white ArrowUp instead of the
  previous paper plane. Comments have no photo controls; DM retains attachments. Keep the inline ghost presentation as the backward-compatible API default.

  Use the small 36px circular control with a 20px arrow, center it vertically inside the field, and keep a 8px trailing inset (9px including the field border). Comment avatars share the field centreline.

  Keep attachment removal controls outside the photo-only rounded mask, aligned to the top and trailing edges, and give the native close mark a fixed 24px circle so large text cannot clip it.

- def5311: Add optional CommentThreadItem.bodyText for an inline author and comment flow with the reaction target on the right. Existing rich-body consumers retain their layout.

  Keep grouped chat messages free of empty author/time rows and center wrapped native state copy.

  Preserve interactive message children and keep the native reaction modal Close action inside the safe area for photo albums.

- def5311: Dialog actions now wait for a returned promise. While it is pending, the pressed action shows its
  loading state and the actions, Close, back and outside dismissal are blocked; the dialog closes
  only after the promise resolves. A synchronous action still closes in the same press. When an
  action throws or rejects, the dialog stays open with its actions re-enabled and calls the new
  optional `onActionError(error)`; without a handler, development builds log the error with
  `console.error`. Before, the promise was ignored, the dialog closed at once and a rejection was
  lost. Migration: callers that returned a promise only for fire-and-forget work should return
  nothing to keep the immediate close; callers that save should pass `onActionError` and show a
  localized, recoverable message.

  Dialog keeps its title row and Close outside the scrolling body, so Close stays reachable while a
  long body scrolls. The description now scrolls with the body at full width instead of sitting
  beside Close. Children are inside a ScrollView: do not pass FlatList/SectionList; use a Sheet or a
  mapped list for long collections.

  ChatMessage accessibility: the row is no longer one element named by `author`, and the reaction
  target is no longer named by the picker `label`, both of which hid the message text. The bubble is
  read by its own text, author and time are separate elements, and reply/reaction stay available as
  accessibility actions (the picker label is now the hint). With `interactiveContent` and no
  reactions, the reply action is on the time caption (or the author caption when there is no time).
  The reaction modal's Close target now answers the standard activate action, so TalkBack can close it.

  NotificationItem no longer passes the deprecated ListRow `titleStyle`, so apps stop receiving the
  `ListRow.titleStyle` deprecation warning from HJM itself. Unread titles stay 700, read titles 400.

  TextArea `minVisibleLines` keeps the 80pt `multilineMinHeight` floor from 1.12.1. An unreleased change
  had lowered it to the 44pt control floor, shrinking `minVisibleLines={2}` fields from 80pt to 64pt.
  Only MessageComposer starts at one control row. No migration.

  TextField, TextArea, SearchField and PasswordField refs no longer detach and re-attach on every
  render. A callback ref receives the editor once, and again only when iOS remounts a multiline
  editor after a text-scale change.

  CommentThreadScreen's reply toggle exposes `accessibilityState.expanded`.

- def5311: Native `Link` now draws `descriptor.leadingIcon` / `trailingIcon`. Before this release the resolver validated them but Native never rendered them, so a descriptor shared with Web lost its chevron. Pass the new `renderIcon` prop (semantic name to glyph, for example `createLucideGlyph`). HJM sets the size (`linkRecipe.icon.glyph`), link tone, decorative semantics and RTL mirroring through `Icon`. Without `renderIcon` the icon is skipped and a development warning appears once. It does not throw, so apps that already passed icons keep running.

  Native components that still accepted raw visual style props after 1.11 now mark them `@deprecated` and warn once per component/prop in development. Production builds stay silent. Runtime behavior is unchanged, and the props will be removed in the next major. Each affected component now accepts `layoutStyle` (added where it was missing): IconButton, Link, BottomCTA, Agreement, Asset, AssetGroup, AuthProviderButton, BottomInfo, Carousel, Collapsible, Container, Section, Icon, Heading, Steps, Top, UploadItem, Badge, Tag, ListRow (title/description slots), Avatar, Divider, Accordion, DescriptionList, CounterBadge, List, Statistic, StatisticGroup, Timeline, Notice, EmptyState, Result, Progress, Spinner, Skeleton, Toast, ToastRegion, Tabs, TabPanel, BottomNavigation, TopBar, TopBar actions, Menu, Checkbox, Radio, CheckboxGroup, RadioGroup, Switch, SegmentedControl, Chip, OtpField, NumberField, Form, Select, Combobox, Slider, TagsInput, ToggleGroup, DatePicker, FilePicker, TransferList and Mentions. OtpField's inherited `layoutStyle` used to reach the hidden TextInput. It now places the outer frame. AlertDialog and Sheet `contentStyle` warn only for keys outside the layout-only set. In the next major they will narrow to `HjmCompositionStyleProp`, matching Dialog.

  Migration: when a warning names a prop, move margin/width/flex/alignSelf values to `layoutStyle`. Move color, typography, padding, height and radius values to the component's semantic props (tone, size, density, level and so on). The full table is in `docs/migration-native-legacy-removal.md`, section "1.13 deprecated 시각 style".

- def5311: Add themed PhotoSourceSheet with localized camera/library choices. Native selection waits for modal dismissal; Web preserves file-input user activation. Capture and permission adapters remain product-owned.
- def5311: Add an optional plus action to ReactionPicker that expands a product-localized emoji catalog,
  with combined validation and same-reaction removal even when the selected value is outside
  quick reactions. Existing callers without `more` retain their quick list, and on Web the default
  `layout="wrap"` keeps the button's glyph size; only `layout="strip"` (the chat reaction row) enlarges
  glyphs to the title type step, matching Native's strip. Choosing a catalog-only emoji collapses the
  catalog and moves keyboard focus to the plus toggle instead of dropping it to the page.

  Add ChatMessage horizontal swipe-to-reply (without a visible reply button), accessible message actions, and a separate quote-navigation button;
  MessageComposer accepts a controlled reply target and cancel action. Native ScreenLayout can
  expose its scroll host ref. Product callbacks retain reply IDs, message loading, scrolling,
  and receipt-driven clearing. Web/Native experimental stories demonstrate sending a targeted
  reply, cancelling without losing the draft, and scrolling to an existing quoted message.

- def5311: Close the Web/Native drifts found while writing the usage guides (2026-10-06 follow-ups). The recipe stays the single source; renderers that disagreed now read it.

  **Visual changes (no API change; review screens that measured the old values)**

  - `Sheet size="full"` (both): fills the height inside the top safe area. `sheetRecipe.content.maxHeightRatio` (0.9) now caps only `size="auto"`; it used to stop `full` at 90%.
  - Web `Sheet`: content padding 12 top/bottom · 20 sides, 16 between header/body/footer and between body children, and 12 above the footer (`sheetRecipe`), as Native. It used the Dialog's 20 everywhere, so the same sheet was taller on Web.
  - Web `ScreenLayout`: header items 12 apart (`screenPatternRecipe.itemGap`) and the state block `stateGap` 16. Both used the content inset, so they collapsed to 0 with `contentInset="none"`.
  - Web `SearchField`: `medium` padding 12 · gap 8 and a 36px clear circle with a 4px hit slop (still a 44 target); `large` padding 16 · gap 12 · clear 44 (`searchFieldRecipe.sizes`).
  - Web `Select`/`Combobox`/`Menu`: 8px from the viewport edge (`collisionPadding`), not 16. `Tooltip`: 4px from its trigger, 12px from the edge, at most 280px wide (`tooltipRecipe`). Menu items use radius md (12).
  - Web `SegmentedControl`: 4px track padding/gap, radius lg with a 1px border, 2px selected ring, semibold/bold labels, and the `small` size (36 + 4px slop) that had no CSS.
  - Web `Chip` (`small` 12/4, `medium` 16/8 padding/gap with a 4px slop on `small`), `Badge size="small"` padding 4, `Statistic` (line gap 8/4, compact surface padding 12, group gap 8), `TransferList` (rows 12, move buttons 12 apart), `UploadItem` (min 68, padding 8/16), `DataTable` regular cells 12/16, `EmptyState` regular 40 vertical, indented `List` separators start at 52.
  - Web `Section` header and `StatisticGroup` stack below `breakpoint.medium` (600) instead of 640.
  - Web circular `Progress`: the label row sits above the ring, as the linear bar and Native.
  - `Result` (both): actions render secondary → primary like every other action row. Primary still comes first in `actions`.
  - Web `ClipboardButton`: default `tone` is now `secondary`; it added a second primary next to a screen's main action. Pass `tone="primary"` to keep the old look.
  - `AuthProviderButton` (both): labels return to `typography.body`. The provider guideline owns label and colour; the Naver green contrast is recorded as a provider colour exception (`docs/provider-button.md`).
  - Web `Tooltip`: 8px padding on every side (`tooltipRecipe.surface.padding`); it drew 8 × 12.
  - Web `Section`: title uses the `title` variant (18/26 bold) and description `caption` (11/16), as Native. Both inherited body (14).
  - Web `Menu`/`ContextMenu`/`Select`/`Combobox` popups and the `Mentions` list: 8px inner padding (`floatingSurfaceContract.padding`), not 4. Native `Mentions` list padding 8 and radius md from `comboboxRecipe.popover`.
  - Web `Mentions` list: 8px from the field and 8px from the viewport edge (`comboboxRecipe.popover`), not 16.
  - `DatePicker` (both) trigger heights follow `datePickerRecipe.sizes`: medium 44, large 52 (Web large was 56; Native was 48/56).
  - Web `MessageComposer`: 12px (`screenPatternRecipe.itemGap`) between rows and between the editor and the send button, as Native. It was 8.
  - Web `Statistic` text follows `statisticRecipe`: label `label` semibold (compact `caption`), value `heading` heavy (compact `title`), prefix/suffix `body` semibold in the body colour, hint and trend `caption` (trend bold). The value no longer scales twice with large text.
  - Native `TagsInput` suggestion rows and `Collapsible` triggers keep a 44 minimum height. Native `RadioGroup`/`CheckboxGroup` descriptions sit above the options (slot order), as Web. Native `Slider` header has a 16 label–value gap.
  - Disabled fields (both) fade the label and the control only; the hint and the error keep full contrast (`fieldRecipe.disabledScope`). The whole frame used to fade, support text included. The amount is the component recipe's `states.disabledOpacity` where it has one, else `fieldRecipe.disabledOpacity` (0.6). So Web `Select`, `NumberField`, `OtpField`, `SearchField` and `PasswordField` (both platforms for the last) fade to 0.5 instead of 0.6; Native `NumberField`/`Select` labels now fade with the control; Native `Combobox` and `DatePicker` (both platforms) did not dim at all and now fade at 0.6; `TagsInput` fades its label too, at 0.6 on both (the Native frame was 0.5). Native custom `Field` fades its label; its consumer control is a direct child and dims itself from `accessibilityState.disabled` (Web still fades it through the frame). Screens that faded their own hint or error under a disabled field can drop that.

  **Behaviour**

  - `Agreement` (both) calls `onStateChange` once on mount with the initial state, so `defaultCheckedIds`/`checkedIds` that already satisfy the required items enable a submit button. Consumers that counted calls see one more at mount.
  - `Avatar` initials (both) come from `resolveAvatarInitials` (`@hjmds/design-contracts/avatar-fallback`): first and last word in code points. Web used the first two words ("Kim Min Jun" → "KM", now "KJ"); Native could split surrogate pairs.
  - Native `SearchField` keeps accepting input while `busy`, as Web does under `loading`; only `disabled` ignores typing. `SearchScreen` `searching` therefore no longer drops keystrokes typed while suggestions refresh, so it can stay on during live suggestion requests. The clear button is still replaced by the progress indicator while busy.
  - Native `ImageViewer` announces the load failure (assertive live region, iOS announcement), not only the loading copy.
  - Web `Toast` forwards the remaining HTML attributes (id, data-\*, handlers) it already accepted in its type; role and labelling stay owned by the toast.
  - Web `Masonry` empty state is a named `group` (a bare div cannot carry `aria-label`).

  **Additions**

  - Native `DurationField` and `QRCode` accept `layoutStyle`.
  - Contracts: `resolveAvatarInitials`, `sliderRecipe.header`, `uploadItemRecipe.row.paddingVertical`, `fieldRecipe.disabledScope`.

- def5311: Add opt-in screen-patterns/screens entries for shared settings, notification inbox and chat layouts, reusing the existing login layout and canonical primitives. Products retain routing, localized copy, data, permissions, persistence and keyboard adapters. Existing APIs are unchanged; no automatic consumer migration. Screen state replacement is distinct from refresh/save notices. See design-contracts/docs/screen-patterns.md for ownership and package export rationale.

  Add comments/search/saved/profile composition examples, unshaded settings and activity rows, and content-sized message composers without a manual resize handle. Native explicitly bounded multiline inputs grow and shrink with their content; MessageComposer starts from the single-control minimum, while public TextArea `minVisibleLines` keeps the 80pt `multilineMinHeight` floor.

  Add opt-in screen-flows entries for list/detail, draft editing, profile/account, moderation, media selection, debounced search, permission and onboarding flows, plus controlled comment threads. Media uses responsive thumbnail grids and separately localized action names; search keeps recent queries in the scrollable body. Products retain OS pickers, uploads, router guards, persistence and server operations.

  Separate library selection from post-selection uploads with optional library and selectionSummary slots. Showcase uses a system-picker-style three-column grid with ordered selection and a fixed completion area; align search filter controls with their summary.

  Add optional header submit placement and custom moderation reason picker slots while preserving existing defaults. Refine screen header sizing for compact screens and large text, and use a rounded chat composer with unshaded incoming bubbles. Refresh twelve Web/Native screen examples from documented product references.

- def5311: Align three Web/Native differences in the unreleased screen compositions (`./screen-flows`, `./saved-items`), found in the 2026-10-06 platform parity review.

  - Web `CommentThreadScreen`: the reply show/hide button now sets `aria-expanded` from `expandedIds`, matching Native's `accessibilityState.expanded`. Previously screen readers on Web heard only the label.
  - Native `OnboardingScreen` now accepts `layoutStyle?: HjmCompositionStyleProp` and applies it to the screen root (`ScreenLayout`), as Web already did.
  - Native `ListDetailScreen` and `SavedItemsScreen` now apply `layoutStyle` to the outer host that holds both the list and the detail pane, as Web does. Previously Native passed it to the list `ScreenLayout`, so the placement disappeared whenever a detail (or a saved item) was open.

  Migration: no API was removed. Native callers that compensated for the list-only placement (for example by wrapping the detail state in their own margin view) can drop that wrapper; the same `layoutStyle` now holds in both states. Tests that looked for `layoutStyle` on the Native list `ScreenLayout` should look for it on the outer `View`.

- def5311: SearchScreen gains two optional props on Web and Native. `onSubmit(query)` is the commit signal of the default search field (Web Enter with `enterKeyHint="search"`, ignored while an IME is composing; Native keyboard search key via `returnKeyType="search"`/`onSubmitEditing`), so products can separate typing suggestions from committed results and record only committed recent searches without rebuilding the field through `queryField` (which keeps owning its own submit). `filtersOverflow="scroll"` keeps `filters` on one horizontally scrolling line that bleeds to the screen edges (Web `.hjm-search-screen__filters`, Native horizontal `ScrollView`), capping the pinned area at large text; the default `"wrap"` keeps the previous layout. No migration is needed.

  The experimental Storybook search screens (`실험/화면/공통 화면/검색`, `실험/화면/기본 흐름/검색과 필터`) are redesigned around two-step search, a pinned chip rail, a draft/applied filter sheet with a live result count, sort in the results header, and in-body loading/empty/error states, sharing one Web/Native fixture. New still-state stories: typing, results, filtered, filter sheet; `Empty` now means zero results.

- def5311: SearchScreen now owns the two-step search flow that only existed in the Storybook preview, so products can adopt it through the public API instead of copying Showcase code. All props are optional and additive on Web and Native; without them SearchScreen renders and behaves exactly as before.

  - `committedQuery` (requires `onSubmit`) splits idle / typing / results. Every commit — Enter or the keyboard search key, the "search ‘q’" row, a suggestion, a recent or suggested query — goes through `onSubmit` with a trimmed, nonblank value; debounced `onSearch` never does, so "record only committed searches" holds at the API. `onSubmit` (unreleased) now trims and drops blank commits.
  - `recentQueries` (rows commit, per-row remove, clear all), `suggestedQueries` (chips, also shown under a query-caused zero result) and `suggestions` (commit row plus up to six rows, `match` bolded on Web).
  - `resultSummary` (count with polite announcement, `null` = loading skeleton rows instead of `children`, sort Menu that scrolls back to the top, a `notice` slot for retained-results errors, `empty` copy with a cause-specific recovery), `appliedFilters` (removable chips plus clear all) and `filterSheet` (draft copied on open, discarded on any close, applied only from the primary action whose label carries the live `count(draft)`; reset always present and disabled at the default; optional rail trigger named with the applied count).
  - Web moves focus after removing an applied chip or recent row to the next item, then the filter trigger or the search field. Native keeps the screen-reader cursor.
  - `queryLabelVisibility="hidden"` drops the visible label and uses `queryLabel` as the accessible name and placeholder.
  - `searching` + `searchingLabel` (both or neither) is one name for the default field's progress (Web `loading`, Native `busy`/`busyLabel`). Native SearchField ignores typing while busy, so turn it on for committed result requests only.
  - `@hjmds/design-contracts/screen-patterns` adds `resolveSearchScreenPhase`, `resolveSearchCommit`, `resolveSearchEmptyCause`, `resolveFocusAfterRemoval` and `searchScreenRecipe`.

  The `배포/화면/검색/검색 결과와 필터` previews now use this API and keep only example data. Native `./screen-flows` and `./saved-items` gain two reviewed module edges (heading, navigation). No migration is needed.

- def5311: Extend experimental screen compositions with controlled multi-photo previews, individual removal,
  photo-only sending and an optional inline send icon. Preserve the existing text-button API and
  receipt-owned draft clearing. Extend TextArea with a trailing action slot rather than duplicating
  its growing-input behavior.

  Connect ChatMessage long press and accessible activation to the existing ReactionPicker, with
  single-row layout, same-reaction removal and dismissal. Web movement cancels the hold gesture.
  Native uses core Modal and requires no optional context-menu package. Missing native safe-area
  edges contribute zero to dialog viewport padding rather than producing NaN.

  These changes include Web/Native experimental stories and interaction tests; they do not publish
  packages, promote stories, or migrate consumers from the currently installed 1.12.1 release.

### Patch Changes

- def5311: Let Native string/number Button labels shrink and wrap within their available width, using the recipe height as a minimum so enlarged text is not clipped. Preserve the label footprint while loading and retain explicit growWithContent for custom visual children. Independent nine-sample guidance validation reproduced the 2x-text clipping on iPhone 17 Pro / iOS 26.5. Align Button and Dialog usage guidance with loading and asynchronous-action contracts; no API migration or publication is performed here.

  Native Button now joins string/number children such as `{count}개 공유` into one label. Before, that
  array rendered bare inside Pressable and crashed on device with "Text strings must be rendered within a
  <Text> component"; Web already accepted mixed text children.

- def5311: Constrain Dialog and AlertDialog content with an internal shrinking scroll body, keep actions outside it, and apply provider safe-area padding. BT-QA-027 is a local candidate: host checks and ordinary-size iOS confirmation/cancel pass, while enlarged-text device geometry is still unverified after that QA scope was stopped. Resolve that evidence gap before presenting the release as a completed device fix.
- def5311: Refresh existing iOS multiline attributed text when the effective font scale changes. Preserve the field draft, forwarded editor ref, focus and selection; leave Android and single-line editor identity unchanged. No public API migration. BT-QA-025 reproduced the stale text at both scale transitions in BurnTok local QA.
- def5311: Apply BottomNavigation's existing 1.4x visual label scale limit under controlled Providers as well
  as OS scaling. Preserve full destination accessibility names, body text scaling, and normal-size
  restoration. No public API or migration changes.
- def5311: Resize single-line TextField and SearchField frames for their effective text scale so large OS
  text stays inside the input. Restore the ordinary height when scale returns to normal, preserving
  explicit Provider and native input scaling options. No public API or migration changes.
- def5311: Recreate Native TopBar's internal layout subtree when OS text scaling switches
  between large-text and compact layouts. This prevents a full-width large-text
  host from retaining its layout when reused as a compact side slot. Public props
  remain compatible; slot-local state/focus can reset during this structural change,
  so persistent product state should live outside TopBar. Web keeps its existing
  DOM/CSS layout. Consumer installs and package publication are separate steps.
- def5311: Preserve Dialog and Sheet return focus after a real pointer click on the backdrop. Prevent the backdrop default blur from undoing modal cleanup or moving focus outside a busy modal; leave inside controls and dismissal policy unchanged. Diairy QA W16 supplies real pointer regression evidence. Native has no corresponding DOM default and remains unchanged. No public API or migration is required.

  The Native patch entry follows the fixed release train; no Native implementation changed because it has no browser mousedown default.

- def5311: Use foundation layer and elevation tokens in Web surfaces and anchored overlays, and the floating shadow token for Native Surface. Preserve modal-owned popup ordering and keyboard skip-link visibility. The usage handoff audit found that the documented token scale diverged from hard-coded renderer values; update the related usage guides and browser/native regressions together. No new public component or release publication is introduced.

  Web `@hjmds/react` is a minor change because the absolute `z-index` numbers move to the `layer` token scale (`@hjmds/design-contracts/foundations`, emitted as `--hjm-layer-*`). The relative order of HJM's own layers is unchanged except where noted below.

  | Web surface                                                                                                 | Before      | After                                                                                                       |
  | ----------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------- |
  | BottomCTA (`data-position="sticky"`)                                                                        | 1           | 100 (`sticky`)                                                                                              |
  | FloatingActionButton                                                                                        | 500         | 100 (`sticky`)                                                                                              |
  | BottomNavigation                                                                                            | 700         | 100 (`sticky`)                                                                                              |
  | Select/Combobox listbox, DatePicker popover, `useAnchoredPopup` default, advanced-forms popups              | 800         | 400 (`dropdown`)                                                                                            |
  | Menu, Menubar panel, Mentions list                                                                          | 900         | 400 (`dropdown`)                                                                                            |
  | Popover                                                                                                     | 950         | 400 (`dropdown`) — shares the menu tier; a popover opened from a menu is portaled later and paints above it |
  | Dialog/AlertDialog/Sheet/SidePanel overlay, ContextMenu, CommandPalette, Tour backdrop (`getModalLayer(0)`) | 1000        | 900 (`modal`); Tour popup 1001 → 901                                                                        |
  | Tooltip                                                                                                     | 1100        | 950 (`tooltip`)                                                                                             |
  | Toast viewport                                                                                              | 1200        | 1000 (`toast`)                                                                                              |
  | SkipNav, Layout skip link                                                                                   | 1300 / 1400 | 1001 (`toast + 1`)                                                                                          |

  `modalPriority` still adds to the modal base (`getModalLayer(priority) = layer.modal + priority`), but the base moved from 1000 to 900, so the thresholds shift: a modal now covers tooltips from priority 51 (was 101), toasts from 101 (was 201), and the skip links from 102 (was 401).

  Migration: an app `z-index` set directly against the old numbers can now land on the other side of an HJM layer. For example, an app header at 500 used to sit under menus (800/900) and now covers them (400), and an app banner at 950 used to sit under dialogs (1000) and now covers them (900). Express app layers relative to the tokens instead of copying numbers: `var(--hjm-layer-sticky)` for app chrome that menus must cover, a value below `var(--hjm-layer-dropdown)` for in-page floating content, and above `var(--hjm-layer-toast)` only for something that must cover every HJM layer. Re-check any `modalPriority` above 50 against the thresholds above.

- def5311: Allow native/web shared screen shells to preserve host navigation and existing route gutters through header and contentInset. Utilverse already owns safe areas, so an extra padded shell would narrow its inputs and duplicate headers.

  Extend controlled composer slots for leading tools, auxiliary sends, maxLength and host validation. Add query-field, comment actions/permissions/paging, and a post-dismiss message-menu action so hosts keep durable writes and native modal ownership while consuming shared screen anatomy.

- def5311: Fix gaps found while writing the usage guides: uncontrolled Tree and DataTable selection, Tour's first-step Previous, the PasswordField toggle state, and Web `layoutStyle` coverage.

  - Web `Tree` and `DataTable`: `selection.defaultSelectedKey` / `defaultSelectedKeys` are now kept in internal state. Previously the default was re-read on every render, so an uncontrolled tree or table called `onSelectionChange` but never moved the visible selection (DataTable's select-all included). Controlled `selectedKey` / `selectedKeys` (including `null`) behave as before.
  - Web `Tour`: Previous on the first step now renders `aria-disabled="true"` instead of the native `disabled` attribute. It stays focusable and pressing it does nothing (the contract's `no-op`), so focus no longer drops to `<body>` when Previous lands on the first step.
  - `PasswordField` (Web and Native): the reveal toggle no longer exposes a pressed/selected state (`aria-pressed` on Web, `accessibilityState.selected` on Native). Its accessible name already states the next action ("Show password" / "Hide password"), as `password-field.md` requires.
  - Web `layoutStyle?: HjmCompositionStyleProp` is now accepted by every public component whose root sits in document flow (121 of 136 public names; it already covered Button, Badge, ListRow, Stack, and the other layout primitives). It is applied to the outer root, such as the label, fieldset, field frame, scroll wrapper, or in-flow menu/tooltip wrapper. On components where `style` was already forwarded to an inner control (Checkbox, Radio, text fields, NumberField, OtpField, NativeSelect, Combobox, Select, Progress's `<progress>`, Table's `<table>`), `style` keeps going there and `layoutStyle` places the whole block. Mentions now places its outer wrapper, not the inner field.
  - Components that intentionally do not take `layoutStyle` because they have no in-flow box: HjmProvider, OverlayStackProvider, ToastProvider, Toast, Dialog, AlertDialog, Sheet, SidePanel, Popover, Tour, CommandPalette, Celebration, FloatingActionButton, SkipNav, and VisuallyHidden. Each exclusion is explained in its props type or in `composition-style.ts`.
  - Web screen compositions (`./screens`, `./screen-flows`, `./saved-items`) take `layoutStyle` on the screen root through ScreenLayout, as Native ScreenLayout already did; ListDetailScreen and SavedItemsScreen place their outer list/detail host, and MessageComposer and ChatMessage place their own roots. PhotoSourceSheet is excluded with the other portal surfaces.
  - `layoutStyle` now wins over a root default that shares a key: CodeBlock and ReactionPicker `minWidth`, GravityLetters `flexWrap`, NotificationBell `alignSelf`. NotificationBell keeps `width: max-content`, because its floating badge is anchored to the root's inline-end edge; place it with margins or `alignSelf`.
  - Web `Splitter` panes become Tab stops (`tabIndex=0`) only while their content overflows, so a scrolling pane without focusable content stays keyboard-scrollable without adding empty stops around the separator. Previously panes were never focusable.
  - Web chat fixes in the unreleased screen compositions: Enter/Space on a link or button inside an `interactiveContent` ChatMessage activates that control instead of opening reactions; the reaction popover's visually hidden Close action is revealed while focused; ListDetailScreen no longer moves focus to Back when it first mounts with a detail open (deep link). TextArea `leadingAction` renders in `.hjm-field__leading` instead of an inline style.
  - Web `Heading` and `AvatarGroup` no longer drop a caller `style`. It is merged, and the recipe variables (heading size, line-height, and weight; avatar overlap) still win.

  Migration: no API was removed. Replace placement wrappers, or `style` margins on the components above, with `layoutStyle`. Tests that query `button[disabled]` for the Tour's first-step Previous should check `aria-disabled="true"`. Tests that asserted `aria-pressed` or `accessibilityState.selected` on the PasswordField toggle should assert its accessible name instead. Uncontrolled Tree and DataTable users that compensated by forcing remounts can drop that workaround.

## 1.12.1

### Patch Changes

- b646359: Floor Native Grid cell widths to a device pixel. Exact fractional widths plus gaps could exceed the row by under a pixel on Android (411dp at 420dpi), so flexWrap moved the last column to a new row (4 columns rendered as 3, 2 as 1). The shared layout contract is unchanged.

## 1.12.0

### Minor Changes

- 914b870: Unify the Progress `max` default at 100 through `progressRecipe.defaults.max`. Native previously defaulted to 1, so the same `value={76}` rendered on Web but threw a RangeError on Native. Native callers that pass fractions without `max` must either pass percentages or set `max={1}`. Native UploadItem now converts its 0–1 descriptor progress like Web does. Like the 1.11.0 API removals, this ships in a minor because the user decided on 2026-10-02 to migrate every managed consumer together; see packages/design-contracts/docs/migration-native-legacy-removal.md.
- 914b870: Allow `currentStepStatus: "complete"` on Steps. The cursor step and every step before it read as complete, so a finished flow no longer shows its last step as in progress. The cursor gets no `aria-current` when complete. The single-cursor derivation is unchanged.

### Patch Changes

- ab4cd52: Show only the spinner during loading across action buttons, provider buttons, Select and Combobox loading results, LoadMore, and Native Spinner. Keep labels available to assistive technology and preserve button geometry; no prop migration is required.

## 1.11.0

### Minor Changes

- 5e394b6: Add optional ActivityHeatmap with a bounded calendar-day contract, explicit missing-data semantics, shared value levels, accessible grid/list views and role-based Web/Native showcase entries.
- 5e394b6: Add AuthScreenLayout mainCard and pendingLabel. Login actions become hidden and inaccessible during authentication while their mounted layout preserves the card dimensions and one loader appears at its centre. Clear pendingLabel after cancellation or failure to restore actions. Products supply localized labels and use provider names for visible button text.
- 5e394b6: Add a shared decorative Avatar fallback slot and opt-in static Blobatar factories
  for Web and Native. Keep existing photo/initials behavior and retry Native photos
  when their source changes. Blobatar peers are exact, optional, and absent from
  base entries. Profile studio examples demonstrate local selection/apply/revert.
- 5e394b6: Add optional animated Blobatar fallback factories, seven supported expressions and explicit active/visible controls. Pause for reduced motion and background hosts; Web also observes intersection. Keep static avatar entries separate and add role-based showcase states.
- 5e394b6: Add optional CodeBlock source previews with exact-text highlight validation, selectable source, scrolling/wrapping and a copy-action slot. Web can reuse ClipboardButton; Native supports system text selection without requiring an Expo clipboard dependency.
- 5e394b6: Add optional DurationField, InlineConfirm, ReactionPicker and NotificationBell compositions for Web and React Native. Reuse existing number, button, confirmation and badge behavior with shared duration/reaction validation. Labels and persistence remain product-owned; no consumer migration is required.
- 5e394b6: Add optional controlled FolderPreview compositions using the existing Collapsible behavior. Decorative preview cards fan out separately from accessible expanded content; include matching role-based showcase states.
- 5e394b6: Add a gooey appearance to existing horizontal Tabs, with a measured elastic indicator, unchanged navigation semantics, reduced-motion/background cleanup and Web/Native stories.
- 5e394b6: Add optional GravityLetters decorative drop/rebound presentation with bounded host graphemes, explicit replay, reduced-motion/background cleanup, and role-based Web/Native stories.
- 5e394b6: Add a bounded decorative GridReveal mask that composes with existing Image loading/error semantics and respects reduced motion and host visibility.
- 5e394b6: Add optional AnimatedStatistic using the existing Statistic and ContentTransition, explicit Intl locale/format, motion preference and AppState handling. Include matching Web/Native standalone showcase states; Web retains its existing NumberFlow implementation.
- 5e394b6: Add opt-in BottomNavigation capsule presentation with an adjacent primary action,
  accessible collapsed labels and expanded text fallback. Existing routing remains controlled.
  Add the granular NavigationBar slot composition for Web/Native; Native uses an opaque
  surface without a new blur dependency. No existing consumer needs migration.
- 5e394b6: Add an optional underline presentation to the existing OtpField on both platforms. Boxes remains the default; the single real input, paste/autofill behavior and completion contract are preserved. Include matching role-based showcase states.
- 5e394b6: Remove deprecated compatibility APIs in the 1.11 fixed release train: Native state/content aliases, collection options and legacy Menu items, layout descriptors and numeric Surface geometry, and deprecated raw styling props. Remove Web Menu item onSelect and Tabs glyphSize aliases, plus contract layout-validator and catalog-summary aliases. Migrate renderer internals, both showcases, and managed consumers to canonical composition, items/selection, onAction, and token APIs. See packages/design-contracts/docs/migration-native-legacy-removal.md for the complete replacement table and verification boundaries.
- 5e394b6: Add optional ScrollProgress using the canonical Progress renderer and shared bounded scroll metrics. Web includes an explicit-host observer; Native composes the application's existing scroll events. No existing API migration is required.
- 5e394b6: Add controlled StepPlayer composition using existing Steps, Progress and Button, with role-based Web/Native stories and localized play, pause and replay actions.
- 5e394b6: Add optional controlled TaskList compositions with shared task validation, canonical Checkbox/List semantics, empty content and an optional collection slot for the existing SortableCollection. Register role-based Web/Native showcase states.
- 5e394b6: Add independently authored fluid and matrix presentations to ThinkingOrb, retaining its existing accessibility and motion lifecycle. Register role-based Web and Native stories with default, dark and large-text fixtures.
- 5e394b6: Add optional seeded mesh/glow/grain EffectSurface entries with shared validation,
  static fallback and host/reduced-motion suspension. Add selective Lucide glyph
  factories and an optional Web Icon glyph seam while retaining existing semantics.
  Provide individual Web/Native avatar, icon and background-effect stories.

  Extend existing ContentTransition/TextTransition with shared fade/rise/slide/scale
  presets, retaining reduced-motion behavior and single-subtree focus semantics.

- 5e394b6: Add controlled VoiceNote presentation using Asset, Slider and Button with playback, seek, loading, error and retry seams. Include role-based three-state Web/Native stories.

### Patch Changes

- 5e394b6: Keep EffectSurface content usable when an optional decoration host fails. Web retains
  static SVG if WAAPI rejects animation creation. Native isolates SVG/Animated render
  failures from product content and retains static layers after a failed foreground
  animation start. Invalid descriptors still fail validation; no public API changes.
- 5e394b6: Omit the native Menu heading when title is empty, removing the blank line box. Keep the trigger label as the accessible menu name. Consumers can pass title="" without a spacing workaround.
- 5e394b6: Expose contentTransitionMotion geometry on the existing content-transition contract entry, preserving current distances and scale. Native ContentTransition now uses the shared entrance easing and settles an interrupted transition when direction or preset changes. Existing props/imports remain compatible; no new engine, dependency, or automatic consumer adoption is introduced. See docs/expo-interactions.md for Expo support boundaries and the opt-in recovery example.
- 5e394b6: Use a circular in-app Liquid Toast origin and a less rounded 12-unit card. Share the card radius
  with Native content clipping, retaining existing anchor API keys and default settled card placement.

  Reduce Liquid Toast depth with the raised shadow token, fade out the goo-filtered surface during
  expansion, and reveal content at its final scale to avoid an inflated card silhouette.

  Refine the liquid card hierarchy and narrow-screen text space with a top-aligned title/body,
  a rounded-square status badge, and an independent trailing close target.

  Redesign the liquid card as a two-row banner with an unboxed heading glyph, full-width description
  and a separated full-width action footer instead of a badge column and pill action.

  Fix the settled surface losing its fill when the goo layer fades: retain the shape under its shadow
  so the light card stays crisp and the dark card remains visible.

  Use the light background and dark accent-surface tokens for a cleaner white / blue-tinted card,
  retaining its single outline so the light card remains distinct from the page.

- 5e394b6: Remove the duplicate native fill, border and shadow beneath the liquid toast canvas. The optional presentation owns one surface while existing accessible text, actions and fallback remain intact.
- 5e394b6: Unmount the upstream animated Blobatar renderer whenever motion is inactive, hidden, reduced, or backgrounded. Blobatar 2.7.0 runs its frame callback even with animate=false; using its static renderer for these states preserves the seed/expression while stopping that work. No public API change is required.
- 5e394b6: Apply the provider's controlled text scale to CodeBlock's header and selectable
  source, reusing the existing Native typography helper. Colored token spans inherit
  once, while system font scaling and exact-source clipboard selection remain intact.
- 5e394b6: Announce InlineConfirm prompt, pending, failure and success transitions through
  the iOS accessibility API. Preserve Android live-region behavior, suppress duplicate
  and background announcements, and avoid repeating the prompt during completion.
- 5e394b6: Keep Dialog and Sheet close glyphs at icon size when text is enlarged. At 200% controlled text scaling, the typographic × was clipped inside IconButton's fixed icon frame. Titles/body continue to scale and close action semantics and touch targets are unchanged.
- 5e394b6: Fix three issues found in the mobile Storybook: compose ReactionPicker emoji/count into one Button text label, and preserve Tabs panel intrinsic height inside auto-sized stacks. DurationField now scales its wrapping basis with text size to prevent clipped numeric values at 200%. Existing selection and panel ownership APIs are unchanged. Role-based Storybook documentation now matches the registered menu paths.
- 5e394b6: Keep the selected horizontal scrollable Tab visible after selection, direction and
  viewport changes. Use measured tab bounds for standard and gooey appearances;
  fixes clipped selected labels in large-text RTL layouts without changing panel
  or selection semantics. Fitted and non-scrollable lists retain their layout.
- 5e394b6: Keep Checkbox checked/mixed marks and selected Chip artwork at their token size
  inside fixed indicator slots. Visible labels and descriptions still scale with
  text preferences, and selection semantics and callbacks are unchanged. Fixes
  clipped checkmarks observed in the Native Task List 200% text-size story.
- 5e394b6: Preserve the ToastRegion store during Strict Effects and Fast Refresh replay. Cancel pending disposal when the same region immediately resumes, seed defaults once, and interrupt remaining notifications on a real unmount. This fixes the development red screen without replaying existing notifications.
- 5e394b6: Share menu typeahead, table sorting/header semantics, Native field presentation and canonical
  carousel navigation/naming across optional motion hosts. Keep existing public APIs and optional
  peer boundaries. Reuse anchored-overlay validation and ThinkingOrb backdrop geometry; add a
  checked public component-to-catalog map and document the Table/DataTable selection boundary.
- 5e394b6: Declare explicit React Native resolution conditions for the visual integration subpaths. Keep package-boundary fixtures aligned with the reviewed optional APIs and peers. Include peer-free optional families in the production Metro fixture; SVG/Blobatar adapters retain the existing full-showcase verification boundary.

  Use a distinct dark surface for borderless Liquid Toast so the card remains visible against the canvas without restoring the removed rim.

  Keep the decorative toast close glyph independent of body text scaling so it fits its fixed accessible button at 200% text.

## 1.10.0

### Minor Changes

- 7b7e6c4: Toast visual refresh: tone is shown by a tinted circular icon badge with stroke SVG glyphs (neutral = bell) instead of an edge strip plus text glyph; the action becomes an end-aligned tinted pill; cards use the lg radius and secondary description colour. `toastRecipe` gains `tones.*.badge`, `icon.badgeDiameter`/`badgeRadius` and `action.background`/`radius`/`align`; `toneMark.width` is 0 (retired, slot kept). Native renders the badge around the host's `renderToneIcon`.

## 1.9.0

### Minor Changes

- 3ce99ac: Liquid Toast is stable. Fix the opaque, canvas-clipped card shadow, fade the in-app capsule once the card settles, and keep the droplet anchor-colored until the card widens (`liquidToastRecipe.delay.tint` 110 → 420 ms). Hosts with a Dynamic Island should pass a measured `island` anchor frame.
- 3ce99ac: Fix the 2026-09-30 installed iOS/Android audit findings. `HjmNativeProvider` accepts `safeAreaInsets`, and Sheet, DatePicker (new `safeAreaInsets` pass-through), Select, Combobox and GestureSheet default to them. Agreement's check glyph uses `onPrimary` and keeps its label as the name; mixed checkboxes (Agreement, TransferList, Checkbox) no longer keep a stale "mixed" on Android. UploadItem exposes Cancel/Retry as separate elements, NumberField announces the number, the iOS Switch track centres on its label, Combobox no longer reopens the keyboard after a choice, TagsInput keeps the keyboard after Return, and Slider ignores vertical scrolls that start on the track. Optional adapters: Sortable/SwipeActions rows mirror in RTL, CarouselMotion pages a slow release past half a slide, GestureSheet gains localized accessibility, a framed input, top/bottom insets and `dismissTopGestureSheet()` for hosts inside an RN Modal, and ImageViewer controls use the page gutter.
- 3ce99ac: Add opt-in stable sortable collections, row actions, content transitions, motion carousels and bounded celebrations (Web and Native, verified in Chromium, the iOS 27 simulator and the Android 16 emulator), plus an experimental Native shared-screen transition adapter. Celebration particles use the primary plus theme status accents. Keep runtime peers outside base entries and provide accessible action alternatives. Consumers of Screen Transitions 4.0.0 must apply the shipped conditional-export and native-availability patch; see docs/interaction-adapters.md for exact host compatibility and evidence limits.

## 1.8.0

### Minor Changes

- d589299: Promote completed Web and React Native component contracts/renderers to stable, including the first-invalid-field Native Form focus path. ThinkingOrb becomes stable on Web and Native after required renderer evidence and installed iOS/Android Skia smoke.
- d589299: Add stable Masonry, fixed-row VirtualList, and QRCode entries for Web and Native, with shared geometry and UTF-8 QR contracts. QRCode peers remain optional and its matrices are decode-tested. Add a Native Cascader composition and remove the excluded Chart, AppProvider, BorderBeam, and Utility candidates from the catalog. Ship documented host patches for the optional native menu on RN 0.86.
- d589299: Add the opt-in liquid Toast presentation with capsule and explicit island anchors. Native consumers
  import `createLiquidToastPresentation` from `@hjmds/react-native/toast-liquid` and provide it to a top,
  single-slot ToastRegion. The effect requires optional Skia, Reanimated and Worklets peers; ordinary
  imports remain independent of these modules. Shared descriptors retain standard rendering on Web.

  Preserve FIFO, action and dismissal ownership in the existing store, account for elapsed time before
  Native updates/pauses, and pause while entering or occluded by a host modal. Screen readers, reduced
  motion and constrained viewports use the standard surface. This remains beta; device geometry and
  performance verification are separate from unit and bundle checks.

- d589299: Add opt-in animated Statistic and morphing action Menu for web, and experimental image viewer,
  keyboard motion, gesture Sheet and OS context-menu adapters for native. Preserve root dependency
  isolation and document peer installation, behavior boundaries and pending device verification.
- d589299: Separate component stability from product adoption counts and product release QA. Promote Divider, Section, ListRow, Statistic, DescriptionList, EmptyState, Result, Heading, Top, BottomCTA, AspectRatio, Grid, Steps, TopBar, AuthScreenLayout, Radio, Avatar, Asset, CounterBadge, Image, VisuallyHidden, List, Timeline, BottomInfo, Link, AuthProviderButton, PasswordField, CheckboxGroup, RadioGroup, Chip, SegmentedControl, SearchField, NumberField, Toast, FloatingActionButton, Checkbox, Switch, ToggleGroup, Slider, OtpField, TagsInput, Select, Combobox, Layout, DatePicker, DateRangePicker, Accordion, Agreement, FilePicker, Tabs, BottomNavigation, LoadMore, Breadcrumb, Pagination, Menubar, Form Web, Web-only Splitter, and Mentions on their supported surfaces. Mentions proves caret-based query/insertion, named candidate actions, long labels, and Web keyboard interaction on both supported renderers; Native query callbacks run after commit. Native Form remains beta until its renderer supports first-invalid-field accessibility focus. TextFormat remains Web-only. Do not require visible long-copy layout for media, initials, numeric-count, page numerals, intentionally hidden text primitives, or behavior containers without a prose slot such as Form and DateRangePicker; keep their default and accessibility proofs. Keep component environment checks and require keyboard or host-action evidence only on surfaces whose behavior contract declares that interaction; Layout therefore requires Web skip-link keyboard proof and has no Native keyboard proof. DatePicker has browser keyboard selection/focus-return and Native selection host-action proof. DateRangePicker has browser range keyboard behavior and Native named-date host-action proof. Accordion, Agreement, and FilePicker now have per-surface interaction proof; FilePicker's Native OS picker remains a product adapter responsibility and is not claimed as device-tested. Tabs verifies roving focus, disabled skips, reduced-motion visibility, and Native activate; BottomNavigation verifies route intent while selection remains navigator-owned; LoadMore verifies viewport/manual requests, retry, deduplication, and long status labels. Menubar has actual Web keyboard navigation and long-label evidence. Breadcrumb has real Web route-link keyboard proof. Pagination has real Web page movement and boundary-focus keyboard proof; its four-digit layout stays covered by the 320px/200%/RTL browser test. Splitter remains Web-only and its drag grid, focusable keyboard actions, and RTL behavior are covered by its browser tests. Remove automatic parity evidence. Consumer policy 1.4.0 permits beta adoption with a shared adoption record instead of a separate ADR per component. Existing versioned app profiles retain their requirements until explicitly updated.
- d589299: Add an optional ThinkingOrb AI operation indicator with shared MIT-derived geometry,
  HJM semantic ink, localized labels and pausable motion. Web and optional Skia Native renderers are stable after their required matrices
  and installed iOS/Android Skia smoke. Native hosts must link the documented optional peers.

### Patch Changes

- d589299: Keep Calendar weekday, filler, and date columns equally sized so partial first and last weeks align with the weekday header.
- d589299: Move Select and Combobox sheet dismissal from a competing full-width footer action into a named header close control, retaining the 44-point touch target and selection-preserving dismissal behavior.
- 6c9b155: Use theme canvas tokens for neutral component backgrounds and white light-theme input interiors, keeping blue focus/selection outlines and typed primary CTA fills such as Create draft. Secondary buttons use their typed recipe with white fill and a neutral control border. Fix native OTP interaction/rendering, repeated UploadItem progress text, GestureSheet first presentation, Web DateRangePicker pointer hit areas and CounterBadge shrinkage discovered during full showcase device/browser auditing.

  Align renderer contracts peers with the authored 1.8 train before version generation, following docs/RELEASE_GOVERNANCE.md; keeping the previous train would incorrectly turn a minor peer update into a major release.

## 1.7.0

### Minor Changes

- bfdf1b7: Web `EmptyState`·`Notice`의 `title`이 실제로 ReactNode를 받고, Native `Dialog`·`Sheet`가 element 제목을 받습니다.

  Web: `EmptyStateProps`·`NoticeProps`가 `HTMLAttributes`를 그대로 교차해서 HTML `title?: string` 속성이
  슬롯 타입과 겹쳤고, `string & ReactNode`가 `string`으로 접혀 제목 element를 넘기려면 `as unknown as` 캐스트가
  필요했습니다(2026-09-27 포트폴리오 감사, 번뚝 EmptyState). `Result`·`Card`·`Section`처럼 `Omit<…, "title">`로
  바꿨습니다. 같은 감사에서 `ClipboardButton.onCopy`가 DOM `onCopy` 이벤트 핸들러와 교차되어 값 콜백을 넘길 수 없던
  결함도 같은 방식으로 고쳤습니다. 기존 문자열 제목은 그대로 컴파일됩니다.

  Native: `DialogProps`·`SheetProps`의 `title`이 `string | ReactElement`가 됩니다. element 제목은 접근성 이름을
  renderer가 평탄화할 수 없으므로 `accessibilityTitle: string`을 타입으로 함께 요구합니다
  (`OverlayTitleProps` union). 문자열 제목은 예전처럼 그 자체가 접근성 이름이고 `accessibilityTitle`은 선택입니다.
  헤더 정렬·닫기 컨트롤·dismiss 계약은 바뀌지 않습니다.

  소비자 migration: Web에서 제목 element를 위해 넣었던 캐스트를 지웁니다. Native에서 제목을 꾸미려고
  `as unknown as string`으로 넘기던 곳은 `title={<Text …/>} accessibilityTitle="…"`로 바꿉니다.
  `Partial<SheetProps>`로 props를 합치는 래퍼는 `Partial<Omit<SheetProps, "title">>`처럼 제목 쌍을 분리합니다.
  Native 필드의 `description`은 `accessibilityHint`로도 쓰여 여전히 문자열입니다.

## 1.6.0

### Minor Changes

- 59b983f: AlertDialog 버튼이 세로로 쌓일 때 확인을 위, 취소를 아래에 둡니다.

  폰 너비(`alertDialogRecipe.actions.stackBelow` 미만)나 큰 글자에서 버튼이 세로로 쌓이면 1.5.0까지는 소스
  순서대로 취소가 위에 그려졌습니다. 플랫폼 경고창 관례와 반대라 소비 제품이 거꾸로라고 보고했습니다
  (2026-09-27). 이제 `alertDialogRecipe.actions`에 `stackedOrder: "confirm-first"`와 `stackedGap`(`spacing.xs`)이
  있고, 쌓인 상태에서는 확인이 먼저·간격은 좁게 그려집니다. 가로 배치는 그대로 [취소][확인]입니다.

  - React Native: 쌓이면 확인 버튼을 먼저 렌더해 화면·스크린리더·포커스 순서가 같습니다. 취소 버튼 바탕은
    `surfaceAlt` 대신 `bg`입니다 — 브랜드가 `surfaceAlt`를 칠하면 취소가 색 판처럼 보여 확인과 경쟁했습니다.
  - Web: 600px 미만에서 `column-reverse`로 쌓습니다. DOM은 [취소][확인]을 유지해 첫 포커스(취소)와 가로 배치가
    그대로이고, 쌓인 상태에서 Tab은 화면상 위로 이동합니다.

  소비자 migration은 없습니다. 제품이 취소 순서·간격을 직접 덮어 둔 스타일이 있다면 지워도 됩니다.

- a9a25a5: iOS에서 Switch가 행 세로 중앙에 오고 카드 밖으로 넘치지 않게 합니다.

  1.5.0까지 `NativeSwitch`에 recipe 크기(`switchRecipe.sizes[size]`, 기본 52×32)를 강제했습니다. iOS UISwitch는
  작은 박스를 무시하는 고유 크기(iOS 26에서 트랙 폭 약 66pt)를 가져서, 박스보다 큰 컨트롤이 박스의 위·시작 모서리
  기준으로 그려졌습니다. 그래서 라벨+설명 두 줄 행에서 토글이 위쪽에 붙고 끝 쪽 카드 테두리 밖으로 넘쳤습니다
  (2026-09-27 iPhone 17 Pro 시뮬, 소비 제품 보고). 이제 iOS에서는 크기를 주지 않아 실제 크기로 배치되고, 행의
  `alignItems: center`가 실제 트랙을 기준으로 맞춥니다. Android는 기존대로 recipe 크기를 씁니다.

  소비자 migration: 이 결함을 피하려고 Switch 주변에 넣은 폭 고정·`translateY`·여백 우회는 지워도 됩니다.

## 1.5.0

### Minor Changes

- 3d3a2f0: 브랜드가 들어오는 경로를 `brandPalette` 하나로 정하고, 제품 팔레트의 대비를 검사하는 도구와 opt-in 레이어 stylesheet를 추가합니다.

  - `@hjmds/design-contracts/palette-contrast`를 추가합니다. `checkBrandPaletteContrast(brandPalette)`는 Provider와 같은 방식으로
    theme별 병합 결과를, `checkPaletteContrast(palette)`는 완성된 팔레트를 검사해 WCAG 기준 미달 쌍을 돌려줍니다.
    본문 글자(`text`·`textBody`·`textMuted`·`textSub`·`contentBrand`·`danger` on `bg`·`surface`)와 채운 버튼 라벨은 4.5:1,
    `primary`·`borderControl` 윤곽과 `textWeak`(비활성·장식 등급, canvas 위 `border.strong`)는 3:1입니다.
  - 이 검사로 기본 라이트 `textSub`가 `surface` 위 4.19:1로 AA 미달임을 찾아 `#6b7684` → `#65707d`로 고칩니다.
    `Text tone="subtle"` 등 `textSub`를 쓰는 글자가 약간 진해집니다. `borderControl`은 그대로입니다.
  - 브랜드 규칙의 단일 원본 `docs/brand-boundary.md`를 둡니다. 지원 경로는 `brandPalette` 부분 병합뿐이고 모든 브랜드 팔레트는
    대비 검사를 통과해야 합니다. `.hjm-*` 선택자·`--hjm-*` 변수 재정의는 지원하는 테마 경로가 아니며, 이전 문서들의 상충하던
    문구(특이도를 맞춘 재정의 허용, partial override 배제)를 정정합니다.
  - `@hjmds/react/styles.layered.css`를 추가합니다. `styles.css`와 같은 규칙을 `@layer hjm { }`으로 감싼 파일이며 빌드가
    한 원본에서 생성합니다. 이 파일을 쓰면 레이어 밖의 제품 CSS(전역 요소 리셋 포함)가 특이도와 무관하게 HJM을 이기므로
    전환 전에 전역 선택자를 점검해야 합니다. 기본 `styles.css`는 호환성을 위해 레이어 밖에 그대로 둡니다.

- 3d3a2f0: 같은 의도가 Web과 Native에서 다른 이름·모양이던 API를 맞춥니다. 모두 추가 변경이며 기존 이름은 1.x 동안 유지합니다.

  - `HjmProvider`·`HjmNativeProvider`에 `brandPalette` prop을 추가합니다. 이전에는 브랜드를 넣으려면 전체 `value`를
    직접 만들어야 했고, 그러면 Provider가 OS theme·글자 크기·모션 설정 관찰을 멈췄습니다. 중첩 Provider는
    가장 가까운 상위의 브랜드를 물려받습니다. 브랜드 경계 규칙은 `docs/brand-boundary.md`입니다.
  - Web `TextField`에 `onValueChange(value)`를 추가합니다. Native `TextField`·Web `TextArea`와 같은 이름·모양이며 DOM `onChange`도 계속 호출됩니다.
  - Native field류에 `description`을 추가합니다(Web과 같은 이름). `supportText`는 deprecated alias로 남습니다.
  - Native `useToastRegion()`에 `publish`를 추가합니다(Web `useToast().publish`와 contract store와 같은 이름). `show`는 deprecated alias로 남습니다.
  - Web `Sheet`에 recipe의 `size`(auto·medium·large·full)를 추가합니다. Native에는 이미 있었습니다. 사용자가 높이를 바꾸는 `detents`가 있으면 `activeDetent`가 우선합니다.

- 3d3a2f0: 렌더러 시나리오 증거를 실제 검사로 바꾸고, 그 검사로 드러난 결함을 고친 뒤 13개 컴포넌트를 stable로 올립니다.

  **증거.** 1.4까지 dark·RTL·큰 글자·모션 줄이기·긴 문구·접근성 시나리오는 모든 컴포넌트가 템플릿으로 일괄
  주장했습니다. 그런데 증명한 것은 SSR 결과에 Provider 속성이 붙었다는 것(Web)과 렌더가 죽지 않았다는 것
  (Native)뿐이었습니다. 긴 문구는 컴포넌트가 아니라 감싸는 요소에 들어가 있었습니다.

  - Web `test/scenario-matrix.browser.test.tsx`: 실제 Chromium에서 계산 스타일을 봅니다.
    - dark: 라이트 전용 팔레트 색이 남으면 실패합니다.
    - 2배 글자: 글자가 1.5배 이상 커지고 가로로 넘치지 않아야 합니다.
    - RTL: 방향을 상속하고 물리적 정렬을 쓰지 않아야 합니다.
    - 모션 줄이기: 투명도 외의 움직임이 없어야 합니다.
    - 접근 이름: 모든 조작 요소에 이름이 있어야 합니다.
    - 긴 문구: 컴포넌트 안에서 줄바꿈되어야 합니다.
  - Native `test/scenario-matrix.test.tsx`: test renderer의 style·props로 같은 축을 봅니다.
    - RTL: LTR 결과의 좌우 반전이어야 합니다.
    - 모션 줄이기: 마운트 때 시작된 `Animated.timing`의 길이를 봅니다.
    - 긴 문구: 레이아웃을 잴 수 없으므로 한 줄로 잘리지 않는지만 증명합니다.
  - 기본 시나리오만 기존 default-render proof에 남깁니다. 두 proof는 공용 fixture 모듈을 씁니다.
  - Web의 "모든 시나리오 증거 완비"는 과대 표시였던 33개에서 실제 16개로 줄었고, 보강 뒤 24개입니다.

  **검사가 찾은 결함과 수정.**

  - Heading·Top 제목이 text scale을 무시하던 문제(Web).
  - FilePicker의 숨은 file input이 이름 없는 두 번째 tab stop이던 문제(Web). 이제 라벨로 이름을 받고 tab 순서에서 빠집니다.
  - Surface·Section·Link에서 끊김 없는 긴 단어(URL·이메일·식별자)가 넘치던 문제(Web). `overflow-wrap: anywhere`를 추가했습니다.

  **승격.** `Text`, `Icon`, `Stack`, `Container`, `DesignSystemProvider`, `IconButton`, `Badge`, `Card`, `Tag`,
  `Notice`, `Progress`, `Spinner`, `Skeleton`을 stable로 올립니다. 두 renderer에서 요구 시나리오가 모두 통과하고
  세 제품 이상이 쓰는 컴포넌트입니다.

  - 필수 foundation bridge의 다섯 항목이 모두 stable이 됐으므로 중앙 app profile의 다음 개정에서 목록을 비웁니다(consumer-policy 1.3.0).
  - 보이는 글자 슬롯이 없는 Icon·IconButton·Skeleton·Spinner·Divider는 long-copy 요구에서 뺐습니다.

  **기타.**

  - 카탈로그 확장 동결(`docs/catalog-freeze.json`): keyboard·platform-parity 증거가 필요한 핵심 beta가 승격될 때까지 새 항목을 추가하지 않습니다.
  - 핵심 컴포넌트의 시각 기준 이미지 검사(`test/core.visual.test.tsx`, `.github/workflows/visual.yml`)를 추가합니다. 기준 이미지는 CI 이미지(ubuntu-latest)에서만 만들고 비교합니다.

- 3d3a2f0: Web Dialog·Sheet·Toast·Button·Field의 표현 값을 recipe에서 만든 CSS 변수로 읽습니다. **Web 화면이 바뀝니다.**

  손으로 쓴 `styles.css`가 recipe 값을 베껴 적으면서 Native와 어긋나 있었습니다. 이번 minor에서 Web을 recipe(=Native)에 맞춥니다.

  - Dialog·Sheet 배경: `surface`(밝은 테마 `#f2f4f6`) → recipe `canvas`(`#ffffff`). 그림자: `0 16px 48px 28%` → `shadow.floating`.
    Sheet 모서리: `lg` → recipe `xl`. 아래 Sheet 최대 크기: `min(88dvh, 48rem)`·폭 48rem → recipe `maxHeightRatio 0.9`(90dvh)·`web.maxWidth 640px`.
    핸들 색: `border-control` → recipe `content.secondary`. detent 높이는 `sheetRecipe.sizes`에서 옵니다.
  - Toast 테두리: `border` → recipe `border.strong`. 그림자: `0 8px 24px 18%` → `shadow.floating`. 닫힘 전환: 160ms `ease` → `motionPreset.exit`(120ms, exit 곡선, 모션 줄이기 시 0ms).
  - Button 누름: `scale(0.98)` → Native와 같은 `opacity.pressed`(0.86). 비활성 불투명도와 Field 테두리·포커스 링·비활성 값은 이미 같았고, 이제 recipe 변수를 읽습니다.
  - 새 CSS 변수: `--hjm-shadow-*`, `--hjm-dialog-*`, `--hjm-sheet-*`, `--hjm-toast-*`, `--hjm-button-*-opacity`, `--hjm-field-*`.
    그림자 토큰은 react-native-web과 같은 방식으로 변환합니다(radius를 blur로 그대로 씀).

  z-index는 바꾸지 않았습니다. Web의 쌓임 순서(toast > tooltip > modal > menu > select)는 layer 토큰과 같습니다.
  숫자는 제품 페이지의 z-index와 함께 쓰이므로 이번 변경에서 옮기지 않습니다.

  `test/recipe-alignment.browser.test.tsx`가 밝은·어두운 테마에서 실제 계산 스타일을 recipe 값과 비교합니다.
  제품 CSS로 Sheet·Dialog 내부를 덮어쓴 앱(다에리 Web 등)은 새 값과 겹치지 않는지 확인이 필요합니다.

### Patch Changes

- 3d3a2f0: Web에서 키보드 포커스 표시가 그려지지 않던 결함을 고칩니다.

  1.4.0까지 `styles.css`는 `--hjm-color-focus`·`--hjm-focus-width`·`--hjm-focus-offset`을 30곳에서 대체값 없이
  읽었지만 어떤 코드도 이 변수를 설정하지 않았습니다. 정의되지 않은 변수를 참조한 선언은 계산 시점에 무효가
  되므로 Chip·Sheet·Popover·Calendar·DatePicker·DataTable·Tree·CommandPalette·TagsInput 등 21개 family의
  포커스 외곽선이 없었습니다. 이제 Provider가 공용 `focusIndicatorContract`에서 세 변수를 내보내고, 기본 포커스
  규칙도 같은 변수를 씁니다. 같은 원인으로 색이 비던 BottomNavigation 누름 배경(recipe `pressedBackground`),
  Statistic 성공·경고 추세, Steps 완료, UploadItem 성공 색과 `--hjm-stroke-*`도 정의된 값으로 연결합니다.

  `test/css-variables.ssr.test.tsx`가 대체값 없는 모든 `var(--hjm-*)` 참조가 renderer가 실제로 설정하는 이름인지
  검사하고, `test/focus-ring.browser.test.tsx`가 실제 브라우저에서 외곽선이 그려지는지 확인합니다.

## 1.4.0

### Minor Changes

- eb0e851: 제품 감사에서 드러난 설정·로그인·입력 Sheet의 반복 구현을 공용 API로 보완합니다.

  - Switch의 row presentation과 Web description 연결을 추가합니다. 전체 행은 한 개의 접근 가능한
    switch이며, 큰 글자에서는 설명과 track이 세로로 재배치됩니다. 기존 플랫폼별 기본 배치는 유지합니다.
  - Native Sheet에 선택적 keyboardAvoidance/scrollable을 추가하고, Web/Native 제목·닫기 버튼을
    중앙 정렬합니다. top safe area는 가용 viewport를 제한하며 키보드/Android resize 여백을 중복 적용하지 않습니다.
  - Native AuthScreenLayout에 layoutStyle/testID와 입력 폼 스크롤 처리를 추가합니다.
  - Web AuthScreenLayout은 기존 main landmark 안에서 as="section"으로 사용할 수 있습니다.
  - 지나간 1.0 legacy style 제거 기한을 정정합니다. 1.x 호환 API는 유지하고 소비 이관 검증 후 다음 major에서 제거합니다.

  기존 Sheet 어댑터의 제목 cast·키보드 listener·maxHeight 보정은 새 옵션을 채택한 뒤 제거합니다.
  세부 이관과 검증 범위는 docs/product-adoption-1.4.md와 docs/sheet.md를 따릅니다.

## 1.3.5

### Patch Changes

- 758cdc0: 제공자 버튼의 Kakao 글자색과 Naver 배경색을 현행 브랜드 자산에 맞춘다.

  Naver는 로그인 BI가 지정 컬러를 `#03C75A`에서 `#03A94D`(RGB 3/169/77)로 바꿨고, Kakao
  글자색은 흔히 인용되는 `rgba(0,0,0,0.85)`가 아니라 `#191919`다. 두 값 모두 각 제공자가
  배포하는 공식 버튼 이미지의 픽셀로 확인했다(2026-09-19).

## 1.3.4

## 1.3.3

### Patch Changes

- db11e92: AuthScreenLayout의 Showcase 등록을 마칩니다.

  Web Storybook 패턴 스토리(`Patterns/Agreement` → `SignInScreen`)와 Native gallery 미리보기,
  두 레지스트리 항목, Web renderer definition을 더했습니다. 1.3.2는 이 등록이 빠져 있어
  릴리스 검증의 showcase 게이트에서 막혔습니다.

  공개 API는 바뀌지 않습니다.

## 1.3.2

### Patch Changes

- 8b053b6: AuthScreenLayout의 렌더러 배선을 마칩니다.

  두 렌더러의 granular export(`./auth-screen`), evidence claim과 실행 가능한 default 사례,
  Metro fixture, package boundary 목록, 그리고 새 진입점의 명시적 그래프 예산을 더했습니다.
  1.3.1은 계약·렌더러 소스만 담고 이 배선이 빠져 있어 릴리스 검증에서 막혔습니다.

  공개 API는 1.3.1과 같습니다 — 빠져 있던 진입점이 실제로 열립니다.

## 1.3.1

## 1.3.0

### Minor Changes

- 1d0c923: AuthScreenLayout — 로그인 화면의 두 영역 골격을 추가합니다.

  계정이 있는 제품들이 같은 로그인 화면을 각자 조립하면서 같은 실수를 반복했습니다. 로고·제목·
  설명·동의 고지·정책 링크를 위에서부터 쌓아 제공자 버튼이 화면 밖으로 밀렸고(2026-09-19 실측),
  간격·최대 폭·마크 크기가 제품마다 달랐으며, 정책 링크가 44pt 터치 기준에 못 미쳤습니다.

  `AuthScreenLayout`은 **배치만** 소유합니다. 위 영역(hero + main)이 남는 세로 공간을 차지하고
  그 안에서 가운데 정렬하며, 아래 영역(footer)은 바닥에 붙습니다. 내용이 화면보다 길면 스크롤로
  전환하고 아래 영역을 겹치지 않습니다. 제공자 버튼 높이는 기존 `authProviderButtonRecipe`가
  그대로 소유합니다.

  문구·마크 자산·제공자 목록·정책 링크 목적지·인증 흐름은 계약에 없습니다. 제품이 슬롯으로
  넘깁니다 — 제품마다 `main`에 넣는 것이 다르기 때문입니다(제공자 버튼만, 또는 가입 재개·심사자
  입력 같은 제품 덩어리).

  마이그레이션: 기존 코드는 영향받지 않습니다. 새 컴포넌트를 쓰려면
  `import { AuthScreenLayout } from "@hjmds/react"` 또는 `"@hjmds/react-native"`.

### Patch Changes

- Updated dependencies [1d0c923]
- Updated dependencies [ca7c84d]
  - @hjmds/design-contracts@1.3.0

## 1.2.0

### Minor Changes

- cdc9ee0: Close the coverage audit's P1 and P2 findings and fill the four Native gaps.

  Add Collapsible on both renderers: a lone disclosure differs from Accordion by
  relationship, not count, so it carries no group keyboard model, no dividers and
  no one-open-at-a-time policy. Closed content is unmounted rather than hidden, so
  the accessibility tree agrees with the collapsed state.

  Add ContextMenu and Menubar on Web. ContextMenu reuses Menu's item vocabulary and
  changes only the anchor: opening by keyboard (Shift+F10 or the Menu key) is part
  of the contract, and it anchors to the focused element's box rather than the
  viewport origin. Menubar is one keyboard unit — left/right move between open
  menus, exactly one menu is open, and the bar is a single tab stop.

  Add a hover axis to Popover. Hover is added to the click path, never a
  replacement, because touch and keyboards have none; both edges are delayed so a
  pass-through does not flash and the gap to the panel stays crossable.

  Add Asset on both renderers: one frame for icon, image, Lottie and video, with
  the media itself arriving as a slot so neither package depends on a player. A
  meaningful asset without a name is rejected, as is a decorative one that carries
  one. Reduced motion freezes the frame instead of removing the asset.

  Add the dataviz token contract — series palette, chrome tokens and a redundant
  encoding rule — without a chart renderer. Drawing stays with the product's chart
  library; the portfolio's actual defect was inconsistent color.

  Add a global density axis to the provider. Lists, menus and tables take it as
  their default while an explicit component prop still wins; each component keeps
  its own density vocabulary and a single mapping function translates between them.

  Define the button label wrap policy in the recipe: wrap up to two lines instead
  of truncating, and lift the cap under large text so a user's own text size is
  never clipped. Web and Native now resolve the same answer.

  Add Native renderers for TagsInput, DateRangePicker, Mentions and TransferList.
  Each reuses the existing contract judgment and records where the surface really
  differs: return is the only commit key on a phone, there is no hover preview for
  a range, the caret is only available through onSelectionChange, and two panels
  do not fit side by side.

- cdc9ee0: Extend TopBar and BottomCTA to React DOM using the existing Native recipes and
  Toss-inspired screen composition. Add matching top-bar and bottom-cta entry paths
  to both renderers, preserving the existing Native family exports. Web chrome
  supports safe areas, semantic headings/actions, large text, and in-flow sticky CTA.

  Add a finite keyed Carousel on Web and Native with controlled/uncontrolled
  selection, inactive-content isolation, localized controls, opt-in autoplay guards,
  Web keyboard navigation and Native swipe/adjustable accessibility actions.
  Preserve focusable aria-disabled Button/IconButton behavior. Add a hidden-label
  Switch composition on both surfaces and keep indented Web list dividers from
  shifting the row content.

  Add FloatingActionButton on both renderers with a persistent button, scroll
  direction hooks, additive safe-area placement and measured content-clearance
  callbacks. Include a working notes-list and create-dialog composition.

  This is part of the React/React Native completion work recorded in
  design-contracts/docs/react-native-completion.md. Publish the minor train after
  the complete implementation and verification, then update compatible apps.

  Add inline Calendar for React and React Native. DatePicker reuses the same grid, including disabled-date semantics, large-text target sizing, and product-owned month navigation.

  Add working React/Native time selection and rating compositions using the existing Select, Slider, and Statistic public APIs, with explicit confirmation and reset flows.

  Expose granular React Breadcrumb and Pagination entries, preserving navigation/root compatibility. Keep boundary pagination controls focusable with guarded activation and wrap long RTL trails. Add React Anchor with document/custom-container scroll tracking, section focus, reduced-motion behavior, fragment history, and observer cleanup. Include working record-browser and reading-guide compositions.

  Add React Popover with a named non-modal dialog, contextual form focus, guarded dismissal, owned nested portals, viewport collision fallback, and inert exit surfaces. Preserve outside pointer/Tab destinations and let child popovers handle Escape before a containing Dialog. Include working filters and reversible confirmation/undo compositions.

  Add React SidePanel for modal and non-modal docked panels, sharing the existing
  modal stack, scroll lock, and focus return with Dialog and Sheet. Non-modal panels
  leave the page interactive, keep their own Escape handling, and cannot declare
  outside dismissal. Logical start/end edges mirror in RTL and dismissal reports one
  concrete reason with a single completion callback.

  Add React Splitter for two-pane resizing. Drag and keyboard produce the same
  snapped value through the existing numeric range judgment, logical start/end
  direction mirrors in RTL for both, off-axis arrow keys stay with the pane
  content, and a boundary step reports no settlement.

  Add React Tour for anchored step walkthroughs. Products resolve each opaque
  anchor key themselves; focus moves to the step card on every step, the page
  behind stays inert, an outside pointer never dismisses, the last step closes as
  complete, and an unmounted open tour settles once as interrupted.

  Add React Tree for hierarchical Web navigation. Every decision — arrow handling,
  visible-node movement, typeahead, expansion reconciliation — comes from the
  existing contract helpers. Nodes keep one tab stop each, announce depth and
  sibling position, and can carry tri-state check marks derived from the
  tree-select module. TreeSelect and Cascader ship as working compositions of
  Popover, Tree, and those helpers rather than new components.

  Add React TransferList and Mentions. TransferList moves rows entirely by
  keyboard, places focus on the row that slid into the removed position, leaves
  moved rows unselected at the destination, and excludes disabled rows from
  select-all. Mentions layers the existing Combobox list vocabulary on a TextArea,
  re-reading the caret on movement as well as edits, and commits through the
  contract's insertion range.

  Add React CommandPalette and DataTable. The palette is a modal takeover sharing
  the existing modal stack, always closing on activation and running any follow-up
  command after it is gone. DataTable adds interactive grid semantics — a sort
  button inside each sortable header, tri-state select-all that excludes disabled
  rows, and shared async state — while the existing Table stays the display-only
  option.

  Keep field support text visible and described when an error appears, and merge
  it with the consumer's own aria-describedby instead of replacing it. Add
  Dialog's onDismissComplete so a product can open the next overlay when the
  portal and focus restoration are actually finished, instead of guessing with a
  timer; it fires exactly once, including on unmount and under StrictMode.

  Add Agreement for consent lists on both renderers: all-agree is derived from the
  items, only required rows decide whether the product may submit, a required row
  can never be disabled, and each item's full text opens from its own tab stop
  that never toggles consent.

  Add Top, the screen's first heading block, on both renderers. It is body content
  that scrolls with the page — distinct from the fixed TopBar — and emits a real
  heading element at the declared level.

  Add AuthProviderButton for Google, Kakao, Naver and Apple sign-in. Colors come
  from each provider's published guideline table and the theme only picks between
  the provider's own light and dark variants; products supply the logo asset and
  the localized label.

  Add Heading, which exposes the existing 40/32/24/20/18 heading scale as real
  heading elements with the visual size and the document level as separate axes.
  No new type sizes are introduced.

  Add a circular Progress shape that draws the same value, keeps the same
  element and the same announcement, and reuses the existing size tokens.

  Add a loading ListRow that reserves the real row's line boxes, so a list no
  longer jumps when content replaces a product-owned skeleton.

  Add ToggleGroup for turning several options on at once, with single choice
  staying with SegmentedControl, and a Web TagsInput for values that are not in
  any list — Enter commits, the first Backspace only arms the last tag, and the
  policy reports why a value was rejected instead of swallowing it.

  Add SkipNav, the WCAG bypass link that stays hidden until focus and then moves
  focus into the target rather than only scrolling to it.

  Add BottomInfo for the standing conditions under a primary action — no alarm
  tone, no status role, a sentence when there is one line and a list when there
  are several — on both renderers.

  Add Sidebar, a grouped desktop navigation whose collapsed state hides labels
  while keeping every item, its badge and its accessible name. BottomNavigation
  keeps the three-to-five destination mobile case.

  Add Sheet detents so a user can step an open sheet between sizes, with the
  handle as an accessible control rather than a drag-only affordance; gesture
  physics stay with the product and report through the same callback.

  Add DateRangePicker on Web, reusing the Calendar grid. The value shape differs
  from single selection, so Calendar gains no mode axis; picking an earlier
  second date swaps the ends instead of rejecting the click, and the hovered
  preview runs through the same cell-state function.

  Add useDialog and useSheet over an OverlayStackProvider. The provider owns the
  open state and the mount point, and the returned handle resolves once the
  overlay is actually gone — replacing the 0ms timers products used to guess with.

  Add locale-required number, currency, percent and byte formatters, and a React
  Native keyboard/haptics contract: the platform-correct avoidance behavior, a
  safe-area inset counted once, and haptic intents named by meaning that stay
  silent for changes the user did not start.

  Add TextFormat for keyboard keys, inline code and quotes. Each kind emits its
  own HTML element rather than a styled span, which is why it is not a Text size.

  Add ClipboardButton, which announces the copied state instead of only painting
  it, reports a denied clipboard rather than claiming success, and drops the
  copied state when the value changes.

  Add a dot variant to CounterBadge for "something is new" without inventing a
  number — it requires an accessible name, since the dot carries the meaning —
  and AvatarGroup, whose overlap comes from the recipe ratio and which carries
  one group name instead of a row of unlabelled images.

### Patch Changes

- cdc9ee0: Keep automatic system themes consistent across Expo static-web hydration. Start
  from the same light server snapshot before applying the browser preference, so
  existing surfaces and newly mounted overlays use the same theme. Preserve native
  first-frame OS detection, explicit themes, supplied values, and parent inheritance.

## 1.1.1

### Patch Changes

- 3e33f29: AlertDialog gains `info` and `success` tones.

  Tone answers why the dialog interrupted, and `attention` / `danger` only covered
  "are you sure?" and "this destroys something". Products also stop the user to
  _explain_ an action before running it — an intro before a button that copies
  content into the account — or to report that one finished. Those were shipping
  with the attention mark, so a neutral explanation read as a warning (reported by
  a consumer on 2026-09-15).

  - Both new tones keep the brand confirm button; only the mark and its wash change.
    `danger` remains the one tone that also repaints the confirm action.
  - Alert mode now accepts every tone except `danger`. A danger dialog without a
    cancel would let a destructive act through on a single key press.
  - Renderer translation differs and stays documented in `docs/architecture.md`:
    Web paints the product-supplied mark in the tone color, while React Native has
    no mark slot, so on native `attention`, `info` and `success` look alike and
    only `danger` differs.

  No migration: existing `attention` / `danger` requests are unchanged. Released as a
  patch by owner decision on 2026-09-15 — the axis only widens a union that no
  consumer switches on exhaustively today.

## 1.1.0

## 1.0.2

### Patch Changes

- 3cc1f7d: Switch의 레시피와 렌더러가 어긋나 있던 나머지 두 축을 맞춘다.

  1.0.1이 꺼짐 hairline을 붙이면서 드러난 것들이다. `switchRecipe.colors`는 렌더러가
  자동으로 소비하지 않는다 — 웹은 `styles.css`가, native는 컴포넌트가 각각 손으로
  다시 적기 때문에 계약에만 있고 아무 데도 그려지지 않는 슬롯이 생긴다.

  **`trackOn`: 계약을 고친다(렌더러가 아니라).** 켜진 트랙은 채워진 brand 면이고,
  같은 형태인 체크된 체크박스는 `selectionControlRecipe.states.checkedBackground`
  = `action.brand.background`를 쓴다. 레시피만 `content.brand`(아이콘·라벨용 content
  역할)를 가리키고 있었고 두 렌더러는 이미 `primary`를 칠하고 있었다. 관례와 실제
  화면이 같은 곳을 가리키므로 **계약을 옮긴다 — 화면 변화는 없다.**

  **disabled: opacity 한 장 대신 hue를 바꾼다.** 레시피가 진작 그렇게 적어뒀고
  (`trackOffDisabled`·`trackOnDisabled` 등) 그 근거 주석은 "flat opacity가 on과 off를
  거의 같게 만들어 저장된 설정을 읽을 수 없게 했다"고 말한다. 두 렌더러 모두 정확히
  그 flat opacity를 쓰고 있었다. 이제 컨트롤은 색이 대비를 책임지고, fade는 **라벨에만**
  남아 행이 여전히 disabled로 읽힌다. 38%로 고른 on 트랙이 한 번 더 흐려지는 문제도
  사라진다.

  - 웹: 꺼짐 트랙 `border`, 켜짐 트랙 38% brand wash, 손잡이 `textWeak` hairline.
  - native: 플랫폼 `Switch`가 fill만 받아 `*Border` 슬롯은 웹 전용으로 남지만,
    fill은 이제 레시피에서 읽는다 — 값을 손으로 다시 적는 것이 `trackOn`이 어긋난
    원인이었다.
  - 웹 렌더러가 레시피의 `label` 슬롯을 `hjm-switch__label`로 실제로 내보낸다.
    이전에는 클래스 없는 `<span>`이라 슬롯을 겨냥할 수 없었다.
  - `action-contrast.browser.test.tsx`가 disabled에서 두 상태가 서로 다른 색이고
    컨트롤이 fade되지 않는 것을 고정한다.

## 1.0.1

## 1.0.0

## 0.10.0

### Minor Changes

- 041c76a: Skeleton: 펄스를 기본값으로 켜고, native renderer가 recipe를 실제로 소비하게 한다.

  `skeletonRecipe.defaults.animated`를 `false`에서 `true`로 바꾼다. 정지한 회색 블록은
  로딩이 아니라 깨진 화면으로 읽힌다는 보고가 BurnTok 웹 피드에서 나왔고, 그 자리는
  결국 소비 앱이 매번 `animated`를 켜서 쓰고 있었다. `reducedMotion: "static"`은 그대로라
  접근성 기본값은 이 전환으로 바뀌지 않는다.

  React Native `Skeleton`은 지금까지 recipe의 shape도 animation도 읽지 않고 높이 16의
  정지 View만 그렸다. 같은 recipe를 쓰는 web renderer와 표현이 갈려 있었다. 이제 recipe의
  shape·배경·opacity 구간을 그대로 소비하고, `environment.reducedMotion`이 아닐 때만
  펄스를 돌린다. 새 의존성은 추가하지 않았다 (`Animated` 사용).

  React renderer는 원 지름·펄스 길이·곡선·opacity 구간을 provider가 내보내는
  `--hjm-skeleton-*` 변수로 읽는다. 그 값들이 stylesheet에 literal로 박혀 있는 동안에는
  recipe를 바꿔도 CSS가 따라오지 않았고, 게이트는 이 파일을 텍스트로만 읽어 드리프트를
  잡지 못한다.

  ## 소비 측 migration

  - **`animated`를 끄고 싶은 자리**: `<Skeleton animated={false} />`로 명시한다.
    기존에 `animated`를 지정하지 않던 skeleton은 이제 펄스가 돈다.
  - **React**: `--hjm-skeleton-*` 변수는 `HjmProvider`가 내보낸다. provider 밖에서
    `.hjm-skeleton`을 직접 렌더하던 곳이 있으면 provider 안으로 넣는다.
  - **React Native**: `width`/`height`/`radius`는 그대로 동작하며 `shape`보다 우선한다.
    세 값을 모두 생략하던 호출부는 기본 높이가 16에서 `shape="block"`의 recipe 값(32)으로
    바뀌므로 확인이 필요하다. 포트폴리오 안에서는 taground `around` 화면이 유일한
    호출부이고 `height`/`radius`를 명시하고 있어 영향이 없다.

### Patch Changes

- 79473d2: 두 renderer의 `@hjmds/design-contracts` peer 범위를 0.10 train으로 옮긴다
  (`>=0.9.0 <0.10.0` → `>=0.10.0 <0.11.0`).

  범위는 여전히 정확히 한 minor train이다. train을 올리는 release에서는 버전 PR보다 먼저
  범위를 옮겨야 한다. 순서를 뒤집으면 contracts의 minor bump가 아직 이전 train을 가리키는
  peer 범위를 벗어나고, changesets가 그 변경을 dependents의 major로 승격시켜 `fixed` 그룹
  전체가 1.0.0으로 올라간다. 실제로 그렇게 나왔다. 판단 근거는
  docs/RELEASE_GOVERNANCE.md의 "Contracts peer 범위"에 있다.

## 0.9.12

## 0.9.11

## 0.9.10

## 0.9.9

### Patch Changes

- 845aedc: Give `BottomNavigation` destinations an activatable trait on iOS. React Native maps `accessibilityRole="tab"` to `UIAccessibilityTraitNone`, so items reached VoiceOver with no trait and never announced that they can be activated. `Tabs` already branched on `Platform.OS`; `BottomNavigation` now uses the same branch and keeps the ARIA `tab` role on web.

## 0.9.8

### Patch Changes

- 8f5bf52: Apply `minimumVisualTarget` to the native `IconButton` diameter.

  The web renderer reads the same size through `--hjm-control-button-*`, which the
  axis already raises, but the native renderer read `iconButtonRecipe.sizes[size].diameter`
  straight from the recipe. A product that turned the axis on therefore got 44pt
  buttons and chips but 36pt compact icon buttons, and the two renderers disagreed.
  Found by running a consuming app on the iOS simulator and measuring the
  accessibility tree.

## 0.9.7

### Patch Changes

- fc51e46: Give `IconButton` the same `selected` toggle treatment `Button` has.

  `aria-pressed` / `accessibilityState.selected` already carried the state on an
  icon toggle — a sound switch, a notification bell — but without a paired visual
  every consumer painted the pressed state in product styles.
  `iconButtonRecipe.states.selected` mirrors `buttonRecipe.states.selected`, and
  `resolveIconButtonPresentation` takes the state as its third argument.

## 0.9.6

### Patch Changes

- 52770b7: Add the field `align` axis.

  A short, ceremonial single value — a nickname, a code — is centred in the
  control, and consumers expressed that with `inputStyle={{ textAlign: "center" }}`
  or a `text-align` override. `align` (`start` | `center`) makes it a recipe axis;
  `start` keeps following the resolved direction, so RTL is unaffected.

- 467ac3e: Add `minVisibleLines` to the multiline field, and bind the web field's multiline
  minimum to the recipe.

  `maxVisibleLines` already replaced `inputStyle={{ maxHeight }}`; a composer that
  should open several lines tall was still reaching for `inputStyle={{ minHeight }}`.
  The web renderer additionally carried `min-block-size: 80px` / `78px` in the
  stylesheet — numbers that duplicated `fieldRecipe.multilineMinHeight` and
  `paddingVertical` — and had neither bound axis. Both bounds are now expressed in
  lines on both renderers, so line height and vertical padding stay recipe-owned.

- c2e0edb: Give the React Native renderer the DOM accessibility contracts it needs on web.

  `accessibilityRole` and `accessibilityState` are translated by react-native-web
  into `role` and a subset of ARIA, but not the state attributes a screen reader
  reads: an expanded Accordion header, a checked ChoiceRow or Chip, and a selected
  Tab all reached the DOM without them. The keyboard contracts were missing too —
  `onPress` alone gives a `Pressable` no Space activation and no arrow traversal
  inside a radio group or tab list.

  `internal/web-a11y.ts` holds one copy of those contracts, spread only on web:

  - Accordion: `aria-expanded` / `aria-disabled`
  - ChoiceRow and Chip: `aria-checked` / `aria-disabled`, Space activation, and
    the WAI-ARIA radio-group arrow contract (focus and selection move together,
    skipping disabled and hidden options, wrapping, and leaving a `role="toolbar"`
    group to its focus-only contract)
  - RadioGroup: roving tabindex on the selected option, or the first enabled one
  - Tabs: `aria-selected` / `aria-disabled` / `aria-controls`, roving tabindex,
    Enter and Space activation, and orientation- and direction-aware arrow, Home
    and End traversal. Tab focus now uses DOM focus on web instead of the
    iOS/Android-only `setAccessibilityFocus` bridge call.

  This was carried as a `patches/@hjmds__react-native@*.patch` against `dist` in a
  consuming app, so every other consumer shipped the gap.

- 28f141f: Make `sunken` a real Surface tone that paints `surfaceAlt`.

  `semanticColors.surface.sunken` already named this role, but no Surface tone
  exposed it, so a consumer that wanted a recessed panel painted `surfaceAlt` in
  its own product styles. Worse, the React Native renderer carried `sunken` as a
  legacy alias for `subtle` — that is, for `bg`, the opposite direction from the
  role its own semantic layer defines. No consumer in this workspace used the
  alias, so the mapping is corrected rather than kept.

  `brand` remains a deprecated native alias for `accent`.

## 0.9.5

### Patch Changes

- 6440876: Replace the product style overrides that blocked consumer legacy-style migration with semantic axes.

  Auditing what consuming apps actually put in a legacy `style` prop showed five
  recurring overrides of recipe-owned values and five components that offered no
  `layoutStyle` at all, so placement had no legal expression.

  - `Button`: `shape` (`rounded` | `pill`) and `align` (`center` | `leading`)
  - `ListRow`: `leadingShape` binds `listRowRecipe.leadingSize`, which was
    declared but never rendered — every consumer rebuilt the avatar frame itself
  - `HjmProvider` (web): `host` (`surface` | `contents`) for a nested provider
    inside a product that already paints its own root
  - `layoutStyle` on `Chip`, `ListRow`, `Image`, `LoadMore` (native) and
    `DescriptionList` (web); their root `style` is now marked deprecated, and the
    layout-only slot styles narrow to `HjmCompositionStyleProp`

  - `Button`: `selected` paints the toggle treatment that `accessibilityState` /
    `aria-pressed` already claimed, and the `link` tone drops the size axis'
    horizontal padding so it aligns with the copy around it
  - `borderControl` joins `ThemeColors` as the resting outline of an interactive
    control, exposed as `semanticColors.border.control`. The secondary Button and
    IconButton tones drew that outline in `textSub`, a text color, which is the
    same mistake `chipRecipe` already documents; a product that needs a stronger
    control boundary than its surface hairline can now inject one semantic key
    through `brandPalette` instead of overriding `borderColor` per wrapper. The
    default value matches what the outline already resolved to in both themes.
  - Web `ListRow` binds the same density recipe the native renderer does. It used
    a single hardcoded `min-block-size: 56px` and never distinguished a one-line
    from a two-line row, so `oneLineMinHeight` / `twoLineMinHeight` /
    `paddingHorizontal` / `paddingVertical` / `gap` and the `leadingShape` frame
    are now emitted as `--hjm-list-row-*` variables and read by the stylesheet.
  - Web `Switch` binds `switchRecipe.sizes`. It had no `size` prop and the
    stylesheet carried 48/28/22/3px, which matched neither recipe size, so the
    axis was unbound on web and consumers re-implemented it with their own
    variables. Track and thumb geometry now read `--hjm-switch-*`.
  - `surfaceRecipe` gains `clipsContent`. A child image spilled past the rounded
    corner in every consumer, which each fixed with `overflow: hidden` in product
    styles — including the discovery that an elevated tone must opt out because
    clipping cuts off its own shadow. Both renderers bind it.

- 684c34a: Add the `minimumVisualTarget` provider environment axis.

  Compact recipes stay at 36pt and reach the 44pt target through hit slop. A
  product whose accessibility stance requires a _visible_ 44pt frame previously
  had to re-add `minHeight` in its own wrapper styles, which put control geometry
  back into product code. The axis resolves once on the provider environment and
  `visibleControlHeight()` applies it to the native Button and Chip heights and to
  the web `--hjm-control-button-*` variables, so every stylesheet rule that reads
  a control height follows without its own case.

## 0.9.4

### Patch Changes

- 8a1e6b0: Add `maxVisibleLines` so a growing multiline field can be capped without a caller style.

  Consumers were setting `inputStyle={{ maxHeight }}` on a composer, moving a
  recipe-owned dimension into product code. The field recipe already owned
  `multilineMinHeight`; this adds the matching upper bound expressed in visible lines,
  resolved against the input's own line height and vertical padding. The default stays
  unbounded, so existing behaviour is unchanged.

## 0.9.3

### Patch Changes

- 30d2acc: Fill the contract gaps that blocked consumer migrations off the deprecated `style` prop.

  `maxWidth`, `minWidth` and `flexWrap` join the composition key set. Width bounds and
  wrapping decide how much room a component may take in the consumer's own layout, which
  is placement rather than appearance; height stays out because the recipe owns vertical
  rhythm. The web set also accepts `maxInlineSize` and `minInlineSize`.

  `Section`'s `headerStyle`, `copyStyle`, `actionStyle` and `contentStyle` are narrowed to
  the composition style type, so a consumer can place a slot without moving recipe-owned
  appearance into it. `titleStyle` and `descriptionStyle` stay deprecated because
  typography belongs to the recipe.

  `Sheet` gains a `size` axis — `auto`, `medium`, `large`, `full` — exposing the
  `maxHeightRatio` the recipe already owned. Consumers previously set sheet height through
  `contentStyle`, which is now narrowed to placement only.

## 0.9.2

### Patch Changes

- 564056c: Open the two entry points consumers were missing.

  `layoutStyle` reaches the component roots apps place directly. React Native gains
  it on `Stack`, `Text`, `Container`, `Section`, `Card`, `Tag`, `Switch` and
  `IconButton`; the web renderer gains the composition-style contract itself plus
  `Stack`, `Surface`, `Container`, `Grid`, `Text`, `Badge`, `Tag`, `Button`,
  `IconButton`, `CounterBadge`, `Switch` and `ListRow`. Placement is applied after
  the deprecated `style`, so layout wins. The allowed key set is unchanged, and the
  web set uses CSS logical properties so placement keeps its meaning under RTL.

  `resolveDesignSystemProviderValue` accepts a `brandPalette` that layers product
  colors over the semantic keys. The key set is untouched, so recipes and contrast
  rules keep applying. Without it a consumer had to build its own token layer and
  override the CSS variables, which duplicates the canonical palette.

  Both additions are additive: existing consumers keep working unchanged.

## 0.9.1

### Patch Changes

- edeff8d: Improve UploadItem readability for RTL and 200% text, and align Native Switch, RadioGroup, SegmentedControl, and Tabs with the Web canonical props while preserving deprecated aliases.
- 6079dab: Make dark neutral surface edges and quiet text readable, and give secondary buttons and icon buttons a contrasting outline in both themes. The dark border now separates from every neutral surface at 3:1 or above; dark textWeak reaches 4.5:1 on those surfaces while retaining the text emphasis order. Secondary action borders use textSub through the shared recipe and Web CSS. ThemeColors and component props are unchanged; ghost actions remain transparent.

  Consumers can remove overrides that only repair these default colors after upgrading the fixed package train together. See `packages/design-contracts/docs/migration-0.9.1.md` for contrast scope and remaining product-specific checks.

- edeff8d: Document the React Native legacy raw-style enforcement gap and its pre-1.0 removal gate, add a reusable layout-only composition style API to Stable Core renderers, and deprecate unrestricted compatibility props without changing their runtime behavior.

## 0.9.0

### Minor Changes

- bc41bab: Promote the shared Surface, Button, Field, and TextArea renderer surfaces to Stable Core, and add the Container and AspectRatio contracts and renderers plus the Web VisuallyHidden accessibility utility.

  Document the public package governance, support, security, licensing, and external design-system gap analysis used for the additions.

## 0.8.2

### Patch Changes

- 794a2ce: Publish the renderers under the `@hjmds` npm scope. The previous `@hjm` scope is
  owned by another account, so the registry rejected every publish attempt. The
  release now targets `@hjmds`, which this project owns. The first registry version
  uses a one-time CI credential; subsequent releases authenticate through npm
  Trusted Publishing (OIDC) without a long-lived publish token.

## 0.8.1

### Patch Changes

- Publish to the npm registry after the tag and consumer evidence gate pass, so consumers install a semver range instead of vendoring a tarball or pinning a Git ref and package path. Also fix the yajalal consumer release gate's stale `develop` default branch and a Chromium background-tab timer throttling flake in the Tooltip browser test.

## 0.8.0

### Minor Changes

- 12703fa: Expand the first-party Web and Native kits with `DatePicker`, `FilePicker`, `Steps`, and `UploadItem`; promote existing Link, Form, Avatar, Spinner, NumberField, Slider and parity renderers; add granular exports, bundle budgets, interaction tests, Storybook galleries, synchronized maturity/evidence artifacts, and a seven-scenario environment smoke matrix.

### Patch Changes

- 8d91f33: Add real Web and Native `PasswordField` and `OtpField` renderers with granular exports, shared contracts, catalog and Storybook evidence. Also add a renderer-neutral `Card.leading` slot with shared header spacing, align Native choice defaults with the shared card presentation, and fix Web fields so focus is drawn only around the rounded control.

## 0.7.1

### Patch Changes

- c17b104: Harden production renderer integration across Web and Native. Web anchored overlays now escape clipping boundaries, resolve viewport collisions and logical alignment, preserve grouped menu semantics, and coordinate modal priority and dismissal completion. Native renderers preserve product accessibility copy, test hooks, narrow-layout statistics, and root prop pass-through required by real consumer apps.
