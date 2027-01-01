// Keep the new peer-free controls in the production dependency graph.
import * as shortcutRailFamily from "@hjmds/react-native/shortcut-rail";
import * as timePickerFamily from "@hjmds/react-native/time-picker";
import * as optionalFamily15 from "@hjmds/react-native/progressive-blur";
// New peer-free families must enter the real Metro graph; source/type tests alone
// cannot prove their granular imports stay independent of optional native engines.
import * as optionalFamily16 from "@hjmds/react-native/date-entry";
import * as optionalFamily17 from "@hjmds/react-native/field-group";
import * as optionalFamily18 from "@hjmds/react-native/document-resource";
// Every peer-free public family is imported: the check stops at the first missing import, so after 1.31 Metro
// never bundled at all (15 families were absent).
import * as optionalFamily19 from "@hjmds/react-native/image-choice";
import * as optionalFamily20 from "@hjmds/react-native/fonts";
import * as optionalFamily21 from "@hjmds/react-native/context-menu";
import * as optionalFamily22 from "@hjmds/react-native/data-table";
import * as optionalFamily23 from "@hjmds/react-native/collection-editing";
import * as optionalFamily25 from "@hjmds/react-native/task-controls";
import * as optionalFamily26 from "@hjmds/react-native/transfer-task";
import * as optionalFamily27 from "@hjmds/react-native/social-compositions";
import * as optionalFamily28 from "@hjmds/react-native/communication";
import * as optionalFamily29 from "@hjmds/react-native/streaming-answer";
import * as optionalFamily30 from "@hjmds/react-native/conversation-row";
import * as optionalFamily31 from "@hjmds/react-native/pagination";
// 2.9 Beta families (Utilverse absorption and the HJM extension design, 2026-12-07/08): peer-free, so they join the
// baseline graph like the families above.
import * as optionalFamily32 from "@hjmds/react-native/identity-link";
import * as optionalFamily33 from "@hjmds/react-native/item-summary";
import * as optionalFamily34 from "@hjmds/react-native/quick-actions";
import * as optionalFamily35 from "@hjmds/react-native/cell-grid";
import * as optionalFamily36 from "@hjmds/react-native/flip-card";
import * as optionalFamily37 from "@hjmds/react-native/timer";
// 2026-12-23 redesign families, peer-free.
import * as optionalFamily38 from "@hjmds/react-native/proportion-bar";
import * as optionalFamily39 from "@hjmds/react-native/journey-progress";
import * as optionalFamily40 from "@hjmds/react-native/refreshing-content";
import * as optionalFamily41 from "@hjmds/react-native/sheet-steps";
import * as optionalFamily42 from "@hjmds/react-native/completion-screen";
import * as optionalFamily43 from "@hjmds/react-native/list-motion";
import * as optionalFamily44 from "@hjmds/react-native/range-bar";
import * as optionalFamily45 from "@hjmds/react-native/handwriting";
import * as optionalFamily46 from "@hjmds/react-native/barcode";
import * as optionalFamily47 from "@hjmds/react-native/ruler-picker";
import * as optionalFamily48 from "@hjmds/react-native/marquee-text";
// react-native-svg and lucide-react-native are required peers since 2026-11-05 (Lucide is the only icon source), so
// SVG-drawn families are part of the baseline graph too.
import * as svgFamily0 from "@hjmds/react-native/effect-surface";
import * as svgFamily1 from "@hjmds/react-native/icon-svg";
import * as svgFamily2 from "@hjmds/react-native/chart";
import * as svgFamily3 from "@hjmds/react-native/design-profile";
import * as svgFamily4 from "@hjmds/react-native/data-workflows";
import * as svgFamily5 from "@hjmds/react-native/media-transport";
import * as svgFamily6 from "@hjmds/react-native/authoring-tools";
import * as svgFamily7 from "@hjmds/react-native/toggle-feedback";
import * as svgFamily10 from "@hjmds/react-native/like-button";
import * as svgFamily8 from "@hjmds/react-native/color-picker";
import * as svgFamily9 from "@hjmds/react-native/drawing-editor";
import * as followListFamily from "@hjmds/react-native/follow-list";
import * as shareSheetFamily from "@hjmds/react-native/share-sheet";
import { SavedItemsScreen } from "@hjmds/react-native/saved-items";
import { ProfileScreen } from "@hjmds/react-native/screen-flows";
import { ScreenLayout } from "@hjmds/react-native/screens";
import { NavigationBar } from "@hjmds/react-native/navigation-bar";
import * as optionalFamily0 from "@hjmds/react-native/icon-lucide";
import * as optionalFamily1 from "@hjmds/react-native/duration-field";
import * as optionalFamily2 from "@hjmds/react-native/inline-confirm";
import * as optionalFamily3 from "@hjmds/react-native/reaction-picker";
import * as optionalFamily4 from "@hjmds/react-native/notification-bell";
import * as optionalFamily5 from "@hjmds/react-native/scroll-progress";
import * as optionalFamily6 from "@hjmds/react-native/code-block";
import * as optionalFamily7 from "@hjmds/react-native/activity-heatmap";
import * as optionalFamily8 from "@hjmds/react-native/statistic-motion";
import * as optionalFamily9 from "@hjmds/react-native/task-list";
import * as optionalFamily10 from "@hjmds/react-native/folder-preview";
import * as optionalFamily11 from "@hjmds/react-native/step-player";
import * as optionalFamily12 from "@hjmds/react-native/voice-note";
import * as optionalFamily13 from "@hjmds/react-native/grid-reveal";
import * as optionalFamily14 from "@hjmds/react-native/gravity-letters";
import { Masonry } from "@hjmds/react-native/masonry";
import { VirtualList } from "@hjmds/react-native/virtual-list";
import { Agreement } from "@hjmds/react-native/agreement";
import { AuthProviderButton } from "@hjmds/react-native/provider-button";
import { AuthScreenLayout } from "@hjmds/react-native/auth-screen";
import { Heading } from "@hjmds/react-native/heading";
import { ToggleGroup } from "@hjmds/react-native/toggle-group";
import { BottomInfo } from "@hjmds/react-native/bottom-info";
import { Collapsible } from "@hjmds/react-native/collapsible";
import { Asset } from "@hjmds/react-native/asset";
import { TagsInput } from "@hjmds/react-native/tags-input";
import { DateRangePicker } from "@hjmds/react-native/date-range";
import { Mentions } from "@hjmds/react-native/mentions";
import { TransferList } from "@hjmds/react-native/transfer-list";
import { KeyboardAvoiding } from "@hjmds/react-native/keyboard";
import { Top } from "@hjmds/react-native/top";
import { Calendar } from "@hjmds/react-native/calendar";
import { FloatingActionButton } from "@hjmds/react-native/floating-action-button";
import React from "react";
import { AppRegistry, View } from "react-native";

