# 제품 프로필 넣기

- 단계: 구성
- 상태: 배포
- 지원: Web · Native
- 적용: 1.16.0
- 검토일: 2027-01-01
- 근거: [프로필 계약](../../design-profile.md), [브랜드 경계](../../brand-boundary.md), 두 Showcase `design-profile-preview.tsx`, `showcase/shared/product-design.ts`
- 스토리북: `배포/구성/비교와 검증/제품 프로필 넣기`

공통 구조·배치·상태·배지의 소유권은 [화면과 구성 선택](../SELECTION.md#소유권)을 따른다. 앱은 데이터·문구·브랜드·추가 기능을 공개 슬롯과 콜백으로 연결한다.

## 언제 쓰나

앱의 색·모서리·그림자·서체·재질을 정하고, HJM 기본과 나란히 놓아 화면 전체에 반영되는지 볼 때 쓴다.

HJM은 기본 테마를 하나만 갖는다. 출시하는 앱은 자기 브랜드색을 넣는다.

| 바꿀 것 | 쓸 것 |
| --- | --- |
| 색만 | Provider의 `brandPalette` |
| 모서리·그림자·서체·재질·배치까지 | `defineHjmDesignProfile` 결과를 Provider의 `designProfile`로 |
| 상태색(성공·오류 등) | 바꾸지 않는다. HJM이 갖는다 |

대비 검사도 HJM이 한다. 기준에 못 미치는 프로필은 만들 때 오류가 난다. `brandPalette`는 `checkBrandPaletteContrast`로 확인한다.

## 구성 요소

| 컴포넌트 | 역할 | 지침 |
| --- | --- | --- |
| Provider | 앱이 넣은 프로필을 아래로 전달 | [디자인 시스템 설정](../components/design-system-provider.md) |
| SegmentedControl | 기본/제품 예시, 기간 선택 | [선택 입력](../components/segmented-control.md) |
| OverviewScreen | 도구·목록·주 행동 | [목록 화면](../components/overview-screen.md) |
| Card·Asset·Heading·Tabs·CodeBlock | 표면·액자·제목·선택 표시·코드 서체 비교 | [카드](../components/card.md) · [자산](../components/asset.md) · [제목](../components/heading.md) · [탭](../components/tabs.md) |
| Dialog·Sheet·Popover(Web) | 열린 채로 프로필이 바뀌어도 초안 유지 | [대화상자](../components/dialog.md) · [패널](../components/sheet.md) · [팝오버](../components/popover.md) |
| Notice·Skeleton·Toast | 알림·로딩의 모서리와 그림자 | [알림](../components/notice.md) · [로딩](../components/skeleton.md) · [토스트](../components/toast.md) |

## 배치

```text
설명 → [제품 프로필 적용] 기본 / 제품 예시
고른 프로필: 헤더 → 저장 상태 → 이름·기간 → 기록 3개 → 저장
고른 프로필: 제목 크기 → 표면 질감 → 탭 → 자산 액자 → 코드 → 입력·알림·오버레이
나란히 보기: 기본 → 같은 화면 / 제품 예시 → 같은 화면
```

| 영역 | 컴포넌트 | 위치 | 크기·간격 |
| --- | --- | --- | --- |
| 바깥 틀 | Stack | 세로 | `spacing.xl` 24 |
| 프로필 선택 | SegmentedControl | 설명 아래, 보이는 이름과 함께 | `presentation="pills"`, 2개 |
| 기록 화면 | OverviewScreen | 선택 아래 | [목록 배치](../components/overview-screen.md#배치) |
| 나란히 보기 | Collapsible | 맨 아래 | 항목마다 이름과 같은 화면 |

## 흐름과 상태

1. 기본과 제품 예시를 바꾼다. 입력한 이름·기간·탭·초안은 그대로 남는다.
2. 대화상자나 패널을 연 채로 바꾼다. 열린 화면과 초안이 유지되고, 닫으면 연 버튼으로 초점이 돌아온다.
3. 저장과 실패를 해 본다. 실패해도 입력이 남고 다시 저장할 수 있다. 미리보기일 뿐 서버 저장이 아니다.

| 상태 | 모습 | 포커스·알림 |
| --- | --- | --- |
| 기본 | 저장 전 | 입력·선택 가능 |
| 진행 중 | 저장 버튼 pending | 입력을 제거하지 않음 |
| 실패 | 실패 문구·다시 저장 | 초안 유지·상태 알림 |
| 성공 | 저장 문구. 이후 고친 값은 미저장 안내 | 서버 저장으로 안내하지 않음 |

## 코드 골격

```tsx
// Web. "#…"는 제품이 정한 값의 자리다.
import { defineHjmDesignProfile } from "@hjmds/design-contracts/design-profile";
import { HjmProvider } from "@hjmds/react/provider";

const design = defineHjmDesignProfile({
  id: "my-app",
  palette: {
    light: { primary: "#…", contentBrand: "#…" },
    dark: { primary: "#…", contentBrand: "#…" },
  },
  tokens: { radius: { sm: 4, md: 8, lg: 12 } },
  compositions: { collection: "cards" },
});
<HjmProvider designProfile={design}>{app}</HjmProvider>
```

```tsx
// Native. 같은 design을 넣는다.
import { HjmNativeProvider } from "@hjmds/react-native/provider";

<HjmNativeProvider designProfile={design}>{app}</HjmNativeProvider>
```

적지 않은 값은 HJM 기본값이다. 입력 없이 `defineHjmDesignProfile()`을 부르면 기본 그대로다.

프로필은 앱의 설정 파일에 두고 컴포넌트 밖에서 한 번만 만든다. Showcase의 제품 예시는 지어낸 값이므로 가져다 쓰지 않는다.
프로필 id를 React key로 쓰지 않는다. 화면이 새로 만들어져 입력이 사라진다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 표면 흐림·안쪽 그림자 | 지원하는 브라우저에서 표시 | `surfaceEffects`를 등록한 기기에서 표시. 아니면 불투명 |
| 서체 | 제품 CSS가 폰트를 불러온다 | 앱이 폰트를 등록한 뒤 이름을 넣는다 |
| 팝오버 비교 | 있음 | 같은 용도는 Sheet |
