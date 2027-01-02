# @hjmds/react

## 2.13.1

### Patch Changes

- 5e52e92: ComparisonTable: a row whose two values are both null shows its numbers without the empty bar tracks.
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
- 64615bd: Calendar takes `isPicked`: several days can be picked at once, each filled like the selected day.
- e413582: ChatMessage photos can work as in Instagram DMs. `reactions.mediaHold`: holding a `media` photo opens the message menu and `doubleTapValue` works on it, without the ⋮ button on Native. `mediaLayout="stack"`: several photos are overlapping cards turned by a sideways drag (`grid` stays the default). Web gains `reactions.doubleTapValue`.
- e413582: MessageComposer `attachmentAction` takes `persistent`: in icon mode the attachment button stays in the field, before the send button, once there is something to send. Default unchanged.
- fb7fcc8: DatePicker takes `clearable={false}`: a field that always holds a date shows no clear button.
- e413582: ImageViewer (and ImageViewerCore) takes `onDismissComplete`, called once the viewer is gone from the screen: the place to focus a field or open another overlay.
- 5ccc4a8: `MultiDateCalendar` picks several days on one month: days out of range are disabled, a month with under a week left opens the next one, and paging keeps one height. On Web a week of blanks in any Calendar now keeps its row.
- RangeBar (web and native beta, `range-bar` subpath): one row's low to high on a scale several rows share.
- ScratchReveal and TouchPicker (Native beta), and coloured parts in a ListRow `description` on Web and Native.
- eddd66d: SettingsScreen: a section takes `rows`, drawn as one List card named by the section's title, with `children` under it for a caption or notice. Sections that pass only `children` are drawn as before. `footnote` ends the page with one quiet line, for the app version. `ScreenLayout surface="grouped"`, the default for a settings screen with `rows`, tints the canvas where `bg` equals the cards (`groupedCanvas`).
- 6a68705: TimePicker takes `openAt`, the time an empty field's wheel opens on. Without it the wheel still opens on the clock's time.

### Patch Changes

- Web `NumberField`: the stepper buttons take presses up to the field's edge again, so the target is 44 in the 44-high field.
- 294bce5: RadioGroup and CheckboxGroup, grouped: the rule between rows ends at the row padding as a List separator does, instead of running into the card border.
- 80ea7e6: NumberField keeps the number when a further digit would carry it past `max` (or a non-positive `min`), instead of replacing it with the bound. A replaced or pasted number still settles on the bound.
- b7001ae: PageIndicator: compact dots stand 16 apart as on the platform page control, and with maxVisibleDots the dots by an edge that hides more pages get smaller.
- DatePicker and TimePicker: `required` marks the label with `*`, as the other fields do.

## 2.10.3

### Patch Changes

- Web `ConversationRow`: `muted` draws a crossed bell after the title of a conversation whose notifications are off; a long title is cut before it. The default is `false`, and the host's accessible name should say it too.

## 2.10.0

### Minor Changes

- 199a560: AuthScreenLayout에 `arrangement="question"`과 `actions` 슬롯을 추가했다. 제목(20/28 · 700)은 위에서 시작 쪽으로 정렬하고 버튼은 화면 아래에 고정하며, Native에서는 키보드 위로 올라온다. AuthProviderButton에 높이 52의 `size: "large"`를 추가했다. 기본값은 그대로라 기존 화면은 바뀌지 않는다.
- c7d0372: 세로 `BarChart`의 범주 라벨을 `LineChart`와 같은 `resolveChartCategoryTicks`로 폭에 맞춰 고른다(첫·끝 막대 중심 사이 폭 기준). 폭을 보지 않던 `n/12`개마다 하나 규칙이 막대 26·28개에서 약 300pt에 라벨 9~10개를 겹쳐 그렸다(2026-12-19 Utilverse 「추세」). `resolveChartCategoryTicks`는 선택 인자 `fontSize`(렌더러가 그리는 라벨 크기)를 받고, 보이는 이웃 라벨 사이가 항상 가장 긴 라벨 + `spacing.sm` 이상이 되도록 개수를 정수 간격에서 정한다(평균 간격으로 정해 반올림하면 이웃이 한 칸 가까워져 맞닿았다). 그래서 좁은 `LineChart`에서도 라벨이 조금 줄 수 있다. `BarChart`에 선택 prop `cursorLabel?: (index: number) => string`(LineChart와 같은 시그니처, 기본은 지금처럼 범주 + 값)을 더했다.
- c15c324: `CalendarFoldHeader`에 `bounds`(`from`·`to`)와 `weekStartsOn`을 추가했다. 한 주(접힘)나 한 달(펼침)을 옮긴 곳에 볼 수 있는 날이 하나도 없으면 그 화살표가 흐려지고 눌리지 않는다. 범위 끝에 걸친 주로는 옮길 수 있고 범위 안의 가장 가까운 날을 돌려준다. 판정은 공용 `resolveCalendarFoldStep`이 한다. `bounds`를 주지 않으면 전과 같다. 월 변경 처리기가 없어 눌리지 않던 `Calendar`의 월 화살표도 같은 흐림으로 그린다.
- d071054: 고른 `Card`와 `Surface tone="selected"`를 회색 면 대신 흰 면에 2px 브랜드색 테두리로 그린다. 보통 테두리와 브랜드색이 같은 테마에서도 굵기로 구분되고, 내용 위치는 그대로다. 흰 카드 사이에서 회색 카드는 꺼진 것처럼 보였다. 선택된 `Card`는 `bordered={false}`여도 이 테두리를 그린다.
- a2319cd: `Card`에 `titleLines`와 `textSize`를 더했다. 긴 제목은 정한 줄 수에서 말줄임으로 끝나고, `textSize="large"`는 제목과 설명을 한 단계씩 키운다. `ListRow`의 같은 이름 속성과 뜻이 같고 기본 모양은 그대로다.
- 3e88225: `LineChart`·`BarChart`·`Sparkline`에 선택 prop `tone?: "dataviz" | "brand"`(기본 `dataviz`, 지금과 같음)를 더했다. `brand`면 계열이 하나뿐인 차트에서 `color`가 없는 그 계열을 테마의 브랜드 글자색(`chartRecipe.brandSeries` = `content.brand`)으로 그린다. 계열이 둘 이상이면 팔레트를 그대로 쓴다. 2026-12-13 Utilverse QA에서 초록 포인트 색 화면의 단일 계열 기록 그래프가 팔레트 파랑으로 그려져 겉돌았다. 계약: `ChartTone`·`usesChartBrandSeries`·`chartRecipe.defaults.tone`. Web은 provider CSS 변수로 칠한다.
- 1847bf3: `CheckboxGroup`에 `selectionTone`(`neutral` 기본 · `brand` · `brand-outline`)을 더했다. `RadioGroup`과 같은 값과 모양이다.
- 629317a: `CompositionLayout` gains `stateHeight="fill"`: a loading, empty, error or restricted state that replaces a whole list takes the height its column parent has left and centres there.
- 3ff013f: `DrawingEditor`에 `onDirtyChange`를 더했다. 편집기가 그렸는지를 알려 주지 않아 제품이 시스템 뒤로 가기를 막을 수 없었고, Android에서 뒤로 가면 그림이 묻지 않고 사라졌다. 기본 모양과 동작은 그대로다.
- 120ff30: Web `Carousel`을 터치로 옆으로 밀면 앱처럼 한 장 넘어간다(44 이상, RTL은 반대). 세로 스크롤과 링크 누르기는 그대로이고, 슬라이드 안의 가로 스크롤 영역·입력 요소·동영상 조작부·안쪽 Carousel과 `touch-action`으로 가로 끌기를 맡은 내용(색 영역·Splitter·차트·그림판 등)에서 시작한 밀기는 그쪽이 받는다. 슬라이드에 손을 대면 자동 넘김이 멈춘다. 그 밖에 슬라이드가 가로 끌기를 직접 쓰면 Native와 같은 `swipeEnabled={false}`로 끈다.
- 120ff30: `Combobox`가 제품이 바꾼 확정 값을 입력칸에 보여 준다(Web·Native). 폼 초기화나 서버 값 불러오기로 `value`/`selectedKey`가 바뀌어도 입력칸에는 이전 라벨이 남아 있었다. 번역처럼 라벨만 바뀐 경우에도 입력칸이 옛 라벨 그대로면 새 라벨로 바뀐다. Web에서 사용자가 입력해 값이 지워질 때는 입력 중인 글자를 지우지 않고, 글자 조합 중(Web)이나 검색 중(Native)에는 끝난 뒤에 맞춘다. `inputValue`를 제어하면 바꾸지 않으며, 이 맞춤은 `onInputValueChange`를 부르지 않는다. 규칙은 새 계약 함수 `resolveComboboxInputSync`(타입 `ComboboxInputSync`) 하나를 두 renderer가 함께 쓴다.

  Web `Combobox`는 `items`가 빈 배열이어도 오류를 던지지 않고 `emptyMessage`나 `loadingMessage`를 보인다. 중복·빈 값 검사는 그대로다. 목록을 새로 받아 고른 항목이 빠져도, 고르는 순간 목록이 바뀌어도 값과 라벨을 유지한다(Web·Native). 불러온 목록에 처음부터 없던 값은 지금처럼 `RangeError`다.

- 5c744ad: ImageViewer: `items[].caption` replaces the line under the photo, and `null` draws none while the name stays for a screen reader. `onIndexChange` is called once with the photo the viewer starts at, each time it opens or gets other photos, and then only when the photo changes; Native repeated it after renders and Web never told the start.
- 0562c99: Carousel에 `reserveHeight`(가장 높은 슬라이드 높이를 유지)와 `indicator`(`density`·`maxVisibleDots`)를, AttachedPhoto에 주소를 받는 동안의 로딩 액자(`photo.uri` 생략)를 추가했다. Native AlertDialog의 두 행동은 공통 Button으로 그린다. Native 아래쪽 토스트는 키보드가 실제로 덮은 높이만큼만 올라간다. TimePicker·DatePicker·사진 출처·공유 시트는 본문이 길면 스크롤한다. CompositionLayout의 행동은 다음 줄로 내려가도 끝에 붙는다. Native ScreenLayout·CompositionLayout의 빈 결과·오류·제한 상태는 iOS에서도 한 번 음성으로 알린다. Native 가로 Tabs의 탭 줄은 Tabs에 높이를 주어도 늘어나지 않고 패널이 남은 높이를 받는다.
- 071252c: `ListRow`에 선택 prop `completed?: boolean`을 더했다(생략하면 지금과 같다). 체크리스트 줄의 완료 상태로, `true`면 제목을 `content.tertiary`(`textSub`, 본문 대비 4.5를 지키는 가장 옅은 글자색) 글자색에 취소선으로 그린다(`listRowRecipe.completed`, tone보다 우선, 행 불투명도는 그대로). 누르는 줄은 Native `accessibilityState.checked`, Web `aria-pressed`로 완료 여부를 알린다. `selected`와 함께 주면 `validateListRowCompletion`이 거부한다. 2026-12-13 Utilverse QA에서 끝낸 항목이 열린 항목과 같아 보였다.
- fec9171: `ListRow`의 `tone`·`descriptionTone`·`trailingTextTone`에 회색 `subtle`을 더했다. 끝났거나 지난 줄을 낮춰 보일 때 쓰며 Text `tone="subtle"`과 같은 색이다. 기본 모양은 그대로다.
- ad9e40b: `ListRow`의 `textSize`가 `{ title, description, trailing }`도 받는다. 적은 자리의 글자만 한 단계 커지고 나머지는 그대로다. `"regular"`와 `"large"`는 전처럼 줄의 글자 전부에 적용된다. 웹의 `"large"`는 앱처럼 글자로 준 `trailing`도 키운다.
- 582cb46: `NumberField`에 선택 prop 두 개를 더했다(2026-12-13 Utilverse 더치페이 QA). 생략하면 지금과 같다.

  - `grouping?: "none" | "thousands"`(기본 `none`): `thousands`면 입력하는 동안에도 정수 부분에 세 자리마다 ASCII 쉼표를 보인다(`100000` → `100,000`). 쉼표는 표시만이고 draft·parse·`onValueChange`는 그대로다. 붙여 넣은 `1,234,567`은 1234567, 쉼표 바로 뒤에서 지우면 그 앞 숫자를 지운다. 커서는 방금 친 숫자 뒤에 둔다(Web `setSelectionRange`, Native는 한 번만 `selection`을 주고 다음 선택 이벤트에서 놓는다). 계약: `groupNumberFieldDraft`·`ungroupNumberFieldText`·`editGroupedNumberFieldText`·`numberFieldGroupSeparator`.
  - `stepperVisibility?: "visible" | "hidden"`(기본 `visible`): `hidden`이면 −/+ 버튼을 그리지 않고 값을 TextField처럼 시작 쪽 `spacing.md` 안쪽에 둔다(`numberFieldRecipe.stepperless`). ↑/↓ 키와 Native 접근성 증감 행동은 남는다. Web은 `data-steppers` 속성으로 CSS를 고른다.

- 79249d7: `Progress`의 값이 바뀌면 막대·고리·`segments`가 튀지 않고 지금 자리에서 새 값까지 `motion.normal` 200ms·`easing.standard`로 이어진다(Native·Web 기본 동작, 새 prop 없음). 첫 표시와 불확정에서 처음 알게 된 값은 바로 그리고, 동작 줄이기에서는 바로 바뀐다. `ScrollProgress`는 스크롤을 그대로 따라가도록 움직임에서 뺐다. Web의 `--hjm-progress-sweep`는 등록된 속성(`@property`)이 됐고 불확정에서는 `none`이다.
- c0f099d: `Rating`에 선택 prop 두 개를 더했다(2026-12-13 Utilverse QA). 생략하면 지금과 같다.

  - `valueLabelVisibility?: "visible" | "hidden"`(기본 `visible`): `hidden`이면 별 옆(입력형은 별 아래)의 값 글자를 그리지 않는다. 읽기 전용의 접근성 이름 `label: 값`과 입력형 radio의 점수 이름은 그대로다.
  - `size?: "small" | "medium"`(기본 `medium`): `small`은 읽기 전용 줄 크기(별 `glyph.xs` 14, 간격 `spacing.xxs` 4, 값 글자 `caption`, 별과 글자 가운데 정렬). 입력형은 타입과 `resolveRating`이 `small`을 거부한다. 계약: `ratingRecipe`·`resolveRatingSize`·`RatingSize`·`RatingValueLabelVisibility`.

