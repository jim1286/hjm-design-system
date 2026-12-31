# SettingsScreen

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.17.1
- 검토일: 2026-12-31
- 근거: [반복 화면 조합](../../screen-patterns.md), Web·Native `src/screens.tsx`·`src/screen-flows.tsx`; 기존 개별 지침을 새 규격으로 통합. 예제 스토리는 2026-10-06 사용자 승인으로 스토리북 배포([승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정)). 스토리북 배포는 API 게시가 아니다(`적용` 참고)
- 스토리북: `배포/컴포넌트/레이아웃/설정 화면`, `배포/화면/설정/앱 설정`

## 언제 쓰나

앱의 설정 화면 전체에 쓴다. 제목, 선택적 프로필 영역, id가 있는 섹션 목록을 받아
[ScreenLayout](screen-layout.md) 안에 그룹으로 쌓는다(Web은 의미 있는 Section, Native는 Stack과 header 역할). 섹션 안의 행은
기존 ListRow·Switch·ChoiceRow·Field를 그대로 넣는다.

제목·섹션 틀·구분선·
상태 교체를 제품이 다시 만들지 않는다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 섹션 구조가 아닌 일반 화면 | [ScreenLayout](screen-layout.md) |
| 프로필 보기·편집 화면 | [ProfileScreen](profile-screen.md) |
| 언어·화면 테마처럼 여러 값 중 하나를 고르는 설정 행 | [ChoiceRow](choice-row.md) |
| 설정 한 항목을 편집하는 입력 패널(선택 외 입력이 있음) | [Sheet](sheet.md) |
| 섹션 하나만 필요(다른 화면 안) | [Section](section.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SettingsScreen` | supplemental. root에서는 내보내지 않는다 | `/screens` | `/screens` |

## 최소 사용 예

문서와 Storybook은 같은 실행 예제를 참조한다. 제품 데이터·문구·저장·라우팅은 제품에서 연결하고,
아래 preview의 메모리 상태를 서버 저장으로 취급하지 않는다. 예제는 읽기용이며 제품에서 showcase를 import하지 않는다.

<!-- usage-example: Web ../../../../../showcase/web/src/patterns/settings-page-preview.tsx -->
- [Web 실행 예제](https://github.com/jim1286/hjm-design-system/blob/9fccb921216a06bac2568ca8252bd0b4d7c48d95/showcase/web/src/patterns/settings-page-preview.tsx): 공개 SettingsScreen·ChoiceRow·Switch 행·Sheet 조합과 로컬 설정 상태.
<!-- usage-example: Native ../../../../../showcase/native/src/settings-page-preview.tsx -->
- [Native 실행 예제](https://github.com/jim1286/hjm-design-system/blob/9fccb921216a06bac2568ca8252bd0b4d7c48d95/showcase/native/src/settings-page-preview.tsx): 같은 흐름의 Native 공개 API와 이벤트 연결.

고정 SHA의 예제는 설치 패키지에서도 열 수 있다. 해당 예제와 현재 checkout의 후속 변경을 구분하고 설치된 공개 타입을 기준으로 사용한다.

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `sections` | `readonly { id: string; title: string; description?: string; rows?: ReactNode; children?: ReactNode }[]` | 필수 | 각 항목을 설정 그룹 하나로 그린다. `id`는 안정적인 key. `rows`(개발 소스·미게시 2026-12-31)는 그룹의 행이며 `title`을 이름으로 하는 List 카드 하나에 담긴다. `children`은 카드 아래의 캡션·실패 안내나, 제품이 통째로 그리는 그룹이다 |
| `profile` | `ReactNode` | 없음 | 섹션 위 프로필 영역 |
| `footnote` | `string` | 없음 | 모든 그룹 뒤, 화면 맨 끝의 작은 글 한 줄. 앱 버전 자리다(개발 소스·미게시 2026-12-31) |
| 나머지 | `ScreenLayout`과 같음(`children`·`scroll` 제외) | — | `title` 필수, `state`·`stateAction`·`notice`·`footer`·`header`·`exit`(헤더 시작 쪽 화면 나가기 아이콘)·`actions`·`contentInset`. 화면 전체가 스크롤한다 |

**기본 구성은 `rows`다(2026-12-31).** 그룹마다 카드 하나이고, 행이 하나뿐인 그룹도 같은 카드라 시작선이 맞는다. 행은 key가 있는
배열이나 형제로 넘기고 Fragment나 `Stack`으로 묶지 않는다(List가 직접 자식 사이에 구분선을 둔다). `rows` 안에 List를 다시 넣지 않는다.
`children`만 쓰는 기존 그룹은 전과 같이 카드 없이 그대로 그려진다. 게시 전 버전을 쓰는 앱은 `children`에 `List`를 직접 두면 같은 모양이다.
`rows`를 쓰는 화면의 바탕은 `ScreenLayout surface="grouped"`가 기본이다. `bg`와 카드(`surface`)가 같은 색인 테마에서만 브랜드 색조를 30% 섞어
카드를 띄우고(`groupedCanvas`), 이미 다른 테마는 `bg` 그대로다. 상태 표시줄·하단 바를 그리는 바깥 틀도 같은 함수로 칠한다. `surface`를 직접 주면 그 값이 이긴다.
그룹 위의 별도 구분선은 두지 않는다.

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | ScreenLayout 폭(최대 720) 안에서 섹션을 세로로 쌓는다; 행 높이는 ListRow·Switch row 계약 | `ScreenLayout`, `Section` |
| 간격 | 화면 padding `spacing.md` 16; `profile`·섹션 사이 `spacing.md` 16; 그룹 제목–내용 `spacing.xs` 8; Native 설명도 같은 Stack 간격. 행 간격·구분은 행 계약 | Web·Native `SettingsScreen` `Stack gap="md"` |
| 순서·정렬 | 헤더(제목) → `notice` → `profile` → `sections` 순서대로 → `footer` | 렌더 순서 |
| 고정·스크롤 | 헤더·footer 고정, 본문 화면 스크롤(`scroll` 고정 `"screen"`); 저장 실패는 `notice` | `ScreenLayout` |
| 좁은 폭·큰 글자 | 섹션 제목·행 문구는 줄바꿈되고 자르지 않는다 | Text와 각 행의 내용 기반 높이 |

## 꼭 지킬 것

- **켜고 끄는 행은 `Switch presentation="row"`로 만든다.** label·description·checked·onCheckedChange를
  넘기면 행 전체가 switch 하나다. Pressable·button·ListRow `onPress`로 다시 감싸지 않는다.
  Web 기본은 `inline`, Native 기본은 `row`이므로 Web·Native 같은 화면에서는 `presentation`을 명시한다.
- ListRow의 trailing에 Switch만 둘 때는 `labelVisibility="hidden"`을 쓰고 그 ListRow에는 `onPress`를 두지 않는다.
- 언어·화면 테마·기본 정렬처럼 한 값을 고르는 설정은 [ChoiceRow](choice-row.md)를 쓴다. 행 `description`에 확인된 값을 보이고 시트의 선택·저장 중·실패를 ChoiceRow가 소유한다. `ListRow`+`Sheet`+`RadioGroup`이나 `Select`로 다시 조립하지 않는다(2026-10-23 [선택 기준](choice-row.md#설정-값-선택의-기준)).
- 섹션 `id`는 안정적인 키로 둔다(번역 문구를 id로 쓰지 않는다). 그룹 id·이름·순서는 [설정 그룹 표준](../screens/common-settings.md#설정-그룹-표준-2026-10-25)을 따른다(2026-10-25).
- 저장 방식·낙관적 갱신·실패 복구·탈퇴 확인은 제품과 [action-session](../../action-session.md)이 소유한다.
  저장 실패는 `state`가 아니라 `notice`로 알린다.
- 배치: Web·Native 모두 `layoutStyle`(Web은 `className`도 있다). 섹션 색·여백을 덮지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 섹션 구분 | Section(`hjm-settings-section`), 별도 그룹 선 없음 | Stack + header 역할, 별도 그룹 선 없음 |
| 조각 import | `Switch` `/selection`, `ListRow` `/display` | `Switch` `/inputs`, `ListRow` `/data-display` |
| Switch 기본 `presentation` | `inline` | `row` |
| 행 이동 이벤트 | ListRow `href`/`onClick` | ListRow `onPress` |

SettingsScreen은 화면 제목 아래의 그룹 이름을 `Text label / strong / muted`로 표시하고,
그룹 간격은 `md`, 제목과 내용 간격은 `xs`로 둔다. 그룹마다 추가하던 진한 선은 제거하며,
행 자체의 경계·터치 영역은 유지한다. 제품에서 내부 스타일을 덮거나 별도 설정 틀을 복제하지 않는다.
Web의 의미 있는 section heading과 Native의 header 역할은 유지한다.

## 근거

- SettingsScreen 도입: 2026-09-23 소비 감사에서 제품마다 같은 설정 화면을 직접 조립하고 있었다.
- 그룹 카드 `rows`: 2026-12-31 사용자 지시("HJM 기본 구성도 변경해줘", 다에리 설정처럼). 앱마다 그룹을 List로 직접 감쌌고 오늘야구는 감싸지 않아 평평한 행이 이어졌다. 2026-10-08의 "카드 배경 없음"을 대체한다. 기존 화면이 이중 카드가 되지 않도록 `children`은 자동으로 감싸지 않는다.
- 그룹 위 구분선 없음, 그룹 이름 `Text label / strong / muted`: 2026-10-08 실제 설정 화면 재검토(Spint 실화면) — 일반 Section의 큰 제목과 상단 구분선이 설정 행보다 강하게 보였다.