import { Button, Link } from "@hjmds/react-native/actions";
import { Carousel } from "@hjmds/react-native/carousel";
// CollectionRail is already public; include its granular entry so the Metro
// boundary check covers the actual graph instead of only its export declaration.
import { CollectionRail } from "@hjmds/react-native/collection-rail";
import { ActivityChip } from "@hjmds/react-native/activity-chip";
import { Rating } from "@hjmds/react-native/rating";
import { ChoiceRow } from "@hjmds/react-native/choice-row";
import { AlertDialogQueueProvider } from "@hjmds/react-native/alert-dialog-queue";
import { ImageComparison } from "@hjmds/react-native/image-comparison";
import { OverlayScopeProvider } from "@hjmds/react-native/overlay-scope";
import { SpinWheel } from "@hjmds/react-native/spin-wheel";
import { TextTransition } from "@hjmds/react-native/content-transition";
import { TopBar } from "@hjmds/react-native/top-bar";
import { BottomCTA } from "@hjmds/react-native/bottom-cta";
import { hjmCompositionStyleKeys } from "@hjmds/react-native/composition-style";
import { List, Statistic } from "@hjmds/react-native/data-display";
import { DatePicker } from "@hjmds/react-native/date-picker";
import { reactNativeRendererEvidence } from "@hjmds/react-native/evidence";
import { Notice, ToastRegion } from "@hjmds/react-native/feedback";
import { FilePicker } from "@hjmds/react-native/file-picker";
import { Combobox, Field, Select } from "@hjmds/react-native/forms";
import { Chip, SearchField } from "@hjmds/react-native/inputs";
import { NumberField } from "@hjmds/react-native/number-field";
import { OtpField } from "@hjmds/react-native/otp-field";
import { PasswordField } from "@hjmds/react-native/password-field";
import { Slider } from "@hjmds/react-native/slider";
import { Steps } from "@hjmds/react-native/steps";
import { UploadItem } from "@hjmds/react-native/upload-item";
import {
  BottomNavigation,
  Menu,
} from "@hjmds/react-native/navigation";
import { Dialog } from "@hjmds/react-native/overlays";
import { Icon, Text } from "@hjmds/react-native/primitives";
import { StatusText } from "@hjmds/react-native/status-text";
import { HjmNativeProvider } from "@hjmds/react-native/provider";