- aaebf1b: 부품 레시피를 새 기준으로 옮겼다. Button에 `weak`·`dangerWeak` tone과 크기별 모서리(10·12·16)를 추가하고, 보조 버튼 윤곽을 옅게 했다. 뜬 면은 그림자나 선 하나로만 구분한다(`resolveSurfaceEdge`). Card 기본 tone은 `default`다. SegmentedControl은 채운 손잡이가, Tabs는 밑줄이 스프링으로 움직이고 Switch는 테두리 없는 트랙에 흰 손잡이를 쓴다(`resolveSwitchThumbColor`). Sheet는 내용 높이가 기본이고 최소 높이 `minSizes`와 당김 저항을 갖는다. NumberField 스테퍼는 누르고 있으면 반복한다.

  달력에 기록 점 `calendarRecipe.day.marker`를, 누적 막대에 조각 사이 틈과 바깥 끝만 둥근 `chartBarPath`를 추가했다. 키패드 기능 칸은 흰 면과 옅은 선으로, TagsInput 태그는 테두리 없는 옅은 브랜드 면으로 바뀐다.

- aaebf1b: 전면 개편의 토큰을 넣었다. 스프링 다섯(`press`·`release`·`move`·`settle`·`sheet`)과 Web `linear()` 곡선을 계산하는 `sampleSpring`·`springSettleDuration`·`resolveSpringCurve`, 눌림 크기 `pressScale`·`resolvePressScale`, `overlayMotion`·`progressMotion`·`skeletonMotion`, 단계별 자간을 추가했다. 기존 이름은 그대로다.

  값이 바뀌어 화면이 달라진다: 입력칸 윤곽 `borderControl`이 옅어지고(`#8b95a1` / `#6b7684`), 안내 색이 보라에서 브랜드 계열로, 차트 첫 계열이 브랜드 색으로 바뀐다. 배경막은 밝은 테마 0.4·어두운 테마 0.6이고, 큰 버튼 56, `layout.sectionGap` 32다.

