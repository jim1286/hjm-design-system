# DatePicker

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-12-13
- 근거: [DatePicker](../../date-picker.md), 격자는 [Calendar](../../calendar.md), recipe `datePickerRecipe`(`src/date-picker.ts`)
- 스토리북: `배포/컴포넌트/입력/날짜 선택`

## 언제 쓰나

폼·필터 자리에서 날짜 **하나**를 고를 때 쓴다(생년월일, 방문일, 시작일 필터). 평소에는 필드 트리거만
보이고, 누르면 Web은 필드에 붙은 팝오버, Native는 [Sheet](sheet.md) 안에 같은 달력 격자를 연다.
날짜를 고르거나 지우면 닫히고 트리거로 포커스가 돌아간다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 시작~끝 기간 | [DateRangePicker](date-range-picker.md) |
| 달력을 화면에 늘 펼쳐 둠 | [Calendar](calendar.md) |
| 날짜를 키보드로 타이핑 | 지원하지 않는다(트리거로만 연다) |
| 날짜가 아닌 목록에서 하나 고름 | [Select](select.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `DatePicker` | 기본 | `@hjmds/react`, `/date-picker`, `/forms` | `@hjmds/react-native`, `/date-picker`, `/inputs` |

## 최소 사용 예

격자 `cells`(7의 배수, 행 우선)·`weekdayLabels`·`todayDate`는 제품이 자기 시계와 로캘로 만든다.
DatePicker는 날짜를 포맷하지 않으므로 `displayValue`도 제품이 만든다.

기본은 **달 함수**다. `grid`와 `monthLabel`을 달(`"YYYY-MM"`)을 받는 함수로 주면 DatePicker가 보이는 달을
직접 들고 이전·다음 버튼을 항상 그린다(2026-12-13). 열 때는 고른 날짜의 달, 없으면 `defaultFocusedMonth`다.

```tsx
// Web·Native 같은 모양
import { createCalendarMonthCells } from "@hjmds/design-contracts/components/calendar";

<DatePicker
  descriptor={{
    grid: (month) => ({ cells: createCalendarMonthCells(month), weekdayLabels, todayDate }),
    defaultFocusedMonth: todayDate.slice(0, 7),
    label: t("visit.date"),
    placeholder: t("visit.datePlaceholder"),
    displayValue: visitDate === null ? null : formatDate(visitDate),
    selectedDate: visitDate,
    onSelectionChange: (date) => setVisitDate(date),
  }}
  monthLabel={(month) => formatMonth(month)}
  composeAccessibleName={composeCellName}
  clearLabel={t("visit.clearDate")}
  closeLabel={t("calendar.close")}
/>
```

보이는 달을 제품이 들고 있어야 할 때(같은 달을 다른 곳에도 보여 줌, 달마다 데이터를 불러옴)는 제어형으로 쓴다.
이때는 제품이 달을 넘길 때마다 새 `cells`와 `monthLabel`을 만들고 이동 버튼을 넘긴다.

```tsx
// Web
import { DatePicker } from "@hjmds/react/date-picker";

<DatePicker
  descriptor={{
    grid: { cells, weekdayLabels, todayDate },
    label: t("visit.date"),
    placeholder: t("visit.datePlaceholder"),
    displayValue: visitDate === null ? null : formatDate(visitDate),
    selectedDate: visitDate,
    onSelectionChange: (date) => setVisitDate(date),
    focusedMonth: month,
    onFocusedMonthChange: (next) => setMonth(next),
  }}
  monthLabel={formatMonth(month)}
  previousMonth={{ month: prevMonthOf(month), label: t("calendar.previousMonth") }}
  nextMonth={{ month: nextMonthOf(month), label: t("calendar.nextMonth") }}
  composeAccessibleName={({ date, isToday, isSelected }) =>
    t(isSelected ? "calendar.cell.selected" : isToday ? "calendar.cell.today" : "calendar.cell.default", { date: formatDate(date) })}
  clearLabel={t("visit.clearDate")}
  closeLabel={t("calendar.close")}
/>
```

```tsx
// Native
import { DatePicker } from "@hjmds/react-native/date-picker";

<DatePicker
  descriptor={/* Web과 같은 descriptor */ descriptor}
  monthLabel={formatMonth(month)}
  composeAccessibleName={composeCellName}
  clearLabel={t("visit.clearDate")}
  closeLabel={t("calendar.close")}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `size` | `medium` · `large` | `medium` | — |
| `descriptor.grid` | `{ cells: { date?, outsideFocusedMonth?, disabled?, content? }[], weekdayLabels: [7개 string], todayDate: string }` 또는 `(month: string) => 그 모양` | — (필수) | `cells`는 7의 배수, 행 우선. 함수면 그 달의 격자를 만든다 |
| `descriptor.label` · `accessibilityLabel` | `string` | — | 둘 중 하나는 필수 |
| `descriptor.placeholder` · `displayValue` | `string` · `string \| null` | — (필수) | 트리거 문구. `displayValue`는 제품이 포맷한다 |
| `descriptor.open` / `defaultOpen` / `onOpenChange` | `boolean` · `(open: boolean, reason: "trigger" \| "keyboard" \| "selection" \| "clear" \| "escape" \| "outside" \| "blur" \| "programmatic") => void` | 비제어 닫힘 | 제어(`open`+`onOpenChange`) 또는 비제어 한 쌍. Native 시트는 뒤로 가기·접근성 닫기 동작이 `"escape"`, 바깥 누름과 아래로 끌기가 `"outside"`, 손잡이 누르기가 `"trigger"`(Web 닫기 버튼과 같음)다 |
| `descriptor.selectedDate` / `defaultSelectedDate` / `onSelectionChange` | ISO `YYYY-MM-DD` \| `null` · `(date: string \| null, reason: "activate" \| "clear") => void` | — | 제어 또는 비제어 한 쌍만 쓴다. 지우기는 `null`, `"clear"`. 고르지 않은 값은 `null`로 준다. `""`처럼 날짜가 아닌 값은 고르지 않은 것으로 그리고 `placeholder`를 보인다(미게시, Native는 개발 때 경고) |
| `descriptor.focusedMonth` / `defaultFocusedMonth` / `onFocusedMonthChange` | `YYYY-MM` · `(month: string, reason: "previous" \| "next" \| "jump") => void` | — | 표시 달. 제어 또는 비제어 한 쌍만 쓴다. 달 함수 `grid`에 비제어면 DatePicker가 달을 들고 넘길 때 `onFocusedMonthChange`로 알린다 |
| `descriptor.disabled` · `readOnly` | `boolean` | `false` | 트리거를 열지 않고 모든 날짜 셀을 비활성으로 그린다. `disabled`는 라벨과 트리거 줄을 `fieldRecipe.disabledOpacity`(0.6)로 흐리고 도움말·오류는 그대로 둔다([Field](field.md)) |
| `required`(미게시, 2026-12-30) | `boolean` | `false` | 보이는 라벨에 다른 입력칸과 같은 `*`를 붙인다. 채웠는지는 제품이 확인하고 `error`로 알린다 |
| `clearable`(미게시, 2026-12-30) | `boolean` | `true` | `false`면 값이 있어도 지우기 버튼을 그리지 않는다. 늘 날짜가 있어야 하는 칸(기록한 날·시작일)에 쓴다. 다른 날을 고르면 그대로 바뀐다 |
| `descriptor.invalid` · `error` | `boolean` · 오류 문구(Web `ReactNode`, Native `string`) | — | 둘 중 하나가 있으면 오류 테두리 |
| `monthLabel` | `string` 또는 `(month: string) => string` | — (필수) | 제품이 포맷한 달 제목. 달 함수 `grid`에 비제어면 함수여야 한다(아니면 `TypeError`) |
| `composeAccessibleName` | `(info: { date, isToday, isSelected, disabled, content? }) => string` | — (필수) | 셀 이름 |
| `previousMonth` · `nextMonth` | `{ month: string, label: string }` | — | 제어 `focusedMonth`·정적 격자용. 없으면 이동 버튼이 없다. 달 함수 `grid`에 비제어면 주지 않는다(`TypeError`) |
| `monthNavigationLabels` | `{ previous: string, next: string }` | 여는 달의 제목 | DatePicker가 달을 직접 넘길 때 두 버튼의 이름. 없으면 각 버튼이 여는 달의 `monthLabel`이 이름이다 |
| `renderCellContent` | `(cell: ResolvedCalendarDateCell) => ReactNode` | — | 날짜 아래 보조 표시 |
| Web `onNavigateBeyondGrid` | `(detail: { date, intent, overflow: "before" \| "after" }, focusDate: (date: string) => void) => void` | — | 키보드가 격자 밖으로 나갈 때 |
| Native `safeAreaInsets` | Sheet `safeAreaInsets` | Provider 값 | — |
| `layoutStyle` | 배치 전용 style | — | 루트 배치. Native `style`은 제거된 속성 |

## 배치

Native trigger 모서리는 `datePickerRecipe.frame.radius` 역할을 Provider의 `tokens.radius`에서 읽는다. 날짜·열림·선택 계약은 유지한다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 트리거 높이: `medium` 44 · `large` 56(`datePickerRecipe.sizes`, 두 플랫폼), 좌우 여백 16 · 20. 2026-10-06까지 렌더 값이 Web 44·56, Native 48·56이었다(1.13.0 변경). 지우기 버튼 44×44. Web 팝오버 폭 `min(22.5rem, 100vw − 2rem)`(최대 360). 날짜 셀 44, 7열 | `datePickerRecipe.sizes`, `packages/react/src/styles.css` `.hjm-date-picker*`, `packages/react-native/src/date-picker.tsx`, `src/calendar.ts` |
| 간격 | 라벨·트리거·설명·오류 사이 `spacing.xs` 8(두 플랫폼. 2026-12-23까지 Native는 6). 트리거 가로 여백 `medium` `spacing.md` 16, `large` `spacing.lg` 20. 팝오버는 트리거 아래 `spacing.xs` 8, 안쪽 여백 `spacing.sm` 12 | 같은 파일 |
| 순서·정렬 | 폼 안에서 다른 필드와 같은 폭으로 세로로 쌓는다. 위에서 라벨 → 트리거 → 설명 → 오류. 지우기 버튼(값이 있을 때)은 두 플랫폼 모두 트리거 안 끝에 놓이고 트리거가 그만큼 끝 여백을 비운다. × 그림의 끝이 반대쪽 글자 시작과 같은 여백에 온다. 날짜를 골라도 트리거 폭은 그대로다(2026-12-23까지 Native는 바깥에 붙어 폭이 줄었다). Web 팝오버는 시작 쪽 정렬 | `packages/react/src/styles.css`, `packages/react-native/src/date-picker.tsx` |
| 고정·스크롤 | Web 팝오버는 필드에 붙어 층 800에 뜬다. Native 달력은 화면 아래에서 올라오는 [Sheet](sheet.md)이며 하단 안전 영역은 Provider `safeAreaInsets`를 쓴다 | 같은 파일 |
| 좁은 폭·큰 글자 | Web 팝오버 폭은 뷰포트 − 2rem까지 줄어든다 | `packages/react/src/styles.css` `.hjm-date-picker__popover` |

```text
Web                                  Native
라벨                                  라벨
┌──────────────────────────[×]┐      ┌───────────────────────┐[×]
│ ▣ 2026-10-06                │      │ ▣ 2026-10-06          │
└─────────────────────────────┘      └───────────────────────┘
  ↓ spacing.xs 8                     ┌ Sheet ── 손잡이 ───────┐
┌ 팝오버 (최대 360) ───────────┐     │ (× 줄 없음)             │
│ ‹   2026년 10월   ›          │     │ ‹   2026년 10월   ›     │
│ 일 월 화 수 목 금 토          │     │ 7×N 날짜 격자           │
│ 7×N 날짜 격자(셀 44)         │     │ ─ 안전 영역 ─           │
└──────────────────────────────┘     └─────────────────────────┘
```

## 꼭 지킬 것

- Web 트리거는 키보드 포커스(`:focus-visible`)일 때 [Field 상태별 틀](field.md#상태별-틀)과 같은 포커스(브랜드 2 + 후광, 오류면 `danger`)를 그린다. 바깥 2px 링은 2026-12-13에 대체됐다. Native 트리거는 포커스 모양을 더하지 않는다.
- `label` 또는 `accessibilityLabel` 중 하나, 비어 있지 않은 `placeholder`가 필수다. 어기면 `TypeError`.
- 모든 문구(라벨·placeholder·`clearLabel`·`closeLabel`·월 이동 라벨·셀 이름)는 i18n 키로 만든다.
  셀 이름(`composeAccessibleName`)의 어순·문법은 제품이 소유한다.
- 달 함수 `grid`면 달 넘기기는 DatePicker가 한다. 정적 격자·제어 `focusedMonth`면 제품이 새 달의 `cells`와
  `monthLabel`을 다시 만들어 넘긴다. 어느 쪽이든 달을 바꿔도 선택값은 바뀌지 않는다.
- 최소·최대 날짜 prop은 없다. 고를 수 없는 날은 격자(함수) 안에서 `disabled: true`로 만든다.
- 배치는 `layoutStyle`로 한다(Web·Native). 트리거 색·높이를 덮지 않는다. Native `style`은 제거된 속성 — `layoutStyle` 또는 `size`로 옮긴다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 달력이 뜨는 곳 | 필드에 붙은 팝오버(뷰포트 안으로 밀고 공간이 없으면 위로 뒤집음) | `Sheet` |
| `description`·`error` | `ReactNode` | `string` |
| 격자 밖 이동 알림 `onNavigateBeyondGrid` | 있음. 달 함수 `grid`에 비제어면 주지 않아도 옆 달로 넘기고 이어지는 날짜에 포커스한다 | 없음 |
| 하단 안전 영역 `safeAreaInsets` | 없음 | 있음(기본은 Provider 값) |
| 배치 | `layoutStyle`(그 밖에 `className`) | `layoutStyle`(`style`은 제거된 속성) |

## 함정

- 정적 격자 한 장을 넘기면 그 달만 고를 수 있다. 2026-12-13 생성된 D-day 미니앱이 이번 달 격자만 넘겨 다른 달로
  갈 수 없었다. 여러 달을 오가야 하면 달 함수 `grid`를 쓴다.
- 정적 격자에 `previousMonth`/`nextMonth`를 넘겨도 `descriptor.onFocusedMonthChange`가 없으면 두 renderer 모두 이동 버튼이 비활성이다.
- 정적 격자에서 `previousMonth`/`nextMonth`를 빼면 이동 버튼 자체가 없다.
- 1.12.1 이하를 쓰는 화면은 트리거 높이가 Web 44·56, Native 48·56이었고 그 뒤 게시본은 두 플랫폼 모두 44·52다. 현재 소스(미게시)는 44·56이므로 그 높이로 맞춘 고정 높이 계산을 다시 본다.
