# IdentityLink

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.8.2 이후)
- 검토일: 2026-12-07
- 근거: `identityLinkRecipe`·`validateIdentityLink`, 양 renderer `src/identity-link.tsx`. 2026-12-07 Utilverse `MakerLink`(만든 사람 줄)를 흡수했다. 아바타 옆에 텍스트 버튼을 두면 버튼 자체의 좌우 여백 때문에 사진과 이름 사이가 고르지 않았다.
- 스토리북: 없음

## 언제 쓰나

카드·상세 머리·댓글 줄에서 **작은 아바타와 닉네임을 한 줄로 보이고, 둘을 함께 그 회원의 프로필로 여는 링크 하나**가 필요할 때 쓴다.
회원 아바타·옆 닉네임은 그 회원의 프로필로 이동한다는 포트폴리오 규칙(2026-10-25)을 한 대상으로 지킨다. 뒤에 흐린 꼬리(`· 2시간 전`)를 붙일 수 있고, 꼬리는 링크 밖에 있다.

베타(개발 소스·미게시) API다. 독립 supplemental로만 내보내며 root에는 없다. 게시 뒤 소비 앱에서 쓰임이 확인되면 승격 기준을 따른다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 목록 한 행 전체가 회원(팔로워·검색 결과) | [ListRow](list-row.md)의 `leading` 아바타 |
| 프로필 화면 머리(큰 사진·이름·소개) | [ProfileSummary](profile-summary.md) |
| 사람이 아닌 대상으로 가는 본문 링크 | [Link](link.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `IdentityLink` | 아바타·닉네임 한 링크와 링크 밖 꼬리. 베타 | `@hjmds/react/identity-link` | `@hjmds/react-native/identity-link` |
| `IdentityLinkProps` | props 타입 | 같은 경로 | 같은 경로 |
| `identityLinkRecipe` | 아바타 22·간격·이름/꼬리 글자·세로 hit slop | `@hjmds/design-contracts/recipes` | 같은 경로 |

## 최소 사용 예

```tsx
// Web
import { IdentityLink } from "@hjmds/react/identity-link";
<IdentityLink name={maker.nickname} action={{ label: t("member.openProfile", { name: maker.nickname }), onPress: () => router.push(profileHref(maker.id)) }}
  renderAvatar={({ size }) => <Avatar src={maker.photoUrl} size={size} alt="" />} />
```

```tsx
// Native
import { IdentityLink } from "@hjmds/react-native/identity-link";
<IdentityLink name={maker.nickname} suffix={t("time.hoursAgo", { count: 2 })}
  action={{ label: t("member.openProfile", { name: maker.nickname }), onPress: () => openProfile(maker.id) }}
  renderAvatar={({ size }) => <MemberAvatar member={maker} size={size} decorative />} />
```

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `name` | string | 필수 | 보이는 닉네임. 빈 문자열은 TypeError |
| `action` | `{ label, onPress, disabled? }` | 필수 | `label`은 보조기술이 읽는 제품 언어 링크 이름(예: "지민의 프로필"). 빈 값은 TypeError |
| `renderAvatar` | `({ size }) => ReactNode` | 필수 | `size`는 `identityLinkRecipe.avatarSize`(22). 링크 안에서 장식으로 숨겨진다 |
| `suffix` | string | 없음 | 링크 밖 흐린 꼬리. 앞에 `·`를 HJM이 붙인다. 빈 문자열은 TypeError |
| `layoutStyle` | 배치 style | 없음 | 바깥 여백·정렬만 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 아바타 22, 이름은 `label` 굵게 한 줄. 세로 hit slop `spacing.sm`으로 44 터치 높이를 채우고 줄 높이는 label 그대로 둔다 | `identityLinkRecipe` |
| 간격 | 아바타–이름 `spacing.xs`, 이름–꼬리 `spacing.xxs` | 같은 recipe |
| 순서·정렬 | 아바타 → 이름 → `· 꼬리`. 시작 정렬, 세로 가운데 | 같은 recipe |
| 고정·스크롤 | 놓인 줄을 따른다 | 없음 |
| 좁은 폭 | 이름은 한 줄 말줄임, 꼬리는 이름 뒤에서 함께 줄어든다 | 같은 recipe |

## 꼭 지킬 것

- 아바타와 이름을 따로 누르게 만들지 않는다. 한 링크가 프로필을 연다(회원 아바타 프로필 이동 규칙 2026-10-25).
- `action.label`에는 이름만이 아니라 행동이 드러나는 제품 언어 문구를 준다. 아바타는 장식이므로 사진에만 있는 정보를 두지 않는다.
- 줄 높이를 키워 터치 영역을 맞추지 않는다. 44 높이는 hit slop이 맡는다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 링크 요소 | `button`(`aria-label`=`action.label`) | `Pressable` `accessibilityRole="button"` |
| 누름 표시 | `opacity.pressed` | `opacity.pressed` |

## 함정

- Utilverse `MakerLink`는 누름 투명도가 0.6이었다. IdentityLink는 공통 `opacity.pressed`(0.86)를 쓰므로 누를 때 덜 흐려진다.