- e36b6f5: Overlays leave with a transition instead of disappearing. From the moment a close is requested the panel is inert and hidden from assistive technology, and it leaves the document when the transition ends. Reopening midway continues from the current position. Keyboard actions skip the motion, and reduced motion keeps only a short fade.

  - `Sheet` can be dragged closed, resists upward and is as tall as its content; `FilterSheet` no longer defaults to `large`. `Toast` can be swiped away.
  - `Menu` `onActionAfterDismiss` runs once the menu has left the document. Tests that expect an overlay to be gone right after closing need to wait for it.
  - `ShareSheet` puts copy and share right under the people, and shows the send button only once someone is chosen.
  - `ContentTransition` and `TextTransition` run on browser animations; `framer-motion` is no longer needed for them (only `menu-morph`'s `bloom-menu` still asks for it).

- e36b6f5: The web renderer follows the redesigned contracts: one press, one field frame and one overlay transition shared by every part.

  - `Card` rests on a hairline without a shadow. A `List` inside it draws no frame, and its first and last row share the card's padding. A raised `Surface` draws a line only where its shadow is not visible.
  - `Button`, `IconButton`, `Chip` and cards press with the shared scale and tint. `BottomCTA` and a screen footer fade into the ground only while content continues below.
  - Glyphs at the end of a field stop at the field's inset; the targets keep their size. `TimePicker` opens from a clock and outlines the chosen row. `ChoiceRow` shows a down arrow unless `trailing` replaces it.
  - A chosen `chips` option of `Checkbox`, `Radio` and their groups carries the same check as `Chip`. An idle `ToggleGroup` item has the default outline. `Rating` stars no longer sit in boxes.
  - `Agreement` places every full-text link of a group alike: at the row's end while all fit, otherwise all under their labels.
  - `Calendar` fills its column, centres the day and accepts `isMarked`. `Select` and `Combobox` rows are 48 in a comfortable list.
  - `BarChart` resting bars are opaque. In a comment row the like always comes last. An album page that is loading or failed has an outline. An info `Notice` is tinted as lightly as the other tones.
  - The radio of a `SegmentedControl` option covers the whole option. Browser tests should press the radio by role instead of its text.
  - `Agreement` places its full-text links in the server's markup, so they no longer move after hydration.
  - `PasswordField` keeps capitalisation, correction and spelling checks off while the password is shown.

- aaebf1b: 새 베타 부품을 Web과 Native에 함께 추가했다. 모두 root가 아닌 자기 subpath로 가져온다.

  - `ProportionBar`: 하나의 합을 이름 있는 부분으로 나눈 막대. 정수 퍼센트의 합은 100이고 아주 작은 부분은 `<1%`로 적는다.
  - `JourneyProgress`: 두 곳 사이를 가는 표식. 계산한 위치(`certainty="estimated"`)는 점선이고 도착으로 그리거나 숫자로 알리지 않는다.
  - `RefreshingContent`: 새로 받는 동안 내용을 흐리게 두고 계속 쓰게 한다.
  - `SheetSteps`: 열린 시트 안의 단계 이동. 방향, 뒤로 줄, 포커스를 맡는다.
  - `CompletionScreen`: Result와 아래에 고정된 BottomCTA를 묶은 흐름의 마지막 화면.
  - `ListMotion`·`ListMotionRow`: 짧은 목록에서 한 줄을 넣고 빼고 옮길 때의 움직임.
  - Web `IconTransition`: Native와 같은 아이콘 교체 전환.

- a32f38a: `Section`에 `titleTone`을 더한다. 제목 색만 `Text tone` 값으로 바꾸고 크기·굵기·자리는 그대로 둔다. 색 하나 때문에 화면이 `Section`을 버리고 제목을 직접 그리는 일이 있었다.
- cb385f6: `ScreenLayout`과 `CompositionLayout`의 빈 상태·오류·접근 제한 안내가 같은 간격을 쓴다. 제목과 설명 사이는 8, 문구와 `stateAction` 사이는 16으로 `EmptyState`와 같다. 전에는 화면 전체 안내가 12, 구역 안내가 0이어서 같은 실패가 화면마다 다르게 보였다.
- 89c3915: Add `success`, `info` and `warning` to Text `tone`: meaning-bearing text colours that read the feedback foreground tokens, on Web and Native.
- 12f2aaf: `TimePicker`에 `dayPeriod`를 더했다. 주면 시 앞에 오전·오후 열이 붙고 12시간으로 읽는다. 값은 그대로 24시간 `HH:mm`이고, 주지 않으면 전과 같다.
- 932cdcc: Native `TimePicker`의 기본 `selectionStyle`을 `list`에서 `wheel`로 바꿨다. 목록이 휠과 똑같이 보여 돌리면 골라지는 줄 알고 이전 시각을 저장하는 일이 있었다. 눌러서 고르는 목록이 필요하면 `selectionStyle="list"`를 준다. Web 기본은 `list` 그대로다.

  휠은 도는 동안 가운데를 지나는 시각을 따라간다. 도는 중에 「선택 완료」를 누르면 두 열이 멈춘 뒤 멈춘 시각이 저장된다. 빈 `field`의 휠은 지금 시각에서 열리고, 아직 고르지 않은 열에는 가운데 테두리를 그리지 않는다.

  `ref`로 받는 `TimePickerHandle.settle()`을 더했다. `inline` 휠을 자기 버튼으로 확정하는 폼이 휠이 멈춘 시각을 기다려 받는다. 다시 만지거나 바깥에서 값이 바뀌거나 잠기거나 사라지면 `null`이다.

  Web 휠에서 PageUp·PageDown이 화면만 옮기고 값은 그대로 두던 것을 고쳤다. 보이는 줄 수만큼 옮겨 고른다.

  휠이 도는 중에 바깥에서 값을 바꾸면(프리셋 등) 두 열이 바로 그 시각에 선다. 지나가던 분이 새 시에 섞이거나, 분이 우연히 같은 열이 계속 구르던 것을 고쳤다.

  바깥에서 값을 바꾼 뒤 남은 움직임이 새 시각을 바꾸거나 휠을 줄에서 벗어나게 하던 것도 고쳤다. Web 트랙패드 관성, Android에서 누른 줄로 가던 이동, 값이 두 번 이어서 바뀌는 경우다.

- dc32db6: `DatePicker`·`Calendar`·`DateRangePicker`·`TimePicker`가 날짜나 시각으로 읽을 수 없는 값(`""` 등)에서 오류를 던지지 않고 고르지 않은 것으로 그린다. `DateRangePicker`는 시작 없는 `end`와 `start`보다 앞선 `end`도 같게 다루고, `maxRange`를 넘는 `value`는 그대로 보인다. React Native는 개발 때 경고를 한 번 남긴다. 제품이 든 값은 바꾸지 않으며, `validate*` 함수는 계속 던진다.
- ca2f991: Native `ColorPicker`는 적고 있는 HEX가 올바른 색이면 완료·blur를 기다리지 않고 `onValueChange`로 알린다(Web은 지금처럼 Enter·blur). 색이 아닌 글자인 동안은 둘 다 `onDraftValidityChange(false)`로 알린다. Native 색 판을 끌어도 시트가 따라 내려가지 않는다. `DateRangePicker`의 `summary` 칸을 누르면 다음 날짜가 그 쪽 끝만 바꾼다(`collapsible`은 지금처럼 줄 전체가 펼침 버튼). Native `Menu`의 `trigger`에 `IconButton`을 넣어도 메뉴가 열린다.
- 9d0a1ae: `NumberField`·`DurationField`·`Slider`·`Progress`가 범위 밖 값, `min`과 `max`가 같은 범위, 범위보다 큰 `step`에서 오류를 던지지 않는다. 받은 값을 그대로 보이고 사람이 바꿀 때 범위에 맞춘다. `min`이 `max`보다 크거나 숫자가 아닌 값은 계속 던진다. `NumberField`는 아무것도 적지 않고 칸을 나가면 `onValueChange`를 부르지 않는다.

### Patch Changes

- d042a2c: `Menu`·`Select`·`Combobox` 등에서 키보드·호버 위치의 행은 브랜드색 안쪽 테두리만 그리고 면을 바탕색으로 덮지 않는다. 어두운 테마의 묶음 메뉴에서 그 행만 구멍처럼 보였다.
- de991db: `AlertDialog`: 확인 작업이 끝난 뒤 창이 닫힐 때까지 확인 버튼의 도는 표시와 흐린 취소 버튼을 유지한다. 닫히는 동안 취소가 다시 켜져 보였다.
- 702d6ed: 세로 `BarChart`의 범주 라벨이 모두 자기 막대 가운데에 선다. `resolveBarGeometry`가 세로 막대에서도 `categoryLabels`를 받아, 처음·끝 라벨이 그래프 폭 안에 가운데로 들어가도록 plot 양끝을 모자란 만큼만 줄인다. 두 렌더러는 라벨을 `[0, width]` 안에 둔다. 28개 막대에서 plot 안으로 당겨진 끝 라벨 "12/19"가 12/18 막대 밑에 서서, 그 막대의 말풍선 "12월 18일"이 하루 어긋나 보였다(2026-12-19 Utilverse 「추세」 QA 30회차). 칸이 넓은 차트(7개 막대 등)는 바뀌지 않는다.

  `showFocusLabel`인 세로 `BarChart`는 `LineChart`처럼 plot 위에 말풍선 줄(`spacing.xxxl`)을 둔다. 말풍선이 맨 위 가로선과 가장 높은 막대를 덮었다. Native 말풍선(`LineChart`·`BarChart`)은 고정 88pt 상자 대신 글자 폭만큼 넓어 "12월 13일 · 열기 54" 같은 문구가 잘리지 않는다.

- f95fa23: `BarChart`의 값 0 막대를 그리지 않는다(쌓기·묶음 모두, 길이 0). 모든 값에 둔 1px 하한이 빈 날의 바닥과 쌓은 막대 꼭대기(0인 계열)에 색 선을 그렸다(2026-12-19 Utilverse 「추세」). 0이 아닌 값은 계속 최소 1px이고, 0 막대도 포커스·`showValues`·모션에는 남는다. Web 쌓은 막대의 둥근 끝은 0인 계열을 건너뛰어 실제로 보이는 맨 위 조각에 붙는다.

  새 계약 함수 `resolveChartCategoryLabels(categories, positions, bounds, fontSize?)`와 `ChartCategoryLabel` 타입을 더했다. 범주 라벨을 고르고 위치까지 정한다: 라벨은 가운데 정렬하되 plot 끝을 넘으면 그만큼 안으로 당기고, 이웃은 기존 리듬(가장 긴 라벨 + `spacing.sm`)과 당겨진 뒤 글자 상자 사이 `spacing.xxs`를 함께 지킨다. 세로 `BarChart`의 끝 라벨이 오른쪽 끝에서 잘리던("12. 19." → "12. 19") 결함과 값 축 없이 첫 라벨이 왼쪽 밖으로 나가던 결함을 고친다. `LineChart`도 같은 함수를 쓰며 끝 라벨 자리는 예전 시작·끝 정렬과 같다. 끝 라벨이 이웃에 붙던 좁은 폭에서는 라벨이 줄 수 있다(8개월 선 차트는 plot 300px부터 모두, 276px에서 넷). `resolveChartCategoryTicks`는 2.8 게시 API라 남기되 deprecated다.

  비제어 차트 포커스(`LineChart`·`BarChart`)는 계약대로 범주 레이블을 따라가다 그 레이블이 없어지면 영구히 해제되고 `onFocusChange(null, { scrubbing: false })`로 알린다. 전에는 없는 동안 숨겨 두었다가 같은 레이블이 다시 나오면 되살아났다(7일에 고른 날이 13주·26주를 지나 4주에서 다시 나옴).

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
- e30c0d3: `ColorPicker`의 손잡이가 흰색·검정·투명 체크 등 어떤 색 위에서도 보인다. 밝은 테마에서 흰색을 고르면 Native 불투명도 손잡이가 사라졌다. 채도 판·막대·미리보기·견본(`ColorSwatchPicker` 포함)의 테두리는 테마 글자색에서 섞어, 밝은 테마의 흰색과 어두운 테마의 짙은 색이 바탕에 묻히지 않는다.

  채도 판의 높이는 280에서 멈춘다. 안쪽 폭이 616 이상이면 막대·HEX·추천 색이 판 옆에 선다. 폰 가로에서 판이 화면을 다 차지해 색조 막대에 닿기 어려웠다. 그보다 좁고 판 높이가 280 이하인 폭의 배치는 그대로다.

- a9a27df: 다크 `border`를 `#6a788a`에서 `#3a434f`로 낮춰 카드 테두리와 구분선이 라이트처럼 조용하게 보인다. 컨트롤 외곽인 `borderControl`은 그대로다. ImageComparison의 나눔선은 `borderControl`을 쓴다.
- 3df378f: DateRangePicker 요약의 시작·끝 칸을 회색 면 대신 가는 테두리로 나눈다. 다음에 고를 칸의 브랜드 테두리는 그대로이고, `dateRangeRecipe.summary.field`의 `background`가 `border`·`borderWidth`로 바뀌었다.
- 2588be1: 본문 없이 제목(과 설명)만 있는 Web `Dialog`에서 버튼이 제목에 붙지 않는다. `AlertDialog`와 같은 12px을 둔다.
- 5c744ad: DrawingEditor: the button that throws a drawing away is the danger button.
- 5c744ad: Tabs, SegmentedControl, Accordion, DescriptionList, StatisticGroup, Timeline and Steps draw nothing while they have no items instead of throwing (SegmentedControl keeps its `actions`). Steps takes a single step, and an Avatar without a name draws its frame.
- 0562c99: 입력 부품이 같은 틀을 쓴다. Select·Combobox·NumberField·DatePicker·TimePicker·TagsInput·OtpField·ColorPicker HEX의 안쪽 면이 화면 배경(`bg`)이 아니라 `surface`다. Native 한 줄 입력의 높이는 테두리를 포함해 44다. 라벨·도움말·오류의 글자와 간격을 맞췄고, 오류가 나도 도움말이 남는다. DatePicker는 값을 골라도 폭이 줄지 않고, OtpField·TagsInput은 다른 입력과 같은 포커스 표시를 그린다. Native 가로 RadioGroup·CheckboxGroup은 줄을 바꾸고, SegmentedControl은 고를 때 폭이 변하지 않으며, Slider·Progress·Agreement의 긴 라벨이 넘치지 않는다. Web 알약 SegmentedControl의 `overflow="scroll"` 레일이 다시 스크롤된다.
- 94a1b2c: A field keeps its 44 height with a 44 action inside. `PasswordField` and a `MessageComposer` showing its attach action drew 46, because the action sat inside the frame's border, and the composer shrank by 2 when the first character replaced attach with send. On Web `NumberField` drew 46 for the same reason. The target now lies over the border.
- 1a49bdd: Web 입력 부품의 라벨에 띄어쓰기 없는 긴 말이 들어와도 좁은 화면에서 줄을 바꾼다. 라벨을 본문 크기로 맞춘 뒤 `TagsInput` 라벨이 상자를 넘었다.
- a841b26: `GridReveal`을 열 때 완성된 그림이 잠깐 보였다가 지워지고 칸 등장이 시작되던 것을 고쳤다. 안쪽 `Image`가 다 불러올 때까지 자기 그림을 가린다. 불러오기에 실패하면 대체 표시가 바로 보이고, 동작 줄이기와 `active={false}`에서는 가리지 않는다.
- 7ccdf63: `grouping="thousands"`인 `NumberField`에서 "10,000"을 모두 고르고 "10000"을 붙여 넣으면 쉼표를 지운 것으로 읽어 1,000이 되던 문제를 고쳤다. 커서 위치로 삭제와 붙여넣기를 가른다.
- 120ff30: Web `LoadMore`의 더 보기·다시 시도는 `loading`·`error`를 거쳐 같은 자리로 돌아오면 여러 번 실패해도 다시 요청한다. 성공한 뒤 다음 커서를 반영하기 전에 또 누르면 같은 페이지를 다시 요청하지 않는다. Native `ScreenLayout`은 빈·오류·제한 상태에서 당겨 새로고침할 때도 `loadingIndicator`를 보이고, 자리표시가 남아 있는 동안에는 겹쳐 그리지 않는다. Native `CircularPhotoCropper`는 끌기와 두 손가락 확대가 겹쳐도 사진의 위치와 배율이 이어진다. Native `SwipeActions`는 처리 중 행이 사라져도 실패를 `onError`로 알린다. `MessageComposer`는 `lengthFeedback`이 없어도 `maxLength`를 넘기는 이모지 칸과 보내기를 막는다.
- 596b451: `ImageChoiceGroup`에서 고른 그림의 체크 원을 `onPrimary`와 짝인 `primary`로 칠한다. 어두운 테마에서 밝은 하늘색 원에 흰 체크가 놓여 잘 보이지 않았다.
- 120ff30: Web 모달의 Escape를 안쪽이 먼저 쓴다. Dialog·Sheet·SidePanel 안에서 열린 DatePicker 달력·TagsInput 추천·InlineConfirm·InlineEdit·ColorPicker의 HEX 초안과 Popover·ContextMenu·펼친 SwipeActions 행은 첫 Escape로 자기만 닫히고, 다음 Escape가 맨 위 모달을 닫는다. 처리 중인 InlineConfirm·InlineEdit에서는 Escape를 무시한다. 제품 입력은 `preventDefault()`로 Escape를 썼다고 알리며, `stopPropagation()`만 한 입력 안에서도 가장 안쪽에 열린 것이 닫힌다. 모달 뒤 화면의 처리기에는 이 Escape가 `defaultPrevented`로 보인다.

  DatePicker는 달력 안의 월 제목·요일·여백·월 이동 버튼을 마우스로 눌러도 닫히지 않는다. CommandPalette·TagsInput 추천·Mentions 후보는 누르는 순간이 아니라 click에서 실행해 오른쪽·가운데 누름에 반응하지 않고, 누른 채 밖으로 끌면 취소되며, 화면 읽기 도구의 click으로도 실행된다.

- 00c9276: JourneyProgress: a side of the line shorter than `journeyProgressRecipe.leastRoad` is not drawn, so no speck of line or cut end dot stands beside the marker near either end.
- eb1405c: JourneyProgress: the line and its dots are open where the marker stands, so an outline glyph is not crossed by the road on any surface.
- 0562c99: Data display layout: neighbouring CollectionRail Cards and Surfaces end on one line; on Native, Card header commands, DescriptionList and Statistic columns, and CellGrid are measured before the first paint; ProfileSummary numbers share one line whether pressable or not; LoadMore keeps its height while loading; the Accordion panel is inset on both sides; the Calendar fold handle and a pressable ChartLegend row are 44 tall; long ComparisonTable names share the row; chat members without commands give their trailing slot to the name.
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

- c8a83cf: Web `Menu`가 불러오는 중·빈·오류 상태로 열려 닫기 버튼이나 패널에 초점이 있다가 항목이 생기면 항목으로 초점을 한 번 옮긴다(↑로 열었으면 마지막 항목). 그 사이 사용자가 Tab·누름으로 초점을 옮겼으면 옮기지 않는다. 갈 항목이 없어 아무것도 옮기지 못한 화살표는 옮긴 것으로 보지 않는다.

  열린 메뉴의 항목이 추가·삭제되거나 순서가 바뀌어도 초점과 강조가 같은 `id`의 항목을 따라간다. 그 항목이 없어지거나 비활성이 되면 가장 가까운 활성 항목으로 간다. 위치로 기억해 강조와 초점이 갈라지고 ↓가 첫 항목으로 튀었다. 초점이 패널 자체에 있을 때는 항목에 활성 테두리를 그리지 않는다.

- 0b64a5a: Web `Menu`에서 마우스를 올리면 첫 항목과 가리킨 항목에 테두리가 함께 보이던 것을 하나로 한다. 가리킨 항목으로 초점이 가고 ↑·↓는 거기서 잇는다(Select와 같음). 붙임형 메뉴의 키보드 초점 테두리가 두 겹이던 것과, 둘째 항목부터 테두리 모서리가 각지던 것도 고친다. 닫기 버튼에 초점이 있을 때 둘째 이후 항목의 구분선 끝이 휘지 않는다.

  Safari에서 ↑·↓·End·글자 탐색으로 목록이 스크롤되면 멈춘 마우스 아래 항목이 강조를 빼앗던 것을 고친다. `Menu`·`Select`·`Combobox`·`ContextMenu`·`Menubar`·`CommandPalette`·`Mentions`는 마우스가 실제로 움직였을 때만 가리킨 항목을 고른다.

- 6aba162: Pagination drops sibling pages when the numbered window is wider than its container, so Next no longer wraps onto a second row on phones.
- 8bdf1a6: Native `NumberField`가 격자 밖 글자를 치는 동안에도 blur가 확정할 값을 알린다(2026-12-19 Utilverse QA 29회차 B). step 0.1 칸에 `62.47`을 적고 키보드를 연 채 시트의 저장을 누르면, 그때까지 마지막으로 격자에 맞았던 62.4만 `onValueChange`로 알려져 62.4가 저장됐다. Native는 다른 버튼을 눌러도 blur가 오지 않는다(`keyboardShouldPersistTaps`). 이제 글자는 `62.47` 그대로 두고 가장 가까운 격자 값 62.5를 바로 알린다. 자릿수는 막지 않는다.

  - 계약: `resolveNumberFieldTypedValue(input, descriptor)`가 한 번의 입력이 알릴 값을 정한다. 반환은 `{ value, settle }` 또는 `undefined`(미완성 글자, 또는 더 치면 범위에 들어올 수 있는 min 아래 글자)이며, `settle`이 참이면 경계 밖 글자를 그 경계로 바꾼다(2026-12-09 결정 그대로).
  - Web은 누르기 전에 blur가 먼저 일어나므로 타이밍이 그대로다. 경계 밖 글자를 맞추는 부분만 같은 함수를 쓴다.

- 1a49bdd: Web `OnboardingScreen`이 단계 설명을 본문 첫머리에 그린다. 상단 보조 문구를 그리지 않게 된 뒤로 설명이 화면에 나오지 않았다. Native는 원래 본문에 그린다.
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

- 7f8ba93: 함께 쓰는 라이브러리의 peer 범위를 넓혔다. 정확한 버전으로 묶여 있어 Expo 58.1의 safe-area-context 5.11과 worklets 0.13.3을 쓰는 앱에서 경고가 났다. lucide, dnd-kit, sortables, reanimated-carousel, React Navigation은 같은 계열의 새 버전을 받고, screen-transitions는 4.2.0도 받는다. Web에 내장한 lucide는 1.96.0이다. `@react-native-menu/menu`는 2.4, `framer-motion`은 14도 받는다.
- eb1405c: PhotoSourceSheet icons use the light brand tone instead of a fixed grey. ChatRoomMembers menu buttons end their glyph on the row edge. Avatar initials of a name that starts in Hangul, Han or kana are its first character only.
- 932cdcc: 가로로 스크롤되는 칩 줄에서 이름이 긴 칩이 화면보다 넓어져 시작도 끝도 보이지 않던 결함을 고쳤다. `ShortcutRail`, `CheckboxGroup`·`RadioGroup` 칩, `SegmentedControl` 알약, `SearchScreen` 필터 줄의 칩은 `chipRecipe.railMaxWidth` 240에서 멈추고 이름을 한 줄 줄임표로 끝낸다. 화면 읽기 이름은 전체이며 줄바꿈하는 배치는 그대로다.
- 377b0ef: 이동 중에 다시 바꿔도 움직임이 지금 보이는 자리에서 이어진다.

  - `Tabs` Native `gooey`: 빠르게 연달아 누를 때 표시선이 직전 출발 자리로 한 프레임 되돌아가지 않는다.
  - `Tabs` Native `gooey`, Web `slide`·`gooey`: 이동 중 탭의 폭이나 자리가 다시 재져도 끝으로 건너뛰지 않는다.
  - `ListMotion`: 줄을 뺄 때 `List` 카드가 먼저 줄어 마지막 줄이 잘리던 것을 고쳤다. 높이를 마지막 줄 아래에서 붙잡아 줄과 함께 줄인다.
  - `ListMotion`: 움직이거나 나타나는 중인 줄을 지우면 새 자리가 아니라 보이던 자리와 진하기에서 흐려진다. Native에서 곧바로 다시 넣은 줄은 처음부터 나타난다.
  - `ListMotion` Native: 넣기·빼기·순서 바꾸기의 첫 프레임에 줄이 새 자리로 튀지 않는다.

- 377b0ef: Sheet: the scrolling body of a bottom sheet without a footer runs on to the screen's edge. Its end padding and the safe area now end the content, where they used to stand under the scroll area and cut the last visible row above an empty band. Sheets with a footer and side sheets are unchanged.
- 77a862c: `TimePicker` Web 패널이 팝오버 안쪽 폭을 채운다(`panelWidth` 304→360). `CodeBlock`은 회색 채움 대신 바탕색과 테두리로 그린다. `ColorSwatchPicker layout="scroll"`은 온전한 색만 보이게 폭을 나눠 `DrawingEditor`의 마지막 색과 팔레트 버튼 간격이 다른 색 사이와 같다. 고른 참여자의 해제 배지를 4 바깥으로 옮겨(`chatRoomRecipe.removeBadgeOverhang`) 라틴 두 글자 이니셜을 가리지 않는다.
- 77a862c: 실제 화면 재검토에서 찾은 Web 결함을 고쳤다. 비활성 `SegmentedControl`(brand, 움직이는 표시)의 고른 글자가 표시 아래로 숨던 문제, 채팅방 사진 수정·선택 해제 배지와 초대 표시의 아이콘이 배지 색을 물려받지 않고 회색이던 문제, `CommandPalette` 검색 초점 테두리가 둥근 모서리에서 잘리던 문제, `ColorPicker` 이름표가 테두리 선에 걸치던 문제를 고쳤다. `ChatMessage`의 아바타 열은 프로필 이동이 있어도 32이며(누르기 영역은 44 유지) `TypingIndicator`와 시작선이 같다.

  화면 폭을 넘거나 어긋나던 Web 배치도 고쳤다. `JourneyProgress`의 레일과 `Calendar`의 날짜 창이 페이지를 가로로 넘치게 하지 않고, 화면 안에서 스크롤하는 `ScreenLayout`은 숨긴 이름 때문에 문서가 길어지지 않는다. `CalendarFoldHeader`는 달력과 같은 폭에서 멈춘다. `ContextMenu`는 화면 끝에서 8 떨어지고, 사진만 보낸 `ChatMessage`는 누르기 메뉴가 있어도 말풍선 면을 그리지 않는다. `ShareSheet` 불러오는 중 표시는 가운데에 놓이고, `ScatterChart` 축 이름의 화살표는 글자와 한 줄이며, 막대형 `StatisticGroup`의 증감 표시는 두 줄이 되어도 글자 옆에 붙는다.

- 5e767fb: Native `Sheet`에서 연 오버레이 안의 `VirtualList`가 `onRefresh`를 받아도 예외를 던지지 않고, 그 화면의 바닥글 위 흐림을 알린다. 길게 누른 메뉴의 미리보기는 누른 메시지와 같은 카드 틀·글자색·정렬로 그려진다. 탭 줄을 손으로 미는 중에 선택이 바뀐 뒤에도 다음 선택으로 이동한다. 화면이 React `Activity`로 숨었다 돌아와도 바닥글 위 흐림이 남는다. Web `SidePanel`을 앱 틀 안에 두어도 안쪽 화면 아래에 하단 막대 높이만큼 빈 여백이 생기지 않는다. `ChatMessage` 사진 칸을 채우는 받는 중·실패 표시 방법을 문서에 적었다. 말풍선 면이 없는 Web 보낸 메시지(사진만, `contentSurface="none"`) 안의 글자가 흰 바탕에 흰색으로 보이지 않는다. `OverviewScreen`의 구분선 목록(`collection="rows"`)은 줄마다 화면 바탕색을 칠하지 않아 종이 줄무늬나 결이 글자 뒤에서 끊기지 않는다. `Surface`와 `Card`의 겉보기는 바뀌지 않는다. Web `Select`는 고른 항목이 목록 아래에서 잘리지 않고 온전히 보이게 열리며, `Select`·`Combobox`·`Mentions`·`CommandPalette`·`ContextMenu`·`Menubar`는 키보드로 옮긴 줄을 목록 안에서 따라간다. 이때 페이지는 함께 움직이지 않는다. 화면보다 긴 `Menubar` 목록은 안에서 스크롤된다. Web의 가로로 미는 선택 줄은 고른 항목을 본문 폭 안에 멈춘다. 말풍선 면이 없는 보낸 메시지의 답장 인용 띠와 바탕이 흰색 대신 브랜드 색으로 보인다. Native `Sheet` 안의 `ScreenLayout`(`scroll="content"`)을 채우는 `VirtualList`도 그 화면의 바닥글 위 흐림을 켠다. `DrawingEditor`(Web·Native)에 선택 prop `resolveErrorMessage`를 더해 저장 실패의 이유를 제품 문구로 보여 준다. 없으면 지금처럼 `labels.failed`이고, 그림을 이미지로 바꾸지 못한 실패도 `labels.failed`다. Web `Menubar`는 열려 있는 동안 패널이 초점을 갖고 고른 항목을 화면 읽기 도구에 알리며, 닫히면 메뉴 이름으로 초점이 돌아간다. 바깥을 눌러 닫을 때 페이지는 움직이지 않는다. `CommandPalette`는 다시 열면 첫 명령부터 시작하고, `Combobox`와 `CommandPalette`는 검색어를 입력하면 결과를 맨 위부터 보여 준다. Web `SegmentedControl`의 connected와 text는 `overflow`를 주지 않아도 넘치면 고른 항목을 보여 주고 초점 고리가 스크롤되는 줄에서 잘리지 않는다. 좌우 여백이 없고 그 선에서 잘리는 본문(Sheet 안 `ScreenLayout`, `body-edge`)에 바로 둔 text는 첫 항목 고리의 시작 쪽 변만 보이지 않는다. 스크롤 줄보다 넓은 항목은 Web·Native 모두 읽기 시작 쪽에 맞추며, `resolveScrollRevealOffset`에 선택 인자 `direction`을 더했다. grouped·bottom `Menu`의 초점 고리가 잘리지 않는다. 가로로 미는 `RadioGroup`과 `SegmentedControl`은 부모가 다시 그려져도 사용자가 민 위치를 지키고, 이름이나 폭이 바뀌면 직전에 보이던 선택 항목만 다시 드러낸다(Web·Native 같음). Native `CodeBlock`은 RTL 화면에서도 코드를 왼쪽에 맞추고 가로 스크롤을 왼쪽에서 시작한다. 가로 `RadioGroup`과 `CheckboxGroup`의 `plain` 항목 사이가 12에서 24로 넓어져 표시와 제 이름이 한 묶음으로 보이고, 줄바꿈한 줄 사이는 4다. `EventAttendanceCard`의 참석자 사이도 8에서 20으로 넓어졌다. `SegmentedControl`의 `actions`가 나타나거나 사라져도 가로로 미는 줄이 다시 만들어지지 않아 스크롤 위치와 고른 항목이 그대로 보인다. 그림자로 구분되지 않는 어두운 테마와 그림자 없는 프로필에서 Native `SheetPanel`은 하단 `Sheet`처럼 위와 좌우에, 하단형 `Menu`는 앵커형·그룹형처럼 떠 있는 면에 가는 선을 그린다(Menu는 Web도 같음).
- 7508d6c: `JourneyProgress`의 `valueLabel`이 표식과 함께 움직이고, 표식이 닿기 전에 도착점이 채워지지 않는다. `MessageComposer`는 답장 대상을 골라도 입력창 폭이 그대로다(카드가 바깥으로 12 넓어진다). Native `Dialog`의 제목 첫 줄과 Web `Popover`의 여러 줄 제목 첫 줄이 닫기 버튼과 가운데가 맞는다. Native 가로 `RadioGroup`·`CheckboxGroup` 아래에 선택지 줄 수만큼 빈 높이가 남지 않는다. Native `CodeBlock`의 강조 글자는 글자용 브랜드 색을 쓰고, `Avatar`는 사진을 받는 동안 비어 보이지 않는다. `ChatMessage` 사진 칸은 바탕을 칠하지 않아 투명한 그림이나 덜 채우는 사진 뒤에 회색이 보이지 않는다(받는 중 표시는 `preview`가 그린다).

  오른쪽에서 왼쪽으로 쓰는 기기에서 Native `Tabs`·`SegmentedControl`·`BottomNavigation`의 선택 표시와 `Slider`·`Menu`·차트 말풍선 등 잰 위치에 놓는 부분이 반대편에 놓이지 않는다. 탭 줄은 이동 중 폭이 바뀌어도 끊기지 않고 이어 간다. 카드 안의 Native `List` `grouped`는 자기 틀을 지킨다. Web `Surface`·`Card`의 `raised`는 그림자가 보이지 않는 테마에서 선을 그리고, 누른 카드는 원래 테두리 안에서 놓으면 실행되고 밖에서 놓으면 취소된다. 닫히는 중 다시 연 Web `CommandPalette`는 고른 명령을 그때 한 번 실행하고, Native `Select`·`Combobox`는 버린다. 오버레이가 자신을 연 카드·바닥글의 크기와 여백을 물려받지 않는다. Native `SpinWheel`의 오른쪽·아래 가장자리가 소수 폭에서 잘리지 않는다.

  Native 오버레이(`Dialog`·`Sheet`·`AlertDialog`·`Menu`·`ImmersiveOverlay`·`ContextMenu`·`ImageViewer`·사진 자르기·길게 누른 메뉴)는 선언된 자리의 글자색·정렬·카드·목록 행·화면 바닥글·키보드 회피 값을 물려받지 않는다. 보낸 말풍선 안에서 연 대화상자의 글자가 흰 바탕에 흰색이던 것과, 바깥 목록의 구분선 시작 위치가 바뀌던 것이 함께 고쳐진다. Web 포털도 같은 기준으로 끊는다. 화면이 Suspense로 잠시 숨었다 돌아와도 바닥글 위 흐림이 남고, 오른쪽에서 왼쪽으로 쓰는 iOS의 탭 줄은 첫 이동부터 끊기지 않는다.

- 308884b: `SearchScreen`의 검색 전 본문은 `recentQueries` → `recentSearches` → `suggestedQueries` 순서다. 길이 제한이 없는 `recentSearches` 자리가 위에 있으면 최근 검색이 화면 밖으로 밀렸다. 둘 중 하나만 쓰는 화면은 그대로다.
- 1a49bdd: Web의 작은 `Button`·`IconButton` 터치 영역이 문서대로 44가 된다. 확장 영역이 1px 테두리 안쪽에서 시작해 42에 그쳤다. 보이는 크기와 배치는 그대로다.
- 94a1b2c: The line of vertical `Steps` runs from mark to mark. On Web it was drawn over the marks and stayed grey after a completed step, unlike the horizontal rail and Native; on both it stopped short of the next mark.
- 99c0508: 어두운 테마에서 표가 카드보다 밝은 면으로 떠 보이지 않는다. Native `DataTable`의 본문과 Web·Native `LineScore`·`MatrixTable`·`ComparisonTable`의 바탕을 머리 행·카드와 같은 화면 배경색으로 맞췄다. 두 색이 같은 테마에서는 그대로다.
- ed87793: `TagsInput`의 삭제 터치 영역이 태그 글자와 옆 칩까지 덮어, 글자를 눌러도 태그가 지워지던 문제를 고쳤다. 영역은 44를 지키면서 칩 둘레의 빈틈까지만 넓힌다(`tagsInputRecipe.remove.outset`). 중복으로 거절된 초안은 입력칸에서 비운다(`clearsTagsInputDraft`). 남아 있으면 다음 태그 앞에 붙었다. 개수·규칙 거절은 전처럼 초안을 남긴다. 틀 안쪽 여백은 다른 입력칸과 같은 16이고, 첫 태그가 붙어도 틀 높이가 변하지 않는다. 안내 글도 다른 입력칸과 같은 보조 글자색이다.
- 094a9ef: Web `TimePicker`의 안내 글자(`labels.placeholder`)를 `DatePicker`·Native와 같은 보조 글자색으로 그린다. 고른 시각과 같은 진한 색이라 값이 있는 것처럼 보였다.
- c492a18: Web TimePicker 휠이 도는 중에 확인을 누르면, 확정한 시각과 휠이 서는 줄이 어긋날 수 있던 문제를 고쳤다. 확정한 순간 두 열이 그 시각에 서고 남은 관성은 고르지 않는다. 폼이 그대로 남으면 잠깐 쉰 뒤 굴릴 때 바로 먹는다.
- 2d5d126: Web TimePicker 휠이 도는 중에 프리셋을 누르면 뒤늦게 온 관성이 프리셋 값을 덮던 문제를 고쳤다. 이제 wheel 이벤트의 입력 시각 간격으로 옛 회전과 새 회전을 가른다. 옛 관성이 오는 동안 휠은 프리셋 줄에 머물고, 잠깐 쉰 뒤 굴리면 바로 먹는다.
- 7407887: TimePicker 휠을 빠르게 밀면 가운데 칸과 읽히는 시각이 다르게 멈추던 문제를 고쳤다. 휠은 자기가 보낸 값 중 마지막 하나만 기억해, 앞서 보낸 값이 돌아오면 바깥에서 바꾼 값으로 보고 따라가기를 끊었다. 이제 아직 돌아오지 않은 값을 모두 기억한다.
- bf92e04: Toast의 Provider나 Region이 화면에서 사라진 뒤에 `publish`나 `dismiss`를 불러도 오류를 던지지 않는다. `publish`는 `{ outcome: "ignored", reason: "disposed" }`를, `dismiss`는 `false`를 돌려주고 `onToastsChange`를 부르지 않는다. 화면을 떠나며 자기 알림을 거두는 effect 정리나 저장이 끝난 뒤의 알림이 화면 전체를 내리거나 뒤의 처리를 끊지 않는다. `ToastPublishResult`의 `ignored` 이유에 `disposed`를 더했고 기존 값은 그대로다. 사라질 때 이미 닫히던 알림은 `interrupted`가 아니라 원래 이유로 끝난다. Web의 `ToastProvider`는 React Activity로 숨겼다 다시 보여도 알림을 받는다.
- 8c2d105: Horizontal BarChart sizes its start gutter to the widest category name, as Native does, instead of a fixed 72px that left room beside short names and let long ones run out of the chart.
- 2e9e015: Web에서 누르다가 꺼지는 버튼이 키보드 초점을 `body`로 잃던 문제를 고쳤다. 이제 Carousel·Pagination처럼 `aria-disabled`로 꺼서 초점이 그 버튼에 남고, 겉모습과 눌리지 않는 동작은 그대로다.

  - 이전/다음: `CalendarFoldHeader`, `CarouselMotion`, `ImageViewer`, 채팅·댓글의 사진 앨범
  - `DrawingEditor`의 되돌리기·다시 실행·전체 지우기, `FilterSheet`·`SearchScreen` 필터의 초기화
  - `TableColumnSettings`의 순서 버튼(줄이 옮겨질 때 잃던 초점도 되돌린다), `RepeatableFieldGroup`의 추가, `SelectionActionBar`의 해제·행동

  이 버튼들은 더 이상 DOM `disabled` 속성을 갖지 않는다. 꺼짐은 `aria-disabled="true"`로 확인한다.

- 5de45c6: Web 키보드 초점 테두리를 한 규칙으로 맞춘다. 코드 상자의 테두리는 둥근 모서리를 따르고, 배경 그림 카드의 `backgroundInteraction`과 `mediaAction`은 어떤 사진 위에서도 보이는 흰 선·검은 선 테두리를 카드 모서리를 따라 그린다. 탭·가상 목록·반응·바로가기 줄·첨부·색 견본처럼 스크롤 상자 가장자리에 붙은 항목의 테두리가 잘리지 않고, 반쯤 가려진 항목에 키로 닿으면 온전히 보인다. 브라우저 기본 테두리가 나오던 코드·표·분할 창·회전판·사진 보기·밀기 버튼 등은 HJM 테두리를 쓰고, `Switch`와 누르는 `Card`의 겹친 테두리와 건너뛰기 도착점·처리 결과의 테두리는 사라진다.

  긴 글이 여러 줄이 되는 `CommandPalette`·`TransferList`·`Sidebar`·`TagsInput` 항목에 위아래 여백이 생기고, `Checkbox`·`RadioGroup`·`TaskList`·`Menu`·`Menubar`·`EmptyState`의 긴 주소는 상자 안에서 줄바꿈된다. `CommandPalette`는 결과 수와 관계없이 위에서 10vh 자리에 머문다. `ListRow`는 Web·Native에서 긴 글자 값이 제목을 한 글자 폭으로 밀지 않고 줄바꿈된다. 낮은 화면에서는 남은 높이까지 줄어 마지막 항목까지 닿는다. `Checkbox`·`RadioGroup`·`CheckboxGroup`·`Switch`·`EmptyState`의 이름·제목·설명은 옆에 긴 글이 있어도 낱말 중간에서 끊기지 않는다. 6em까지만 지키고 긴 주소는 폼·격자·가로 줄에서도 화면을 넘지 않는다. 노드로 준 라벨은 낱말을 자르지 않으며, 거기에 넣은 긴 주소는 제품이 `overflow-wrap`을 정한다. `Form`의 칸과 선택 묶음의 제목은 그런 라벨이 있어도 폼 폭 안에 머문다. 입체 버튼·채팅 줄·스크롤되는 `Carousel`·`Splitter` 칸·`CollectionRail`의 초점 테두리는 내용에 가려지지 않고, `Splitter`는 칸 안에 고정된 줄 위에도 보인다. 입체 `outline` 버튼의 면은 평면과 같은 배경·테두리를 가져 두께 색이 비치지 않는다. 가로로 넘기는 칩과 알약 `SegmentedControl`은 좌우 여백 없는 화면을 옆으로 밀지 않는다. 여러 줄 태그의 글자가 둥근 모서리에 닿지 않는다. RTL Native `ListRow`의 줄바꿈된 값이 끝 쪽에 붙는다. `ColorPicker`의 막대는 Alt·Ctrl·⌘를 함께 누른 방향키에 값을 바꾸지 않는다. 한 줄짜리 화면은 그대로다.

- 6cc33f1: Web 키보드 규칙을 바로잡는다. `Slider`는 Alt·Ctrl·⌘를 함께 누른 방향키·Home·End·PageUp·PageDown에 값을 바꾸지 않는다. `TagsInput`은 후보가 열린 채 태그 ×나 틀의 빈 곳을 눌러도 초점과 목록을 유지하고, 입력칸을 떠나 닫힌 목록은 돌아오면 다시 열린다(Escape로 닫은 목록은 닫힌 채다). 태그 삭제 버튼은 다시 칩 높이를 다 채운다. `Select`의 글자 찾기는 `locale`의 대소문자 규칙을 따른다(터키어 I와 İ). `Menu`·`ContextMenu`·`Menubar`·`MorphingMenu`도 `Select`·`Tree`와 같은 비교를 써서, 브라우저 언어의 규칙으로 대소문자와 악센트를 가리지 않고 찾는다.
- 2f00b19: Web 키보드 동작을 부품끼리 맞춘다. 열린 `Menu`·`ContextMenu`에서 Tab은 메뉴를 연 자리의 다음 요소로 가고(대화상자 안에서도 같다), 열린 `ContextMenu` 안을 우클릭하거나 길게 눌러도 메뉴가 옮겨 가지 않는다. 글자를 이어 치면 이미 맞는 항목에 머문다. `Menubar`는 열린 메뉴에서 글자로 항목을 찾고 닫힌 이름에서 ↑로 마지막 항목부터 열며, 처음부터 열려 있던 메뉴에 들어오면 초점이 그 메뉴로 간다. `MorphingMenu`도 ↑로 열면 마지막 항목이다. 스크롤로 고른 줄이 가려진 뒤에도 키를 누르면 그 줄이 다시 보인다. `TagsInput` 후보 목록은 고른 줄을 따라가고 입력칸을 떠나면 닫힌다. `Combobox`는 고른 줄이 없을 때 ↑가 마지막 줄이고, `Combobox`·`CommandPalette`의 Shift+Home·End는 글자를 선택한다. `Mentions`는 Esc로 닫은 후보를 다음 키에 다시 열지 않는다. Alt·Ctrl·⌘를 함께 누른 방향키·Home·End는 탭·트리·슬라이더·차트 등에서 모두 브라우저에 맡긴다.
- 11cdfbf: Web `ContextMenu`를 키보드로 쓸 때 메뉴 전체에 생기던 브라우저 기본 테두리를 없애고 고른 항목의 테두리만 보인다. `Mentions` 후보의 글자가 행 위쪽에 붙던 것을 가운데로 맞춘다. `Menubar`가 열려 있을 때 Home·End는 옆 메뉴가 아니라 그 메뉴의 첫·마지막 항목으로 간다.
- 83dfcdc: `NumberField`의 −/+ 버튼을 길게 눌러 끝 값에 닿거나 버튼 밖에서 떼면, 그다음 키보드·화면 읽기 도구의 첫 누름이 무시되던 문제를 고쳤다.
- 0562c99: Web 표가 좁은 폭에서 낱말을 자르지 않고 자기 상자 안에서 가로로 스크롤된다(DataTable·Table). 머리 칸은 세로 가운데, 다중 선택 칸은 20 사각형이고 묶음 행의 회색 바탕을 없앴다. `tone`을 생략한 Icon은 Button·IconButton·FloatingActionButton·Badge·BottomNavigation 안에서 그 칸의 내용색을 따른다. 프로필로 이동하는 ListRow 아바타가 글자 열을 밀지 않고, AvatarGroup은 아바타 테두리를 지우지 않으며, 짧은 Badge는 접히지 않고, 32보다 작은 원형 Skeleton은 원으로 남는다.

  Web의 `small` IconButton 아이콘이 레시피 값 20으로 그려진다(전에는 안쪽 여백 때문에 18로 줄었다). `edge`를 준 Web ghost Button은 투명 테두리를 두 번 세어 1 더 나가던 것을 고쳤다.

## 2.9.0

### Minor Changes

- f713f6f: List now defaults to `appearance="filled"` (one bordered card) instead of `plain`, from `listRecipe.defaults.appearance`. A list that sits inside a card or sheet, or that wants bare rows, states `appearance="plain"`.
- f713f6f: `ListRow selected`의 기본 모양을 바꿨다(2026-12-08 사용자 결정). 선택된 행은 회색 배경(`selection.background`)과 각진 1pt `borderControl` 테두리 대신, 배경·테두리 없이 행 끝에 브랜드색 Lucide `check`(`glyph.sm`, Icon `strong`, `content.brand`)를 그린다. 둥근 `List appearance="filled"` 카드 안에서 각진 회색 상자가 거칠어 보였기 때문이다. 순서는 trailing → check → disclosure chevron이며 체크가 chevron을 대신하지 않는다. `selected={false}`인 행은 같은 크기의 빈 상자를 미리 둬서 선택이 바뀌어도 trailing 위치·제목 줄바꿈·행 높이가 움직이지 않고, `selected`를 생략한 행은 상자가 없다. 체크는 장식이며 선택 상태는 기존 `aria-pressed`·`aria-current`·`accessibilityState.selected`가 전한다.

  recipe: `listRowRecipe.selectionMark`를 추가하고 더 그리지 않는 `listRowRecipe.states.selectedBackground`를 뺐다. Native ListRow는 선택 테두리 자리였던 투명 1pt 테두리를 없애고 recipe 여백을 그대로 쓴다(글자 위치·행 높이 동일). Web은 `.hjm-list-row[data-state="selected"]`·`.hjm-list-row-frame[data-state="selected"]`의 배경·inset 테두리를 지웠다. 체크 간격 변수는 같은 릴리스의 선택 종류 정리(`selection-treatment.md`)에서 공통 `--hjm-selection-mark-gap`으로 합쳤다. 공개 prop은 바뀌지 않았다.

- f713f6f: 선택 행의 모양을 뜻에 따라 세 종류로 하나씩만 정의했다(2026-12-08, 설계: 포트폴리오 `docs/design/HJM_SELECTION_TREATMENT_DESIGN.md`). 같은 "선택"이 컴포넌트마다 회색 면·각진 테두리·브랜드 글자·굵기로 갈라져 고른 값·지금 보는 항목·키보드 위치가 구분되지 않았기 때문이다.

  - `chosen`(고른 값): 행 끝 브랜드색 Lucide `check`(`glyph.sm`, Icon `strong`, `content.brand`)만 그리고 면·굵기는 바꾸지 않는다. 고르지 않은 행도 같은 빈 상자를 둔다. Select·Combobox·Menu(radio·다중) 옵션의 회색 면과 굵은 글자를 없앴고(사용자 결정), Web Combobox·Menu에 없던 체크를 더했다. ChoiceRow 시트는 끝 체크를 ListRow `selected`에 맡기고 Web 낭독을 `aria-current`에서 `aria-pressed`로 바꿨다. TransferList는 앞 체크박스만 남기고 행 면·테두리를 뺐다.
  - `current`(지금 보는 항목): 테두리 없는 `selection.background` 면 + 주 글자 600. Tree 선택 노드, 선택형 Timeline 기록, DataTable 선택 행(Native는 첫 열 이름 칸만 600), Sidebar 현재 항목(브랜드 테두리·글자에서 바꿈, 사용자 결정). Web 강제 색에서는 1px `Highlight` outline을 더한다.
  - `active`(키보드 위치): Web 캔버스 면 + 브랜드 1px 안쪽 테두리로 모양은 그대로이고, Select·Combobox·Menu·ContextMenu·Menubar·CommandPalette·Mentions·TagsInput이 같은 규칙 하나를 쓴다. Native는 누름 면 그대로다.
  - TimePicker 휠 칸은 칸 관용 표현이라 면을 유지하는 예외다.

  contracts: `selectionTreatmentContract`·`SelectionTreatmentKind`를 추가했다. `collectionItemContract`의 키 이름은 그대로이며 값은 이 계약을 가리킨다(`selectedIndicator` 값이 `selection.content`에서 `content.brand`로 바뀜). `listRowRecipe.selectionMark`·`selectRecipe/comboboxRecipe.selectionIndicator`·`menuRecipe.indicator`가 `chosen.mark`를 가리키고(`menuRecipe.indicator.color`가 `content.brand`로 바뀜), `selectRecipe/comboboxRecipe.optionLabel.selectedFontWeight`와 `timelineRecipe.item.selected.border`·`borderWidth`를 뺐다. Web CSS 변수 `--hjm-list-row-selection-gap`(미게시)은 `--hjm-selection-mark-gap`으로 합쳤다. 공개 prop과 renderer export 이름은 바뀌지 않았다.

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

### Patch Changes

- f713f6f: 모션 규칙의 빈 곳을 채웠다(2026-12-08 HJM 확장 설계 §3).

  - `EnterStagger`·`IconTransition`(Native `@hjmds/react-native/content-transition`, 베타): 구획 순차 진입은 마운트 때 한 번, 자식 사이 40ms·6번째에서 멈춤·8 상승(`stagger` 토큰 신설), 동작 줄이기에서는 함께 투명도만. 아이콘 교체는 이전 글리프가 `motion.fast` 동안 줄며 사라지고 새 글리프가 0.8에서 커진다(`contentTransitionMotion.icon`).
  - 바뀌는 숫자는 고정폭: Native `CounterBadge`, Native·Web `Progress` 값 글자에 `numeric="tabular"`.
  - 토큰 밖 값 정리: SegmentedControl 선택 표시 곡선을 Native·Web 모두 `easing.standard`로(전 ease-out), Native `Link` 눌림 투명도를 `opacity.pressed`로(전 0.72).
  - 문서: 모션의 빈도 규칙·스프링 기본값, 둥글기의 동심 규칙(`resolveInnerRadius`).

## 2.8.1

### Minor Changes

- e9e0ce2: Add `emphasis`, `stroke` and `lowSample` to chart series so one line chart can compare a highlighted series against thinner, dashed context lines, while small-sample observations stay off the line and out of the automatic value domain.
- e9e0ce2: Add `selectionTone="brand"` to selectable Chips: the selected chip uses the opaque primary plate, matching SegmentedControl brand selection.
- e9e0ce2: Add `loadingPlaceholder` to ScreenLayout and CompositionLayout: a skeleton drawn in the content's place while loading, announced once as busy, instead of the centered Spinner.
- e9e0ce2: Add a `strong` Tag variant: the outline capsule on the canvas plate with a control-strength border and primary text, so tags stay distinct on white cards.

## 2.8.0

### Minor Changes

- edf7284: Add shared Cartesian chart summaries with fixed selected values, aligned comparison legends, readable category ticks, and extrema outside the plot. Keep plot-only consumers compatible and preserve missing observations.

### Patch Changes

- 670d3e2: DataTable `fill={false}` keeps natural column widths in short tables instead of stretching the scrolling columns to the container.
- b535e3a: Fix record display defects found in the 2026-11-06 review: multi-series line and bar charts show a series legend by default, sparklines bridge interior gaps and keep isolated points, table heat uses the dataviz red–blue diverging pair instead of the violet status accent, the line score team column gets a pinned edge, the matrix my-team tint stays on the row name, and Web circular progress shows its ring content.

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

### Minor Changes

- `Layout` accepts `skipLink={false}` (see design-contracts 2.2.0) and no longer forces the persistent sidebar column to 280 px: the column takes its content's width, so `Sidebar` (260/220, collapsed 72) fills it without a gap.
- `Sidebar` adds `header` and `footer` slots: product content above the groups (brand, primary action) and pinned at the bottom (settings, language).

### Patch Changes

- `DrawingEditor` centres its canvas column in block screen bodies (`alignSelf` was ignored there and the column sat on the start edge).

## 2.1.0

### Minor Changes

- e3e7d92: Allow chart labels to remain visible after selecting a point and center screen title badges in native layouts.
- 668566f: Add `CircularPhotoCropper` (image-viewer subpath, Web and Native): Instagram-style circular framing for profile photos with drag and pinch/wheel zoom. It returns the source-pixel square under the circle (`resolveCircularPhotoCrop`); the product crops and uploads it.
- e787b7f: CommentThreadRow draws the author name as the same member-profile action as `avatarAction` on Web and Native, keeping its text style. Rows without `avatarAction` are unchanged.
- f42ea9e: Add `CommentThreadItem.textActions` on Web and Native: product text actions drawn after Reply in the comment's action line, styled like Reply (for example "See original"/"See translation"). Rows without it are unchanged.
- ba24f1c: `ImageViewer` (Web) closes when an unzoomed photo is pulled down by touch or pen, matching Native: the photo follows the finger and the chrome fades; past 120 px or a fast flick calls `onClose`, a short pull springs back (instantly with reduced motion). A mouse keeps the close button and Escape; pinch and zoomed panning are unchanged.
- ad9e323: Make the outline capsule the default for static Tag metadata, with a transparent background and shared Web/Native geometry.
- 4de82db: Add `ProfileSummary.avatarView` on Web and Native: on another member's profile the avatar frame becomes an image button that opens the product's ImageViewer. Profiles without it are unchanged.
- a58db00: Add opt-in RadioGroup selectionTone="brand" and "brand-outline" using the theme primary/onPrimary pair, including preview text contrast, while preserving neutral selection by default.
- da8e49f: Declare `"use client"` on the internal calendar paint context and member identity action so Next App Router server components can import the modules that use them. NotificationRow, ProfileSummary, ImageChoiceGroup and DrawingEditor accept `layoutStyle` on their outermost element like every other in-flow Web root.

### Patch Changes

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
- ba24f1c: `ImageViewer` (Web) closes when an unzoomed photo is pulled down by touch or pen, matching Native: the photo follows the finger and the chrome fades; past 120 px or a fast flick calls `onClose`, a short pull springs back (instantly with reduced motion). A mouse keeps the close button and Escape; pinch and zoomed panning are unchanged.
- ad9e323: Make the outline capsule the default for static Tag metadata, with a transparent background and shared Web/Native geometry.
- 4de82db: Add `ProfileSummary.avatarView` on Web and Native: on another member's profile the avatar frame becomes an image button that opens the product's ImageViewer. Profiles without it are unchanged.
- a58db00: Add opt-in RadioGroup selectionTone="brand" and "brand-outline" using the theme primary/onPrimary pair, including preview text contrast, while preserving neutral selection by default.
- da8e49f: Declare `"use client"` on the internal calendar paint context and member identity action so Next App Router server components can import the modules that use them. NotificationRow, ProfileSummary, ImageChoiceGroup and DrawingEditor accept `layoutStyle` on their outermost element like every other in-flow Web root.

### Patch Changes

- Updated dependencies [668566f]
- Updated dependencies [ad9e323]
- Updated dependencies [a58db00]
  - @hjmds/design-contracts@3.0.0

## 2.0.0

### Minor Changes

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

### Patch Changes

- 01c7628: Prevent the wrapping SegmentedControl pills scrollport from clipping the first and last option focus outline.

## 1.38.0

### Minor Changes

- 035799a: Use 36pt screen exits and header tools with a 4pt gap. TopBarAction and notification bells have no added hit area. Web Button and IconButton now accept an explicit hitSlop, matching Native; their existing size defaults and non-header hit expansion remain unchanged.
- 035799a: Add CompositionLayout aside and footerAside slots so passive supporting artwork stays beside wrapped heading/body copy and secondary metadata uses the full-width footer. Adopted by Diairy postcard letter lists in local development; publishing remains separate.

  Add primary/onPrimary selection through SegmentedControl selectionTone="brand" and Tabs indicator="solid" on Web and Native. Keep neutral defaults, align compact statistics and comment spacing with current product compositions, and resolve neutral/strong status fills through semantic palette roles.

### Patch Changes

- 035799a: Apply the shared 8px button-group spacing to Card, Result, ProfileSummary, BottomCTA and inline action controls in both renderers. Keep body spacing and the dedicated geometry of composite controls unchanged, and align usage guidance with the corrected action groups.
- 035799a: Enlarge step indicators to 44px and inset the rail by 16px on each side so custom marks have room and endpoint steps stay away from the screen edges.

## 1.37.2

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

- 2be1c34: Exclude bottom-anchored ScreenLayout footer inputs, including chat/comment composers and nested footer screens, from page-entry focus. Preserve entry focus for upper search and body inputs.

## 1.34.0

### Minor Changes

- 7ade479: Use the raised surface as the default Card treatment on Web and Native, matching Today Baseball schedule cards. Existing cards without a tone gain the shared floating shadow; set tone="default" to retain a flat card. Surface defaults remain unchanged.
- 7ade479: Use compact rounded solid status badges with white bold copy, matching the Today Baseball reference. Support leading and trailing decorative icons on both renderers; retain the outline variant and semantic tone mapping.

### Patch Changes

- 7ade479: Keep the native screen name on the root when a duplicate route heading is hidden. Document the shared contextual-title rule and navigation/tools TopBar composition; titles identifying a subject or task remain visible when needed.

  SearchScreen now uses a placeholder and persistent accessible name by default, so navigation icons align with the input instead of the input-plus-label block.

## 1.33.2

### Patch Changes

- 855f1b0: Keep EmptyState title and description at body size on both renderers, including when a web host inherits a larger font.
- 0a46915: Cancel deferred page-entry focus as soon as the user clicks or opens a context menu. Activate the entry window before its deferred attempt, so it cannot reset a user's interaction and close an already opened message reaction menu. Preserve pending entry for a screen revealed by its enclosing modal.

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

- c8e2886: AuthScreenFooter policy links keep their horizontal touch target inside the link box. The spacing moved from the
  links row `column-gap` to each link's inline padding (same visible gap), replacing the absolutely positioned hit
  area that extended past the box and widened a full-width footer's scroll width (scenario-matrix auth-screen long-copy).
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
- 4e87ebc: Web `FilePicker` `onSelect` now receives a second argument, `files: ReadonlyMap<string, File>`, mapping each accepted candidate id to its browser `File`. Before this a Web product could not read or upload the bytes it accepted and fell back to a raw `<input type="file">`. Existing one-argument callbacks keep working; Native keeps its `onPick` adapter, which already owns the file reference.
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

- 6dcb898: Keep line-chart extreme labels on opposite sides of their points so fixed rank domains do not overlap the labels, including inverted axes.
- 5e505a6: Component review B: ReactionPicker `wrap` draws chip frames on both renderers; `bottomCtaRecipe.contentMaxWidth` (720) caps BottomCTA content and the OverviewScreen toolbar; Native evidence registers ImageChoiceGroup.
- 0ab0539: Component review C (inputs): Agreement and TransferList rows draw the Checkbox indicator (`selectionControlRecipe.indicatorBorderWidth`), Agreement items share the all-row inset (`agreementRecipe.itemLayout.paddingHorizontal`), TransferList move buttons stack with gap 8 and draw direction icons, Native TransferList matches the Web panel structure; DatePicker draws a calendar icon and icon clear/close buttons; Web PasswordField uses the `visibility`/`visibilityOff` icons; Sortable/TaskList rows fit on one line with icon move buttons; FieldGroup inline parts use `inline.minWidth` (128) on both renderers and split rows evenly on Native; NumberField value inset is `xxs`/`xs`; Calendar caps at `calendarRecipe.maxWidth` (360); Native Select/Combobox/NumberField use the control border, TagsInput tags get `tagsInputRecipe.tag.border`, Rating cells round and start-align the clear action, plain Statistic drops its inset.
- 9e39cc7: Component review D: `bottomNavigationRecipe.presentations.*.contentMaxWidth` (480 for `bar`) centers the bar items on both renderers; Native Steps take all colors from `stepsRecipe`; Native NavigationBar actions wrap in one row; Native connected SegmentedControl keeps one-line labels and scrolls sideways like Web; Native tab divider spans the full width.
- 148f258: Component review F: `resultRecipe.glyphs` gives Result the same default status mark on both renderers; Web `Progress` shows the percentage as default `valueText` (as documented and as Native already did); Native `GravityLetters` gains an optional `level`; ActivityChip fits its content on Web.
- b997cc8: Composer fixes from the composition review: the reply card no longer remounts the input when a reply ends
  (focus stays in the field), and the send slot reserves the button diameter instead of rendering a hidden
  duplicate send button. Native `Combobox` results rise above the keyboard.
- de37950: Design profiles: `OverviewScreen` lays its tools and collection out in one reading-width column (`overviewContentLayout`, replacing the unreleased `overviewToolbarLayout`), so card edges line up with the fields above them; the grid minimum column width is derived from that column so three columns still resolve. `resolveDesignProfileCollectionItem` gives both renderers the same item framing: rows are now unframed items divided by rule lines, cards/grid stay framed. The minimal, editorial and terminal presets are distinct: minimal uses achromatic hairlines with no shadows and framed cards, editorial uses a system serif display/reading stack with a larger heading scale and ruled rows, terminal uses monospace with square corners, a green-grey light canvas (the darkest on which the fixed accent inks stay readable) and a black console in dark mode. Native translates a generic serif stack to Georgia on iOS and `serif` elsewhere.
- ac2dcfd: Polish the hold menu from the simulator review: Native strip reactions are 44pt circles spread across the
  row (six reactions fit without scrolling), the floating × is gone (backdrop, Escape and the screen-reader
  close target remain), and comment menus accept `reactions.replyIcon` for the automatic reply row.
- ef1b418: Web Progress paints the brand fill on the sunken track (native `<progress>` appearance no longer falls back to UA green); UploadItem cancel/retry are ghost IconButtons on both renderers (unused `uploadItemRecipe.action` colors removed); showcase scenario labels and the Tabs roadmap summary are Korean.
- d5d298a: BottomCTA inside a ScreenLayout footer draws only its copy and actions; the footer owns the border, padding and surface. Web Section keeps its header on one row at any width and stacks only at large text, like Native.
- 1b3686a: Place navigation beside the search field on search-first screens with hidden titles.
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

## 1.16.1

### Patch Changes

- a3a01b6: Place CommentThreadScreen item actions beside the heart in one inline row on Web and Native.
  Comment previews use a vertical-ellipsis Menu trigger. The existing actions and likeAction APIs,
  product permissions, and independent action callbacks are preserved. Consumers that used actions
  for wide body content should move that content to body; this slot now owns trailing comment actions.

## 1.16.0

### Minor Changes

- 89d03ba: Add the granular `collection-rail` entry for finite, independently interactive multi-visible collections. The shared placement/scroll resolver handles measured widths, logical RTL navigation, finite ends and focus exposure; Web and Native keep every keyed item mounted and compose existing Card/Dialog detail actions.

  Use CollectionRail for finite horizontal collections, List for vertical rows, and Carousel for a single selected/inert panel. Product selection, drafts, server state and detail data remain product-owned. Existing imports/props are unchanged; no optional peer or root export is introduced. Rationale and usage are in `docs/collection-rail.md` and its usage guides. This addition remains experimental and outside the 1.15.0 publication snapshot.

- 0a7ddfc: Add optional display/reading font stacks to app-owned design profiles and a Text fontRole override. Heading and titled/body Text default to their family roles; ui/code-only profiles keep their current fonts. Font assets and native registration stay product-owned. This resolves the independent display/reading reference gap without changing text metrics, heading semantics, input state or adding a typography engine.
- 13d5525: Add a static ruled layer and validated ruledSpacing to EffectSurface. Paper profiles compose it with grain. Ruling stays in host units outside decorative motion, while existing input, focus, content and optional SVG-host failure contracts are preserved. Tape, rotation and torn boundaries are not supplied by this layer.

### Patch Changes

- 8dd30cd: Make FloatingActionButton consume the nearest design profile's existing floating shadow role. Flat profiles also remove Android elevation. Keep legacy depth without a profile and preserve the action instance, focus, scroll collapse, safe-area positioning and content clearance. No new public prop is required.
- b37c88b: Make Sidebar, SkipNav and Menubar corners follow the nearest Web profile, and connect Native FilePicker, UploadItem and TransferList corners to their existing md roles. Preserve standalone recipe geometry, selection, focus, disabled states and host actions.

  Connect both Top renderers to the existing large heading.level2 and medium typography.titleLarge profile roles while preserving default metrics, semantic heading level, display font and trailing action state.

- b37c88b: Keep Native action, selection, navigation and picker labels on the nearest profile UI font while retaining reading fonts for body content. Match Web TopBar behavior: clickable titles use UI fonts and static headings use display fonts.

  Connect Web Toast title and description line heights to selected profile body typography while preserving legacy ratios without a profile. Preserve host actions, selection, edited drafts, focus and dismissal behavior.

- e0d5b39: Declare client boundaries on the granular layout and provider entries so React Server Component pages can pass a serializable product profile and server-owned children without evaluating React context in the server module graph. Other entries and Native renderers are unchanged; applications keep the existing wrapper until a package version containing this fix is published.
- 88bbe6a: ToggleGroup inherits the closest product design profile's md corner role on both renderers while retaining neutral recipe corners, multiple selection, disabled states and focused Web actions. No new prop or selection engine is introduced.

## 1.15.0

### Minor Changes

- ca12e8a: Add ten experimental reference design profiles with validated light/dark palettes, appearance tokens, interaction defaults and composition/screen choices. Products define partial overrides once and pass the normalized profile to their Web or Native provider; explicit component props and brand overrides retain precedence. Add optional OverviewScreen using existing screen/state/grid/disclosure engines, plus persistent inline/collapsible tools. Existing consumers without a profile keep their defaults. Real glass backdrop blur and clay inset shadows remain unsupported; see the design-profile contract and research/QA report for coverage.
- e6a9ab4: Add portable surface material settings to design profiles and apply real glass backdrop filtering and clay inset shadows to existing Surface/Card. Resolve readable semantic fill from the final product palette, retain opaque unsupported/reduced-transparency fallbacks, and preserve content state independently of decoration. Native products register an optional backdrop host and confirm inset capability once on HjmNativeProvider; no new mandatory peer or wrapper component is added. See docs/design-profile.md for host conditions and device-validation limits.
- 7c56dbc: Add plain sliding selection feedback to existing Tabs. Inherit the design profile's selectionMotion when appearance is omitted; explicit standard/slide/gooey wins and vertical tabs keep their canonical line. Preserve selection, keyboard activation and panel mounting, and continue interrupted motion from its current visible position. Default consumers without a profile keep standard appearance. No new controller or animation dependency; actual native geometry/performance remain to be verified.

### Patch Changes

- 548f4bd: Keep ClipboardButton copy requests single-flight and announce success only for the current source.
  Ignore obsolete success/error callbacks after the source changes or the component unmounts, and use
  Button loading semantics to retain keyboard focus while the OS clipboard write completes.
  No public props change; see usage/components/code-block.md and docs/qa/2026-10-07-command-records.md.
- 548f4bd: Preserve Menubar, ContextMenu and CommandPalette keyboard selection when positioning the surface generates a mouse enter under a stationary cursor. Actual mouse movement still selects the hovered enabled item. Public props and keyboard/action contracts are unchanged. Reproduction and local verification: docs/qa/2026-10-07-command-records.md.
- 21aeab3: Add separate composer placeholder, blur notification, linked validation copy, and opt-in IME-safe Enter sending. Local attachments can disable removal while preparation runs without locking text entry. Existing newline behavior and receipt-owned draft clearing remain the defaults.
- d6b5439: Let rounded Asset frames inherit the nearest design profile's medium radius.
  Explicit square/circle geometry, fixed media sizes, labels and media instances remain unchanged.
- ddceb0b: Connect existing Popover, BottomCTA and Native floating/capsule BottomNavigation shadows to the nearest design profile. Keep BottomCTA's upward shadow direction and remove Android elevation for zero-opacity profiles. Preserve non-profile styling, non-modal focus, drafts, safe-area spacing and product-owned actions/routes; Popover remains Web only. Native geometry/performance still require device validation.
- d465249: Add all five visual heading levels to optional design profiles. Both renderers consume the selected profile without changing semantic heading levels or text scaling. Partial typography overrides keep their existing level3–5 aliases; explicit heading metrics take precedence. Profiles inherit unchanged foundation sizes unless configured, and ordinary consumers without a profile retain the original scale.
- 3021ce0: Connect native editor, numeric, slider and code-header text hosts to the product UI font profile. Preserve drafts and neutral OS defaults, and apply controlled text scaling once in TagsInput. Document native font registration ownership and the reference review scope; no new public API or dependency.
- 6bd405e: Apply design-profile radius and floating-shadow roles to existing overlays, adaptive choices and feedback consumers. Keep ordinary defaults, modal/action/selection state, fixed circle geometry, explicit Skeleton dimensions and managed Liquid Toast presentation. Zero-shadow Native profiles also suppress Android platform elevation. No new public API or peer dependency; custom profiles use the existing Provider input. Native device/accessibility validation and full theme-consumer review remain open.
- 1bb40eb: Connect existing native form, collection, navigation and optional gesture input presentation to inherited design-profile radius and typography roles. Preserve selection and drafts, grow large password frames from the same scaled metrics, and provide the profile code font on both renderers. Keep code syntax LTR inside RTL shells without altering its original text. No public component, mandatory peer or product-state API changes. See docs/design-profile.md and docs/code-block.md for semantic-role and native font ownership details.

## 1.14.0

### Minor Changes

- f98f4b5: Add Agreement descriptor.disabled to freeze consent changes during submission without altering required-item validity, selected consent, or detail reading. Keep Web focus and native disabled semantics, and provide matching interactive examples and usage guidance.

  Keep large-text agreement labels readable by wrapping long detail actions beneath them, and render fixed-size selection marks without font scaling overflow.

- f98f4b5: Add opt-in enterOnMount to ContentTransition for new data rows, preserving stable keys and existing default behavior. Provide a Web/Native live-list experiment with immediate batch updates, draft retention, deletion and motion controls.
- f98f4b5: Expose experimental DateEntry through dedicated subpaths. Compose existing text fields with lossless date drafts, product-controlled parsing and error visibility, localized order and birthdate autocomplete. Keep calendar selection in DatePicker and Calendar.
- f98f4b5: Add optional measured motionOrigin presentation to existing Dialog on both renderers. Keep canonical modal state, dismissal and focus ownership, retain Web content through exit, and guard stale Native measurement callbacks. Register the experimental draft-preserving editing composition; no external animation engine is introduced.
- f98f4b5: Expose experimental DocumentResource through dedicated subpaths. Compose file metadata, independent preview/export/menu actions and explicit failure recovery. Distinguish download initiation from host-confirmed saving. Keep file access, permissions and durable outcomes product-owned; provide Web/Native usage and interactive examples.

  Restore Web keyboard focus after removing preview retry within the same document, without taking focus from another control or a replacement document.

  Allow product review gates to disable export and export retry without disabling document preview or preview recovery.

- f98f4b5: Expose experimental FieldGroup through dedicated subpaths. Keep named groups, independent field feedback and guarded edits separate from form submission. Provide Web fieldset/legend semantics and Native per-control accessibility bindings.

  Invalidate retained callbacks after committed field removal even when the same id is reinserted. Preserve active bindings across normal rerenders and Strict Mode effect replay, while blocking edits during cleanup and after unmount.

- f98f4b5: Add optional measured-origin presentation to the existing Web Popover, sharing Dialog's animation lifecycle while preserving anchored placement, non-modal focus, dismissal and reduced-motion behavior. Document draft ownership and the Native Dialog/Sheet alternative.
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
- f98f4b5: Show DateEntry group errors once while preserving affected-field borders and accessible descriptions. Respect externally described invalid state in Web TextField and add Native text-field invalid state plus accessibilityHint support. Announce native date group errors once on iOS.
- f98f4b5: Restore keyboard focus to the first rating option when clearing disables the clear button. Clarify the current supplemental rating contract alongside the historical Slider composition decision.
- f98f4b5: Hide the browser's duplicate search cancel affordance when SearchField supplies its localized clear button. Keep the existing clear callback and focus restoration path.
- f98f4b5: Keep the SegmentedControl sliding selection aligned when a resized RTL container
  moves fixed-width pills without resizing them. Observe the selection track as well
  as its items; keep the existing input and keyboard contracts.
- f98f4b5: Expose the pure text-annotation geometry subpath and add an internal Web renderer
  that measures actual inline line fragments, preserves text selection, and cancels
  decorative motion for reduced-motion users. The renderer remains outside public
  exports and Storybook until Native fragment measurement and visual review are
  complete. See docs/text-annotation.md for the outstanding adoption boundary.

  Merge touching Web bidi fragments in the same measured vertical band to remove interior annotation seams; preserve separate lines and unselected gaps.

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

- def5311: CommandPalette now implements the filtering, empty-state, and section-naming behaviour its contract already declared.

  - Web `CommandPalette` filters `source` by `query` locally by default (case-insensitive substring over `label` and `textValue`, the same rule as the Native Combobox). Pass `queryState={{ filtering: "external", asyncState, queryValue, resultQuery }}` to show product-filtered results verbatim; stale external results (`queryValue !== resultQuery`) stay visible but cannot be activated. Sections emptied by filtering are dropped.
  - `CommandPaletteDescriptor` gains optional `emptyMessage` (announced once for the whole list when no result is visible; an `asyncState` message still wins) and optional `closeLabel` (renders a close button that dismisses with `"close-action"`). Both are validated as non-empty when present.
  - Section groups are named by `accessibilityLabel ?? label`.

  Migration: products that already filter with a substring rule need no change. Products that pass fuzzy, ranked, or server results without `filtering: "external"` must add it, otherwise the renderer narrows those results again. To show empty copy, move it from an ad-hoc `asyncState: { status: "empty" }` to `descriptor.emptyMessage` (the old route still works).

  The active row now resets only when the query changes. Previously a parent re-render that
  passed `source`/`queryState` as inline objects snapped the active row back to the first item,
  so arrow keys and pointer hover could not move it.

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

### Patch Changes

- def5311: Preserve Dialog and Sheet return focus after a real pointer click on the backdrop. Prevent the backdrop default blur from undoing modal cleanup or moving focus outside a busy modal; leave inside controls and dismissal policy unchanged. Diairy QA W16 supplies real pointer regression evidence. Native has no corresponding DOM default and remains unchanged. No public API or migration is required.

  The Native patch entry follows the fixed release train; no Native implementation changed because it has no browser mousedown default.

- def5311: Allow native/web shared screen shells to preserve host navigation and existing route gutters through header and contentInset. Utilverse already owns safe areas, so an extra padded shell would narrow its inputs and duplicate headers.

  Extend controlled composer slots for leading tools, auxiliary sends, maxLength and host validation. Add query-field, comment actions/permissions/paging, and a post-dismiss message-menu action so hosts keep durable writes and native modal ownership while consuming shared screen anatomy.

## 1.12.1

## 1.12.0

### Minor Changes

- 914b870: Unify the Progress `max` default at 100 through `progressRecipe.defaults.max`. Native previously defaulted to 1, so the same `value={76}` rendered on Web but threw a RangeError on Native. Native callers that pass fractions without `max` must either pass percentages or set `max={1}`. Native UploadItem now converts its 0–1 descriptor progress like Web does. Like the 1.11.0 API removals, this ships in a minor because the user decided on 2026-10-02 to migrate every managed consumer together; see packages/design-contracts/docs/migration-native-legacy-removal.md.
- 914b870: Allow `currentStepStatus: "complete"` on Steps. The cursor step and every step before it read as complete, so a finished flow no longer shows its last step as in progress. The cursor gets no `aria-current` when complete. The single-cursor derivation is unchanged.

### Patch Changes

- 914b870: Keep Web OtpField focusable while `busy`: the input becomes read-only with `aria-busy` instead of disabled, so focus no longer drops to the document body between submit and the server's answer. Visual dimming is unchanged.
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
- 5e394b6: Add opt-in BottomNavigation capsule presentation with an adjacent primary action,
  accessible collapsed labels and expanded text fallback. Existing routing remains controlled.
  Add the granular NavigationBar slot composition for Web/Native; Native uses an opaque
  surface without a new blur dependency. No existing consumer needs migration.
- 5e394b6: Add an optional underline presentation to the existing OtpField on both platforms. Boxes remains the default; the single real input, paste/autofill behavior and completion contract are preserved. Include matching role-based showcase states.
- 5e394b6: Remove deprecated compatibility APIs in the 1.11 fixed release train: Native state/content aliases, collection options and legacy Menu items, layout descriptors and numeric Surface geometry, and deprecated raw styling props. Remove Web Menu item onSelect and Tabs glyphSize aliases, plus contract layout-validator and catalog-summary aliases. Migrate renderer internals, both showcases, and managed consumers to canonical composition, items/selection, onAction, and token APIs. See packages/design-contracts/docs/migration-native-legacy-removal.md for the complete replacement table and verification boundaries.
- 5e394b6: Add optional ScrollProgress using the canonical Progress renderer and shared bounded scroll metrics. Web includes an explicit-host observer; Native composes the application's existing scroll events. No existing API migration is required.
- 5e394b6: Add optional bounce, hook and proximity Sidebar decoration while preserving link targets, keyboard order and reduced-motion behavior. Register three role-based component stories.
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
- 5e394b6: Share menu typeahead, table sorting/header semantics, Native field presentation and canonical
  carousel navigation/naming across optional motion hosts. Keep existing public APIs and optional
  peer boundaries. Reuse anchored-overlay validation and ThinkingOrb backdrop geometry; add a
  checked public component-to-catalog map and document the Table/DataTable selection boundary.

## 1.10.0

### Minor Changes

- 7b7e6c4: Toast visual refresh: tone is shown by a tinted circular icon badge with stroke SVG glyphs (neutral = bell) instead of an edge strip plus text glyph; the action becomes an end-aligned tinted pill; cards use the lg radius and secondary description colour. `toastRecipe` gains `tones.*.badge`, `icon.badgeDiameter`/`badgeRadius` and `action.background`/`radius`/`align`; `toneMark.width` is 0 (retired, slot kept). Native renders the badge around the host's `renderToneIcon`.

## 1.9.0

### Minor Changes

- 3ce99ac: Add opt-in stable sortable collections, row actions, content transitions, motion carousels and bounded celebrations (Web and Native, verified in Chromium, the iOS 27 simulator and the Android 16 emulator), plus an experimental Native shared-screen transition adapter. Celebration particles use the primary plus theme status accents. Keep runtime peers outside base entries and provide accessible action alternatives. Consumers of Screen Transitions 4.0.0 must apply the shipped conditional-export and native-availability patch; see docs/interaction-adapters.md for exact host compatibility and evidence limits.
- 3ce99ac: Implement Web ColorPicker (controlled sRGB HEX, alpha and presets), decorative text Watermark,
  and top Affix with nested-scroll observation and oversized-content fallback. Add granular
  contract/renderer exports, token-based styles, live showcase examples and browser regression
  coverage. The three implemented Web entries are stable; React Native remains unsupported for these Web-specific entries. No publication or
  consumer dependency changes are performed as part of this source change.

## 1.8.0

### Minor Changes

- d589299: Promote completed Web and React Native component contracts/renderers to stable, including the first-invalid-field Native Form focus path. ThinkingOrb becomes stable on Web and Native after required renderer evidence and installed iOS/Android Skia smoke.
- d589299: Add stable Masonry, fixed-row VirtualList, and QRCode entries for Web and Native, with shared geometry and UTF-8 QR contracts. QRCode peers remain optional and its matrices are decode-tested. Add a Native Cascader composition and remove the excluded Chart, AppProvider, BorderBeam, and Utility candidates from the catalog. Ship documented host patches for the optional native menu on RN 0.86.
- d589299: Add opt-in animated Statistic and morphing action Menu for web, and experimental image viewer,
  keyboard motion, gesture Sheet and OS context-menu adapters for native. Preserve root dependency
  isolation and document peer installation, behavior boundaries and pending device verification.
- d589299: Separate component stability from product adoption counts and product release QA. Promote Divider, Section, ListRow, Statistic, DescriptionList, EmptyState, Result, Heading, Top, BottomCTA, AspectRatio, Grid, Steps, TopBar, AuthScreenLayout, Radio, Avatar, Asset, CounterBadge, Image, VisuallyHidden, List, Timeline, BottomInfo, Link, AuthProviderButton, PasswordField, CheckboxGroup, RadioGroup, Chip, SegmentedControl, SearchField, NumberField, Toast, FloatingActionButton, Checkbox, Switch, ToggleGroup, Slider, OtpField, TagsInput, Select, Combobox, Layout, DatePicker, DateRangePicker, Accordion, Agreement, FilePicker, Tabs, BottomNavigation, LoadMore, Breadcrumb, Pagination, Menubar, Form Web, Web-only Splitter, and Mentions on their supported surfaces. Mentions proves caret-based query/insertion, named candidate actions, long labels, and Web keyboard interaction on both supported renderers; Native query callbacks run after commit. Native Form remains beta until its renderer supports first-invalid-field accessibility focus. TextFormat remains Web-only. Do not require visible long-copy layout for media, initials, numeric-count, page numerals, intentionally hidden text primitives, or behavior containers without a prose slot such as Form and DateRangePicker; keep their default and accessibility proofs. Keep component environment checks and require keyboard or host-action evidence only on surfaces whose behavior contract declares that interaction; Layout therefore requires Web skip-link keyboard proof and has no Native keyboard proof. DatePicker has browser keyboard selection/focus-return and Native selection host-action proof. DateRangePicker has browser range keyboard behavior and Native named-date host-action proof. Accordion, Agreement, and FilePicker now have per-surface interaction proof; FilePicker's Native OS picker remains a product adapter responsibility and is not claimed as device-tested. Tabs verifies roving focus, disabled skips, reduced-motion visibility, and Native activate; BottomNavigation verifies route intent while selection remains navigator-owned; LoadMore verifies viewport/manual requests, retry, deduplication, and long status labels. Menubar has actual Web keyboard navigation and long-label evidence. Breadcrumb has real Web route-link keyboard proof. Pagination has real Web page movement and boundary-focus keyboard proof; its four-digit layout stays covered by the 320px/200%/RTL browser test. Splitter remains Web-only and its drag grid, focusable keyboard actions, and RTL behavior are covered by its browser tests. Remove automatic parity evidence. Consumer policy 1.4.0 permits beta adoption with a shared adoption record instead of a separate ADR per component. Existing versioned app profiles retain their requirements until explicitly updated.
- d589299: Add an optional ThinkingOrb AI operation indicator with shared MIT-derived geometry,
  HJM semantic ink, localized labels and pausable motion. Web and optional Skia Native renderers are stable after their required matrices
  and installed iOS/Android Skia smoke. Native hosts must link the documented optional peers.

### Patch Changes

- d589299: Add the opt-in liquid Toast presentation with capsule and explicit island anchors. Native consumers
  import `createLiquidToastPresentation` from `@hjmds/react-native/toast-liquid` and provide it to a top,
  single-slot ToastRegion. The effect requires optional Skia, Reanimated and Worklets peers; ordinary
  imports remain independent of these modules. Shared descriptors retain standard rendering on Web.

  Preserve FIFO, action and dismissal ownership in the existing store, account for elapsed time before
  Native updates/pauses, and pause while entering or occluded by a host modal. Screen readers, reduced
  motion and constrained viewports use the standard surface. This remains beta; device geometry and
  performance verification are separate from unit and bundle checks.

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

### Patch Changes

- 5c74b76: AuthScreenLayout의 canonical 컴포넌트 스토리를 더합니다.

  정적 Storybook 검증은 catalog의 모든 컴포넌트가 `Components/<카테고리>` 아래 같은 이름의
  스토리를 갖기를 요구합니다. 1.3.3은 패턴 스토리(`Patterns/Agreement → SignInScreen`)만 있어
  그 검증에서 막혔습니다.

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

- cdc9ee0: Keep compact Toast messages and their close control on the same row. Place the
  optional action below the message so long localized copy and doubled text remain
  readable in narrow cards, including 420px cards in a desktop window. No
  descriptor, lifecycle, or Native Toast behavior changes.

  Keep Notice actions from shrinking a short retry label into several lines. Long
  copy and larger text wrap the action below the content when space runs out.

  After consuming the release, BurnTok can remove its temporary `.hjm-toast` and
  `.hjm-toast__content` overrides once the product's compact toast is rechecked.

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

### Minor Changes

- a7d87b0: 웹 렌더러가 `environment.textScale`의 large-text 전환을 받게 한다.

  `segmentedControlRecipe.adaptive.stackAtFontScale`은 계약이 선언한 축인데, 웹에서 그 전환을
  일으키는 것은 스타일시트의 `@media (max-width: 11em)`(브라우저 기본 글꼴 크기)뿐이었다.
  제품이 provider에 `textScale`을 선언하는 경로는 전환을 받지 못했다 — 같은 계약을 React
  Native만 구현한 상태였다 (#20).

  - `largeTextThreshold`(1.6)를 `foundations`에 이름 붙였다. `segmentedControlRecipe.adaptive
.stackAtFontScale`과 `topBarRecipe.largeTextThreshold`가 각자 적어 두었던 같은 값이다.
    `design-system-provider`는 `isLargeTextScale(textScale)`로 그 판정을 공개한다.
  - `HjmProvider`와 portal host(`overlays`·`toast`·`AnchoredPortal`)가 임계값을 넘을 때
    `data-large-text="true"`를 내보낸다. `data-text-scale`은 숫자라 속성 선택자로 `>= 1.6`을
    표현할 수 없다.
  - SegmentedControl의 스택 규칙이 그 플래그도 트리거로 받는다. 기존 미디어 쿼리는 그대로
    둔다 — 브라우저 기본 글꼴은 provider가 모르는 별개의 신호다.

  렌더러 번들 비용은 0이다. 같은 판정을 렌더러가 직접 하면 `./selection` 같은 granular
  entry가 provider 모듈을 통째로 끌어와 gzip 기준 24% 커진다(측정치는 이슈에 있다).
  `./provider` 예산만 raw 12_500 -> 12_700 · gzip 3_400 -> 3_600으로 올렸고 module 수는 3으로
  그대로다.

  topBar·description-list의 large-text 분기는 React Native 표면이며 이번 변경에 포함되지 않는다.

### Patch Changes

- 96ad9aa: Field·TextArea의 포커스 표시가 색조에만 기대던 문제를 고친다.

  포커스 링을 1px에서 계약된 2px(`focusIndicatorContract.width`)로 넓힌다. 표시 자체의 대비는
  원래 기준을 넘었지만(칸 배경 대비 낮 6.86:1 · 밤 7.98:1), **상태가 바뀐 것을 알아채는 단서**가
  색조뿐이었다 — 비포커스↔포커스 테두리 명도 대비는 낮 1.06:1, 밤 1.44:1이라 회색조에서는 두
  상태가 사실상 같은 그림이다. 밤에는 `rgb(203,213,225)` → `rgb(56,189,248)`로 바뀌며 칸 배경
  대비가 11.51에서 7.98로 오히려 떨어진다(에어리 웹 편지 편집기, 2026-09-13 접근성 검수).

  같은 화면의 다른 컨트롤은 없던 2px outline이 생기는 방식이라 단서가 형태였다. 가장 오래
  머무는 입력 칸만 예외였다. WCAG 1.4.1(색에만 의존하지 않기) 관점의 문제다.

  `.hjm-field__control`을 쓰는 모든 표면(TextField·TextArea·SearchField·PasswordField·
  NumberField·Select trigger·Combobox)이 같은 규칙을 공유하므로 링은 함께 넓어진다. 링은
  box-shadow라 레이아웃을 밀지 않는다.

  react-native renderer는 필드 포커스 테두리를 그리지 않아(OS가 처리) 이번 변경 대상이 아니다.

- 65cb6cf: Select의 빈 선택 항목에서 화살표 키가 움직이지 못하던 문제를 고친다.

  `disallowEmptySelection: false` · `loop: false`(둘 다 `selectBehaviorDefaults`)에서 선택이
  없으면 roving `aria-activedescendant`가 빈 선택 항목에서 시작하는데, 그 항목이 목록 끝에
  그려져 있고 `moveHighlight`가 `next`를 `loop`가 켜진 경우에만 허용했다. 결과적으로 기본값을
  쓰는 모든 Select에서 목록을 연 키보드 사용자는 `Home`을 먼저 눌러야 선택을 시작할 수 있었다
  (에어리 웹 "받을 도시 선택", 2026-09-12 접근성 검수).

  - 빈 선택 항목을 listbox의 **첫** entry로 그린다. 선택이 없을 때 활성 항목이 시작하는
    자리이므로, 목록 맨 아래는 화살표 이동의 출발점이 될 수 없다.
  - `moveHighlight`가 그 DOM 순서를 따른다: `Home`은 빈 선택, `End`는 마지막 실제 항목,
    빈 선택에서 `ArrowDown`은 `loop`와 무관하게 첫 항목, 첫 항목에서 `ArrowUp`은 빈 선택이다.
    `loop`는 목록의 양 끝을 잇는 역할만 한다(빈 선택에서 위 → 마지막 항목, 마지막 항목에서
    아래 → 빈 선택).
  - 닫힌 상태에서 키로 열 때도 같다. `End`/`ArrowUp`은 마지막 실제 항목을 집는다.

  **Migration.** 마우스 사용자에게는 "선택 안 함" 항목의 위치가 목록 끝에서 시작으로 바뀐다.
  option을 위치(`querySelector('[role="option"]')`)로 집는 테스트는 빈 선택 항목을
  (`.hjm-select__option--empty`) 먼저 만난다.

  react-native renderer는 빈 선택 항목을 그리지 않고 roving 키보드 탐색도 없어 이번 변경에
  포함되지 않는다.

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

### Patch Changes

- 2d01352: Switch의 꺼짐 상태가 다크 테마에서 보이지 않던 문제를 고친다.

  웹 renderer가 `switchRecipe.colors`의 `trackOffBorder`·`thumbOffBorder`를 그리지
  않아, 꺼짐 스위치가 `surfaceAlt` 트랙 위에 `surface`보다 어두운 `bg` 손잡이만
  얹은 모양이었다. canonical 다크 팔레트에서 트랙 대 카드 1.10:1, 손잡이 대 트랙
  1.20:1이라 컨트롤이 통째로 사라졌다(소비 앱 설정 화면, 2026-09-14).

  - `.hjm-switch__track`·`__thumb`이 꺼짐 상태에서 계약된 hairline을 그린다.
    `border`가 아니라 inset box-shadow다 — `box-sizing: border-box`에서 border는
    padding box를 줄이는데 `--hjm-switch-track-offset`은 그대로라 손잡이가 2px
    넘어간다.
  - 켜짐 트랙은 `trackOnBorder`(`border.focus`)를 얻고, 레시피에 `thumbOnBorder`가
    없으므로 켜짐 손잡이는 drop shadow만 유지한다.
  - `action-contrast.browser.test.tsx`가 두 테마에서 hairline 대비 3:1을 잡는다.

  react-native renderer는 플랫폼 `Switch`가 trackColor·thumbColor만 받아 hairline을
  표현할 수 없어 이번 변경에 포함되지 않는다.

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

### Patch Changes

- 0c060c4: 0.9.11의 스타일시트에 닫는 중괄호가 하나 많아 소비자 빌드가 깨지던 것을 고친다.

  0.9.11에서 SegmentedControl 큰 글자 쌓기 규칙을 넣을 때 미디어 쿼리 뒤에 `}`가 하나 남았다.
  Next(lightningcss) 소비자는 `Invalid empty selector`로 **빌드가 통째로 실패한다.**

  게이트가 전부 통과했던 이유를 함께 닫는다. SSR 단언은 스타일시트를 **문자열로만** 읽었고
  showcase 번들러는 `Unexpected "}"`를 경고로만 냈다. 이제 주석을 제거한 뒤 중괄호 균형을
  구조로 확인한다 — 0.9.11 상태로 되돌리면 이 검사가 실패하는 것을 확인했다.

  마이그레이션: 0.9.11을 쓰는 웹 소비자는 이 버전으로 올린다.

## 0.9.11

### Patch Changes

- 6efed96: 큰 글자에서 SegmentedControl이 웹에서도 옵션을 쌓는다.

  `segmentedControlRecipe.adaptive.largeTextLayout: "stacked"`는 계약에만 있었다. React Native
  렌더러는 이 값을 읽어 세로로 쌓는데 웹 렌더러는 한 번도 참조하지 않아, 같은 레시피가 두
  플랫폼에서 다른 레이아웃을 냈다. 소비 앱의 320px 화면에서 브라우저 글자 크기를 200%로
  올리면 보기 전환 컨트롤이 333px가 되어 가로 스크롤이 생긴다(100% 195px → 150% 263px →
  200% 333px). 잘리는 글자는 없지만 화면 폭을 넘는 행이 남는다.

  트리거는 레시피의 `stackAtFontScale`이 아니라 스타일시트의 `@media (max-width: 11em)`이다.
  웹에서 `textScale`을 provider에 선언하는 제품이 없고, 브라우저 사용자가 실제로 바꾸는 값은
  기본 글꼴 크기이며 미디어 쿼리의 `em`이 정확히 그 크기이기 때문이다. 11em은 100%에서 176px
  (실존하지 않는 폭이라 기존 행은 그대로)이고 200%에서 352px다. Chrome에서 기본 글꼴 크기를
  직접 바꿔 실측했다: 320px·200%와 352px·200%는 쌓이고, 360px·390px·200%와 320px·150%는
  행을 유지한다. 쌓을 때는 행 전용 선언 두 개를 푼다 — `flex: 1 1 0`은 높이가 auto인 열을
  padding만 남기고 접고, `max-content`는 전체 폭을 받은 라벨의 줄바꿈을 막는다.

  레시피가 `"stacked"`를 그만 선언하면 SSR 테스트가 깨지므로 계약과 스타일시트가 조용히
  어긋나지 않는다.

  마이그레이션: 없음. 브라우저 글자 크기가 200% 이상인 좁은 화면에서만 레이아웃이 바뀐다.
  제품이 `textScale`을 선언해 큰 글자를 표현하는 웹 경로는 아직 이 전환을 받지 않는다.

## 0.9.10

### Patch Changes

- 47e1d80: 단독(standalone) 링크가 두 축 모두 최소 터치 타깃을 지킨다.

  `linkRecipe.variants.standalone`이 높이만 `control.minTouchTarget`으로 잡고 있어서 "닫기",
  "Write"처럼 짧은 라벨은 폭이 36pt까지 좁아졌다. 소비 앱의 390pt 화면에서 실제로 36×44
  링크가 확인됐다. 계약에 `minWidth`를 추가하고 웹 렌더러의 `.hjm-link[data-variant="standalone"]`에
  `min-inline-size`와 `justify-content: center`를 적용한다. 문장 안(inline) 링크는 글줄을
  따라가야 하므로 최소 크기를 강제하지 않는다.

  마이그레이션: 없음. 짧은 라벨의 단독 링크가 좌우로 최소 44pt까지 넓어진다.

## 0.9.9

## 0.9.8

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
- aafecc5: Make zero-delay Tooltip focus and dismissal transitions synchronous, and preserve pointer transit between a trigger and its portaled Tooltip by following `relatedTarget` instead of a timing grace period.
- 6079dab: Make dark neutral surface edges and quiet text readable, and give secondary buttons and icon buttons a contrasting outline in both themes. The dark border now separates from every neutral surface at 3:1 or above; dark textWeak reaches 4.5:1 on those surfaces while retaining the text emphasis order. Secondary action borders use textSub through the shared recipe and Web CSS. ThemeColors and component props are unchanged; ghost actions remain transparent.

  Consumers can remove overrides that only repair these default colors after upgrading the fixed package train together. See `packages/design-contracts/docs/migration-0.9.1.md` for contrast scope and remaining product-specific checks.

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
