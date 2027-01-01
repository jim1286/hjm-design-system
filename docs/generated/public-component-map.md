# HJM 공개 컴포넌트와 카탈로그 대응표

카탈로그는 의미 계약, package exports는 실제 사용 가능한 API다. 2026-10-01 중복 조사에서 TextField와 Table 등 공개 이름이 카탈로그 밖이라 전체 범위를 놓칠 수 있음을 확인해 이 대응표를 추가했다. source와 manifest에서 생성하며 새로운 미분류 공개 이름은 검사에서 실패한다. 표의 역할은 stable 성숙도나 기기 검증을 뜻하지 않는다. 2026-10-18부터 companion·extension 분류는 catalog 행의 `companions`·`extensions`에서 읽는다.

## @hjmds/react

고유 공개 컴포넌트 및 provider 이름 267개. 재노출된 이름은 한 번만 센다.

| 공개 API | 계약 | 역할 | import 경로 |
| --- | --- | --- | --- |
| Accordion | Accordion | canonical | root, ./display |
| AccountSwitcher | 별도 보조 기능 | supplemental | ./task-controls |
| ActivityChip | 별도 보조 기능 | supplemental | ./activity-chip, ./feedback |
| ActivityHeatmap | 별도 보조 기능 | supplemental | ./activity-heatmap |
| Affix | Affix | canonical | ./affix |
| Agreement | Agreement | canonical | root, ./agreement |
| AlertDialog | AlertDialog | canonical | root, ./overlays |
| AlertDialogQueueProvider | AlertDialog | companion-or-alternative | ./alert-dialog-queue |
| Anchor | Anchor | canonical | root, ./anchor |
| AnimatedStatistic | Statistic | optional-extension | ./statistic-motion |
| AspectRatio | AspectRatio | canonical | root, ./layout |
| Asset | Asset | canonical | root, ./asset |
| AssetGroup | Asset | companion-or-alternative | root, ./asset |
| AttachedPhoto | Image | optional-extension | ./image-viewer |
| AuthProviderButton | AuthProviderButton | canonical | root, ./provider-button |
| AuthScreenFooter | AuthScreenLayout | companion-or-alternative | root, ./auth-screen |
| AuthScreenHero | AuthScreenLayout | companion-or-alternative | root, ./auth-screen |
| AuthScreenLayout | AuthScreenLayout | canonical | root, ./auth-screen |
| Avatar | Avatar | canonical | root, ./display |
| AvatarGroup | Avatar | companion-or-alternative | root, ./display |
| Badge | Badge | canonical | root, ./display |
| BarChart | Chart | companion-or-alternative | ./chart |
| BezierEditor | 별도 보조 기능 | supplemental | ./authoring-tools |
| BottomCTA | BottomCTA | canonical | root, ./bottom-cta |
| BottomInfo | BottomInfo | canonical | root, ./bottom-info |
| BottomNavigation | BottomNavigation | canonical | root, ./navigation |
| BottomNavigationInsetProvider | BottomNavigation | companion-or-alternative | root, ./navigation |
| Breadcrumb | Breadcrumb | canonical | root, ./breadcrumb, ./navigation |
| Button | Button | canonical | root, ./actions |
| ButtonLink | Button | companion-or-alternative | root, ./actions |
| Calendar | Calendar | canonical | root, ./calendar |
| CalendarFoldHeader | Calendar | companion-or-alternative | root, ./calendar |
| Card | Card | canonical | root, ./display |
| Carousel | Carousel | canonical | root, ./carousel |
| CarouselMotion | Carousel | optional-extension | ./carousel-motion |
| Celebration | 별도 보조 기능 | supplemental | ./celebration |
| ChartLegend | Chart | companion-or-alternative | ./chart |
| ChatDateSeparator | ChatDateSeparator | canonical | ./screens |
| ChatMessage | ChatMessage | canonical | ./screens |
| ChatRoomActions | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomCreate | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomDetails | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomInvite | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomMembers | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomProfile | 별도 보조 기능 | supplemental | ./communication |
| ChatScreen | ChatScreen | canonical | ./screens |
| Checkbox | Checkbox | canonical | root, ./selection |
| CheckboxGroup | CheckboxGroup | canonical | root, ./selection |
| Chip | Chip | canonical | root, ./selection |
| ChoiceRow | 별도 보조 기능 | supplemental | ./choice-row |
| CircularPhotoCropper | Image | optional-extension | ./image-viewer |
| ClipboardButton | Button | companion-or-alternative | root, ./clipboard |
| ClipboardIconButton | IconButton | companion-or-alternative | root, ./clipboard |
| CodeBlock | 별도 보조 기능 | supplemental | ./code-block |
| CohortRetentionTable | 별도 보조 기능 | supplemental | ./data-workflows |
| Collapsible | Collapsible | canonical | root, ./collapsible |
| CollapsibleMarker | Collapsible | companion-or-alternative | root, ./collapsible |
| CollectionRail | List | companion-or-alternative | ./collection-rail |
| ColorPicker | ColorPicker | canonical | ./color-picker |
| ColorSwatchPicker | ColorPicker | companion-or-alternative | ./color-picker |
| Combobox | Combobox | canonical | root, ./forms |
| CommandPalette | CommandPalette | canonical | root, ./command-palette |
| CommentThreadRow | CommentThreadRow | canonical | ./screen-flows |
| CommentThreadScreen | CommentThreadScreen | canonical | ./screen-flows |
| ComparisonTable | DataTable | companion-or-alternative | ./data-table |
| CompletionScreen | 별도 보조 기능 | supplemental | ./completion-screen |
| CompositionLayout | CompositionLayout | canonical | ./screens |
| Container | Container | canonical | root, ./layout |
| ContentTransition | 별도 보조 기능 | supplemental | ./content-transition |
| ContextMenu | ContextMenu | canonical | root, ./context-menu |
| ConversationListScreen | 별도 보조 기능 | supplemental | ./screens |
| ConversationRow | 별도 보조 기능 | supplemental | ./conversation-row |
| ConversionFunnel | 별도 보조 기능 | supplemental | ./data-workflows |
| CorrelationMatrix | 별도 보조 기능 | supplemental | ./data-workflows |
| CounterBadge | CounterBadge | canonical | root, ./display |
| DataTable | DataTable | canonical | root, ./data-table |
| DateEntry | Field | optional-extension | ./date-entry |
| DatePicker | DatePicker | canonical | root, ./date-picker, ./forms |
| DateRangePicker | DateRangePicker | canonical | root, ./date-range |
| DescriptionList | DescriptionList | canonical | root, ./display |
| Dialog | Dialog | canonical | root, ./overlays |
| Divider | Divider | canonical | root, ./display |
| DocumentResource | Card | optional-extension | ./document-resource |
| DrawingEditor | DrawingEditor | canonical | ./drawing-editor |
| DurationField | NumberField | optional-extension | ./duration-field |
| EditorScreen | EditorScreen | canonical | ./screen-flows |
| EffectSurface | 별도 보조 기능 | supplemental | ./effect-surface |
| EmptyState | EmptyState | canonical | root, ./feedback |
| EnterStagger | 별도 보조 기능 | supplemental | ./content-transition |
| EntryFocusBoundary | 별도 보조 기능 | supplemental | ./screens |
| EventAttendanceCard | 별도 보조 기능 | supplemental | ./social-compositions |
| ExpandableSearch | 별도 보조 기능 | supplemental | ./communication |
| Field | Field | canonical | root, ./forms |
| FieldGroup | Field | optional-extension | ./field-group |
| FilePicker | FilePicker | canonical | root, ./file-picker, ./forms |
| FilterRecovery | 별도 보조 기능 | supplemental | ./collection-editing |
| FilterSheet | SearchScreen | companion-or-alternative | ./screen-flows |
| FlapText | 별도 보조 기능 | supplemental | ./flap-text |
| FloatingActionButton | FloatingActionButton | canonical | root, ./floating-action-button |
| FolderPreview | Collapsible | optional-extension | ./folder-preview |
| FollowListScreen | 별도 보조 기능 | supplemental | ./follow-list |
| FollowProfileCard | 별도 보조 기능 | supplemental | ./social-compositions |
| Form | Form | canonical | root, ./forms |
| GravityLetters | Text | optional-extension | ./gravity-letters |
| Grid | Grid | canonical | root, ./layout |
| GridReveal | Image | optional-extension | ./grid-reveal |
| Heading | Heading | canonical | root, ./heading |
| HistogramExplorer | 별도 보조 기능 | supplemental | ./data-workflows |
| HjmProvider | DesignSystemProvider | canonical | root, ./provider |
| Icon | Icon | canonical | root, ./display |
| IconButton | IconButton | canonical | root, ./actions |
| IconButtonLink | IconButton | companion-or-alternative | root, ./actions |
| IconTile | IconTile | canonical | ./screens |
| IconTransition | 별도 보조 기능 | supplemental | ./content-transition, ./icon-transition |
| IdentityLink | 별도 보조 기능 | supplemental | ./identity-link |
| Image | Image | canonical | root, ./display |
| ImageChoiceGroup | ImageChoiceGroup | canonical | ./image-choice |
| ImageComparison | 별도 보조 기능 | supplemental | ./image-comparison |
| ImageViewer | Image | optional-extension | ./image-viewer |
| ImageViewerTrigger | Image | optional-extension | ./image-viewer |
| ImmersiveOverlay | Dialog | companion-or-alternative | root, ./overlays |
| ImportFieldMapping | 별도 보조 기능 | supplemental | ./data-workflows |
| InlineConfirm | Button | optional-extension | ./inline-confirm |
| InlineEdit | 별도 보조 기능 | supplemental | ./collection-editing |
| ItemSummary | 별도 보조 기능 | supplemental | ./item-summary |
| JourneyProgress | 별도 보조 기능 | supplemental | ./journey-progress |
| Layout | Layout | canonical | root, ./layout |
| LikeButton | 별도 보조 기능 | supplemental | ./like-button |
| LineChart | Chart | companion-or-alternative | ./chart |
| LineScore | DataTable | companion-or-alternative | ./data-table |
| Link | Link | canonical | root, ./actions |
| List | List | canonical | root, ./display |
| ListDetailScreen | ListDetailScreen | canonical | ./screen-flows |
| ListMotion | 별도 보조 기능 | supplemental | ./list-motion |
| ListMotionRow | 별도 보조 기능 | supplemental | ./list-motion |
| ListRow | ListRow | canonical | root, ./display |
| ListSeparator | List | companion-or-alternative | root, ./display |
| LoadMore | LoadMore | canonical | root, ./navigation |
| Masonry | Masonry | canonical | ./masonry |
| MatrixTable | DataTable | companion-or-alternative | ./data-table |
| MediaAlbumPageStatus | ChatMessage | companion-or-alternative | ./screens |
| MediaSelectionCell | MediaSelectionScreen | companion-or-alternative | ./screen-flows |
| MediaSelectionScreen | MediaSelectionScreen | canonical | ./screen-flows |
| MediaTransport | 별도 보조 기능 | supplemental | ./media-transport |
| Mentions | Mentions | canonical | root, ./mentions |
| Menu | Menu | canonical | root, ./overlays |
| Menubar | Menubar | canonical | root, ./menubar |
| MessageComposer | MessageComposer | canonical | ./screens |
| ModerationForm | ModerationScreen | companion-or-alternative | ./screen-flows |
| ModerationScreen | ModerationScreen | canonical | ./screen-flows |
| MorphingMenu | Menu | optional-extension | ./menu-morph |
| MultiDateCalendar | Calendar | companion-or-alternative | root, ./calendar |
| NativeSelect | Select | companion-or-alternative | root, ./forms |
| NavigationBar | TopBar | companion-or-alternative | ./navigation-bar |
| Notice | Notice | canonical | root, ./feedback |
| NotificationBell | IconButton | optional-extension | ./notification-bell |
| NotificationInboxScreen | NotificationInboxScreen | canonical | ./screens |
| NotificationItem | NotificationItem | canonical | ./screens |
| NotificationRow | NotificationRow | canonical | ./screens |
| NumberField | NumberField | canonical | root, ./forms, ./number-field |
| OnboardingScreen | OnboardingScreen | canonical | ./screen-flows |
| OtpField | OtpField | canonical | root, ./forms, ./otp-field |
| OverlayStackProvider | Dialog | companion-or-alternative | root, ./overlay-stack |
| OverviewScreen | 별도 보조 기능 | supplemental | ./design-profile |
| PageIndicator | PageIndicator | canonical | root, ./carousel |
| Pagination | Pagination | canonical | root, ./navigation, ./pagination |
| PaperPiece | 별도 보조 기능 | supplemental | ./paper-piece |
| PasswordField | PasswordField | canonical | root, ./forms, ./password-field |
| PasswordRulesField | 별도 보조 기능 | supplemental | ./task-controls |
| PendingContent | Spinner | companion-or-alternative | root, ./feedback |
| PermissionScreen | PermissionScreen | canonical | ./screen-flows |
| PhotoAttachmentField | Image | optional-extension | ./image-viewer |
| PhotoSourceSheet | PhotoSourceSheet | canonical | ./screen-flows |
| PieChart | Chart | companion-or-alternative | ./chart |
| Popover | Popover | canonical | root, ./popover |
| PricingChoice | 별도 보조 기능 | supplemental | ./task-controls |
| ProfileScreen | ProfileScreen | canonical | ./screen-flows |
| ProfileSummary | ProfileSummary | canonical | ./screen-flows |
| Progress | Progress | canonical | root, ./feedback |
| ProgressiveBlur | 별도 보조 기능 | supplemental | ./progressive-blur |
| ProportionBar | 별도 보조 기능 | supplemental | ./proportion-bar |
| QRCode | QRCode | canonical | ./qr-code |
| QuickActions | 별도 보조 기능 | supplemental | ./quick-actions |
| QuoteCard | Card | companion-or-alternative | root, ./display |
| RadarChart | Chart | companion-or-alternative | ./chart |
| Radio | Radio | canonical | root, ./selection |
| RadioGroup | RadioGroup | canonical | root, ./selection |
| RangeBar | 별도 보조 기능 | supplemental | ./range-bar |
| Rating | 별도 보조 기능 | supplemental | ./rating |
| ReactionPicker | Button | optional-extension | ./reaction-picker |
| RefreshingContent | 별도 보조 기능 | supplemental | ./refreshing-content |
| RepeatableFieldGroup | 별도 보조 기능 | supplemental | ./collection-editing |
| ReplyComposer | 별도 보조 기능 | supplemental | ./communication |
| ReplyMessage | 별도 보조 기능 | supplemental | ./communication |
| Result | Result | canonical | root, ./feedback |
| SavedItemsScreen | 별도 보조 기능 | supplemental | ./saved-items |
| ScatterChart | Chart | companion-or-alternative | ./chart |
| SceneBackdrop | 별도 보조 기능 | supplemental | ./scene-backdrop |
| ScreenLayout | ScreenLayout | canonical | ./screens |
| ScriptedScene | 별도 보조 기능 | supplemental | ./scripted-scene |
| ScrollProgress | Progress | optional-extension | ./scroll-progress |
| SearchField | SearchField | canonical | root, ./forms |
| SearchScreen | SearchScreen | canonical | ./screen-flows |
| Section | Section | canonical | root, ./layout |
| SegmentedControl | SegmentedControl | canonical | root, ./selection |
| Select | Select | canonical | root, ./forms |
| SelectionActionBar | 별도 보조 기능 | supplemental | ./collection-editing |
| SettingsScreen | SettingsScreen | canonical | ./screens |
| ShareSheet | 별도 보조 기능 | supplemental | ./share-sheet |
| Sheet | Sheet | canonical | root, ./overlays |
| SheetSteps | 별도 보조 기능 | supplemental | ./sheet-steps |
| ShortcutRail | Chip | companion-or-alternative | ./shortcut-rail |
| ShortcutRecorder | 별도 보조 기능 | supplemental | ./authoring-tools |
| Sidebar | Sidebar | canonical | root, ./sidebar |
| SidePanel | SidePanel | canonical | root, ./side-panel |
| Skeleton | Skeleton | canonical | root, ./feedback |
| SkipNav | SkipNav | canonical | root, ./skip-nav |
| Slider | Slider | canonical | root, ./forms, ./slider |
| SortableCollection | 별도 보조 기능 | supplemental | ./sortable |
| Sparkline | Chart | companion-or-alternative | ./chart |
| Spinner | Spinner | canonical | root, ./feedback |
| SplitAction | 별도 보조 기능 | supplemental | ./task-controls |
| Splitter | Splitter | canonical | root, ./splitter |
| Stack | Stack | canonical | root, ./layout |
| Statistic | Statistic | canonical | root, ./display |
| StatisticGroup | Statistic | companion-or-alternative | root, ./display |
| StatusText | Text | companion-or-alternative | root, ./status-text |
| StepPlayer | Steps | optional-extension | ./step-player |
| Steps | Steps | canonical | root, ./navigation, ./steps |
| StreamingAnswer | 별도 보조 기능 | supplemental | ./streaming-answer |
| Surface | Surface | canonical | root, ./layout |
| SwipeActions | 별도 보조 기능 | supplemental | ./swipe-actions |
| Switch | Switch | canonical | root, ./selection |
| Table | DataTable | companion-or-alternative | root, ./display |
| TableColumnSettings | 별도 보조 기능 | supplemental | ./collection-editing |
| TabPanel | Tabs | companion-or-alternative | root, ./navigation |
| Tabs | Tabs | canonical | root, ./navigation |
| Tag | Tag | canonical | root, ./display |
| TagsInput | TagsInput | canonical | root, ./tags-input |
| TargetSummary | 별도 보조 기능 | supplemental | ./data-workflows |
| TaskList | List | optional-extension | ./task-list |
| Text | Text | canonical | root, ./layout |
| TextArea | TextArea | canonical | root, ./forms |
| TextField | Field | companion-or-alternative | root, ./forms |
| TextFormat | TextFormat | canonical | root, ./text-formats |
| TextTransition | 별도 보조 기능 | supplemental | ./content-transition |
| ThinkingOrb | ThinkingOrb | canonical | ./thinking-orb |
| Timeline | Timeline | canonical | root, ./display |
| TimePicker | TimePicker | canonical | root, ./time-picker |
| Toast | Toast | canonical | root, ./toast |
| ToastProvider | Toast | companion-or-alternative | root, ./toast |
| ToggleFeedbackButton | 별도 보조 기능 | supplemental | ./toggle-feedback |
| ToggleGroup | ToggleGroup | canonical | root, ./toggle-group |
| Tooltip | Tooltip | canonical | root, ./overlays |
| Top | Top | canonical | root, ./top |
| TopBar | TopBar | canonical | root, ./top-bar |
| TopBarActionGroup | TopBar | companion-or-alternative | root, ./top-bar |
| Tour | Tour | canonical | root, ./tour |
| TransferList | TransferList | canonical | root, ./transfer-list |
| TransferTask | 별도 보조 기능 | supplemental | ./transfer-task |
| Tree | Tree | canonical | root, ./tree |
| TypingIndicator | TypingIndicator | canonical | ./screens |
| UploadItem | UploadItem | canonical | root, ./display, ./upload-item |
| VirtualList | VirtualList | canonical | ./virtual-list |
| VisuallyHidden | VisuallyHidden | canonical | root, ./layout |
| VoiceNote | Asset | optional-extension | ./voice-note |
| Watermark | Watermark | canonical | ./watermark |

