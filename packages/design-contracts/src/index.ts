export {
  aspectRatioDefaults,
  aspectRatioRecipe,
  resolveAspectRatioDescriptor,
  validateAspectRatioValue,
  type AspectRatioDescriptor,
  type AspectRatioPreset,
  type AspectRatioValue,
  type ResolvedAspectRatioDescriptor,
} from "./aspect-ratio.js";

export {
  containerDefaults,
  containerRecipe,
  resolveContainerDescriptor,
  validateContainerDescriptor,
  type ContainerDescriptor,
  type ContainerGutter,
  type ContainerSize,
  type ResolvedContainerDescriptor,
} from "./container.js";

export {
  visuallyHiddenRecipe,
  type VisuallyHiddenContract,
} from "./visually-hidden.js";

export {
  getIconDirectionality,
  getIconTransform,
  isSemanticIconName,
  resolveIconDescriptor,
  semanticIconNames,
  semanticIconLucideNames,
  validateIconDescriptor,
  type DecorativeIconDescriptor,
  type IconDescriptor,
  type IconDirection,
  type IconDirectionality,
  type IconTransform,
  type InformativeIconDescriptor,
  type ResolvedIconDescriptor,
  type SemanticIconName,
} from "./icon.js";

export {
  resolveLinkDescriptor,
  validateLinkDescriptor,
  validateLinkDestination,
  type ExternalLinkDestination,
  type InternalLinkDestination,
  type LinkDescriptor,
  type LinkDestination,
  type LinkIconDescriptor,
  type ResolvedLinkDescriptor,
  type ResolvedLinkIconDescriptor,
} from "./link.js";

export {
  bottomNavigationBehaviorDefaults,
  resolveBottomNavigationActivation,
  resolveBottomNavigationConfiguration,
  resolveBottomNavigationDescriptor,
  resolveBottomNavigationItem,
  validateBottomNavigationConfiguration,
  validateBottomNavigationDescriptor,
  validateBottomNavigationProminence,
  resolveBottomNavigationInlineActionIndex,
  validateBottomNavigationLeadingAction,
  type BottomNavigationPrimaryActionPlacement,
  type BottomNavigationActivation,
  type BottomNavigationConfiguration,
  type BottomNavigationCounterBadge,
  type BottomNavigationDescriptor,
  type BottomNavigationDirection,
  type BottomNavigationIconDescriptor,
  type BottomNavigationItemDescriptor,
  type BottomNavigationKeyboardBehavior,
  type BottomNavigationLabels,
  type BottomNavigationSurface,
  type BottomNavigationIconSize,
  type ResolvedBottomNavigationCounterBadge,
  type ResolvedBottomNavigationConfiguration,
  type ResolvedBottomNavigationDescriptor,
  type ResolvedBottomNavigationIconDescriptor,
  type ResolvedBottomNavigationItemDescriptor,
} from "./bottom-navigation.js";

export {
  resolveTooltipDescriptor,
  tooltipBehaviorDefaults,
  tooltipDescriptorDefaults,
  validateTooltipDescriptor,
  validateTooltipOpenState,
  type ControlledTooltipOpenState,
  type ResolvedTooltipDescriptor,
  type TooltipAlign,
  type TooltipDescriptor,
  type TooltipOpenChangeDetails,
  type TooltipOpenChangeReason,
  type TooltipOpenState,
  type TooltipPlacement,
  type UncontrolledTooltipOpenState,
} from "./tooltip.js";

export {
  alertDialogBehaviorDefaults,
  canDismissAlertDialog,
  createAlertDialogSession,
  getAlertDialogInitialFocus,
  validateAlertDialogRequest,
  type AlertDialogAsyncState,
  type AlertDialogCancelReason,
  type AlertDialogConfirmAction,
  type AlertDialogDismissReason,
  type AlertDialogInitialFocus,
  type AlertDialogMode,
  type AlertDialogOpenChangeReason,
  type AlertDialogOpenState,
  type AlertDialogPhase,
  type AlertDialogRequest,
  type AlertDialogResult,
  type AlertDialogSession,
} from "./alert-dialog.js";

export {
  canDismissSheet,
  createSheetLifecycle,
  sheetBehaviorDefaults,
  type SheetDismissPolicy,
  type SheetDismissReason,
  type SheetLifecycle,
  type SheetOpenChangeDetails,
  type SheetOpenState,
} from "./sheet.js";

