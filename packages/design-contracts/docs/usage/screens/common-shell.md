# 화면 골격과 상태

- 단계: 화면
- 상태: 배포
- 지원: Web · Native
- 적용: 구성 API 지침 참조
- 검토일: 2026-10-17
- 근거: [반복 화면 조합](../../screen-patterns.md); 공통 API와 실제 Web·Native 예제의 슬롯·상태를 대조해 중복 조립 방지. 2026-10-06 사용자 승인으로 스토리북 배포(이전 `실험/화면/공통 화면/화면 골격`, [승인 기록](../../../../../docs/STORYBOOK_NAVIGATION.md#21-2026-10-06-전체-승격과-규격-확정))
- 스토리북: `배포/화면/화면 틀과 도구/화면 골격과 상태`

공통 구조·배치·상태·배지의 소유권은 [화면과 구성 선택](../SELECTION.md#소유권)을 따른다. 앱은 데이터·문구·브랜드·추가 기능을 공개 슬롯과 콜백으로 연결한다. 아래 코드 골격을 앱별 기본 구조 복제의 근거로 사용하지 않는다. 전용 화면 API가 없는 제품 콘텐츠는 `ScreenLayout`의 본문에 HJM 구성을 연결한다.

## 목적

ScreenLayout을 사용해 화면 골격 흐름을 구성한다. 제품이 데이터·권한·서버 확정·문구를 공급하며, 예제의 메모리 저장을 운영 저장으로 취급하지 않는다.

## 영역 구조

```text
host: 남은 높이·safe area·키보드
└─ 헤더 → notice → 대표 영역(lead) → 본문 → footer
```

| 영역 | 컴포넌트 | 위치 | 크기·간격 |
| --- | --- | --- | --- |
| 바깥 틀 | ScreenLayout | route 본문 | [API 배치 규칙](../components/screen-layout.md#배치), host 남은 높이 |
| 내용 | 공개 슬롯 | 헤더 → notice → 본문 → footer | 화면 recipe의 sectionGap·itemGap; 슬롯 안은 각 지침 토큰 |
| 상태 | state 또는 해당 API 상태 | 본문 자리·비차단 notice | 입력 중 실패는 본문 높이와 초안을 유지 |

## 제목 자리와 대표 영역

화면마다 먼저 보이는 것 하나를 두고, 제목은 그보다 조용하게 둔다. 2027-01-01 사용자 결정(미게시): "좌상단에 없게 … 중앙상단에 하자 스크롤 내리면 … 안보이게".

| 상황 | 제목 |
| --- | --- |
| 모든 앱·모바일 웹 화면 | 상단 바 가운데, 작게(level5) |
| 본문을 내림 | 내용과 함께 올라가며 44 안에서 사라진다. `exit`·`actions`는 남는다 |
| 맨 위로 돌아옴 | 다시 나타난다 |
| 채팅방 | 상대 이름이 남는다. 대화는 늘 맨 아래에서 시작한다 |
| 하단 탭·상단 탐색이 이름을 이미 보여 줌 | `titleVisibility="hidden"` |

- 본문 첫 줄이나 왼쪽 위에 화면 이름을 따로 그리지 않는다. 내린 뒤 이름을 상단 바에 다시 띄우지 않는다.
- `headerAlignment="start"`는 데스크탑 웹의 나뉜 패널에서만 쓴다.
- `scroll="content"` 목록은 VirtualList면 그대로 된다. 제품의 FlatList·SectionList는 `renderScrollComponent={renderScreenBodyScroll}`를 준다(Native). Web은 본문이 스스로 듣는다.
- `lead`는 사진·큰 숫자 하나·프로필·그 제품의 실물이다. 화면 폭을 다 쓰고 상단 바 아래, 본문 위에 놓인다.
- `leadTone="plain"`(기본)은 바탕을 그림에 맡긴다. `"brand"`는 상단 바부터 대표 영역 끝까지 옅은 브랜드 톤 한 면이고, 지나가면 바가 화면 색으로 돌아온다.
- 상자·그림자·장식 그라데이션으로 대표 영역을 만들지 않는다. 둘 이상 넣지 않는다. 보여 줄 것이 없으면 비운다.
- `scroll="screen"`에서만 쓴다(아니면 `TypeError`). 자체 스크롤 목록은 목록 머리에 같은 내용을 둔다.
- 본문이 상단 바 아래로 지나가면 바 아래 24가 화면 색으로 옅어진다. 제품이 구분선이나 그림자를 더하지 않는다.

```tsx
<ScreenLayout title={t("record.title")} exit={back} leadTone="brand"
  lead={<Statistic label={t("record.month")} value={count} />}>
  <RecordList items={items} />
</ScreenLayout>
```

## 버튼과 행동 위치

| 행동 | 컴포넌트·tone | 위치 | 개수·순서 |
| --- | --- | --- | --- |
| 작업 | ScreenLayout 공개 행동 슬롯 | 뒤로는 `exit`(헤더 시작 쪽 아이콘), 화면 도구는 actions, 주 행동은 footer | 같은 표면에 경쟁하는 primary 하나만 |
| 복구 | Button·secondary | 오류 근처 | 재시도할 대상과 범위를 표시 |

## 상태

| 상태 | 화면 모습 | 행동 |
| --- | --- | --- |
| 기본 | 헤더 → notice → 본문 → footer | 각 공개 콜백을 제품 상태에 연결 |
| 로딩 | 최초 조회는 본문 상태, 저장은 해당 행동 pending | 중복 제출 차단; 성공을 먼저 표시하지 않음 |
| 빈 | 실제 조회 0건 또는 아직 작성하지 않은 상태 안내 | 시작·조건 해제 등 맥락에 맞는 대안 |
| 오류 | 초기 로딩만 본문 교체; 갱신 실패는 notice로 본문 유지 | 실패 원인과 재시도 경로 제공 |


### 상태를 바꾸는 기준

| 상황 | 연결 | 유지·복구 |
| --- | --- | --- |
| 첫 조회 | 데이터가 아직 없으면 state=loading; 실패하면 state=error + stateAction | 본문의 실제 남은 영역에서 중앙 정렬한다 |
| 재조회 | 기존 데이터가 있으면 ready + notice | 스크롤·선택·입력을 유지하고 재시도 버튼만 pending |
| 권한 제한 | restricted + stateAction | 서버 권한을 확인하기 전에는 민감한 children을 보이지 않는다 |
| 행동 진행 | footer 버튼에 pending | ScreenLayout은 footer를 자동 잠그지 않으므로 제품이 중복 요청을 막는다 |

## 사용하는 지침

| 지침 | 쓰는 곳 |
| --- | --- |
| [ScreenLayout](../components/screen-layout.md) | 필수 props·슬롯·플랫폼 차이 |
| [Button](../components/button.md) | 동작·로딩·보조 행동 |
| [ScreenLayout](../components/screen-layout.md) | 화면 높이·본문 교체·스크롤 소유 |

## 코드 골격

```tsx
// Web
import { BottomCTA } from "@hjmds/react/bottom-cta";
import { ScreenLayout } from "@hjmds/react/screens";

<ScreenLayout
  title={t("saved.title")}
  exit={{ kind: "back", label: t("common.back"), onClick: goBack }}
  state={isLoading ? { kind: "loading", title: t("saved.loading") } : { kind: "ready" }}
  footer={<BottomCTA primaryAction={{ label: t("saved.add"), onClick: add }} />}
>
  <SavedList items={items} />
</ScreenLayout>
```

```tsx
// Native — host가 safe area를 한 번 처리한다
import { BottomCTA } from "@hjmds/react-native/bottom-cta";
import { ScreenLayout } from "@hjmds/react-native/screens";

<ScreenLayout
  title={t("saved.title")}
  exit={{ kind: "back", label: t("common.back"), onPress: goBack }}
  state={isLoading ? { kind: "loading", title: t("saved.loading") } : { kind: "ready" }}
  footer={<BottomCTA primaryAction={{ label: t("saved.add"), onPress: add }} />}
>
  <SavedList items={items} />
</ScreenLayout>
```

콜백·데이터·지역화 함수는 제품에서 공급한다. 필수 props와 플랫폼별 차이는 위 API 지침에서 확인한다.

## 큰 글자·다크·좁은 폭

| 조건 | 바뀌는 것 |
| --- | --- |
| 큰 글자 | 2배 글자에서 제목·행은 내용 높이로 증가. footer·닫기·입력 필드가 겹치지 않는지 확인 |
| 다크 | semantic 색으로 내용과 표면을 함께 전환; 예제 브랜드 색을 제품 기본값으로 복사하지 않음 |
| 좁은 폭 | 320px부터 한 열로 읽기 순서 유지. 가상화 본문은 scroll=content, 중첩 스크롤 금지 |
| 키보드 | Native host가 safe area와 키보드를 한 번 처리; Web은 포커스된 입력과 footer 가림 확인 |

## 플랫폼 차이

| 항목 | Web | Native |
| --- | --- | --- |
| `BottomCTA` 행동 | `primaryAction.onClick` | `primaryAction.onPress` |
| `BottomCTA` 위치 | `position`(`flow`·`sticky`) | 없음. `ScreenLayout` `footer`가 본문 아래 고정 |

## 함정

- 초기 로딩만 본문 교체; 갱신 실패는 notice로 본문 유지.
- 이 화면에는 전송 행동이 없어 `실패와 초안 복구` 스토리를 두지 않는다. 갱신 실패 복구는 `연결 복구`로 확인한다.
- Storybook은 실제 서버·OS 권한·라우터 연동 증거가 아니다. 기본·다크·큰 글자와 실패/복구를 각각 확인한다.

### 숨긴 페이지 이름과 가운데 문맥

`ScreenLayout`의 `titleVisibility="hidden"`으로 페이지 이름을 숨기고 문맥을 가운데 둔다. 페이지 이름은 화면 식별값으로 유지하고 날짜·선수명 같은 실제 문맥만 표시할 수 있다. Native는 좌우 행동 영역의 큰 폭을 양쪽에 동일하게 확보해 중앙을 고정한다. `ListDetailScreen.detail`도 `titleVisibility`·`headerAlignment`를 전달한다.

## 근거

- 상태를 바꾸는 기준 상황 표: 2026-10-13 전수 점검 — 최초 조회와 변경 요청의 상태를 같은 골격으로 설명하던 부분을 구체화했다.
- `실패와 초안 복구` 스토리 없음: 2026-10-06 전송 행동이 없는 화면이라 뺐다.
- `titleVisibility="hidden"`·가운데 헤더: 2026-10-14 야잘알 사용자 피드백 — 페이지 이름이 탭·필터와 중복되고 날짜가 왼쪽으로 밀렸다.
