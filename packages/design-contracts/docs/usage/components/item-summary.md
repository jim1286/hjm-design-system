# ItemSummary

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-07
- 근거: `itemSummaryRecipe`·`validateItemSummary`, 양 renderer `src/item-summary.tsx`. 2026-12-07 Utilverse 미니앱 정보 화면 머리(`AppHead`)를 GitHub Mobile 저장소 머리 구성으로 흡수했다.
- 스토리북: 없음

## 언제 쓰나

미니앱·저장소·작품처럼 **누가 만든 항목 하나의 상세 화면 머리**에 쓴다. 56 그림 타일 옆에 만든 사람 줄([IdentityLink](identity-link.md))과 제목(화면의 유일한 `title` 한 단계, 두 줄)을 두고,
그 아래에 흐린 한 줄 설명·원본 링크("~에서 리믹스")·한 줄 통계를 둔다. 그림 타일은 아바타 크기의 표지이지 큰 히어로가 아니다.

베타(개발 소스·미게시) API다. 독립 supplemental로만 내보내며 root에는 없다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 회원 프로필 머리 | [ProfileSummary](profile-summary.md) |
| 큰 이미지가 주인공인 상세(사진·영상) | [Image](image.md)와 제품 머리 |
| 목록 안 한 항목 | [ListRow](list-row.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `ItemSummary` | 항목 상세 머리. 베타 | `@hjmds/react/item-summary` | `@hjmds/react-native/item-summary` |
| `ItemSummaryProps`·`ItemSummaryOrigin` | 타입 | 같은 경로 | 같은 경로 |
| `itemSummaryRecipe` | 그림 56·간격·제목·설명·원본 줄 | `@hjmds/design-contracts/recipes` | 같은 경로 |

## 최소 사용 예

```tsx
// Web (Native와 같은 props에 제목 단계 `titleAs`가 더 있다)
import { ItemSummary } from "@hjmds/react/item-summary";
<ItemSummary title={app.name} description={app.description} titleAs="h1"
  renderArtwork={({ size }) => <AppArtwork app={app} size={size} />} owner={makerLink} statistics={statLine} />
```

```tsx
// Native
import { ItemSummary } from "@hjmds/react-native/item-summary";
<ItemSummary title={app.name} description={app.description}
  renderArtwork={({ size }) => <AppArtwork app={app} size={size} />}
  owner={<IdentityLink name={maker.nickname} action={makerAction} renderAvatar={renderMakerAvatar} />}
  origin={app.remixOf ? { label: t("remixedFrom", { name: app.remixOf.name }), onPress: openOrigin,
    renderIcon: ({ size, color }) => <GitFork size={size} color={color} /> } : undefined}
  statistics={<StatisticGroup label={t("stats")} arrangement="inline" density="compact" descriptor={stats} />} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `title` | string | 필수 | 화면 제목(머리 역할). 빈 값은 TypeError |
| `renderArtwork` | `({ size }) => ReactNode` | 필수 | `size`=56, 장식 |
| `owner` | ReactNode | 없음 | 보통 IdentityLink |
| `badge` | ReactNode | 없음 | 제목 옆 짧은 상태(`Badge` "나만 보기") |
| `description` | string | 없음 | 흐린 본문 한 줄 |
| `origin` | `{ label, accessibilityLabel?, onPress, renderIcon }` | 없음 | 원본 항목으로 가는 조용한 링크. 빈 `label`은 TypeError |
| `statistics` | ReactNode | 없음 | 보통 `StatisticGroup arrangement="inline" density="compact"` |
| Web `titleAs` | `"h1" \| "h2" \| "h3"` | `"h1"` | 문서 제목 단계 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 그림 56, 제목 `title` 굵게 최대 두 줄, 설명 `body` 흐림, 원본 줄 `label`·글리프 16, 원본 줄 세로 hit slop `spacing.sm` | `itemSummaryRecipe` |
| 간격 | 그림–제목 묶음 `spacing.md`, 아래 줄 사이 `spacing.sm`, 만든 사람–제목 `spacing.xxs`, 제목–배지 `spacing.xs` | 같은 recipe |
| 순서·정렬 | [그림 | 만든 사람 / 제목·배지] → 설명 → 원본 → 통계. 시작 정렬 | 같은 recipe |
| 고정·스크롤 | 화면 본문 첫 요소로 함께 스크롤된다 | 없음 |
| 좁은 폭 | 제목은 두 줄까지 줄바꿈 후 말줄임, 통계 줄은 접혀 다음 줄로 간다 | 같은 recipe, [Statistic inline](statistic.md) |

## 꼭 지킬 것

- 화면에 18pt `title`은 이 제목 하나다. 화면 머리 막대에 같은 이름을 크게 다시 두지 않는다([시각 품질 §4](../../../../../../../docs/APP_VISUAL_QUALITY_STANDARD.md#4-화면-위계-vq-04)).
- 그림 타일을 히어로처럼 키우지 않는다. 56 고정이다.
- 원본 링크·통계 문구는 제품 언어로 공급한다. 화면에 이미 보이는 값을 설명에 다시 적지 않는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 제목 | `titleAs` 요소(기본 `h1`) | `Text accessibilityRole="header"` |
| 원본 링크 | `button`(`aria-label`) | `Pressable accessibilityRole="link"` |

## 함정

- 원본 줄은 [Link](link.md)가 아니라 내부 누름 요소다. 흐린 label 크기와 글리프를 맞추기 위해서이며 목적지 이동은 `onPress`에서 제품 라우터가 한다.