export {
  createToastSession,
  createToastStore,
  resolveToastAnnouncement,
  resolveToastDescriptor,
  resolveToastDuration,
  liquidToastRecipe,
  resolveLiquidToastLayout,
  buildLiquidToastGeometry,
  validateLiquidToastAnchor,
  type LiquidToastAnchor,
  type LiquidToastLayout,
  type ToastPresentation,
  toastBehaviorDefaults,
  validateToastDescriptor,
  type ResolvedToastActionDescriptor,
  type ResolvedToastDescriptor,
  type ToastActionDescriptor,
  type ToastAnnouncement,
  type ToastAnnouncementPriority,
  type ToastDescriptor,
  type ToastDismissReason,
  type ToastDuplicatePolicy,
  type ToastId,
  type ToastOverflowPolicy,
  type ToastPauseReason,
  type ToastPhase,
  type ToastProgressDescriptor,
  type ToastPublishOptions,
  type ToastPublishResult,
  type ToastSession,
  type ToastSessionSnapshot,
  type ToastStore,
  type ToastStoreOptions,
  type ToastStoreSnapshot,
  type ToastTimerSnapshot,
  type ToastTimerStatus,
  type ToastTimerUpdatePolicy,
} from "./toast.js";

export {
  resolveStatisticDescriptor,
  statisticDefaults,
  statisticTrendMarks,
  validateStatisticDescriptor,
  validateStatisticGroup,
  validateStatisticGroupDensity,
  type ResolvedStatisticDescriptor,
  type ResolvedStatisticTrendDescriptor,
  type StatisticDescriptor,
  type StatisticGroupDescriptor,
  type StatisticTrendDescriptor,
  type StatisticTrendDirection,
  type StatisticTrendTone,
} from "./statistic.js";

export {
  canRequestLoadMore,
  createLoadMoreController,
  loadMoreBehaviorDefaults,
  validateLoadMoreDescriptor,
  validateLoadMoreLabels,
  validateLoadMoreState,
  type LoadMoreCompleteState,
  type LoadMoreController,
  type LoadMoreControllerOptions,
  type LoadMoreControllerSnapshot,
  type LoadMoreDescriptor,
  type LoadMoreErrorState,
  type LoadMoreLabels,
  type LoadMoreLoadingState,
  type LoadMoreMode,
  type LoadMoreReadyState,
  type LoadMoreRequest,
  type LoadMoreRequestHandler,
  type LoadMoreRequestOutcome,
  type LoadMoreRequestReason,
  type LoadMoreState,
} from "./load-more.js";

export {
  collectionValidationDefaults,
  flattenCollectionItems,
  getCollectionNavigationIntent,
  getCollectionNavigationTarget,
  getCollectionTypeaheadMatch,
  isComboboxResultCurrent,
  reconcileSelectSelection,
  resolveComboboxInputSync,
  resolveComboboxSelectedItem,
  resolveCollectionItem,
  resolveSelectSelectedItem,
  validateCollection,
  type CollectionNavigationIntent,
  type CollectionSource,
  type SelectCollectionSectionDescriptor,
  type SelectCollectionSource,
  type CollectionTypeaheadOptions,
  type CollectionValidationOptions,
  type ComboboxCollectionState,
  type ComboboxInputSync,
  type ComboboxState,
  type ReconcileSelectOptions,
  type SelectCollectionState,
  type SelectConfiguration,
  type SelectLabel,
  type SelectOpenChangeReason,
  type SelectOpenState,
  type SelectState,
} from "./collection.js";

export {
  ACCENTS,
  THEMES,
  accentFill,
  accentTint,
  brandGradient,
  compositeColor,
  isThemePreference,
  onAccentFill,
  onBrandGradient,
  withAlpha,
  type AccentTone,
  type ResolvedTheme,
  type ThemeColors,
  type ThemePreference,
} from "./colors.js";

export {
  backdrop,
  breakpoint,
  control,
  easing,
  fontFamily,
  fontWeight,
  glyph,
  heading,
  layer,
  layout,
  letterSpacing,
  motion,
  motionPreset,
  numeric,
  opacity,
  overlay,
  radius,
  overlayMotion,
  pressFeedback,
  pressScale,
  progressMotion,
  resolveInnerRadius,
  resolvePressScale,
  resolveScrim,
  resolveScrimOpacity,
  resolveSpringCurve,
  sampleSpring,
  skeletonMotion,
  scrim,
  shadow,
  elevationSteps,
  nativeElevationFallback,
  validateElevationStep,
  spacing,
  spring,
  springSettleDuration,
  stagger,
  stateLayer,
  stroke,
  typography,
  heroNumeric,
  type BackdropReference,
  type ElevationStep,
  type FontFamily,
  type FontWeight,
  type FontWeightValue,
  type GlyphSize,
  type HeadingLevel,
  type LetterSpacing,
  type MotionDuration,
  type PressMotion,
  type PressScale,
  type SpringConfig,
  type SpringName,
  type NumericVariant,
  type ReducedMotionBehavior,
  type TextVariant,
} from "./foundations.js";