## @hjmds/react-native

고유 공개 컴포넌트 및 provider 이름 286개. 재노출된 이름은 한 번만 센다.

| 공개 API | 계약 | 역할 | import 경로 |
| --- | --- | --- | --- |
| Accordion | Accordion | canonical | root, ./data-display |
| AccountSwitcher | 별도 보조 기능 | supplemental | ./task-controls |
| ActivityChip | 별도 보조 기능 | supplemental | ./activity-chip, ./feedback |
| ActivityHeatmap | 별도 보조 기능 | supplemental | ./activity-heatmap |
| Agreement | Agreement | canonical | root, ./agreement |
| AlertDialog | AlertDialog | canonical | root, ./overlays |
| AlertDialogQueueProvider | AlertDialog | companion-or-alternative | ./alert-dialog-queue |
| AnimatedStatistic | Statistic | optional-extension | ./statistic-motion |
| AspectRatio | AspectRatio | canonical | root, ./primitives |
| Asset | Asset | canonical | root, ./asset |
| AssetGroup | Asset | companion-or-alternative | root, ./asset |
| AttachedPhoto | Image | optional-extension | ./image-viewer |
| AuthProviderButton | AuthProviderButton | canonical | root, ./provider-button |
| AuthScreenFooter | AuthScreenLayout | companion-or-alternative | root, ./auth-screen |
| AuthScreenHero | AuthScreenLayout | companion-or-alternative | root, ./auth-screen |
| AuthScreenLayout | AuthScreenLayout | canonical | root, ./auth-screen |
| Avatar | Avatar | canonical | root, ./data-display |
| Badge | Badge | canonical | root, ./data-display |
| BarChart | Chart | companion-or-alternative | ./chart |
| Barcode | 별도 보조 기능 | supplemental | ./barcode |
| BezierEditor | 별도 보조 기능 | supplemental | ./authoring-tools |
| BottomCTA | BottomCTA | canonical | root, ./actions, ./bottom-cta |
| BottomInfo | BottomInfo | canonical | root, ./bottom-info |
| BottomNavigation | BottomNavigation | canonical | root, ./navigation, ./top-bar |
| BottomNavigationInsetProvider | BottomNavigation | companion-or-alternative | root, ./navigation, ./top-bar |
| Button | Button | canonical | root, ./actions, ./bottom-cta |
| Calendar | Calendar | canonical | root, ./calendar |
| CalendarFoldHeader | Calendar | companion-or-alternative | root, ./calendar |
| Card | Card | canonical | root, ./data-display |
| Carousel | Carousel | canonical | root, ./carousel |
| CarouselMotion | Carousel | optional-extension | ./carousel-motion |
| Celebration | 별도 보조 기능 | supplemental | ./celebration |
| CellGrid | 별도 보조 기능 | supplemental | ./cell-grid |
| CellTrace | 별도 보조 기능 | supplemental | ./cell-trace |
| ChartLegend | Chart | companion-or-alternative | ./chart |
| ChatDateSeparator | ChatDateSeparator | canonical | ./screens |
| ChatMessage | ChatMessage | canonical | ./screens |
| ChatRoomActions | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomCreate | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomDetails | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomInvite | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomMembers | 별도 보조 기능 | supplemental | ./communication |
| ChatRoomProfile | 별도 보조 기능 | supplemental | ./communication |
| ChatScreen | ChatScreen | canonical | ./screens |
| Checkbox | Checkbox | canonical | root, ./inputs |
| CheckboxGroup | CheckboxGroup | canonical | root, ./inputs |
| Chip | Chip | canonical | root, ./inputs |
| ChoiceRow | 별도 보조 기능 | supplemental | ./choice-row |
| CircularPhotoCropper | Image | optional-extension | ./image-viewer |
| CodeBlock | 별도 보조 기능 | supplemental | ./code-block |
| CohortRetentionTable | 별도 보조 기능 | supplemental | ./data-workflows |
| Collapsible | Collapsible | canonical | root, ./collapsible |
| CollapsibleMarker | Collapsible | companion-or-alternative | root, ./collapsible |
| CollectionRail | List | companion-or-alternative | ./collection-rail |
| ColorPicker | ColorPicker | canonical | ./color-picker |
| ColorSwatchPicker | ColorPicker | companion-or-alternative | ./color-picker |
| Combobox | Combobox | canonical | root, ./forms |
| CommentThreadRow | CommentThreadRow | canonical | ./screen-flows |
| CommentThreadScreen | CommentThreadScreen | canonical | ./screen-flows |
| ComparisonTable | DataTable | companion-or-alternative | ./data-table |
| CompletionScreen | 별도 보조 기능 | supplemental | ./completion-screen |
| CompositionLayout | CompositionLayout | canonical | ./screens |
| Container | Container | canonical | root, ./primitives |
| ContentTransition | 별도 보조 기능 | supplemental | ./content-transition |
| ContextMenu | ContextMenu | canonical | ./context-menu |
| ConversationListScreen | 별도 보조 기능 | supplemental | ./screens |
| ConversationRow | 별도 보조 기능 | supplemental | ./conversation-row |
| ConversionFunnel | 별도 보조 기능 | supplemental | ./data-workflows |
| CorrelationMatrix | 별도 보조 기능 | supplemental | ./data-workflows |
| CounterBadge | CounterBadge | canonical | root, ./data-display |
| DataTable | DataTable | canonical | ./data-table |
| DateEntry | Field | optional-extension | ./date-entry |
| DatePicker | DatePicker | canonical | root, ./date-picker, ./inputs |
| DateRangePicker | DateRangePicker | canonical | root, ./date-range |
| DescriptionList | DescriptionList | canonical | root, ./data-display |
| Dialog | Dialog | canonical | root, ./overlays |
| Divider | Divider | canonical | root, ./data-display |
| DocumentResource | Card | optional-extension | ./document-resource |
| DrawingEditor | DrawingEditor | canonical | ./drawing-editor |
| DrawingPad | 별도 보조 기능 | supplemental | ./drawing-pad |
| DrawingView | 별도 보조 기능 | supplemental | ./drawing-pad |
| DurationField | NumberField | optional-extension | ./duration-field |
| EditorScreen | EditorScreen | canonical | ./screen-flows |
| EffectSurface | 별도 보조 기능 | supplemental | ./effect-surface |
| EmptyState | EmptyState | canonical | root, ./feedback |
| EnterStagger | 별도 보조 기능 | supplemental | ./content-transition |
| EntryFocusBoundary | 별도 보조 기능 | supplemental | ./screens |
| EventAttendanceCard | 별도 보조 기능 | supplemental | ./social-compositions |
| ExpandableSearch | 별도 보조 기능 | supplemental | ./communication |
| Field | Field | canonical | root, ./forms |
| FieldGroup | Field | optional-extension | ./field-group |
| FilePicker | FilePicker | canonical | root, ./file-picker, ./inputs |
| FilterRecovery | 별도 보조 기능 | supplemental | ./collection-editing |
| FilterSheet | SearchScreen | companion-or-alternative | ./screen-flows |
| FlapText | 별도 보조 기능 | supplemental | ./flap-text |
| FlipCard | 별도 보조 기능 | supplemental | ./flip-card |
| FloatingActionButton | FloatingActionButton | canonical | root, ./floating-action-button |
| FolderPreview | Collapsible | optional-extension | ./folder-preview |
| FollowListScreen | 별도 보조 기능 | supplemental | ./follow-list |
| FollowProfileCard | 별도 보조 기능 | supplemental | ./social-compositions |
| Form | Form | canonical | root, ./forms |
| GestureSheet | Sheet | optional-extension | ./sheet-gesture |
| GestureSheetInput | Field | optional-extension | ./sheet-gesture |
| GestureSheetProvider | Sheet | optional-extension | ./sheet-gesture |
| GravityLetters | Text | optional-extension | ./gravity-letters |
| Grid | Grid | canonical | root, ./primitives |
| GridReveal | Image | optional-extension | ./grid-reveal |
| Handwriting | 별도 보조 기능 | supplemental | ./handwriting |
| Heading | Heading | canonical | root, ./heading |
| HistogramExplorer | 별도 보조 기능 | supplemental | ./data-workflows |
| HjmNativeProvider | DesignSystemProvider | canonical | root, ./provider |
| Icon | Icon | canonical | root, ./primitives |
| IconButton | IconButton | canonical | root, ./actions, ./bottom-cta |
| IconButtonLink | IconButton | companion-or-alternative | root, ./actions, ./bottom-cta |
| IconTile | IconTile | canonical | ./screens |
| IconTransition | 별도 보조 기능 | supplemental | ./content-transition |
| IdentityLink | 별도 보조 기능 | supplemental | ./identity-link |
| Image | Image | canonical | root, ./data-display |
| ImageChoiceGroup | ImageChoiceGroup | canonical | ./image-choice |
| ImageComparison | 별도 보조 기능 | supplemental | ./image-comparison |
| ImageViewer | Image | optional-extension | ./image-viewer |
| ImageViewerCore | 별도 보조 기능 | supplemental | ./image-viewer-core |
| ImageViewerTrigger | Image | optional-extension | ./image-viewer |
| ImmersiveOverlay | Dialog | companion-or-alternative | root, ./overlays |
| ImportFieldMapping | 별도 보조 기능 | supplemental | ./data-workflows |
| InlineConfirm | Button | optional-extension | ./inline-confirm |
| InlineEdit | 별도 보조 기능 | supplemental | ./collection-editing |
| ItemSummary | 별도 보조 기능 | supplemental | ./item-summary |
| JourneyProgress | 별도 보조 기능 | supplemental | ./journey-progress |
| KeyboardAvoidanceContext | 별도 보조 기능 | supplemental | ./keyboard |
| KeyboardAvoiding | 별도 보조 기능 | supplemental | root, ./keyboard |
| KeyboardDock | 별도 보조 기능 | supplemental | ./keyboard-controller |
| KeyboardFormScrollView | 별도 보조 기능 | supplemental | ./keyboard-controller |
| KeyboardMotionProvider | 별도 보조 기능 | supplemental | ./keyboard-controller |
| LaunchScene | 별도 보조 기능 | supplemental | ./launch-scene |
| Layout | Layout | canonical | root, ./primitives |
| LikeButton | 별도 보조 기능 | supplemental | ./like-button |
| LineChart | Chart | companion-or-alternative | ./chart |
| LineScore | DataTable | companion-or-alternative | ./data-table |
| Link | Link | canonical | root, ./actions, ./bottom-cta |
| List | List | canonical | root, ./data-display |
| ListDetailScreen | ListDetailScreen | canonical | ./screen-flows |
| ListMotion | 별도 보조 기능 | supplemental | ./list-motion |
| ListMotionRow | 별도 보조 기능 | supplemental | ./list-motion |
| ListRow | ListRow | canonical | root, ./data-display |
| ListSeparator | List | companion-or-alternative | root, ./data-display |
| LoadMore | LoadMore | canonical | root, ./navigation, ./top-bar |
| MarqueeText | 별도 보조 기능 | supplemental | ./marquee-text |
| Masonry | Masonry | canonical | ./masonry |
| MatrixTable | DataTable | companion-or-alternative | ./data-table |
| MediaAlbumPageStatus | ChatMessage | companion-or-alternative | ./screens |
| MediaSelectionCell | MediaSelectionScreen | companion-or-alternative | ./screen-flows |
| MediaSelectionScreen | MediaSelectionScreen | canonical | ./screen-flows |
| MediaTransport | 별도 보조 기능 | supplemental | ./media-transport |
| Mentions | Mentions | canonical | root, ./mentions |
| Menu | Menu | canonical | root, ./navigation, ./top-bar |
| MessageComposer | MessageComposer | canonical | ./screens |
| ModerationForm | ModerationScreen | companion-or-alternative | ./screen-flows |
| ModerationScreen | ModerationScreen | canonical | ./screen-flows |
| MultiDateCalendar | Calendar | companion-or-alternative | root, ./calendar |
| NativeContextMenu | ContextMenu | optional-extension | ./context-menu-native |
| NavigationBar | TopBar | companion-or-alternative | ./navigation-bar |
| NestedKeyboardOwnersContext | 별도 보조 기능 | supplemental | ./keyboard |
| NodeDiagram | 별도 보조 기능 | supplemental | ./node-diagram |
| Notice | Notice | canonical | root, ./feedback |
| NotificationBell | IconButton | optional-extension | ./notification-bell |
| NotificationInboxScreen | NotificationInboxScreen | canonical | ./screens |
| NotificationItem | NotificationItem | canonical | ./screens |
| NotificationRow | NotificationRow | canonical | ./screens |
| NumberField | NumberField | canonical | root, ./inputs, ./number-field |
| OnboardingScreen | OnboardingScreen | canonical | ./screen-flows |
| OtpField | OtpField | canonical | root, ./inputs, ./otp-field |
| OverlayRegion | Dialog | companion-or-alternative | ./overlay-region |
| OverlayScopeProvider | 별도 보조 기능 | supplemental | ./overlay-scope |
| OverviewScreen | 별도 보조 기능 | supplemental | ./design-profile |
| PageIndicator | PageIndicator | canonical | root, ./carousel |
| Pagination | Pagination | canonical | root, ./pagination |
| PaperPiece | 별도 보조 기능 | supplemental | ./paper-piece |
| PasswordField | PasswordField | canonical | root, ./inputs, ./password-field |
| PasswordRulesField | 별도 보조 기능 | supplemental | ./task-controls |
| PatternBoard | 별도 보조 기능 | supplemental | ./pattern-board |
| PendingContent | Spinner | companion-or-alternative | root, ./feedback |
| PermissionScreen | PermissionScreen | canonical | ./screen-flows |
| PhotoAttachmentField | Image | optional-extension | ./image-viewer |
| PhotoSourceSheet | PhotoSourceSheet | canonical | ./screen-flows |
| PieceBoard | 별도 보조 기능 | supplemental | ./piece-board |
| PieChart | Chart | companion-or-alternative | ./chart |
| PricingChoice | 별도 보조 기능 | supplemental | ./task-controls |
| ProfileScreen | ProfileScreen | canonical | ./screen-flows |
| ProfileSummary | ProfileSummary | canonical | ./screen-flows |
| Progress | Progress | canonical | root, ./feedback |
| ProgressiveBlur | 별도 보조 기능 | supplemental | ./progressive-blur |
| ProportionBar | 별도 보조 기능 | supplemental | ./proportion-bar |
| QRCode | QRCode | canonical | ./qr-code |
| QuickActions | 별도 보조 기능 | supplemental | ./quick-actions |
| QuoteCard | Card | companion-or-alternative | root, ./data-display |
| RadarChart | Chart | companion-or-alternative | ./chart |
| Radio | Radio | canonical | root, ./inputs |
| RadioGroup | RadioGroup | canonical | root, ./inputs |
| RangeBar | 별도 보조 기능 | supplemental | ./range-bar |
| Rating | 별도 보조 기능 | supplemental | ./rating |
| ReactionPicker | Button | optional-extension | ./reaction-picker |
| RefreshingContent | 별도 보조 기능 | supplemental | ./refreshing-content |
| RepeatableFieldGroup | 별도 보조 기능 | supplemental | ./collection-editing |
| ReplyComposer | 별도 보조 기능 | supplemental | ./communication |
| ReplyMessage | 별도 보조 기능 | supplemental | ./communication |
| Result | Result | canonical | root, ./feedback |
| RevealText | 별도 보조 기능 | supplemental | ./content-transition |
| RulerPicker | 별도 보조 기능 | supplemental | ./ruler-picker |
| SavedItemsScreen | 별도 보조 기능 | supplemental | ./saved-items |
| ScatterChart | Chart | companion-or-alternative | ./chart |
| SceneBackdrop | 별도 보조 기능 | supplemental | ./scene-backdrop |
| SceneBackdropCore | 별도 보조 기능 | supplemental | ./scene-backdrop-core |
| ScratchReveal | 별도 보조 기능 | supplemental | ./scratch-reveal |
| ScreenHost | ScreenLayout | companion-or-alternative | ./screens |
| ScreenLayout | ScreenLayout | canonical | ./screens |
| ScreenRefreshControl | ScreenLayout | companion-or-alternative | ./screens |
| ScriptedScene | 별도 보조 기능 | supplemental | ./scripted-scene |
| ScrollProgress | Progress | optional-extension | ./scroll-progress |
| SearchField | SearchField | canonical | root, ./inputs |
| SearchScreen | SearchScreen | canonical | ./screen-flows |
| Section | Section | canonical | root, ./primitives |
| SegmentedControl | SegmentedControl | canonical | root, ./inputs |
| Select | Select | canonical | root, ./forms |
| SelectionActionBar | 별도 보조 기능 | supplemental | ./collection-editing |
| SettingsScreen | SettingsScreen | canonical | ./screens |
| SharedTransitionElement | 별도 보조 기능 | supplemental | ./screen-transition |
| SharedTransitionScreen | 별도 보조 기능 | supplemental | ./screen-transition |
| ShareSheet | 별도 보조 기능 | supplemental | ./share-sheet |
| Sheet | Sheet | canonical | root, ./overlays |
| SheetPanel | Sheet | optional-extension | ./sheet-panel |
| SheetScrollView | Sheet | companion-or-alternative | root, ./overlays |
| SheetSteps | 별도 보조 기능 | supplemental | ./sheet-steps |
| ShortcutRail | Chip | companion-or-alternative | ./shortcut-rail |
| Skeleton | Skeleton | canonical | root, ./feedback |
| Slider | Slider | canonical | root, ./inputs, ./slider |
| SortableCollection | 별도 보조 기능 | supplemental | ./sortable |
| SortableCollectionCore | 별도 보조 기능 | supplemental | ./sortable-core |
| Sparkline | Chart | companion-or-alternative | ./chart |
| Spinner | Spinner | canonical | root, ./feedback |
| SpinWheel | 별도 보조 기능 | supplemental | ./spin-wheel |
| SplitAction | 별도 보조 기능 | supplemental | ./task-controls |
| Stack | Stack | canonical | root, ./primitives |
| Statistic | Statistic | canonical | root, ./data-display |
| StatisticGroup | Statistic | companion-or-alternative | root, ./data-display |
| StatusText | Text | companion-or-alternative | root, ./status-text |
| StepPlayer | Steps | optional-extension | ./step-player |
| Steps | Steps | canonical | root, ./steps |
| StreamingAnswer | 별도 보조 기능 | supplemental | ./streaming-answer |
| Surface | Surface | canonical | root, ./primitives |
| SwipeActions | 별도 보조 기능 | supplemental | ./swipe-actions |
| SwipeActionsCore | 별도 보조 기능 | supplemental | ./swipe-actions-core |
| SwipeArea | 별도 보조 기능 | supplemental | ./swipe-area |
| SwipeDeck | 별도 보조 기능 | supplemental | ./swipe-deck |
| SwipeDeckCore | 별도 보조 기능 | supplemental | ./swipe-deck-core |
| Switch | Switch | canonical | root, ./inputs |
| TableColumnSettings | 별도 보조 기능 | supplemental | ./collection-editing |
| TabPanel | Tabs | companion-or-alternative | root, ./navigation, ./top-bar |
| Tabs | Tabs | canonical | root, ./navigation, ./top-bar |
| Tag | Tag | canonical | root, ./data-display |
| TagsInput | TagsInput | canonical | root, ./tags-input |
| TargetSummary | 별도 보조 기능 | supplemental | ./data-workflows |
| TaskList | List | optional-extension | ./task-list |
| Text | Text | canonical | root, ./primitives |
| TextArea | TextArea | canonical | root, ./inputs |
| TextField | Field | companion-or-alternative | root, ./inputs |
| TextTransition | 별도 보조 기능 | supplemental | ./content-transition |
| ThinkingOrb | ThinkingOrb | canonical | ./thinking-orb |
| Timeline | Timeline | canonical | root, ./data-display |
| TimePicker | TimePicker | canonical | root, ./time-picker |
| TimerDisplay | 별도 보조 기능 | supplemental | ./timer |
| Toast | Toast | canonical | root, ./feedback |
| ToastRegion | Toast | companion-or-alternative | root, ./feedback |
| ToggleFeedbackButton | 별도 보조 기능 | supplemental | ./toggle-feedback |
| ToggleGroup | ToggleGroup | canonical | root, ./toggle-group |
| Top | Top | canonical | root, ./top |
| TopBar | TopBar | canonical | root, ./navigation, ./top-bar |
| TopBarAction | TopBar | companion-or-alternative | root, ./navigation, ./top-bar |
| TopBarActionGroup | TopBar | companion-or-alternative | root, ./navigation, ./top-bar |
| TouchPicker | 별도 보조 기능 | supplemental | ./touch-picker |
| TransferList | TransferList | canonical | root, ./transfer-list |
| TransferTask | 별도 보조 기능 | supplemental | ./transfer-task |
| TypingIndicator | TypingIndicator | canonical | ./screens |
| UploadItem | UploadItem | canonical | root, ./upload-item |
| VirtualList | VirtualList | canonical | ./virtual-list |
| VoiceNote | Asset | optional-extension | ./voice-note |