// Keep peer-free optional exports reachable so Metro checks their actual dependency graph.
const optionalFamilyNames = [svgFamily0, svgFamily1, svgFamily2, svgFamily3, svgFamily4, svgFamily5, svgFamily6, svgFamily7, svgFamily8, svgFamily9, svgFamily10, followListFamily, shortcutRailFamily, shareSheetFamily, timePickerFamily, optionalFamily15, optionalFamily16, optionalFamily17, optionalFamily18, optionalFamily19, optionalFamily20, optionalFamily21, optionalFamily22, optionalFamily23, optionalFamily25, optionalFamily26, optionalFamily27, optionalFamily28, optionalFamily29, optionalFamily30, optionalFamily31, optionalFamily32, optionalFamily33, optionalFamily34, optionalFamily35, optionalFamily36, optionalFamily37, optionalFamily38, optionalFamily39, optionalFamily40, optionalFamily41, optionalFamily42, optionalFamily43, optionalFamily44, optionalFamily45, optionalFamily46, optionalFamily47, optionalFamily48, optionalFamily0, optionalFamily1, optionalFamily2, optionalFamily3, optionalFamily4, optionalFamily5, optionalFamily6, optionalFamily7, optionalFamily8, optionalFamily9, optionalFamily10, optionalFamily11, optionalFamily12, optionalFamily13, optionalFamily14].flatMap(family => Object.keys(family));

const noop = () => undefined;
const calendarGrid = {
  cells: [
    ...Array.from({ length: 3 }, () => ({})),
    ...Array.from({ length: 28 }, (_, index) => ({ date: `2027-02-${String(index + 1).padStart(2, "0")}` })),
    ...Array.from({ length: 4 }, () => ({})),
  ],
  weekdayLabels: ["일", "월", "화", "수", "목", "금", "토"],
  todayDate: "2027-02-19",
};