export {
  resolveResponsiveValue,
  resolveWindowClass,
  validateResponsiveValue,
  windowClassOrder,
  type ResponsiveValue,
  type WindowClass,
} from "./responsive.js";

export {
  gridDefaults,
  gridGaps,
  gridRecipe,
  resolveGridLayout,
  validateGridDescriptor,
  type GridDescriptor,
  type GridGap,
  type GridGapToken,
  type ResolveGridLayoutOptions,
  type ResolvedGridLayout,
} from "./grid.js";

export {
  accordionRecipe,
  alertDialogRecipe,
  avatarRecipe,
  resolveAvatarSize,
  validateAvatarPresentation,
  cornerAccessoryPlacements,
  badgeRecipe,
  resolveBadgeCategoryColor,
  resolveSegmentedThumb,
  resolveStatusSurface,
  statusSurfaceRecipe,
  resolveCardLift,
  resolveCardRadius,
  resolveDefaultButtonShape,
  resolveFieldInsideRadius,
  resolveFieldInsideLabelColor,
  validateListRowTrailingAccessory,
  validateListRowCompletion,
  resolveListRowTextSteps,
  resolveListRowTitleFloor,
  choiceRowRecipe,
  validateDividerLineStyle,
  bottomNavigationRecipe,
  bottomCtaRecipe,
  buttonRecipe,
  resolveButtonColors,
  resolveButtonDepth,
  resolveButtonRadius,
  resolveSurfaceEdge,
  cardRecipe,
  chipRecipe,
  comboboxRecipe,
  counterBadgeRecipe,
  dialogRecipe,
  dividerRecipe,
  emptyStateRecipe,
  fieldRecipe,
  formatCounterBadgeCount,
  iconButtonRecipe,
  validateIconButtonElevation,
  iconRecipe,
  linkRecipe,
  identityLinkRecipe,
  itemSummaryRecipe,
  quickActionsRecipe,
  listRecipe,
  cardEdge,
  groupedCanvas,
  groupedCanvasShare,
  listRowRecipe,
  loadMoreRecipe,
  menuRecipe,
  noticeRecipe,
  progressRecipe,
  resolveProgressSegments,
  searchFieldRecipe,
  selectRecipe,
  selectionGroupRecipe,
  sectionRecipe,
  segmentedControlRecipe,
  selectionControlRecipe,
  sheetRecipe,
  skeletonRecipe,
  spinnerRecipe,
  surfaceDefaults,
  surfaceGeometry,
  stackRecipe,
  statisticRecipe,
  surfaceRecipe,
  resolveSwitchThumbColor,
  switchRecipe,
  tabsRecipe,
  textRecipe,
  resolveTextDefaultWeight,
  resolveToastMaterial,
  toastRecipe,
  tooltipRecipe,
  topBarRecipe,
  type AccordionDensity,
  type AlertDialogTone,
  type AvatarFrame,
  type AvatarShape,
  type AvatarSize,
  type CornerAccessoryPlacement,
  type BadgeAdornmentContext,
  type BadgeCategoryColor,
  type ResolvedBadgeCategoryColor,
  type ListRowTrailingAccessory,
  type ListRowTextSize,
  type ListRowTextStep,
  type DividerLineStyle,
  type BadgeSize,
  type BadgeTone,
  type BadgeVariant,
  type BottomNavigationDensity,
  type BottomNavigationDistribution,
  type BottomNavigationPresentation,
  type ButtonSize,
  type ButtonTone,
  type CardHeadingLevel,
  type CardTextSize,
  type ChipSize,
  type SelectDensity,
  type SelectSize,
  type CounterBadgeSize,
  type CounterBadgeTone,
  type CounterBadgeVariant,
  type DialogSize,
  type FieldShape,
  type FieldVariant,
  type IconButtonShape,
  type IconButtonSize,
  type IconTone,
  type IconWeight,
  type LinkTone,
  type LinkVariant,
  type LinkSize,
  type LoadMoreDensity,
  type ListRowDensity,
  type MenuDensity,
  type MenuPresentation,
  type MenuItemTone,
  type NoticeTone,
  type ProgressSize,
  type ProgressTone,
  type SearchFieldSize,
  type SegmentedControlSize,
  type SelectionControlKind,
  type SelectionControlPresentation,
  type SelectionControlSize,
  type SelectionGroupOrientation,
  type SelectionGroupOverflow,
  type SelectionGroupSurface,
  type SelectionGroupPresentation,
  type SpinnerSize,
  type SpinnerTone,
  type StackAlign,
  type StackAxis,
  type StackGap,
  type StackJustify,
  type StatisticDensity,
  type StatisticPresentation,
  type SurfaceTone,
  type SurfacePadding,
  type SurfaceRadius,
  type SwitchSize,
  type TabSize,
  type TabsLayout,
  type TabsOverflow,
  type TabsIndicator,
  type TextEmphasis,
  type TextTone,
  type ToastPlacement,
  type ToastTone,
  type ToastToneMark,
} from "./recipes.js";

