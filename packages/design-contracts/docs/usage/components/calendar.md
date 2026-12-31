# Calendar

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.12.1
- 검토일: 2026-10-07
- 근거: [Calendar](../../calendar.md), recipe `calendarRecipe`(`src/calendar.ts`)
- 스토리북: `배포/컴포넌트/데이터 표시/달력`

## 언제 쓰나

화면에 항상 펼쳐진 한 달 격자에서 날짜 하나를 고를 때 쓴다. 날짜마다 점·개수 같은 짧은
제품 콘텐츠를 붙일 수 있다. 표시 월·로케일·오늘 날짜는 제품이 정하고 평범한 Gregorian 격자는 공용 생성기로 만들 수 있다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 필드를 눌러 열고 고른 뒤 닫힘 | [DatePicker](date-picker.md) (같은 Calendar를 담는다) |
| 시작·끝 기간 | [DateRangePicker](date-range-picker.md) (Calendar에 range 없음) |
| 시간 순 사건 목록 | [Timeline](timeline.md) |
| 기간별 활동량 격자 | [ActivityHeatmap](activity-heatmap.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `Calendar` | 기본 | `@hjmds/react`, `/calendar` | `@hjmds/react-native`, `/calendar` |
| `CalendarFoldHeader` | 접히는 월 머리(월 이름·펼침 버튼). Calendar 보조 이름 | `@hjmds/react`, `/calendar` | `@hjmds/react-native`, `/calendar` |

평범한 Gregorian 월의 `grid.cells`는 개발 소스의 미게시
`createCalendarMonthCells(month, { weekStartsOn?: 0..6, outsideMonth?: "adjacent" | "blank" })`로 만든다.
import는 `@hjmds/design-contracts/components/calendar`이며 Web/Native가 같은 배열을 소비한다.
기본은 일요일 시작/인접 월 날짜 포함이다. 다른 주 시작을 쓰면 weekdayLabels도 같은 순서로 공급한다.
월·오늘·시간대·업무별 선택 제한과 콘텐츠는 제품이 정하고 함수는 시계를 읽지 않는다.
실행 예제는 양 renderer가 공유하는 `showcase/shared/calendar-example.ts`다(2026-10-19 중복 월 계산 제거).

## 접어서 한 주만 보기 (`fold`)

2026-11-04 오늘야구 경기 화면에서 날짜 카드 줄을 걷어내고, 평소엔 한 주만 보이다가 그 자리에서 한 달로 펼치는
달력을 쓰자는 사용자 결정으로 추가했다. 양 renderer 공통이다.

- `fold={{ expanded, onExpandedChange, label }}`. 접힌 상태는 선택한 날짜가 있는 주, 없으면 오늘이 있는 주, 그것도 없으면 첫 주를 보인다(`resolveCalendarVisibleRows`).
- 격자 아래 손잡이(접혔을 때 아래 화살표, 펼쳤을 때 위 화살표, `calendarRecipe.fold.handle`)를 누르면 펼치고 접는다. 짧은 막대는 열린다는 뜻이 드러나지 않아 같은 날 화살표로 바꿨다. 손잡이는 44×44(`fold.handle.touchTarget`)를 차지한다(높이가 22여서 위 날짜가 대신 눌리던 것을 2026-12-23에 고쳤다). 손잡이 접근성 이름 `label`은 제품이 상태에 맞게 지역화한다(「달력 펼치기」/「달력 접기」).
- 접힌 상태에서 주 단위 이동·스와이프는 제품이 날짜를 바꿔 처리한다. 월 이동 버튼은 주지 않으면 그리지 않는다.
- `CalendarFoldHeader`의 화살표는 접으면 한 주, 펼치면 한 달을 옮긴다. 볼 수 있는 날이 정해져 있으면 `bounds={{ from, to }}`(ISO 날짜, 양 끝 포함, 미게시)를 준다. 옮긴 주·달에 볼 수 있는 날이 하나도 없으면 그 화살표가 흐려지고 눌리지 않는다. Web은 이때 `aria-disabled`로 꺼서, 누르다가 끝에 닿아도 초점이 그 화살표에 남는다. 범위 끝에 걸친 주·달로는 옮길 수 있고, 이때 받는 날짜는 범위 안의 가장 가까운 날이다. 주지 않으면 늘 옮길 수 있다(2026-12-23 오늘야구 일정의 마지막 날에서 다음 화살표가 눌리는 것처럼 보였다).
- `bounds`를 줄 때 격자가 일요일 시작이 아니면 `createCalendarMonthCells`에 준 `weekStartsOn`을 머리에도 똑같이 준다(기본 `0`). 어느 주가 범위 끝에 걸치는지가 여기서 정해진다. 화면 스와이프나 격자 안 날짜 선택은 막지 않으므로 제품이 따로 제한한다.
- 날짜별 점(경기 있음 등)은 기존 `renderCellContent`로 붙인다.

```tsx
<Calendar fold={{ expanded, onExpandedChange: setExpanded, label: expanded ? t("calendar.collapse") : t("calendar.expand") }}
  descriptor={{ grid, monthLabel, selectedDate, onSelectionChange: setDate }} composeAccessibleName={name} />
```

## 최소 사용 예

```tsx
// Web
import { Calendar } from "@hjmds/react/calendar";

<Calendar
  descriptor={{
    grid: { cells, weekdayLabels, todayDate },
    monthLabel: formatMonth(month),
    focusedMonth: month, onFocusedMonthChange: setMonth,
    selectedDate: date, onSelectionChange: setDate,
  }}
  previousMonth={{ month: prevMonthKey, label: t("calendar.previousMonth") }}
  nextMonth={{ month: nextMonthKey, label: t("calendar.nextMonth") }}
  composeAccessibleName={({ date, isToday }) => formatDayName(date, isToday)}
  onNavigateBeyondGrid={({ overflow }, focusDate) => { const next = shiftMonth(overflow); setMonth(next.month); focusDate(next.date); }}
/>
```

```tsx
// Native
import { Calendar } from "@hjmds/react-native/calendar";

<Calendar
  descriptor={descriptor}
  previousMonth={{ month: prevMonthKey, label: t("calendar.previousMonth") }}
  nextMonth={{ month: nextMonthKey, label: t("calendar.nextMonth") }}
  composeAccessibleName={composeName}
  renderCellContent={(cell) => cell.content ? <Dot /> : null}
/>
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `descriptor.grid.cells` | `readonly { date?: string; outsideFocusedMonth?: boolean; disabled?: boolean; content?: Content }[]`, 7열 row-major, 길이 7의 배수 | 필수 | `date`(ISO `YYYY-MM-DD`)가 없는 셀은 빈칸이다. 중복 날짜는 거부한다 |
| `descriptor.grid.weekdayLabels` · `grid.todayDate` · `monthLabel` | 요일 7개 튜플 · ISO 날짜 · 문자열 | 필수 | 제품이 현지화한 값. HJM은 `Date.now()`를 부르지 않는다 |
| `descriptor.selectedDate` + `onSelectionChange` · `defaultSelectedDate` | `string \| null`, `(date: string \| null) => void` | 비제어 `null` | 제어(`selectedDate`와 `onSelectionChange` 둘 다 필수)·비제어 중 하나만 타입이 허용한다. 단일 날짜만. 날짜가 아닌 값(`""` 등)은 고르지 않은 것으로 그린다(미게시) |
| `descriptor.focusedMonth` + `onFocusedMonthChange` · `defaultFocusedMonth` | ISO 월(`YYYY-MM`), `(month: string, reason: "previous" \| "next" \| "jump") => void` | — | 실제 `grid`·`monthLabel` 교체는 제품이 한다. `onFocusedMonthChange`가 없으면 월 버튼이 비활성이다 |
| `previousMonth` · `nextMonth` | `{ month: string; label: string }` | — | 없으면 그 자리 버튼이 없다. 빈 `label`은 `TypeError` |
| `composeAccessibleName` | `(info: { date: string; isToday: boolean; isSelected: boolean; disabled: boolean; content?: Content }) => string` | 필수 | 날짜 칸의 접근성 이름 |
| `renderCellContent` | `(cell: ResolvedCalendarDateCell<Content>) => ReactNode` | — | `cell`은 셀 descriptor에 `date`·`row`·`column`·`isToday`·`isSelected`·`selectable`·`accessibleName`이 더해진 값. 결과는 접근성에서 숨는다 |
| Web `onNavigateBeyondGrid` | `(detail: { date: string; intent: "next-day" \| "previous-day" \| "next-week" \| "previous-week" \| "first-of-week" \| "last-of-week"; overflow: "before" \| "after" }, focusDate: (date: string) => void) => void` | — | 방향키가 격자 밖으로 나갈 때. 제품이 다음 달 grid를 넘긴 뒤 `focusDate`를 부른다 |
| `isMarked`(미게시) | `(date: string) => boolean` | — | 기록이 있는 날에 숫자 바로 아래 점을 그린다(`calendarRecipe.day.marker`). 점은 칸 안에 놓여 행 높이가 변하지 않고 선택한 날에는 채운 원 위의 글자색을 쓴다. `compact`는 원이 작아 점이 원 아래에 놓이고 색을 유지한다. 점은 접근성에서 숨으므로 뜻은 `composeAccessibleName`에 넣는다. `renderCellContent`로 점을 직접 그리지 않는다 |
| `isPicked`(미게시) | `(date: string) => boolean` | — | 날을 여러 개 고를 때 고른 날마다 고른 날과 같은 채움을 그린다. `selectedDate`는 `null`로 두고 `onSelectionChange`에서 제품의 고른 날 묶음을 바꾼다. 행 높이가 변하지 않아 `renderCellContent`로 체크를 그리지 않는다. 화면이 여러 날 고르기뿐이면 아래 `MultiDateCalendar`를 쓴다. |
| `size` | `compact` · `medium` · `large` | `medium` | — |
| `ref` | `{ focusDate(date: string): void }` | — | 날짜에 초점을 요청한다 |
| Web `autoFocus` | `boolean` | `false` | — |
| `layoutStyle` | margin·width·flex·`alignSelf` | — | 배치 전용. Native도 같은 배치 슬롯을 받는다 |

## 여러 날 고르기: `MultiDateCalendar`(미게시)

갈 수 있는 날, 당번 날처럼 날을 여러 개 고르는 달력이다. 보이는 달, 고를 수 없는 날, 칸 만들기를 부품이 맡고 제품은 고른 날만 저장한다. 제품마다 `Calendar`로 직접 그리면서 지난 날이 켜져 있거나, 고르는 동안 달력이 밀려 옆 날이 눌린 일(2026-12-30 유틸버스 QA) 때문에 만들었다.

```tsx
<MultiDateCalendar
  selectedDates={myDays}
  onDateToggle={(date, picked) => (picked ? add(date) : remove(date))}
  todayDate={today}
  minDate={today}
  weekdayLabels={["일", "월", "화", "수", "목", "금", "토"]}
  monthLabel={(month) => `${month.slice(0, 4)}년 ${Number(month.slice(5))}월`}
  monthNavigationLabels={{ previous: "이전 달", next: "다음 달" }}
  composeAccessibleName={({ date, isSelected }) => (isSelected ? `${dayName(date)}, 고른 날` : dayName(date))}
  isMarked={(date) => friendDays.has(date)}
/>
```

- 한 날짜를 고르면 `DatePicker`, 시작과 끝을 고르면 `DateRangePicker`다.
- `minDate`·`maxDate` 밖의 날은 꺼지고, 고를 날이 없는 달로는 넘어가지 않는다. 오늘을 자동으로 하한으로 삼지 않는다.
- 처음 보이는 달은 고를 수 있는 첫 고른 날의 달이다. 없으면 오늘의 달이고, `minDate`부터 그 달에 남은 날이 이레가 안 되면 다음 달이다. 화면에 놓일 때 한 번 정하므로 고른 날을 읽은 뒤에 그린다.
- 늘 여섯 주를 그려 달을 넘겨도 아래가 움직이지 않는다. 고른 날의 목록을 달력 위에 두면 고를 때마다 달력이 밀리므로 아래에 둔다.
- 여럿이 함께 쓰면 `selectedDates`에는 내 날만 주고 남이 고른 날은 `isMarked`의 점으로 보인다. 누르기는 내 날만 바꾼다. 점의 뜻은 `composeAccessibleName`에도 넣는다.

## 배치

2026-10-14 야잘알 경기 달력에서 날짜 원이 승패 라벨보다 과하게 커 보인 사용자 피드백으로 `compact`를 추가했다. 날짜 표시는 28px 원으로 줄이고, 실제 터치 영역과 7열 최소 폭은 기존 44px 기준을 유지한다.

Native `renderCellContent` 최소 높이는 Provider의 `tokens.typography.label.lineHeight × textScale`다. 날짜의 원형 geometry와 선택 계약은 별도다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 날짜 칸은 모든 size에서 최소 44, 선택·오늘 원은 `compact` 28 / `medium` 40 / `large` 44이고 칸 가운데에 놓인다(`renderCellContent`가 있으면 칸 위쪽. `medium` 40은 2026-12-23 미게시: 칸을 꽉 채운 원이 윗줄 날짜의 점에 거의 붙었다. `large`는 `glyph.xxl` 44 — large는 글자만 `bodyLarge`로 커진다). 격자 최소 폭 7 × 44 = 308. 월 이동 버튼 44 원(`control.buttonHeight.medium`). 셀 `content`는 날짜 아래 label 한 줄 높이 | `calendarRecipe.sizes`·`header.navButton`, `.hjm-calendar__grid` |
| 간격 | 머리↔격자, 머리 안 `spacing.xs` 8. 요일 줄 위아래 `spacing.xs` 8. 날짜↔`content` `spacing.xxs` 4, `content`가 있는 주와 다음 주 사이 `spacing.sm` 12(2026-12-25 미게시: 글이 아랫줄 날짜에 더 가까웠다). Web 격자 바깥 `spacing.xxs` 4 | `calendarRecipe.header.gap`, `.hjm-calendar*` |
| 순서·정렬 | 위→아래 [이전 월][월 제목(가운데, title)][다음 월] → 요일 줄 → 주 단위 7열. 화면 본문에 인라인으로 두며 팝업·시트를 열지 않는다 | `.hjm-calendar__header`, `calendarRecipe` 주석(`shared`) |
| 고정·스크롤 | 폭이 308보다 좁으면 격자가 가로 스크롤한다(Web `.hjm-calendar__viewport` `overflow-x: auto`, Native `ScrollView horizontal`) | `.hjm-calendar__viewport`, `react-native/src/calendar.tsx` |
| 좁은 폭·큰 글자 | 칸 크기는 고정이고 월 제목·요일·`content`가 줄바꿈된다(`overflow-wrap: anywhere`). 큰 글자로 칸이 넘치면 가로 스크롤 | `.hjm-calendar__header strong`, `.hjm-calendar__content` |

```text
┌──────────────────────────────┐
│ [‹]      2026년 10월     [›] │ ← 머리(44 버튼, 가운데 제목)
│ 월  화  수  목  금  토  일    │ ← 요일(label, muted)
│ (1) (2) (3) (4) (5) (6) (7)  │ ← 44 칸 × 7
│  ·       ·                   │ ← content(선택)
│ …                            │
└──────────────────────────────┘
```

## 꼭 지킬 것

- `composeAccessibleName`이 날짜·오늘·비활성·제품 콘텐츠의 의미를 모두 문장으로 만든다. `renderCellContent`는 접근성에서 숨는다.
- `renderCellContent`에 버튼·입력을 넣지 않는다. 장식 콘텐츠만 넣는다.
- 월 이동 label, 요일, 월 제목은 i18n 키·제품 로케일 포맷으로 넣는다.
- 비활성 날짜는 `disabled`로 표시한다. 초점은 가지만 선택되지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 키보드 격자 탐색 | 방향키·Home/End, roving tabindex | 없음(월 버튼으로 이동) |
| 격자 밖 이동 | `onNavigateBeyondGrid` | 없음 |
| `autoFocus` | 있음(기본 `false`) | 없음 |
| `className`·`layoutStyle` | 있음 | `layoutStyle` 지원, `className` 없음 |
| 날짜 셀 역할 | `gridcell` + `aria-selected` | `button` + `accessibilityState.selected` |
| 좁은 폭 | 격자 영역 가로 스크롤 | 격자를 가로 `ScrollView`로 감쌈 |
| `focusDate` | DOM 초점 | 접근성 초점(RN Web은 DOM 초점) |

## 함정

- Web에서 `onNavigateBeyondGrid`를 연결하지 않으면 방향키가 월 경계에서 멈춘다. 연속 키보드 탐색이 필요하면 반드시 연결한다.
