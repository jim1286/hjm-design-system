# SheetSteps

- 단계: 컴포넌트
- 상태: 배포
- 지원: Web · Native
- 적용: 미게시(2.9.0 이후)
- 검토일: 2026-12-23
- 근거: `src/sheet-steps.ts`(`sheetStepsRecipe`, `resolveSheetStepDirection`), 구성 [단계별 드로어](../compositions/family-drawer.md)
- 스토리북: `배포/컴포넌트/오버레이/시트 안 단계`

## 언제 쓰나

열린 [Sheet](sheet.md) 안에서 한 작업의 단계를 차례로 바꿀 때 쓴다(방법 고르기 → 쓰기 → 확인, 신고 이유 → 완료).

베타 API다. root에서 내보내지 않고 자기 subpath로만 가져온다.

## 쓰지 않을 때

| 상황 | 대신 쓸 것 |
| --- | --- |
| 단계 수와 현재 위치를 보여야 함 | 구성 [단계별 드로어](../compositions/family-drawer.md)의 `Steps` |
| 단계가 화면 하나만큼 큼 | 화면 이동 또는 `OnboardingScreen` |
| 나란한 내용 사이를 오감 | [Tabs](tabs.md) |

## 공개 이름과 import

| 이름 | 역할 | Web | Native |
| --- | --- | --- | --- |
| `SheetSteps` | 기본. 베타 | `@hjmds/react/sheet-steps` | `@hjmds/react-native/sheet-steps` |
| `SheetStep` | 타입 | 같은 경로 | 같은 경로 |
| `resolveSheetStepDirection` | 계약 | `@hjmds/design-contracts/components/sheet-steps` | 같음 |

## 최소 사용 예

<!-- usage-example: Web ../../../../../showcase/web/src/components/SheetSteps.stories.tsx -->

<!-- usage-example: Native ../../../../../showcase/native/src/SheetSteps.stories.tsx -->

## 축과 기본값

| prop | 값 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `steps` | `{ id, title, description? }[]` | 필수 | 전체 단계의 순서. 미끄러지는 방향을 정한다 |
| `step` | id | 필수 | 현재 단계. 제품이 가진다 |
| `back` | `{ label, onClick }`(Web) · `{ label, onPress }`(Native), `disabled?` | 없음 | 첫 단계와 끝난 단계에서는 넘기지 않는다 |
| `children` | ReactNode | 필수 | 현재 단계의 내용만 |
| `layoutStyle` | 배치 스타일 | 없음 | 바깥 배치만 |

## 배치

| 항목 | 값 | 근거 |
| --- | --- | --- |
| 크기 | 폭은 시트 전체, 높이는 내용에 맞춰 바뀐다 | `ContentTransition animateHeight` |
| 간격 | 제목 줄과 내용 16, 뒤로와 제목 8 | `sheetStepsRecipe` |
| 순서·정렬 | [뒤로][제목] → 설명 → 내용. 주 행동은 Sheet `footer`에 둔다 | 없음 |
| 고정·스크롤 | 시트 본문과 함께 스크롤된다 | 없음 |
| 좁은 폭 | 제목이 줄을 바꾼다 | 없음 |

## 꼭 지킬 것

- 단계가 바뀌면 새 제목으로 포커스를 옮긴다. 시트를 열 때의 포커스는 Sheet가 정한다.
- 단계를 되돌아가도 입력한 값은 제품이 가지고 있어야 한다. 이전 단계의 내용은 화면에서 사라진다.
- Sheet의 `title`에는 작업 이름, 단계 제목에는 지금 할 일을 넣는다.
- 동작 줄이기에서는 바로 바뀐다.

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| 뒤로 | `back.onClick` | `back.onPress` |

## 함정

- Android 뒤로 버튼은 시트를 닫는다. 이전 단계로 가게 하려면 제품이 Sheet의 `onOpenChange`에서 정한다.

## 근거

- 2026-12-23 전면 개편 §4. 다에리 손글씨 시트와 유틸버스 신고 시트가 방향·뒤로 줄·포커스를 각자 처리하거나 빠뜨렸다.