export {
  accentColor,
  resolveColorReference,
  solidAccentColor,
  themeColor,
  type AccentColorReference,
  type AccentFillReference,
  type ColorReference,
  type ColorReferencePalette,
  type ThemeColorReference,
} from "./color-references.js";

export {
  componentCatalog,
  componentIdOf,
  getComponentSurfaceStatus,
  recipeRegistry,
  summarizeComponentRoadmap,
  type ComponentCatalogEntry,
  type ComponentCategory,
  type ComponentName,
  type ComponentPlatform,
  type ComponentRoadmap,
  type ComponentRoadmapState,
  type ComponentSurface,
  type ComponentSurfaceMaturity,
  type ComponentSurfaceStatus,
  type ComponentStatus,
  type RecipeName,
} from "./catalog.js";

export { designSystemVersion } from "./version.js";

export {
  antDesignReferenceComponents,
  antDesignReferenceSystem,
  getAntDesignReferencesFor,
  summarizeAntDesignCoverage,
  type AntDesignCategory,
  type AntDesignComponentName,
  type AntDesignReferenceComponent,
  type ReferenceCoverageSummary,
  type ReferenceRelationship,
} from "./component-references.js";

export {
  componentDefinitions,
  componentIds,
  getComponentDefinition,
  type ComponentDefinition,
  type ComponentId,
  type ComponentKind,
} from "./component-definitions.js";

export { quietBorder, semanticColors } from "./semantic-colors.js";

export {
  behaviorRegistry,
  checkboxBehaviorDefaults,
  comboboxBehaviorDefaults,
  getCheckboxNextState,
  getRadioNavigationTarget,
  getSelectionNavigationIntent,
  getTabNavigationIntent,
  getTabNavigationTarget,
  reconcileCheckboxSelection,
  reconcileRadioSelection,
  radioGroupBehaviorDefaults,
  resolveInitialRadioValue,
  resolveControlAccessibleName,
  resolveRadioTabStop,
  resolveInitialTabValue,
  selectionGroupBehaviorDefaults,
  selectBehaviorDefaults,
  tabsBehaviorDefaults,
  toggleCheckboxSelection,
  validateCheckboxSelection,
  validateRadioSelection,
  validateSelectionItems,
  type AsyncCollectionState,
  type AvailabilityState,
  type BehaviorContract,
  type BehaviorName,
  type BehaviorStateAxis,
  type CollectionItemDescriptor,
  type CollectionItemTone,
  type CollectionKey,
  type CollectionSectionDescriptor,
  type MenuItemDescriptor,
  type MenuSectionDescriptor,
  type CollectionSelectionModel,
  type ComboboxCommitReason,
  type ComboboxFiltering,
  type ComboboxInput,
  type ControlledComboboxInput,
  type ControlledSelectSelection,
  type ControlledCheckboxGroupSelection,
  type ControlledCheckboxState,
  type ControlledRadioGroupSelection,
  type ContentState,
  type ControlledTabsSelection,
  type InteractionState,
  type MixedCheckboxActivation,
  type MultipleSelectionModel,
  type NativeAccessibilityState,
  type NoSelectionModel,
  type SingleSelectionModel,
  type SelectItemDescriptor,
  type SelectSelection,
  type CheckboxGroupSelection,
  type CheckboxSelection,
  type CheckboxState,
  type RadioGroupSelection,
  type SelectionDirection,
  type SelectionGroupLabel,
  type SelectionItemDescriptor,
  type SelectionNavigationIntent,
  type SelectionOrientation,
  type TabDescriptor,
  type TabNavigationIntent,
  type TabsActivationMode,
  type TabsDirection,
  type TabsMountPolicy,
  type TabsOrientation,
  type TabsPanelMode,
  type TabsSelection,
  type UncontrolledTabsSelection,
  type UncontrolledComboboxInput,
  type UncontrolledSelectSelection,
  type UncontrolledCheckboxGroupSelection,
  type UncontrolledCheckboxState,
  type UncontrolledRadioGroupSelection,
  type ValidationState,
  type ValueState,
  type WebKeyboardKey,
} from "./behaviors.js";