function MetroSmokeApp() {
  return React.createElement(
    HjmNativeProvider,
    { reducedMotion: true },
    React.createElement(
      View,
      null,
      React.createElement(Text, { variant: "title" }, `HJM Metro smoke: ${optionalFamilyNames.join(", ")}`),
      React.createElement(StatusText, null, "저장 완료"),
      React.createElement(FloatingActionButton, {
        descriptor: { label: "새 기록", icon: { name: "add" } },
        renderIcon: () => React.createElement(Text, null, "＋"), onContentClearanceChange: noop,
      }),
      React.createElement(TopBar, { title: "새 소식" }),
      React.createElement(CollectionRail, {
        label: "최근 기록",
        items: [{ id: "one", label: "첫 기록" }],
        labels: { previous: "이전", next: "다음", navigation: "기록 이동" },
        renderItem: ({ label }) => React.createElement(Text, null, label),
      }),
      React.createElement(ActivityChip, { label: "다듬는 중", expanded: false, onPress: noop }),
      React.createElement(Carousel, {
        label: "새 소식",
        slides: [{ id: "one", label: "첫 소식" }, { id: "two", label: "다음 소식" }],
        labels: { previous: "이전", next: "다음", pause: "멈춤", resume: "재생", navigation: "소식 이동" },
        composeAccessibleName: ({ position, total, label }) => `${position}/${total} ${label}`,
        renderSlide: ({ label }) => React.createElement(Text, null, label),
      }),
      React.createElement(BottomCTA, { primaryAction: { label: "계속", onPress: noop } }),
      React.createElement(Text, null, `${reactNativeRendererEvidence.components.length} claims`),
      React.createElement(Text, null, `${hjmCompositionStyleKeys.length} composition keys`),
      React.createElement(Icon, {
        descriptor: { name: "check", decorative: true },
        renderGlyph: ({ name }) => React.createElement(Text, null, name),
      }),
      React.createElement(Button, { onPress: noop }, "저장"),
      React.createElement(Link, {
        descriptor: {
          label: "설정",
          destination: { kind: "internal", href: "/settings" },
        },
        onNavigate: noop,
      }),
      React.createElement(
        Field,
        { label: "계정" },
        React.createElement(Text, null, "fixture@example.com"),
      ),
      React.createElement(Select, {
        dismissLabel: "선택 목록 닫기",
        label: "언어",
        options: [
          { value: "ko", label: "한국어" },
          { value: "en", label: "English" },
        ],
        placeholder: "언어 선택",
      }),
      React.createElement(Combobox, {
        clearLabel: "선택 지우기",
        dismissLabel: "검색 결과 닫기",
        emptyMessage: "검색 결과가 없습니다",
        label: "도시",
        loadingMessage: "검색 중",
        items: [{ id: "seoul", label: "서울", textValue: "서울 Seoul" }],
      }),
      React.createElement(SearchField, {
        busyLabel: "검색 중",
        clearLabel: "검색어 지우기",
        label: "검색",
      }),
      React.createElement(PasswordField, {
        autofillHint: "current",
        concealLabel: "비밀번호 숨기기",
        label: "비밀번호",
        revealLabel: "비밀번호 보기",
      }),
      React.createElement(OtpField, {
        label: "인증번호",
        length: 6,
      }),
      React.createElement(NumberField, {
        decrementLabel: "인원 줄이기",
        incrementLabel: "인원 늘리기",
        label: "인원",
        max: 8,
        min: 1,
      }),
      React.createElement(Slider, {
        decrementLabel: "점수 낮추기",
        incrementLabel: "점수 높이기",
        label: "점수",
        max: 100,
        min: 0,
      }),
      React.createElement(Calendar, { descriptor: { grid: { cells: Array.from({ length: 7 }, (_, index) => ({ date: `2026-09-0${index + 1}` })), weekdayLabels: ["S", "M", "T", "W", "T", "F", "S"], todayDate: "2026-09-01" }, monthLabel: "September" }, composeAccessibleName: ({ date }) => date }),
      React.createElement(Heading, { level: "level2" }, "기록 모아보기"),
      React.createElement(KeyboardAvoiding, { safeAreaBottom: 34 }, React.createElement(View, null)),
      React.createElement(BottomInfo, { items: ["가입하면 약관에 동의하는 것으로 봅니다"] }),
      React.createElement(Collapsible, { trigger: "배송 정보 더 보기", defaultOpen: true }, null),
      React.createElement(Asset, { descriptor: { kind: "lottie", accessibilityLabel: "편지를 나르는 동물" } }, null),
      React.createElement(TagsInput, { label: "관심사", composeRemoveLabel: (tag) => `${tag} 지우기` }),
      React.createElement(DateRangePicker, {
        descriptor: { grid: calendarGrid, monthLabel: "2027년 2월" },
        composeAccessibleName: ({ date }) => date,
        rangeLabels: { start: "시작일", end: "종료일", between: "기간 안" },
      }),
      React.createElement(Mentions, {
        accessibilityLabel: "메모", value: "", onValueChange: () => {},
        triggers: [{ id: "user", trigger: "@" }], candidates: [],
        emptyMessage: "결과가 없어요", listLabel: "추천 대상",
      }),
      React.createElement(TransferList, {
        items: [{ id: "walk", label: "산책", textValue: "산책" }],
        labels: { source: "가능", target: "선택", toTarget: "추가", toSource: "빼기", selectAll: "모두 선택", empty: "없음" },
      }),
      React.createElement(ToggleGroup, { descriptor: { accessibilityLabel: "글자 꾸미기", items: [{ id: "bold", label: "굵게" }] } }),
      React.createElement(Top, { descriptor: { title: "오늘 기록", description: "짧아도 괜찮아요" } }),
      React.createElement(Agreement, {
        descriptor: {
          accessibilityLabel: "약관 동의",
          allLabel: "전체 동의하기",
          items: [{ id: "terms", label: "이용약관", required: true, detail: { label: "전문 보기" } }],
        },
        optionalLabel: "(선택)",
        requiredLabel: "(필수)",
      }),
      React.createElement(AuthProviderButton, {
        descriptor: { label: "Google로 계속하기", provider: "google" },
        logo: React.createElement(View, null),
        onPress: noop,
      }),
      React.createElement(AuthScreenLayout, {
        hero: React.createElement(View, null),
        main: React.createElement(View, null),
        footer: React.createElement(View, null),
      }),
      React.createElement(DatePicker, {
        clearLabel: "날짜 지우기",
        closeLabel: "달력 닫기",
        composeAccessibleName: ({ date }) => date,
        descriptor: {
          grid: calendarGrid,
          displayValue: null,
          placeholder: "날짜 선택",
          label: "날짜",
          defaultSelectedDate: null,
          defaultOpen: false,
        },
        monthLabel: "2027년 2월",
      }),
      React.createElement(FilePicker, {
        buttonLabel: "파일 선택",
        descriptor: { accept: ["image/*"] },
        label: "첨부 파일",
        onPick: async () => null,
        onPickError: noop,
        onSelect: noop,
      }),
      React.createElement(Chip, { label: "필터", onPress: noop }),
      React.createElement(NavigationBar, { label: "사이트 탐색", brand: React.createElement(Text, null, "HJM") }, React.createElement(Text, null, "홈")),
      React.createElement(BottomNavigation, {
        descriptor: {
          accessibilityLabel: "주요 메뉴",
          items: [
            { id: "home", label: "홈", icon: { name: "home" } },
            { id: "profile", label: "프로필", icon: { name: "user" } },
          ],
          selectedKey: "home",
        },
        onActivate: noop,
        renderIcon: ({ name }) => React.createElement(Text, null, name),
      }),
      React.createElement(Steps, {
        composeAccessibleName: ({ position, total, label }) => `${total} 중 ${position}, ${label}`,
        descriptor: { steps: [{ id: "a", label: "계정" }, { id: "b", label: "확인" }], currentStepId: "b" },
        statusLabels: { pending: "예정", current: "현재", complete: "완료", error: "오류" },
      }),
      React.createElement(Menu, {
        dismissLabel: "메뉴 닫기",
        triggerLabel: "더보기",
        items: [{ value: "edit", label: "수정" }],
        onSelect: noop,
      }),
      React.createElement(
        List,
        { label: "지표" },
        React.createElement(Statistic, {
          descriptor: { id: "orders", label: "주문", value: "12" },
        }),
      ),
      React.createElement(Notice, { title: "번들 확인", tone: "success" }),
      React.createElement(UploadItem, {
        descriptor: { id: "photo", name: "photo.png", state: { status: "uploading", progress: 0.5 } },
        labels: { pending: "대기", uploading: "업로드 중", success: "완료", cancel: "취소", retry: "재시도" },
        onCancel: noop,
      }),
      React.createElement(Masonry, { items: ["a"], keyExtractor: item => item, width: 320, label: "Cards", getItemHeight: () => 100, renderItem: item => React.createElement(Text, null, item) }),
      React.createElement(VirtualList, { items: ["a"], keyExtractor: item => item, height: 200, rowHeight: 100, label: "Items", renderItem: item => React.createElement(Text, null, item) }),
      React.createElement(ScreenLayout, { title: "화면" }, React.createElement(Text, null, "공통 화면")),
      React.createElement(SavedItemsScreen, { title:"Saved", items:[], collections:[], labels:{allItems:"All",privateNotice:"Private",back:"Back",empty:"Empty",createCollection:"Create"}, onOpenCollection:noop,onOpenItem:noop,onBack:noop,onCreateCollection:noop,renderThumbnail:()=>null,renderDetail:()=>null }),
      React.createElement(ProfileScreen, { title: "Profile", summary: null, edit: {label: "Edit", onAction: noop} }),
      React.createElement(ToastRegion, null),
      React.createElement(Rating, { label: "평균", value: 3.5, readOnly: true, getValueLabel: String }),
      React.createElement(ChoiceRow, { title: "언어", value: "ko", items: [{value: "ko", label: "한국어"}, {value: "en", label: "English"}], onValueChange: noop, closeLabel: "닫기", errorLabel: "저장하지 못했어요" }),
      React.createElement(AlertDialogQueueProvider, null, React.createElement(TextTransition, { text: "대기열" })),
      React.createElement(ImageComparison, { label: "비교", before: {src: "https://example.com/before.png", width: 10, height: 10, label: "전"}, after: {src: "https://example.com/after.png", width: 10, height: 10, label: "후"}, value: 50, onValueChange: noop, getValueText: String, decrementLabel: "감소", incrementLabel: "증가" }),
      React.createElement(TextTransition, { text: "현재 상태" }),
      React.createElement(OverlayScopeProvider, { useScope: () => null }, React.createElement(SpinWheel, { label: "점심", items: [{ id: "a", label: "국밥" }, { id: "b", label: "김밥" }], resultId: null, spinKey: "first" })),
      React.createElement(Dialog, { closeLabel: "닫기", defaultOpen: false, title: "확인" }),
    ),
  );
}

AppRegistry.registerComponent("HjmMetroSmoke", () => MetroSmokeApp);
