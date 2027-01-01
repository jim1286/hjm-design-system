# OverviewScreen

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 1.15.0
- 검토일: 2026-10-20
- 근거: [디자인 프로필](../../design-profile.md), 양 renderer `src/design-profile.tsx`; 기존 ScreenLayout·Grid·Collapsible의 상태 엔진을 재사용한다.
- 스토리북: `배포/컴포넌트/레이아웃/목록 화면 골격`

## 언제 쓰나

같은 데이터와 기능을 유지하면서 제품 프로필에 따라 행·카드·격자와 도구 배치를 선택하는 목록 화면에 쓴다.

기본 공개 API는 npm 1.15.0에 있다. 글자 역할·종이 줄 간격·토큰 소비 개선은 1.16.0 변경이다. 실제 설치 버전과 기기 검증은 별도로 확인한다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 설정·검색·알림 | [SettingsScreen](settings-screen.md), [SearchScreen](search-screen.md), [NotificationInboxScreen](notification-inbox-screen.md) |
| 앱 전체 navigation | [Layout](layout.md) |
| 임의 마케팅 페이지 | 제품의 페이지 구조 |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `OverviewScreen` | 프로필 기반 목록 화면, supplemental | `@hjmds/react/design-profile` | `@hjmds/react-native/design-profile` |

root barrel에 넣지 않는다. Native 질감은 기존 optional `react-native-svg` host가 필요하다. 프로필 모듈은 renderer core에 번들하지 않는다.

## 최소 사용 예

```tsx
// Web
import { HjmProvider } from "@hjmds/react/provider";
import { OverviewScreen } from "@hjmds/react/design-profile";
import { defineHjmDesignProfile } from "@hjmds/design-contracts/design-profile";
const design = defineHjmDesignProfile({ id: "my-app", compositions: { collection: "cards", toolbar: "collapsible" }, screens: { overview: "landscape" } });
<HjmProvider designProfile={design}>
  <OverviewScreen title={t("records.title")} toolbarLabel={t("records.tools")}
    toolbar={<RecordTools />} items={records.map(record => ({ id: record.id, children: <RecordSummary record={record} /> }))}
    footer={<SaveAction />} />
</HjmProvider>
```

```tsx
// Native
import { HjmNativeProvider } from "@hjmds/react-native/provider";
import { OverviewScreen } from "@hjmds/react-native/design-profile";
<HjmNativeProvider designProfile={design}>
  <OverviewScreen title={t("records.title")} toolbarLabel={t("records.tools")}
    toolbar={<RecordTools />} items={records.map(record => ({ id: record.id, children: <RecordSummary record={record} /> }))}
    footer={<SaveAction />} />
</HjmNativeProvider>
```

## 배치

헤더 → notice → 도구 → 목록 → footer. 뒤로는 leading, 화면 도구는 actions, 주 행동은 footer다. 하나의 화면에 경쟁하는 주 행동을 추가하지 않는다.

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | editorial은 `layout.readingMaxWidth` 720, dashboard·landscape는 `layout.contentMaxWidth` 1200, host가 높이를 제공한다 | `resolveDesignProfileScreen`, ScreenLayout |
| 본문 폭 | 도구와 목록이 한 열: 최대 `layout.readingMaxWidth` 720, header 제목·BottomCTA 내용과 같은 가운데 축(`overviewContentLayout`). 카드 끝과 입력 끝이 같은 선에 놓인다 | `@hjmds/design-contracts/design-profile-layout` |
| 간격 | 도구–목록 `spacing.xl` 24. rows는 테두리 없는 항목을 규칙선(Divider, `border`)으로 나누고 선 위아래 `spacing.md` 16, 안쪽 여백 0, 바탕을 칠하지 않아 종이 줄무늬 같은 화면 무늬가 이어진다. cards/grid는 테두리·raised 카드, 간격 `spacing.lg` 20, 안쪽 `spacing.xl` 24 | `resolveDesignProfileCollection`·`resolveDesignProfileCollectionItem` |
| 순서·정렬 | 헤더 → notice → 도구 → 목록 → footer. leading은 뒤로, actions는 화면 도구, footer는 주 행동 | ScreenLayout 슬롯 |
| 고정·스크롤 | 헤더·notice·footer 고정, 본문 스크롤. 가상 목록은 별도 ScreenLayout + `scroll="content"` | ScreenLayout 상태·스크롤 엔진 |
| 좁은 폭·큰 글자 | rows 1/1/1, cards 1/2/2, grid 1/2/3(compact/medium/expanded). 최소 열 폭 226(720 열에 grid 3열과 간격 2개가 들어가는 값)이며 실제 컨테이너·글자 배율로 열 수를 줄인다 | `resolveDesignProfileCollection`·Grid |

`collection`, `toolbarPresentation`, `presentation` 명시값이 프로필을 이긴다. 작은 화면의 열 수는 늘리지 않는다. virtual list는 이 정적 items 목록 대신 기존 ScreenLayout의 `scroll="content"`와 제품 list를 쓴다.

## 꼭 지킬 것

ScreenLayout의 ready/loading/empty/error와 stateAction을 그대로 사용한다. 초기 조회 오류만 본문을 교체하고 저장 실패는 notice로 알린다. stable id가 중복되거나 비어 있으면 거부한다. 도구를 닫으면 입력 상태는 유지하되 접근성·포커스 대상에서 제외한다. 제품이 서버 확정·재시도·동시 저장 방지를 소유한다. 프로필은 같은 아이템의 입력 subtree를 갈아 끼우지 않는다.

## 근거

- 2026-10-17 구성 리뷰: dashboard 표현에서 도구만 왼쪽 반폭에 붙어 가운데 header·footer와 정렬 축이 섞였다.
- 2026-10-17 사용자 검토: 도구만 읽기 폭이고 목록은 화면 폭이라 카드 행이 입력보다 넓어 좌우 끝이 어긋났다(1024px에서 카드 48–976, 입력 152–872). 도구와 목록을 한 열로 묶고, 그 열에서 grid 3열이 실제로 나오도록 최소 열 폭을 열 폭에서 유도했다. rows는 작은 테두리 상자를 쌓아 cards와 구분되지 않아 규칙선 목록으로 바꿨다. 항목 host(Surface)는 모든 구성에서 같아 테마를 바꿔도 항목 내용이 다시 마운트되지 않는다.