export {
  collectionItemContract,
  fieldFrameContract,
  floatingSurfaceContract,
  focusIndicatorContract,
  formSupportContract,
  selectionTreatmentContract,
  type SelectionTreatmentKind,
} from "./component-contracts.js";

export {
  assertShowcaseCoverage,
  createShowcaseCoverage,
  createShowcaseManifest,
  getRequiredShowcaseScenarios,
  getRequiredShowcaseEvidence,
  getRequiredShowcaseSurfaces,
  getShowcaseEnvironmentInput,
  getShowcaseStoryId,
  showcaseEnvironmentMatrix,
  showcaseManifest,
  showcaseScenarios,
  summarizeShowcaseMaturity,
  type ShowcaseComponentEntry,
  type ShowcaseCoverageEntry,
  type ShowcaseDirection,
  type ShowcaseEnvironment,
  type ShowcaseEvidenceEntry,
  type ShowcaseEvidenceRequirement,
  type ShowcaseMotionPreference,
  type ShowcaseScenario,
  type ShowcaseScenarioId,
  type ShowcaseSurface,
  type ShowcaseTextScale,
  type ShowcaseTheme,
} from "./showcase.js";

export {
  assertShowcaseStoryIds,
  compareShowcaseStoryIds,
  createDesignSystemEvidence,
  createDesignSystemEvidenceCoverage,
  defineDesignSystemEvidence,
  designSystemEvidenceSchemaVersion,
  getShowcaseStoryIdsForSurface,
  toShowcaseEvidenceEntries,
  type DesignSystemEvidenceItem,
  type DesignSystemEvidenceManifest,
  type DesignSystemEvidenceSource,
  type DesignSystemEvidenceSourceKind,
  type ShowcaseStoryIdComparison,
} from "./evidence.js";

/*
  Batch 2 — 계약과 recipe가 준비된 컴포넌트.

  catalog의 status는 여전히 `planned`다. 로드맵의 maturity gate가 `planned → beta` 승격에
  **실제 제품 vertical slice 한 번**을 요구하므로, 계약이 준비된 것과 검증된 것을 섞지
  않는다. 여기 있는 심볼은 제품이 renderer를 붙일 수 있다는 뜻이고, 붙여서 검증되면
  그때 리드가 catalog를 올린다.
*/
export * from "./breadcrumb.js";
export * from "./calendar.js";
export * from "./carousel.js";
export * from "./command-palette.js";
export * from "./design-system-provider.js";
export * from "./floating-action-button.js";
export * from "./content-state.js";
export * from "./data-table.js";
export * from "./chart.js";
export * from "./mentions.js";
export * from "./transfer-list.js";
export * from "./tour.js";
export * from "./layout.js";
export * from "./otp-field.js";
export * from "./password-field.js";
export * from "./splitter.js";
export * from "./tree-select.js";
export * from "./date-picker.js";
export * from "./side-panel.js";
export * from "./file-picker.js";
export * from "./pagination.js";
export * from "./popover.js";
export * from "./upload-item.js";
// 2026-10-10 panel-toast trigger (composition activity-status); contract-only, no catalog row (frozen).
export * from "./activity-chip.js";
export * from "./timeline.js";
export * from "./tree.js";
export * from "./steps.js";
export * from "./number-field.js";
export * from "./slider.js";
export * from "./form.js";
export * from "./tag.js";
export * from "./description-list.js";
export * from "./result.js";
export * from "./image.js";

export * from "./anchor.js";

export * from "./agreement.js";
export * from "./top.js";

export * from "./provider-button.js";
export * from "./auth-screen.js";

export * from "./heading.js";

export * from "./toggle-group.js";
export * from "./tags-input.js";

export * from "./skip-nav.js";
export * from "./bottom-info.js";
export * from "./sidebar.js";

export * from "./formatters.js";

export * from "./native-platform.js";

export * from "./date-range.js";

export * from "./text-formats.js";

export * from "./collapsible.js";
export * from "./asset.js";
export * from "./dataviz.js";
export * from "./menubar.js";
export * from "./context-menu.js";

export * from "./time-picker.js";
